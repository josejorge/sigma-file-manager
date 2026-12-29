// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: portable_location.rs
// Description: Keeps saved paths (favorites, tabs, tags, backgrounds...) working when a portable
//   copy moves, for example when its USB drive gets another letter.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.3.0

//! Paths are saved as absolute ones. On every start this compares where the data folder is now
//! with where it was last time, and updates the saved paths when it moved:
//!
//! - The same disk got another letter: every path on that disk follows it.
//! - The app was copied or moved elsewhere: only paths inside its own data folder follow it. The
//!   others still point to the right place, such as `C:/Users` after a copy to a USB drive.

use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::user_storage_files_config::user_storage_files_config;
use crate::utils::write_file_atomically;

/// Remembers the last location, inside the data folder.
const LOCATION_FILE_NAME: &str = "portable-location.json";
/// Written by src/omega/settings-section.ts. Holds sidebar groups and the background media.
pub const OMEGA_SETTINGS_FILE_NAME: &str = "omega-settings.json";
/// Same suffix as the backups made in startup_storage_bootstrap.rs.
const BACKUP_FILE_SUFFIX: &str = ".backup";

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Location {
    /// Absolute path of the data folder, with forward slashes.
    data_dir: String,
    /// Serial number of the disk. It stays the same when the drive letter changes.
    volume: Option<u32>,
}

/// Paths that start with `from` now start with `to`. Neither ends with a slash.
#[derive(Clone, Debug, PartialEq, Eq)]
struct Move {
    from: String,
    to: String,
}

/// Splits `E:/Apps/Data` into `E:` and `/Apps/Data`. Network paths have no drive.
fn split_drive(path: &str) -> Option<(&str, &str)> {
    let bytes = path.as_bytes();
    let has_drive = bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':';
    has_drive.then(|| path.split_at(2))
}

/// Turns `//?/E:/Data` into `E:/Data`. Windows adds that prefix when it resolves a path, but the
/// saved paths don't have it.
fn without_verbatim_prefix(path: &str) -> String {
    if let Some(network_path) = path.strip_prefix("//?/UNC/") {
        return format!("//{network_path}");
    }

    path.strip_prefix("//?/").unwrap_or(path).to_string()
}

/// The path changes needed to go from one location to the other. The first match wins.
fn moves_between(old: &Location, new: &Location) -> Vec<Move> {
    if old.data_dir.eq_ignore_ascii_case(&new.data_dir) {
        return Vec::new();
    }

    let mut moves = vec![Move {
        from: old.data_dir.clone(),
        to: new.data_dir.clone(),
    }];

    // The folder must also be the same. A `subst` drive has the serial number of the disk behind
    // it, but its folders are different ones.
    if let (Some((old_drive, old_folder)), Some((new_drive, new_folder))) =
        (split_drive(&old.data_dir), split_drive(&new.data_dir))
    {
        let is_same_disk = old.volume.is_some() && old.volume == new.volume;

        if is_same_disk && old_folder.eq_ignore_ascii_case(new_folder) {
            moves.push(Move {
                from: old_drive.to_string(),
                to: new_drive.to_string(),
            });
        }
    }

    moves
}

/// Whether both texts are the same path, ignoring ASCII case and the kind of slash.
fn is_same_path_text(left: &str, right: &str) -> bool {
    let is_slash = |byte: u8| byte == b'/' || byte == b'\\';

    left.len() == right.len()
        && left.bytes().zip(right.bytes()).all(|(left, right)| {
            left.eq_ignore_ascii_case(&right) || (is_slash(left) && is_slash(right))
        })
}

