// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings_archive.rs
// Description: Saves all settings and background media as one zip file, and brings them back.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

//! An import is only unpacked while the app runs, because open windows would overwrite it. The
//! next start puts it in place, and keeps the settings from before in their own folder.
//!
//! Extensions are left out: their programs are not in the file, so their list would be wrong.

use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};

use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

use super::portable_location::{
    current_location_json, relocate_saved_paths, OMEGA_SETTINGS_FILE_NAME,
};
use crate::user_storage_files_config::user_storage_files_config;

const MEDIA_DIR_NAME: &str = "media";
/// Tells where the settings were exported, so that paths into the data folder can be updated.
const LOCATION_ENTRY_NAME: &str = "location.json";
const PENDING_DIR_NAME: &str = "settings-import";
/// Used until everything is unpacked, so that half an import is never put in place.
const UNPACKING_DIR_NAME: &str = "settings-import.partial";
const PREVIOUS_DIR_SUFFIX: &str = ".before-import";

fn settings_file_names() -> [&'static str; 4] {
    let names = &user_storage_files_config().file_names;
    [
        &names.user_settings,
        &names.workspaces,
        &names.user_stats,
        OMEGA_SETTINGS_FILE_NAME,
    ]
}

fn user_data_dir(data_dir: &Path) -> PathBuf {
    data_dir.join(&user_storage_files_config().user_data_dir_name)
}

fn media_files(folder: &Path) -> io::Result<Vec<PathBuf>> {
    let mut files = Vec::new();

    if folder.is_dir() {
        for entry in fs::read_dir(folder)? {
            let entry = entry?;
            // Links are neither, so they can't lead out of the folder.
            let file_type = entry.file_type()?;

            if file_type.is_dir() {
                files.extend(media_files(&entry.path())?);
            } else if file_type.is_file() {
                files.push(entry.path());
            }
        }
    }

    Ok(files)
}

fn write_archive(data_dir: &Path, output: File) -> Result<(), String> {
    let user_data = user_data_dir(data_dir);
    let mut files: Vec<PathBuf> = settings_file_names()
        .iter()
        .map(|name| user_data.join(name))
        .filter(|path| path.is_file())
        .collect();
    files.extend(media_files(&user_data.join(MEDIA_DIR_NAME)).map_err(|error| error.to_string())?);

    let mut archive = ZipWriter::new(output);
    let options = SimpleFileOptions::default().large_file(true);
    archive
        .start_file(LOCATION_ENTRY_NAME, options)
        .map_err(|error| error.to_string())?;
    archive
        .write_all(&current_location_json(data_dir)?)
        .map_err(|error| error.to_string())?;

    for path in files {
        let name = path
            .strip_prefix(&user_data)
            .map_err(|error| error.to_string())?
            .to_string_lossy()
            .replace('\\', "/");
        // Pictures and videos are compressed already.
        let method = if name.ends_with(".json") {
            CompressionMethod::Deflated
        } else {
            CompressionMethod::Stored
        };
        archive
            .start_file(name, options.compression_method(method))
            .map_err(|error| error.to_string())?;
        let mut file = File::open(&path).map_err(|error| error.to_string())?;
        io::copy(&mut file, &mut archive).map_err(|error| error.to_string())?;
    }

    archive.finish().map_err(|error| error.to_string())?;
    Ok(())
}

fn export_settings(data_dir: &Path, destination: &Path) -> Result<(), String> {
    let folder = destination.parent().ok_or("The file needs a folder")?;
    // Written next to it first, so a failure can't damage an older export with the same name.
    let temporary = tempfile::NamedTempFile::new_in(folder).map_err(|error| error.to_string())?;
    write_archive(
        data_dir,
        temporary.reopen().map_err(|error| error.to_string())?,
    )?;
    temporary
        .persist(destination)
        .map_err(|error| error.to_string())?;
    Ok(())
}

/// Whether an entry is one that the export writes. Everything else is ignored.
fn is_expected(name: &Path) -> bool {
    name.starts_with(MEDIA_DIR_NAME)
        || name == Path::new(LOCATION_ENTRY_NAME)
        || settings_file_names()
            .iter()
            .any(|expected| name == Path::new(expected))
}

