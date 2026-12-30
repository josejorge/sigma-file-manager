<!--
File: TROUBLESHOOTING.md
Description: What to do when Omega Explorer does not work as expected, and its known limits.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.2
-->

# Troubleshooting

| Problem | What to do |
|---|---|
| "WebView2 is missing" | Install the Evergreen WebView2 Runtime from Microsoft |
| "The folder can't be written to" | Move the `OmegaExplorer` folder to a place where you can create files |
| The app is slow or the fan is loud | Live background: lower render quality and frame rate, or switch on "Pause when I am idle" |
| Too much movement | Theme studio: choose Calm and a lower animation speed, or switch off the app's animations |
| Text is hard to read | Raise the panel tint of the live background |
| A drive of rclone doesn't show up | Mount it in the same way as you run the app: a drive mounted as administrator is only visible to programs that run as administrator |
| A video says it can't be played | Press **Convert** in the background manager |
| Converting fails | Install the codec from the Microsoft Store, such as "HEVC Video Extensions", or convert it with another program |
| A `.json` background can't be displayed | It is not a Lottie animation |
| An own pack is not in the list | Press **Read again** and read the mistakes listed below the button |
| Icons or movements are the default ones again | The own pack that was chosen is missing or has mistakes |
| The playlist doesn't change the background | The open folder has its own look, which wins. Go to another folder |
| The app can't be updated | Close it, also in the tray: Windows can't replace a running program |
| Settings are broken | Close the app and rename `omega-explorer-data/user-data`. It starts fresh, and nothing is lost |

## Known limits

- The finished app writes no log files. A development build prints everything in its terminal.
- Launching at startup and becoming the default file manager need the registry, so they are off in portable copies.
- There is no built-in updater. Omega Explorer is updated by replacing its files.
- Converting videos only works on Windows. The copy has no sound, because backgrounds are silent.
- Lottie animations can be added as files, not from web addresses.
- The search leaves out network and rclone drives unless you select them.
- Omega's own texts are in English in every language.
- While icons are set to move always, hundreds of them on screen make the app less smooth.

Bugs that were found and how they were solved are in [BUGS.md](BUGS.md).