/// Returns the text's new value when it is a path that moved.
fn relocate_text(text: &str, moves: &[Move]) -> Option<String> {
    moves.iter().find_map(|path_move| {
        // `get` returns None when the length is out of range or inside a character.
        let start = text.get(..path_move.from.len())?;
        let rest = &text[path_move.from.len()..];
        // Without this, moving `E:/Data` would also change `E:/Database`.
        let ends_at_folder = rest.is_empty() || rest.starts_with(['/', '\\']);

        if !ends_at_folder || !is_same_path_text(start, &path_move.from) {
            return None;
        }

        let uses_backslashes = text.contains('\\') && !text.contains('/');
        let new_start = if uses_backslashes {
            path_move.to.replace('/', "\\")
        } else {
            path_move.to.clone()
        };
        Some(format!("{new_start}{rest}"))
    })
}

/// Updates every path in the value, including those used as keys, such as per-folder settings.
/// Returns whether anything changed.
fn relocate_value(value: &mut Value, moves: &[Move]) -> bool {
    match value {
        Value::String(text) => match relocate_text(text, moves) {
            Some(new_text) => {
                *text = new_text;
                true
            }
            None => false,
        },
        // Not `any`: it would stop at the first change.
        Value::Array(items) => items
            .iter_mut()
            .fold(false, |changed, item| relocate_value(item, moves) | changed),
        Value::Object(entries) => {
            let mut changed = false;
            let mut moved_entries = Vec::new();

            for (key, item) in entries.iter_mut() {
                changed |= relocate_value(item, moves);

                if let Some(new_key) = relocate_text(key, moves) {
                    moved_entries.push((key.clone(), new_key));
                }
            }

            // Take all of them out first, so that a new key can't be mistaken for an old one.
            let moved_items: Vec<_> = moved_entries
                .into_iter()
                .filter_map(|(old_key, new_key)| Some((new_key, entries.remove(&old_key)?)))
                .collect();
            changed |= !moved_items.is_empty();
            entries.extend(moved_items);
            changed
        }
        _ => false,
    }
}

/// Updates the paths in one JSON file. A missing or damaged file is left as it is: restoring it
/// is the job of startup_storage_bootstrap.rs.
fn relocate_file(path: &Path, moves: &[Move]) -> Result<(), String> {
    let content = match fs::read(path) {
        Ok(content) => content,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(()),
        Err(error) => return Err(format!("Failed to read \"{}\": {error}", path.display())),
    };
    let Ok(mut value) = serde_json::from_slice::<Value>(&content) else {
        return Ok(());
    };

    if !relocate_value(&mut value, moves) {
        return Ok(());
    }

    let new_content = serde_json::to_vec_pretty(&value).map_err(|error| error.to_string())?;
    write_file_atomically(path, &new_content)
}

/// The files that hold the user's paths, each with its backup.
fn files_with_paths(data_dir: &Path) -> Vec<PathBuf> {
    let config = user_storage_files_config();
    let user_data_dir = data_dir.join(&config.user_data_dir_name);

    [
        config.file_names.user_settings.as_str(),
        config.file_names.workspaces.as_str(),
        config.file_names.user_stats.as_str(),
        config.file_names.extensions.as_str(),
        OMEGA_SETTINGS_FILE_NAME,
    ]
    .into_iter()
    .flat_map(|name| {
        [
            user_data_dir.join(name),
            user_data_dir.join(format!("{name}{BACKUP_FILE_SUFFIX}")),
        ]
    })
    .collect()
}

/// Brings the saved paths in line with `current` and remembers it for the next start.
fn follow_location(data_dir: &Path, current: &Location) -> Result<(), String> {
    let location_file = data_dir.join(LOCATION_FILE_NAME);
    let previous = fs::read(&location_file)
        .ok()
        .and_then(|content| serde_json::from_slice::<Location>(&content).ok());

    if previous.as_ref() == Some(current) {
        return Ok(());
    }

    if let Some(previous) = previous {
        let moves = moves_between(&previous, current);

        if !moves.is_empty() {
            log::info!(
                "The portable copy moved from \"{}\" to \"{}\". Updating saved paths.",
                previous.data_dir,
                current.data_dir
            );
        }

        for path in files_with_paths(data_dir) {
            relocate_file(&path, &moves)?;
        }
    }

    // Last, so that a failure above is tried again on the next start. Files that were already
    // updated have no old paths left, so doing them twice is harmless.
    let content = serde_json::to_vec_pretty(current).map_err(|error| error.to_string())?;
    write_file_atomically(&location_file, &content)
}