fn remove_dir_if_exists(folder: &Path) -> Result<(), String> {
    match fs::remove_dir_all(folder) {
        Err(error) if error.kind() != io::ErrorKind::NotFound => Err(error.to_string()),
        _ => Ok(()),
    }
}

/// Checks and unpacks the file, for the next start.
fn prepare_import(data_dir: &Path, source: &Path) -> Result<(), String> {
    let file = File::open(source).map_err(|error| error.to_string())?;
    let mut archive = ZipArchive::new(file).map_err(|error| error.to_string())?;
    let unpacking = data_dir.join(UNPACKING_DIR_NAME);
    let pending = data_dir.join(PENDING_DIR_NAME);
    remove_dir_if_exists(&unpacking)?;
    let mut has_settings = false;

    for index in 0..archive.len() {
        let mut entry = archive.by_index(index).map_err(|error| error.to_string())?;
        // None for names that would lead out of the folder.
        let Some(name) = entry.enclosed_name().filter(|name| is_expected(name)) else {
            continue;
        };

        if entry.is_dir() {
            continue;
        }

        let target = unpacking.join(&name);
        fs::create_dir_all(target.parent().unwrap_or(&unpacking))
            .map_err(|error| error.to_string())?;

        if name.starts_with(MEDIA_DIR_NAME) {
            let mut output = File::create(&target).map_err(|error| error.to_string())?;
            io::copy(&mut entry, &mut output).map_err(|error| error.to_string())?;
        } else {
            let mut content = Vec::new();
            entry
                .read_to_end(&mut content)
                .map_err(|error| error.to_string())?;
            serde_json::from_slice::<serde_json::Map<String, serde_json::Value>>(&content)
                .map_err(|error| format!("{} is damaged: {error}", name.display()))?;
            fs::write(&target, content).map_err(|error| error.to_string())?;
            has_settings |= name != Path::new(LOCATION_ENTRY_NAME);
        }
    }

    if !has_settings {
        return Err("This file holds no Omega Explorer settings".to_string());
    }

    remove_dir_if_exists(&pending)?;
    fs::rename(&unpacking, &pending).map_err(|error| error.to_string())
}

/// Puts a prepared import in place. The old settings stay in `user-data.before-import`.
fn apply_import(data_dir: &Path) -> Result<(), String> {
    let pending = data_dir.join(PENDING_DIR_NAME);

    if !pending.is_dir() {
        return Ok(());
    }

    let current = user_data_dir(data_dir);
    let mut previous = current.clone().into_os_string();
    previous.push(PREVIOUS_DIR_SUFFIX);
    let previous = PathBuf::from(previous);

    let location = fs::read(pending.join(LOCATION_ENTRY_NAME)).ok();
    let extensions = &user_storage_files_config().file_names.extensions;

    if current.join(extensions).is_file() {
        fs::copy(current.join(extensions), pending.join(extensions))
            .map_err(|error| error.to_string())?;
    }

    if current.is_dir() {
        remove_dir_if_exists(&previous)?;
        fs::rename(&current, &previous).map_err(|error| error.to_string())?;
    }

    if let Err(error) = fs::rename(&pending, &current) {
        let _ = fs::rename(&previous, &current);
        return Err(error.to_string());
    }

    if let Some(location) = location {
        let _ = fs::remove_file(current.join(LOCATION_ENTRY_NAME));
        relocate_saved_paths(data_dir, &location)?;
    }

    Ok(())
}

/// Call once at startup, before the saved data is read.
pub fn apply_pending_import(app: &tauri::AppHandle) {
    let result = crate::app_dirs::app_data_dir(app)
        .map_err(|error| error.to_string())
        .and_then(|data_dir| apply_import(&data_dir));

    if let Err(error) = result {
        log::error!("Failed to import the settings: {error}");
    }
}

