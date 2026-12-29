// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: video_converter.rs
// Description: Turns videos that the window cannot play into MP4 files, with the converter of Windows.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

use tauri::ipc::Channel;

/// Windows doesn't know the format. The window explains it; other errors are shown as they are.
#[cfg(windows)]
const NO_CODEC: &str = "no-codec";

/// Writes an MP4 file next to the video and returns its path. The video itself stays as it is.
/// `on_progress` gets percentages.
#[tauri::command]
pub async fn omega_convert_video(
    path: String,
    on_progress: Channel<f64>,
) -> Result<String, String> {
    // Windows' own waiting would block the threads that answer the window.
    tauri::async_runtime::spawn_blocking(move || convert(&path, on_progress))
        .await
        .map_err(|error| error.to_string())?
}

#[cfg(not(windows))]
fn convert(_path: &str, _on_progress: Channel<f64>) -> Result<String, String> {
    Err("Only available on Windows".into())
}

#[cfg(windows)]
fn convert(path: &str, on_progress: Channel<f64>) -> Result<String, String> {
    use std::path::Path;
    use windows::core::HSTRING;
    use windows::Foundation::AsyncActionProgressHandler;
    use windows::Media::MediaProperties::{MediaEncodingProfile, VideoEncodingQuality};
    use windows::Media::Transcoding::MediaTranscoder;
    use windows::Storage::{CreationCollisionOption, StorageDeleteOption, StorageFile};

    // Windows Runtime only takes backslashes, without the prefix for long paths.
    let path = path.replace('/', "\\");
    let path = path.strip_prefix(r"\\?\").unwrap_or(&path);
    let name = Path::new(path)
        .file_stem()
        .ok_or("The video has no name")?
        .to_string_lossy();
    let as_text = |error: windows::core::Error| error.message();

    let prepare = || -> windows::core::Result<_> {
        let source = StorageFile::GetFileFromPathAsync(&HSTRING::from(path))?.get()?;
        let folder = source.GetParentAsync()?.get()?;
        let destination = folder
            .CreateFileAsync(
                &HSTRING::from(format!("{name}.mp4")),
                CreationCollisionOption::GenerateUniqueName,
            )?
            .get()?;
        Ok((source, destination))
    };
    let (source, destination) = prepare().map_err(as_text)?;

    let transcode = || -> windows::core::Result<bool> {
        // Auto keeps the size of the picture. Backgrounds are silent, so the sound would only waste space.
        let profile = MediaEncodingProfile::CreateMp4(VideoEncodingQuality::Auto)?;
        profile.SetAudio(None)?;
        let transcoder = MediaTranscoder::new()?;
        // Otherwise a stream that only looks fine would be copied unchanged.
        transcoder.SetAlwaysReencode(true)?;
        let prepared = transcoder
            .PrepareFileTranscodeAsync(&source, &destination, &profile)?
            .get()?;

        if !prepared.CanTranscode()? {
            return Ok(false);
        }

        let action = prepared.TranscodeAsync()?;
        action.SetProgress(&AsyncActionProgressHandler::new(move |_, percent| {
            // Nobody listens any more after the window was closed.
            let _ = on_progress.send(*percent);
            Ok(())
        }))?;
        action.get()?;
        Ok(true)
    };

    let result = match transcode() {
        Ok(true) => Ok(destination.Path().map_err(as_text)?.to_string()),
        // Often the reason is only "unknown", also when a codec is missing.
        Ok(false) => Err(NO_CODEC.to_string()),
        Err(error) => Err(as_text(error)),
    };

    if result.is_err() {
        // Only the empty or unfinished file that was created above.
        if let Ok(action) = destination.DeleteAsync(StorageDeleteOption::PermanentDelete) {
            let _ = action.get();
        }
    }

    result
}