#[cfg(windows)]
fn volume_serial_number(path: &str) -> Option<u32> {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::GetVolumeInformationW;

    let (drive, _) = split_drive(path)?;
    let root = HSTRING::from(format!("{drive}\\"));
    let mut serial_number = 0;

    unsafe { GetVolumeInformationW(&root, None, Some(&mut serial_number), None, None, None) }
        .ok()?;
    // Some virtual drives have no serial number and report 0.
    (serial_number != 0).then_some(serial_number)
}

#[cfg(not(windows))]
fn volume_serial_number(_path: &str) -> Option<u32> {
    None
}

/// Where the data folder is now, on which disk.
fn location_of(data_dir: &Path) -> Location {
    let root = crate::utils::normalize_path(&data_dir.to_string_lossy());
    let data_dir = without_verbatim_prefix(root.trim_end_matches('/'));

    Location {
        volume: volume_serial_number(&data_dir),
        data_dir,
    }
}

/// For the settings export, which brings its location along.
pub fn current_location_json(data_dir: &Path) -> Result<Vec<u8>, String> {
    serde_json::to_vec_pretty(&location_of(data_dir)).map_err(|error| error.to_string())
}

/// Updates the paths of settings that come from another copy, whose location is given as JSON.
pub fn relocate_saved_paths(data_dir: &Path, old_location: &[u8]) -> Result<(), String> {
    let old = serde_json::from_slice(old_location).map_err(|error| error.to_string())?;
    let moves = moves_between(&old, &location_of(data_dir));

    for path in files_with_paths(data_dir) {
        relocate_file(&path, &moves)?;
    }

    Ok(())
}