#[tauri::command(async)]
pub fn omega_export_settings(app: tauri::AppHandle, path: PathBuf) -> Result<(), String> {
    let data_dir = crate::app_dirs::app_data_dir(&app).map_err(|error| error.to_string())?;
    export_settings(&data_dir, &path)
}

#[tauri::command(async)]
pub fn omega_import_settings(app: tauri::AppHandle, path: PathBuf) -> Result<(), String> {
    let data_dir = crate::app_dirs::app_data_dir(&app).map_err(|error| error.to_string())?;
    prepare_import(&data_dir, &path)
}

#[tauri::command]
pub fn omega_restart(app: tauri::AppHandle) {
    app.request_restart();
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write(data_dir: &Path, name: &str, content: &str) {
        let path = user_data_dir(data_dir).join(name);
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(path, content).unwrap();
    }

    fn read(data_dir: &Path, name: &str) -> Option<String> {
        fs::read_to_string(user_data_dir(data_dir).join(name)).ok()
    }

    #[test]
    fn settings_and_media_move_to_another_copy() {
        let names = &user_storage_files_config().file_names;
        let old = tempfile::tempdir().unwrap();
        let new = tempfile::tempdir().unwrap();
        let file = old.path().join("settings.zip");
        let as_json = |path: &Path| path.to_string_lossy().replace('\\', "/");
        let settings = format!(
            r#"{{"picture":"{}/user-data/media/a.png","folder":"C:/Photos"}}"#,
            as_json(old.path())
        );
        write(old.path(), &names.user_settings, &settings);
        write(old.path(), &names.extensions, r#"{"from":"old"}"#);
        write(old.path(), "media/custom-backgrounds/a.png", "picture");
        write(old.path(), "something.tmp", "not a setting");
        write(new.path(), &names.user_settings, r#"{"mine":1}"#);
        write(new.path(), &names.extensions, r#"{"from":"new"}"#);

        export_settings(old.path(), &file).unwrap();
        prepare_import(new.path(), &file).unwrap();
        // Nothing changes until the next start.
        assert_eq!(
            read(new.path(), &names.user_settings).unwrap(),
            r#"{"mine":1}"#
        );
        apply_import(new.path()).unwrap();

        let imported = read(new.path(), &names.user_settings).unwrap();
        assert!(imported.contains(&format!("{}/user-data/media/a.png", as_json(new.path()))));
        assert!(imported.contains("C:/Photos"));
        assert_eq!(
            read(new.path(), "media/custom-backgrounds/a.png").unwrap(),
            "picture"
        );
        assert_eq!(
            read(new.path(), &names.extensions).unwrap(),
            r#"{"from":"new"}"#
        );
        assert_eq!(read(new.path(), "something.tmp"), None);
        assert_eq!(read(new.path(), LOCATION_ENTRY_NAME), None);
        assert!(!new.path().join(PENDING_DIR_NAME).exists());
        let kept = new.path().join("user-data.before-import");
        assert_eq!(
            fs::read_to_string(kept.join(&names.user_settings)).unwrap(),
            r#"{"mine":1}"#
        );
    }

    #[test]
    fn refuses_other_and_damaged_files() {
        let folder = tempfile::tempdir().unwrap();
        let make = |name: &str, content: &str| {
            let path = folder.path().join("test.zip");
            let mut archive = ZipWriter::new(File::create(&path).unwrap());
            archive
                .start_file(name, SimpleFileOptions::default())
                .unwrap();
            archive.write_all(content.as_bytes()).unwrap();
            archive.finish().unwrap();
            path
        };

        for (name, content) in [
            ("readme.txt", "hello"),
            ("../user-settings.json", "{}"),
            (OMEGA_SETTINGS_FILE_NAME, "{ half"),
        ] {
            let file = make(name, content);
            assert!(prepare_import(folder.path(), &file).is_err(), "{name}");
            assert!(!folder.path().join(PENDING_DIR_NAME).exists());
        }
        assert!(!folder.path().join("user-settings.json").exists());

        let no_zip = folder.path().join("no.zip");
        fs::write(&no_zip, "text").unwrap();
        assert!(prepare_import(folder.path(), &no_zip).is_err());
    }
}
