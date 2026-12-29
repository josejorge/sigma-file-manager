// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: own_packs.rs
// Description: Reads the icon and motion packs that the user put into the data folder.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::user_storage_files_config::user_storage_files_config;

/// Inside the media folder, so that exported settings bring the packs along.
const MEDIA_DIR_NAME: &str = "media";
/// The largest built-in pack has 40 KB. This keeps a wrong file from filling the memory.
const MAX_FILE_BYTES: u64 = 1024 * 1024;

#[derive(Clone, Copy, Deserialize, Serialize, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum PackKind {
    Icons,
    Motion,
}

impl PackKind {
    fn folder(self, data_dir: &Path) -> PathBuf {
        data_dir
            .join(&user_storage_files_config().user_data_dir_name)
            .join(MEDIA_DIR_NAME)
            .join(match self {
                PackKind::Icons => "icon-packs",
                PackKind::Motion => "motion-packs",
            })
    }
}

#[derive(Serialize)]
pub struct OwnPackFile {
    kind: PackKind,
    /// Without the ending.
    id: String,
    /// Not checked here. `None` when the file is too large or can't be read as text.
    content: Option<String>,
}

fn read_packs(data_dir: &Path) -> Vec<OwnPackFile> {
    let mut packs = Vec::new();

    for kind in [PackKind::Icons, PackKind::Motion] {
        // Usually missing, because nobody has added a pack yet.
        let Ok(entries) = fs::read_dir(kind.folder(data_dir)) else {
            continue;
        };

        for path in entries.flatten().map(|entry| entry.path()) {
            let is_json = path
                .extension()
                .is_some_and(|extension| extension.eq_ignore_ascii_case("json"));
            let Some(id) = path.file_stem().filter(|_| is_json && path.is_file()) else {
                continue;
            };
            let is_small = fs::metadata(&path).is_ok_and(|file| file.len() <= MAX_FILE_BYTES);
            packs.push(OwnPackFile {
                kind,
                id: id.to_string_lossy().into_owned(),
                content: is_small
                    .then(|| fs::read_to_string(&path).ok())
                    .flatten(),
            });
        }
    }

    packs.sort_by(|left, right| left.id.cmp(&right.id));
    packs
}

#[tauri::command]
pub async fn omega_read_own_packs(app: tauri::AppHandle) -> Result<Vec<OwnPackFile>, String> {
    let data_dir = crate::app_dirs::app_data_dir(&app).map_err(|error| error.to_string())?;
    tauri::async_runtime::spawn_blocking(move || read_packs(&data_dir))
        .await
        .map_err(|error| error.to_string())
}

/// Creates the folder when it is missing, so that it can be opened.
#[tauri::command]
pub async fn omega_own_packs_folder(
    app: tauri::AppHandle,
    kind: PackKind,
) -> Result<String, String> {
    let data_dir = crate::app_dirs::app_data_dir(&app).map_err(|error| error.to_string())?;
    let folder = kind.folder(&data_dir);
    fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    Ok(folder.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_only_json_files_and_keeps_the_kinds_apart() {
        let data = tempfile::tempdir().unwrap();
        let icons = PackKind::Icons.folder(data.path());
        let motion = PackKind::Motion.folder(data.path());
        fs::create_dir_all(icons.join("folder.json")).unwrap();
        fs::create_dir_all(&motion).unwrap();
        fs::write(icons.join("b.json"), "{}").unwrap();
        fs::write(icons.join("notes.txt"), "no").unwrap();
        fs::write(motion.join("a.JSON"), "[]").unwrap();
        fs::write(motion.join("c.json"), vec![b' '; MAX_FILE_BYTES as usize + 1]).unwrap();

        let found: Vec<_> = read_packs(data.path())
            .into_iter()
            .map(|pack| (pack.kind, pack.id, pack.content))
            .collect();

        assert_eq!(
            found,
            [
                (PackKind::Motion, "a".into(), Some("[]".into())),
                (PackKind::Icons, "b".into(), Some("{}".into())),
                (PackKind::Motion, "c".into(), None),
            ]
        );
    }

    #[test]
    fn is_fine_without_the_folders() {
        assert!(read_packs(tempfile::tempdir().unwrap().path()).is_empty());
    }
}
