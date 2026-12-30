// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: virtual_drives.rs
// Description: Finds drives that programs such as rclone mount, which Windows doesn't list as volumes.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

//! Sigma lists the registered volumes of Windows, and then the drives of type "remote". A drive
//! that rclone mounts is neither: it says it is a fixed disk, but no volume is registered for it.
//! Folders that `subst` turned into a drive and some RAM disks have the same problem.

/// Where the drives of WinFsp (rclone, SSHFS) and similar programs live. Real disks have
/// names such as `\Device\HarddiskVolume3`, so this tells them apart without reading the drive.
const MOUNTED_BY_PROGRAM_PREFIX: &str = r"\Device\Volume{";

/// Whether the device behind a drive letter belongs to a program that mounts remote files.
fn is_program_mount(device: &str) -> bool {
    // Windows doesn't care about upper and lower case in device names.
    device
        .get(..MOUNTED_BY_PROGRAM_PREFIX.len())
        .is_some_and(|start| start.eq_ignore_ascii_case(MOUNTED_BY_PROGRAM_PREFIX))
}

/// Reads the text up to the first zero, which is how Windows ends its texts.
#[cfg(windows)]
fn text_until_zero(buffer: &[u16]) -> String {
    let length = buffer
        .iter()
        .position(|&character| character == 0)
        .unwrap_or(buffer.len());
    String::from_utf16_lossy(&buffer[..length])
}

/// The device behind a drive letter, or an empty text when the letter is free.
#[cfg(windows)]
fn device_of(letter: char) -> String {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::QueryDosDeviceW;

    let mut buffer = [0u16; 1024];
    let length =
        unsafe { QueryDosDeviceW(&HSTRING::from(format!("{letter}:")), Some(&mut buffer)) };

    if length == 0 {
        return String::new();
    }

    text_until_zero(&buffer)
}

/// Whether a drive holds remote files although Windows calls it a fixed disk. Such drives are
/// treated like network drives, so that nothing walks through a whole cloud storage unasked.
#[cfg(windows)]
pub fn is_remote_in_disguise(letter: char) -> bool {
    is_program_mount(&device_of(letter))
}

/// Adds the drives that Sigma's own lists missed.
#[cfg(windows)]
pub fn append_virtual_drives(
    drives: &mut Vec<crate::dir_reader::DriveInfo>,
    seen_paths: &mut std::collections::HashSet<String>,
) {
    use windows::core::HSTRING;
    use windows::Win32::Storage::FileSystem::{
        GetDiskFreeSpaceExW, GetDriveTypeW, GetVolumeInformationW,
    };

    // Values of GetDriveTypeW. Remote and optical drives are left to Sigma.
    const DRIVE_REMOVABLE: u32 = 2;
    const DRIVE_FIXED: u32 = 3;
    const DRIVE_RAMDISK: u32 = 6;
    const FILE_READ_ONLY_VOLUME: u32 = 0x0008_0000;

    for letter in 'A'..='Z' {
        let mount_point = format!("{letter}:\\");
        let path = crate::utils::normalize_path(&mount_point);

        if seen_paths.contains(&path) {
            continue;
        }

        let root = HSTRING::from(mount_point.as_str());
        let kind = unsafe { GetDriveTypeW(&root) };

        if !matches!(kind, DRIVE_REMOVABLE | DRIVE_FIXED | DRIVE_RAMDISK) {
            continue;
        }

        let mut total_space = 0u64;
        let mut available_space = 0u64;
        let has_size = unsafe {
            GetDiskFreeSpaceExW(
                &root,
                None,
                Some(&mut total_space),
                Some(&mut available_space),
            )
        }
        .is_ok();

        // An empty card reader, a locked disk, or a mount whose program has stopped.
        if !has_size || total_space == 0 {
            continue;
        }

        let mut label = [0u16; 261];
        let mut file_system = [0u16; 64];
        let mut flags = 0u32;
        // A drive without this information is still usable, so a failure only leaves it unnamed.
        let _ = unsafe {
            GetVolumeInformationW(
                &root,
                Some(&mut label),
                None,
                None,
                Some(&mut flags),
                Some(&mut file_system),
            )
        };

        let label = text_until_zero(&label);
        let is_remote = is_remote_in_disguise(letter);
        let label = match (label.is_empty(), is_remote) {
            (false, _) => label,
            (true, true) => "Network Drive".to_string(),
            (true, false) => "Local Disk".to_string(),
        };
        let used_space = total_space.saturating_sub(available_space);

        seen_paths.insert(path.clone());
        drives.push(crate::dir_reader::DriveInfo {
            name: format!("{label} ({letter}:)"),
            path,
            mount_point,
            file_system: text_until_zero(&file_system),
            drive_type: if is_remote { "Network" } else { "Unknown" }.to_string(),
            total_space,
            available_space,
            used_space,
            percent_used: ((used_space as f64 / total_space as f64) * 100.0).round(),
            is_removable: kind == DRIVE_REMOVABLE,
            is_read_only: (flags & FILE_READ_ONLY_VOLUME) != 0,
            is_mounted: true,
            // Left empty on purpose: Windows can't disconnect these, only their program can.
            // The app hides "Disconnect" for network drives without a device path.
            device_path: String::new(),
        });
    }
}

#[cfg(test)]
mod tests {
    use super::is_program_mount;

    #[test]
    fn recognizes_drives_mounted_by_programs() {
        assert!(is_program_mount(
            r"\Device\Volume{ce8a4007-03f9-11f2-a135-fc6d777cca5d}"
        ));
        assert!(is_program_mount(r"\device\volume{abc}"));
    }

    #[test]
    fn leaves_real_disks_and_folders_alone() {
        for device in [
            r"\Device\HarddiskVolume3",
            r"\Device\VeraCryptVolumeD",
            r"\Device\LanmanRedirector\;T:0\server\share",
            r"\??\C:\Folder",
            "",
        ] {
            assert!(!is_program_mount(device), "{device}");
        }
    }
}
