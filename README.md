# Reset Checkboxes

Reset all checkboxes in the current note, or only in the selected text, with one command. Works on desktop and mobile (iOS and Android).

Handy for recurring checklists such as packing lists, weekly routines, or shopping lists that you want to reuse.

## Features

- **Reset all checkboxes** in the current note with one command.
- **Reset only a selection**: select some lines first, and only the checkboxes in those lines are reset.
- **Reset only the current section**: with the cursor anywhere under a heading (`#` to `######`), only the checkboxes of that section are reset. A section runs until the next heading of the same or a higher level, so its subsections are included.
- **Confirmation dialog** that shows how many checkboxes will be reset, so nothing changes by accident.
- **Single undo step**: one `Ctrl/Cmd+Z` restores everything. Cursor and scroll position are kept.
- **Works on all platforms**: no desktop-only APIs are used.
- **Cleans up task dates**: completion and cancellation dates added by the Tasks plugin (`✅ 2026-12-18`, `❌ 2026-12-18`) or in Dataview format (`[completion:: 2026-12-18]`, `[cancelled:: 2026-12-18]`) are removed. Other dates, such as due dates (`📅`), are kept.

## What counts as a checkbox

Any list item with a status character other than a space, for example `[x]`, `[X]`, `[/]`, `[-]` or `[>]`:

- bullet lists (`-`, `*`, `+`)
- numbered lists (`1.` and `1)`)
- indented and nested items
- items inside blockquotes and callouts (`> - [x]`)

Checkboxes in code blocks and in the frontmatter are left untouched.

## Usage

Open a note and run one of these commands from the command palette (`Ctrl/Cmd+P`):

| Command | Description |
| --- | --- |
| **Reset all checkboxes in current note** | Resets every checked checkbox in the note. If text is selected, only the selection is affected. |
| **Reset checkboxes in selection** | Only available while text is selected. |
| **Reset checkboxes in current section** | Resets the section (heading including its subsections) the cursor is in. Only available in editing mode. |

There is also a ribbon icon (on mobile, in the menu at the bottom right).

### Tips

- **Hotkey (desktop):** Settings → Hotkeys → search for "Reset Checkboxes".
- **Mobile toolbar:** Settings → Toolbar → add the command, and it appears as a button above the keyboard.

## Installation

### From the community plugin directory

1. Open Settings → Community plugins and turn off Restricted mode.
2. Select Browse, search for "Reset Checkboxes", and install it.
3. Enable the plugin.

### Manual installation

1. Download `main.js` and `manifest.json` from the latest release.
2. Create the folder `<your vault>/.obsidian/plugins/reset-checkboxes/` and copy both files into it.
3. Reload Obsidian and enable the plugin under Settings → Community plugins.

## Development

```bash
npm install
npm run build   # bundles src/main.js into main.js
```

## Privacy

The plugin works entirely offline. It does not collect data, make network requests, or modify any file other than the note you run the command on.

## License

[MIT](LICENSE)
