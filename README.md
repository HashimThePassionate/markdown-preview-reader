<div align="center">

# Markdown Preview Reader

**Turn VS Code's built-in Markdown Preview into a calm, interactive study and reading workspace.**

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-v0.2.0-007ACC?style=for-the-badge&logo=visual-studio-code&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=muhammad-hashim.markdown-preview-reader)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Privacy: Local Only](https://img.shields.io/badge/Telemetry-Zero%20%7C%20100%25%20Local-2ea44f?style=for-the-badge)](#privacy--notes)

<br />

<img src="https://raw.githubusercontent.com/HashimThePassionate/markdown-preview-reader/main/images/demo.gif" alt="Markdown Preview Reader Demo" width="100%" />

*Click lists to track progress, select text to highlight, switch themes & fonts live — everything persists locally.*

</div>

---

## Quick Start

1. **Install** the extension from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=muhammad-hashim.markdown-preview-reader) (search `muhammad-hashim.markdown-preview-reader`).
2. **Open** any `.md` file and launch **Markdown: Open Preview** (`Ctrl+K V` or `Ctrl+Shift+V`).
3. **Explore** right away — press `Alt+K` for the Quick Command Palette, `Alt+C` for themes, or `Alt+F` for fonts.

---

## Key Features

### Study & Reading
* **Persistent Highlighter + Undo/Redo** — Select any text to save theme-matched highlights in `localStorage`. Supports merging, `Alt+Click` removal, 2-click clear all, and 120-step Undo/Redo (`Alt+Z` / `Alt+Y`).
* **Cumulative List Stepper** — Click any bullet or numbered item to track reading progress cumulatively. Click the active item again to clear.
* **Quiz / Flashcard Mode (`Alt+Q`)** — Auto-blurs answers (`blockquote`, `dd`, `A:` / `Answer:`, and `**Term:** definition`). Click to reveal individually, or use the floating stats pill to Reveal/Hide All.
* **Presentation / Slide Mode (`Alt+P`)** — Turn any note into a full-screen slide deck (splits on `---` or `h2`) with progress bar and keyboard navigation.
* **Bookmarks & Multi-Pin (`Alt+B` / `Alt+Shift+B`)** — Auto-saves scroll position with a resume prompt, plus named heading pins stored in the Outline drawer.

### Navigation & Structure
* **Interactive Directory Trees** — Converts ```` ```tree ```` / ```` ```dirtree ```` (and box-drawing blocks) into expandable folder trees with search, item counts, Tree/Code toggle, inline comments, and copy-path buttons.
* **Quick Command Palette (`Alt+K` / `Alt+/`)** — Search and trigger any action inside the preview without memorizing shortcuts.
* **Outline Drawer (`Alt+T`)** — Slide-out table of contents (`h1`–`h3`) with live search, scroll-spy, copyable `#` anchors, plus dedicated **Highlights** and **Pins** tabs.
* **Collapsible Headings** — Accordion toggle (`▾`) on every `h2` and `h3` section, saved per document.
* **Top Reading Progress Bar & Collapsible HUD** — Scroll progress with reading time (~200 wpm), quick-action toolbar, step/highlight counters, and edge collapse.

