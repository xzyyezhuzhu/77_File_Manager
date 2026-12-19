# 77 File Manager

Browse your Obsidian vault in two panes. Keep top-level folders on the left, explore their contents on the right, and open notes in the editor without losing your place.

[简体中文](README_CN.md) · [Download latest release](https://github.com/xzyyezhuzhu/77_File_Manager/releases/latest) · [Report an issue](https://github.com/xzyyezhuzhu/77_File_Manager/issues)

## Get started

Requires Obsidian desktop 1.15.1 or newer. Designed for macOS and Windows. No additional community plugin is required.

In **Settings → Community plugins → Browse**, search for **77 File Manager**, then select **Install** and **Enable**. Click the folders icon in the ribbon to open it. To switch languages, select **English** in the first row of the plugin settings.

### Manual installation

1. Download **main.js**, **manifest.json** and **styles.css** from the same release.
2. Place the three files in your vault under `.obsidian/plugins/zhuzhu/`.
3. Restart Obsidian and enable **77 File Manager** in **Settings → Community plugins**.

## 1.1.0

Up and Down wrap at the ends of each list. Press Option + → (Windows Alt + →) on a file to focus the document and Option + ← (Windows Alt + ←) to return. Click the document to restore editor shortcuts. Disable focus switching under Advanced → Navigation and sorting.

External drops move immediately without confirmation. Hold Option (Mac) or Ctrl (Windows) to copy. Drop across panes onto a file to move into its parent or onto a folder to move inside it. Drag within a folder to reorder. Empty space in the left pane targets the vault root. Drag out of the window and select a destination folder to move the selection. Cancel or a cross-volume error leaves the source in place. Right-click Move to desktop for the desktop shortcut. File transfer prompts control that shortcut's confirmation and success notices. Save first. External moves can break links and are outside plugin undo.

Open **Guide and demos** in settings for seven replayable offline animations, including keyboard navigation, text highlighting and Markdown code blocks. Expand a topic to collapse the previous one.

- Use ↑ ↓ to browse top-level folders. → prefers the first folder in the second pane, falling back to the first file. Deeper levels follow display order. Press ← to collapse the parent and focus it. Press ↑ or ↓ to move between visible rows. Click the document to interact with it. Click empty list space and press an arrow to focus the first visible row.
- Click to switch files. Double-click to open a new tab. If the file is already open, either action activates its existing tab. Use Cmd+W or Ctrl+W in the list to close the current document. Saving plain text preserves UTF-8 BOM and line endings. External apps control their own windows.
- Click a filename in the header to locate it, or a path segment to jump to its folder. Expanded folders stay visible while scrolling.
- Choose Auto, plain text or a persistent language in the text editor. Use `vrp`, `cisco` or `network` in Markdown fences. In Network highlighting, search for keywords and toggle them individually or by group. The word ip is independent of IP addresses. Bri and Bridge-Aggregation share the standard orange interface color.
- Focus the list and press Cmd+Backspace or Ctrl+Delete. Use arrow keys and Enter to confirm, or Esc to cancel. Files go to system trash. Cmd/Ctrl+Z can restore small files from memory within this session, leaving the original in system trash. Restore folders or batches over 16 MiB from system trash. History is limited to 30 groups and 16 MiB of file contents.

## Organize a vault

| Action | How |
| --- | --- |
| Choose an icon | Right-click a top-level folder to select an SVG or restore suggestions based on its English or Chinese name. Switch to colored notebooks in settings. |
| Customize file types | Right-click a file to change its extension-wide icon, use the associated application icon or restore the suggested icon. Optionally mirror icons in tabs. |
| Reorder | Drag top-level folders or drop between sibling rows when the insertion line appears. This changes the displayed order. |
| Move | Drop on a highlighted folder, including a folder in the left pane. This changes the actual file path. |
| Copy, cut and paste | Use the context menu or Cmd/Ctrl + C, X and V inside the manager. Press Esc to cancel a cut. Copies get a numbered suffix on conflict. Moves stop on conflict. |
| Search | Search the selected folder and its descendants by name or path. Sort by name, type, dates, size or custom order. |
| Edit text | Configure plain text extensions in advanced settings. The editor supports line numbers, wrapping, autosave and VRP highlighting. |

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

### Migrating from a preview build

If your folder is named `77-file-manager`, close Obsidian and rename it to `zhuzhu` before replacing the three files. Keep your `data.json` and enable the new ID. Do not enable both copies.
