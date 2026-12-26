# 77 File Manager

Keep your top-level folders in view while you read. Pick a folder on the left to browse its contents on the right without closing the current file.

[简体中文](README_CN.md) · [Download latest release](https://github.com/xzyyezhuzhu/77_File_Manager/releases/latest) · [Report an issue](https://github.com/xzyyezhuzhu/77_File_Manager/issues)

![Switch from the standard file tree to two panes and browse Network and Backups while viewing Edge-01.txt](assets/overview-en.webp)

## Get started

Requires Obsidian desktop 1.15.1 or newer. Designed for macOS and Windows. No additional community plugin is required.

In **Settings → Community plugins → Browse**, search for **77 File Manager**, then select **Install** and **Enable**. Click the folders icon in the ribbon to open it. To switch languages, select **English** in the first row of the plugin settings.

These demos use fictional network configurations and show **1.1.0**. For offline walkthroughs, open **Guide and demos** in the plugin settings.

## Focus mode and closing tabs

Use the focus icon in the document header to replace other names with gray bars while keeping the current file visible. Hover over the lists or press Option + ← (Alt + ← on Windows) to reveal them. Pane widths stay fixed. Under Advanced settings → Focus you can keep grayscale top-level icons.

The title stays outlined while the document has focus. Closing the last tab clears the second pane and returns focus to the first pane. Press → to browse a folder.

Under Advanced settings → Highlighting, pick a default language for untagged blocks. This is off by default and leaves explicit tags and note contents unchanged. Bold table headers are on by default in Tables.

Rename from the context menu or press F2 to select the name without its extension. Replacing the whole name without a suffix keeps the original extension. To change file type, select all and enter the full name with a new extension. Folder names remain fully selected.

Right-click empty space in the first pane and choose **Copy path** for the absolute vault path. In the second pane, the same command copies the selected top-level folder even when a nested folder is expanded.

## Give every .txt file a book icon

Right-click `123.txt`, choose **Change icon · All .txt files…**, search for `book`, then select **book-open**. Both text files get the new icon. The Markdown note keeps its own.

![Search for book and select the blue book-open icon to update both .txt files](assets/book-en.webp)

Each extension shares one icon. You can show it in tabs, restore the suggested icon or use the associated app’s icon.

## Browse and preview with the arrow keys

Use ↑ and ↓ to browse folders and refresh the right pane. Press → to select its first folder, or the first file if there are no folders. Press → again to descend in display order or preview a file. Press ← to return to the parent. Both lists wrap at the ends.

![Use ↓ and ↑ to browse, → to expand and preview, then switch focus and return with ←](assets/keys-en.webp)

Previewing keeps focus in the list. Press **Option + →** to focus the document and **Option + ←** to return. On Windows use **Alt** instead of Option. The return shortcut also works after clicking the document. Turn off focus switching in **Advanced settings → Focus**.

With focus in the file list, press **Option+Cmd+C** (Windows **Ctrl+Shift+C**) to copy absolute paths, one per line.

Enable **Advanced settings → Editor → Use scratch notes for new tabs**, then press Cmd+T or Ctrl+T. Choose highlighting per scratch tab. Click **Save as** or press Cmd+S / Ctrl+S and enter a name. Click **Vault root** to browse one level at a time and **Save here** to confirm. Search filters the current level. Names without an extension use .md.

## Markdown tables

Enable **Advanced settings → Tables** to resize columns and copy cell text in Reading view and Live Preview. This module is off by default. Disable the standalone table plugin first. Existing widths are imported when available.

Drag a divider to resize tables with the same column count. Press Esc to cancel or double-click to reset that column count. Use the command palette to reset all widths. Plain link styling and blocking mouse clicks are separate opt-in settings.

## Highlight network configurations in text and Markdown

Choose **Network** in the text editor. IP addresses turn purple, interfaces, numbers and `undo shutdown` turn orange, protocols turn blue and successful connections turn green. In Markdown, type `network` after the opening three backticks. The fence also supports `vrp` and `cisco`.

![Select Network for Edge-01.txt, then type network in a Markdown code fence](assets/network-en.webp)

Use automatic detection or keep a manual language selection. In Network settings, search and toggle keywords individually or by group. The word `ip` and IP addresses have separate controls. Bri and Bridge-Aggregation use the same orange as other interfaces.

## Make folders easier to spot

Use suggested icons based on English or Chinese folder names, or right-click a top-level folder to choose an SVG. In notebook mode, right-click to pick a color.

![Switch to notebooks and choose a folder color](assets/icons-en.webp)

## Switch files or keep both open

Click **Edge-02.txt** to reuse the current tab. Double-click **Edge-01.txt** to open a second tab. Selecting an open file takes you back to its existing tab.

![Reuse a tab, open a second tab, then return to Edge-02.txt](assets/tabs-en.webp)

## Find the current file in the list

Click a filename in the header to locate it, or a path segment to jump to its folder. Expanded folders stay visible while scrolling.

![Click Network in the path, then the filename to reveal BGP-01.txt](assets/path-en.webp)

## Reorder or move files

Drop on an **insertion line** to reorder siblings. Drop on a **highlighted folder** to move the file. Across panes, dropping on a file targets its parent. Empty space in the left pane targets the vault root.

![Reorder VLAN.txt, then move Edge-02.txt into Routing](assets/drag-en.webp)

**Dragging in from Finder or Explorer moves files immediately without confirmation.** Hold Option on Mac or Ctrl on Windows to copy instead.

Save before moving files out of the vault. Drag outside the window and choose a destination folder. Cancelling or an unsupported cross-volume move leaves the source intact. File transfer prompts control confirmation and success notices for **Move to desktop** in the context menu. External moves can break links and cannot be undone by the plugin.

## More file operations

- Click empty list space and press an arrow to select the first row. Press Cmd+W or Ctrl+W in the list to close the document. Plain text saves preserve UTF-8 BOM and line endings.
- Deleting a note includes embedded attachments with no other indexed references by default. Cleanup starts at each attachment’s folder and removes at most two empty levels. It stops at nonempty folders, the selected notes’ folders and the vault root. Uncheck the option to keep attachments and folders.
- Focus the list and press Cmd+Backspace or Ctrl+Delete. Use arrow keys and Enter to confirm, or Esc to cancel. Files go to system trash. Cmd/Ctrl+Z can restore small files from memory within this session, leaving the original in system trash. Restore folders or batches over 16 MiB from system trash. History is limited to 30 groups and 16 MiB of file contents.

| Action | How |
| --- | --- |
| Copy, cut and paste | Use the context menu or Cmd/Ctrl + C, X and V inside the manager. Press Esc to cancel a cut. Copies get a numbered suffix on conflict. Moves stop on conflict. |
| Search | Search the selected folder and its descendants by name or path. Sort by name, type, dates, size or custom order. |
| Edit text | Configure plain text extensions in advanced settings. The editor supports line numbers, wrapping, autosave and VRP highlighting. |

## Manual installation

1. Download **main.js**, **manifest.json** and **styles.css** from the same release.
2. Place the three files in your vault under `.obsidian/plugins/zhuzhu/`.
3. Restart Obsidian and enable **77 File Manager** in **Settings → Community plugins**.

### Migrating from a preview build

If your folder is named `77-file-manager`, close Obsidian and rename it to `zhuzhu` before replacing the three files. Keep your `data.json` and enable the new ID. Do not enable both copies.

## Desktop integration and privacy

- A custom SVG can be added under the plugin's own `icons/` folder. The bundled icons work offline.
- File operations affect your vault. Back up important files before bulk moves. The internal clipboard stays inside the plugin.
- Default application lookup uses macOS AppKit via osascript or Windows PowerShell and Electron. The plugin can launch VS Code or your system's associated app. Only open external files you trust. Keep confirmation enabled when working with unfamiliar files.
- Optional minimize-on-close affects the main vault window. Use the plugin command to close it without minimizing. Pane width and external confirmation preferences are device-specific.
- No account, telemetry or remote icon service is required by the plugin.

## Build from source

Use Node.js 20 and npm. Run `npm ci`, then `npm run build`. Copy the generated `main.js` alongside the root manifest and stylesheet into a test vault. Do not commit your vault or local data.json.

`entry.js` contains the views, settings, file operations and platform integrations. The build packs the SVG collection from `icons-*.json` and includes the grammar and WebAssembly runtime for offline use.

## License

Original code © 2026 77, released under the [MIT License](LICENSE). Third-party works retain their respective licenses. See [third-party notices](NOTICE.txt) and [VRP Syntax license](LICENSE-VRP.txt).