### Visuals & Code
* **20 Themes (`Alt+D` / `Alt+C`)** — Instant White/Night toggle plus 8 light and 12 dark palettes with Zero-FOUC boot.
* **10 Document Fonts (`Alt+F`)** — Switch reading fonts live from the `Aa` popover while keeping code safely monospace.
* **GitHub Callouts** — Clean themed cards for `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, and `> [!CAUTION]`.
* **Inverted Code Blocks** — High-contrast cards with line numbers, Copy/Wrap buttons, HCL/Terraform syntax fallback, and double-click copy on inline `` `code` ``.
* **Image Lightbox** — Click any image to zoom (`50%`–`500%`), pan, and fit to screen (`0`).
* **Clean Print & Exports** — Print-ready PDF export, Markdown highlight export, and a hairline nib cursor.

---

<details>
<summary><b>🎨 View all 20 Themes & 10 Fonts</b></summary>

<br />

* **Light Themes (8):** `White`, `Sepia`, `Solarized Light`, `Nord Frost`, `Gruvbox Light`, `Rosé Pine Dawn`, `Everforest Light`, `Paper Blueprint`
* **Dark Themes (12):** `Night`, `Dracula`, `Solarized Dark`, `Monokai`, `One Dark Pro`, `Tokyo Night`, `Catppuccin Mocha`, `Gruvbox Dark`, `Nord Dark`, `Cyberpunk OLED`, `Matrix Terminal`, `Crimson Obsidian`
* **Document Fonts (10):** `System`, `Inter`, `Plus Jakarta Sans`, `DM Sans`, `Source Sans 3`, `Merriweather`, `Lora`, `Nunito`, `JetBrains Mono`, `Poppins`

</details>

<details>
<summary><b>⌨️ View all Keyboard Shortcuts</b></summary>

<br />

| Shortcut | Action |
| :--- | :--- |
| `Alt+K` / `Alt+/` | Open Quick Command Palette |
| `Alt+F` | Toggle Font Picker (`Aa`) |
| `Alt+T` | Toggle Outline / Highlights / Pins drawer |
| `Alt+D` | Toggle White / Night theme |
| `Alt+C` | Open 20-Theme Color Palette menu |
| `Alt+Shift+C` | Cycle color themes |
| `Alt+Q` | Toggle Quiz / Flashcard Mode |
| `Alt+B` | Jump to or save bookmark position |
| `Alt+Shift+B` | Drop a Bookmark Pin at current heading |
| `Alt+P` | Toggle Presentation / Slide Mode |
| `←` / `→` / `Space` | Previous / next slide (in Slide Mode) |
| `Alt+↑` / `Alt+↓` | Jump to previous / next heading |
| `Alt+H` | Toggle Auto-Highlight ON / OFF |
| `Alt+Z` / `Ctrl+Z` | Undo last highlight step |
| `Alt+Y` / `Alt+Shift+Z` / `Ctrl+Y` | Redo highlight step |
| `Alt+Shift+H` | Clear all highlights (undoable) |
| `Alt+Click` | Remove single highlight (undoable) |
| `Ctrl+Alt+D` (`Cmd+Alt+D`) | Command Palette: Toggle Theme |
| `Ctrl+Alt+E` (`Cmd+Alt+E`) | Command Palette: Export Highlights (`.md`) |
| `Ctrl+Alt+R` (`Cmd+Alt+R`) | Command Palette: Reset Stepper |
| `Ctrl+Alt+P` (`Cmd+Alt+P`) | Command Palette: Print / Export Clean PDF |
| `+` / `-` / `0` | Zoom in / out / reset (in Image Lightbox) |
| `Esc` | Close active modal, drawer, menu, or reset stepper |

</details>

<details>
<summary><b>⚙️ VS Code Settings</b></summary>

<br />

Customize defaults in your VS Code `settings.json` or Settings UI:

* `mdPreviewPlus.autoHighlight` — Enable or disable auto-highlighting on text selection
* `mdPreviewPlus.showHud` — Show or hide the top-right floating HUD
* `mdPreviewPlus.showProgressBar` — Show or hide the top reading progress bar
* `mdPreviewPlus.codeBlockLineNumbers` — Toggle line numbers in code blocks
* `mdPreviewPlus.fontFamily` — Set the default reading font family

</details>

---

## Privacy & Notes

* **Zero external requests:** Everything runs locally inside VS Code's Markdown Preview with no telemetry.
* **Local storage scope:** Highlights, Undo/Redo history, bookmarks, pins, collapsed headings, theme, and font preferences are stored in `localStorage`. Document-scoped keys hash the preview path, title, and first heading (`h1`/`h2`), so renaming those may create a fresh storage entry.
* **Code blocks & inline code:** Double-clicking inline `` `code` `` copies it cleanly without triggering the stepper or highlighter.

---

<div align="center">

Found a bug or have a feature idea? [Open an issue on GitHub](https://github.com/HashimThePassionate/markdown-preview-reader/issues).

Licensed under the [MIT License](./LICENSE)

</div>