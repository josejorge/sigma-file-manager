// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: entry_looks.rs
// Description: Extra facts for rich file rows: the version of programs and the cover picture of folders.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

use serde::Serialize;
use std::path::Path;
use std::time::UNIX_EPOCH;

/// Pictures that a folder can bring along. The first one found is used.
const COVER_NAMES: [&str; 6] = [
    "folder.jpg",
    "folder.jpeg",
    "folder.png",
    "folder.webp",
    "folder.gif",
    "cover.jpg",
];

#[derive(Serialize, Debug, PartialEq)]
pub struct ProgramDetails {
    version: Option<String>,
    product: Option<String>,
}

#[derive(Serialize)]
pub struct FolderCover {
    path: String,
    /// Milliseconds, the same as in directory entries.
    modified_time: u64,
    size: u64,
}

/// Answers in the order of the paths, with `None` for files that carry no version.
#[tauri::command]
pub async fn omega_program_details(paths: Vec<String>) -> Vec<Option<ProgramDetails>> {
    tauri::async_runtime::spawn_blocking(move || {
        paths
            .iter()
            .map(|path| read_program_details(Path::new(path)))
            .collect()
    })
    .await
    .unwrap_or_default()
}

/// Answers in the order of the paths, with `None` for folders without a picture.
#[tauri::command]
pub async fn omega_folder_covers(paths: Vec<String>) -> Vec<Option<FolderCover>> {
    tauri::async_runtime::spawn_blocking(move || {
        paths
            .iter()
            .map(|path| find_folder_cover(Path::new(path)))
            .collect()
    })
    .await
    .unwrap_or_default()
}

fn find_folder_cover(folder: &Path) -> Option<FolderCover> {
    COVER_NAMES.iter().find_map(|name| {
        let path = folder.join(name);
        let metadata = std::fs::metadata(&path).ok()?;

        // Reading a file that is only in the cloud would download it.
        if !metadata.is_file() || crate::utils::is_online_only_file(&path) {
            return None;
        }

        let modified_time = metadata
            .modified()
            .ok()?
            .duration_since(UNIX_EPOCH)
            .ok()?
            .as_millis() as u64;

        Some(FolderCover {
            path: path.to_string_lossy().replace('\\', "/"),
            modified_time,
            size: metadata.len(),
        })
    })
}

#[cfg(not(windows))]
fn read_program_details(_path: &Path) -> Option<ProgramDetails> {
    None
}

#[cfg(windows)]
fn read_program_details(path: &Path) -> Option<ProgramDetails> {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::{GetFileVersionInfoSizeW, GetFileVersionInfoW};

    if crate::utils::is_online_only_file(path) {
        return None;
    }

    let file_name = HSTRING::from(path.as_os_str());
    let size = unsafe { GetFileVersionInfoSizeW(&file_name, None) };

    if size == 0 {
        return None;
    }

    let mut block = vec![0u8; size as usize];
    unsafe { GetFileVersionInfoW(&file_name, 0, size, block.as_mut_ptr().cast()) }.ok()?;

    // Texts are stored per language. The first language is the program's own.
    let translation = query_version_block(&block, "\\VarFileInfo\\Translation")?;
    let language = *translation.first()?;
    let code_page = *translation.get(1)?;
    let read_text = |name: &str| {
        let key = format!("\\StringFileInfo\\{language:04x}{code_page:04x}\\{name}");
        let text = String::from_utf16_lossy(query_version_block(&block, &key)?);
        let text = text.trim_matches(|c: char| c == '\0' || c.is_whitespace());

        (!text.is_empty()).then(|| text.to_string())
    };
    let details = ProgramDetails {
        version: read_text("ProductVersion").or_else(|| read_text("FileVersion")),
        product: read_text("ProductName").or_else(|| read_text("CompanyName")),
    };

    (details.version.is_some() || details.product.is_some()).then_some(details)
}

/// A value inside a version block, as 16-bit units.
#[cfg(windows)]
fn query_version_block<'block>(block: &'block [u8], key: &str) -> Option<&'block [u16]> {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::VerQueryValueW;

    let mut value = std::ptr::null_mut();
    let mut length = 0u32;
    let is_found = unsafe {
        VerQueryValueW(
            block.as_ptr().cast(),
            &HSTRING::from(key),
            &mut value,
            &mut length,
        )
    }
    .as_bool();

    if !is_found || value.is_null() {
        return None;
    }

    // Windows gives the length of texts in characters, but that of the language list in bytes.
    let unit_count = if key.ends_with("Translation") {
        length as usize / 2
    } else {
        length as usize
    };
    let start = (value as usize).checked_sub(block.as_ptr() as usize)?;
    let end = start.checked_add(unit_count * 2)?;

    // Damaged files can point outside of their own block.
    if end > block.len() || value as usize % std::mem::align_of::<u16>() != 0 {
        return None;
    }

    // SAFETY: the range was just checked to be aligned and inside `block`, which outlives the result.
    Some(unsafe { std::slice::from_raw_parts(value as *const u16, unit_count) })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_cover_of_a_folder() {
        let folder = tempfile::tempdir().unwrap();
        assert!(find_folder_cover(folder.path()).is_none());

        std::fs::create_dir(folder.path().join("folder.jpg")).unwrap();
        assert!(find_folder_cover(folder.path()).is_none());

        std::fs::write(folder.path().join("folder.png"), b"12345").unwrap();
        let cover = find_folder_cover(folder.path()).unwrap();
        assert!(cover.path.ends_with("/folder.png"));
        assert_eq!(cover.size, 5);
        assert!(cover.modified_time > 0);
    }

    #[cfg(windows)]
    #[test]
    fn reads_the_version_of_a_program() {
        let system = std::env::var("SystemRoot").unwrap();
        let details =
            read_program_details(&Path::new(&system).join("System32\\notepad.exe")).unwrap();
        assert!(details.version.unwrap().starts_with("10."));
        assert!(details.product.unwrap().contains("Windows"));
    }

    #[test]
    fn files_without_a_version_have_no_details() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("fake.exe");
        std::fs::write(&path, b"not a program").unwrap();
        assert_eq!(read_program_details(&path), None);
    }
}