/// Call once at startup, before the saved data is loaded. Does nothing in installed copies.
pub fn update_saved_paths() {
    let Some(mode) = crate::app_dirs::portable_mode() else {
        return;
    };

    if let Err(error) = follow_location(&mode.root, &location_of(&mode.root)) {
        log::error!("Failed to update the saved paths of the portable copy: {error}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const USB_DISK: Option<u32> = Some(1234);
    const OTHER_DISK: Option<u32> = Some(9999);

    fn location(data_dir: &str, volume: Option<u32>) -> Location {
        Location {
            data_dir: data_dir.to_string(),
            volume,
        }
    }

    fn relocated(old: Location, new: Location, mut value: Value) -> Value {
        relocate_value(&mut value, &moves_between(&old, &new));
        value
    }

    #[test]
    fn paths_follow_a_disk_that_got_another_letter() {
        let result = relocated(
            location("E:/Omega/data", USB_DISK),
            location("F:/Omega/data", USB_DISK),
            json!({
                "favorites": [{ "path": "E:/Photos" }, { "path": "C:/Users/me" }],
                "drive": "E:",
                "driveRoot": "e:/",
                "backslashes": "E:\\Photos\\a.jpg",
                "folderSettings": { "E:/Photos": { "layout": "grid" }, "C:/Users": {} },
                "notPaths": ["E:mail", "/node_modules", "", "é", 5, null, true],
            }),
        );

        assert_eq!(
            result,
            json!({
                "favorites": [{ "path": "F:/Photos" }, { "path": "C:/Users/me" }],
                "drive": "F:",
                "driveRoot": "F:/",
                "backslashes": "F:\\Photos\\a.jpg",
                "folderSettings": { "F:/Photos": { "layout": "grid" }, "C:/Users": {} },
                "notPaths": ["E:mail", "/node_modules", "", "é", 5, null, true],
            })
        );
    }

    #[test]
    fn only_the_data_folder_follows_a_copy_on_another_disk() {
        let result = relocated(
            location("C:/Omega/data", OTHER_DISK),
            location("E:/Omega/data", USB_DISK),
            json!([
                "C:/Omega/data/media/a.mp4",
                "C:\\Omega\\Data\\b.gif",
                "C:/Omega/database",
                "C:/Users/me"
            ]),
        );

        assert_eq!(
            result,
            json!([
                "E:/Omega/data/media/a.mp4",
                "E:\\Omega\\data\\b.gif",
                "C:/Omega/database",
                "C:/Users/me"
            ])
        );
    }

    #[test]
    fn a_drive_that_maps_a_folder_is_not_a_letter_change() {
        // X: is `subst X: D:\Apps`, so it has the serial number of D:.
        let moves = moves_between(
            &location("D:/Apps/Omega/data", USB_DISK),
            &location("X:/Omega/data", USB_DISK),
        );
        assert_eq!(moves.len(), 1);
    }

    #[test]
    fn the_prefix_of_resolved_paths_is_removed() {
        assert_eq!(without_verbatim_prefix("//?/E:/data"), "E:/data");
        assert_eq!(
            without_verbatim_prefix("//?/UNC/server/share/data"),
            "//server/share/data"
        );
        assert_eq!(without_verbatim_prefix("E:/data"), "E:/data");
        assert_eq!(without_verbatim_prefix("//server/data"), "//server/data");
    }

    #[test]
    fn an_unknown_disk_is_not_a_letter_change() {
        let moves = moves_between(&location("E:/data", None), &location("F:/data", None));
        assert_eq!(moves.len(), 1);
    }

    #[test]
    fn network_folders_are_supported() {
        let result = relocated(
            location("//server/old/data", None),
            location("//server/new/data", None),
            json!(["//server/old/data/a.png", "//server/old/other"]),
        );
        assert_eq!(
            result,
            json!(["//server/new/data/a.png", "//server/old/other"])
        );
    }

    #[test]
    fn swapping_letters_in_keys_loses_nothing() {
        // F:/a was on another disk. Its settings are replaced only by those of the moved folder.
        let result = relocated(
            location("E:/data", USB_DISK),
            location("F:/data", USB_DISK),
            json!({ "E:/a": 1, "F:/a": 2, "F:/b": 3 }),
        );
        assert_eq!(result, json!({ "F:/a": 1, "F:/b": 3 }));
    }

    #[test]
    fn files_and_backups_are_updated_once_per_move() {
        let temp_dir = tempfile::tempdir().expect("temp dir");
        let data_dir = temp_dir.path();
        let files = files_with_paths(data_dir);
        fs::create_dir_all(files[0].parent().unwrap()).unwrap();
        fs::write(&files[0], r#"{"path":"E:/a"}"#).unwrap();
        fs::write(&files[1], r#"{"path":"E:/a"}"#).unwrap();
        fs::write(&files[2], "damaged").unwrap();
        let omega_settings = files[0].with_file_name(OMEGA_SETTINGS_FILE_NAME);
        fs::write(&omega_settings, r#"{"path":"E:/a"}"#).unwrap();
        let read = |path: &Path| fs::read_to_string(path).unwrap();

        // The first start only remembers the location.
        follow_location(data_dir, &location("E:/data", USB_DISK)).unwrap();
        assert!(read(&files[0]).contains("E:/a"));

        follow_location(data_dir, &location("F:/data", USB_DISK)).unwrap();
        assert!(read(&files[0]).contains("F:/a"));
        assert!(read(&files[1]).contains("F:/a"));
        assert!(read(&omega_settings).contains("F:/a"));
        assert_eq!(read(&files[2]), "damaged");

        // A path on another disk that has the old letter now must stay.
        fs::write(&files[0], r#"{"path":"E:/a"}"#).unwrap();
        follow_location(data_dir, &location("F:/data", USB_DISK)).unwrap();
        assert!(read(&files[0]).contains("E:/a"));
    }
}
