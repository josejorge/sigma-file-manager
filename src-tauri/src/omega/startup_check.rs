// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: startup_check.rs
// Description: Explains with a message why the app can't start, instead of closing silently.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.1

use std::path::Path;

/// Fails when no file can be created in the folder. The test file is deleted right away.
fn check_writable(folder: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(folder)?;
    tempfile::tempfile_in(folder).map(drop)
}

fn find_problem() -> Option<String> {
    if let Some(mode) = crate::app_dirs::portable_mode() {
        if let Err(error) = check_writable(&mode.root) {
            return Some(format!(
                "Omega Explorer can't save its settings here:\n{}\n\n\
                 Move its folder to a place where you can create files, or remove the write \
                 protection of the drive.\n\n{error}",
                // Windows adds this prefix when it resolves a path. It means nothing to people.
                mode.root.to_string_lossy().trim_start_matches(r"\\?\")
            ));
        }
    }

    // Also fails when WebView2 is there but damaged.
    tauri::webview_version().err().map(|error| {
        format!(
            "Omega Explorer needs Microsoft Edge WebView2, which is missing on this computer.\n\n\
             Install the \"Evergreen\" version from Microsoft, then start Omega Explorer again.\n\n\
             {error}"
        )
    })
}

#[cfg(windows)]
fn show_message(message: &str) {
    use windows::core::{w, HSTRING};
    use windows::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONERROR, MB_OK};

    unsafe {
        MessageBoxW(
            None,
            &HSTRING::from(message),
            w!("Omega Explorer"),
            MB_OK | MB_ICONERROR,
        );
    }
}

#[cfg(not(windows))]
fn show_message(message: &str) {
    eprintln!("{message}");
}

/// Call after portable mode is set, and before any window is created.
pub fn exit_if_unusable() {
    if let Some(problem) = find_problem() {
        show_message(&problem);
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tells_writable_folders_from_others() {
        let folder = tempfile::tempdir().unwrap();
        let file = folder.path().join("file");
        std::fs::write(&file, "").unwrap();

        assert!(check_writable(&folder.path().join("new")).is_ok());
        // A file is in the way, so the folder can't be created.
        assert!(check_writable(&file).is_err());
    }
}
