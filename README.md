# Markdown Preview Reader

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-v0.1.12-007ACC)](https://marketplace.visualstudio.com/items?itemName=muhammad-hashim.markdown-preview-reader)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Turn VS Code's built-in Markdown Preview into an interactive study and reading workspace—complete with **Markdown Preview Reader**, **theme-matched persistent text highlights with step-by-step Undo / Redo**, **Quiz / Flashcard Mode with floating stats pill**, **Bookmark Resume & Multi-Pin Drawer**, **collapsible `h2`/`h3` sections**, **Quick Command Palette (`Alt+K`)**, **GitHub Callouts (`[!NOTE]`, `[!TIP]`, `[!WARNING]`, etc.)**, **Presentation / Slide Mode (`Alt+P`)**, **10 switchable document fonts (incl. Poppins)**, **a 20-theme color palette switcher**, **a top reading progress bar**, **a collapsible top-right floating HUD**, **a searchable Outline drawer**, **inverted dark/light code blocks with line numbers and HCL/Terraform syntax highlighting**, **a hairline nib cursor**, **a zoomable image lightbox**, **VS Code Settings sync**, **clean PDF printing**, **and Command Palette actions**.

Everything runs locally inside VS Code's Markdown Preview with **zero external network requests**.

![Markdown Preview Reader](https://raw.githubusercontent.com/HashimThePassionate/markdown-preview-reader/main/images/demo.gif)

*Click any list item to step cumulatively; progress, theme mode, color palette, font family, highlights, Undo/Redo history, bookmarks, pins, and collapsed headings persist locally.*

## Quick Start

1. Open any `.md` file in VS Code.
2. Launch **Markdown: Open Preview** (`Ctrl+K V` or `Ctrl+Shift+V`).
3. Click any bullet or numbered item to step through it cumulatively, select text to save a persistent theme-matched highlight, use **Undo / Redo** (`Alt+Z` / `Alt+Y`) to step through your highlights, press `Alt+Q` for **Quiz Mode**, press `Alt+K` (or `Alt+/`) for the **Quick Command Palette**, or press `Alt+F` (or click **`Aa`** in the HUD) to switch document fonts live.

## Features

- **Cumulative List Stepper (`ul` and `ol`)**: Click any list item to mark progress cumulatively through that item. Click the currently active item again to clear that list. Progress is saved in `localStorage` per document so you can pick up where you left off.
- **Theme-Matched Persistent Text Highlighter with Undo / Redo**: Select any text to automatically highlight and persist it in `localStorage`—styled with a soft blue tint in White Theme, high-contrast slate/silver pills in Night Theme, and matching tokens across all 18 custom palettes.
  - Overlapping or touching selections merge cleanly into a single highlight.
  - **Step-by-step Undo (`↩`) & Redo (`↪`)**: Step backward and forward through every highlight addition, merge, single removal, or clear-all action via the HUD arrows or `Alt+Z` / `Alt+Y` (`Ctrl+Z` / `Ctrl+Y` outside text inputs). History is deduplicated and persisted per document (up to 120 steps) so it survives reloads, and pre-existing highlights are automatically seeded into the Undo stack.
  - Toggle auto-highlighting ON/OFF with the HUD highlighter button or `Alt+H`.
  - Hold `Alt` to preview removal (red dashed outline) and `Alt+Click` to remove a single highlight (undoable).
  - Clear all highlights via the 2-click Eraser button in the HUD (3-second confirmation window) or `Alt+Shift+H` (undoable—`Alt+Z` restores all of them).
- **Quiz / Flashcard Mode (`Alt+Q`)**: Blur answers automatically (`blockquotes`, `dd`, `A:` / `Answer:` lines, and `**Term:** definition` bullets) and click any blurred item to reveal or hide it individually.
  - Includes a floating bottom pill displaying live **`X/Y revealed`** stats plus **Reveal All**, **Hide All**, and **Exit (`×`)** controls.
- **Bookmark Resume & Multi-Pin Drawer (`Alt+B` / `Alt+Shift+B`)**:
  - Automatically saves your scroll position per document and prompts a **Resume where you left off?** toast when reopening long notes.
  - Press `Alt+B` to jump to (or save) your last scroll position.
  - Press `Alt+Shift+B` (or click the HUD Pin button / `Shift+Click` the bookmark button) to drop a named **Bookmark Pin** at the current heading. Duplicate pins on the same heading or scroll position are prevented automatically.
  - View, jump to, or delete saved pins from the **`Pins`** tab inside the Outline drawer.
- **Collapsible Headings (`h2` / `h3` Accordion)**: Every `h2` and `h3` heading includes a subtle chevron (`▾`) to collapse or expand its section—persisted per document in `localStorage`.
- **Quick Command Palette (`Alt+K` / `Alt+/`)**: Keyboard-first modal inside the preview to search and run any action (themes, fonts, focus mode, search, outline, quiz mode, bookmarks, pins, slides, highlights, export, print, reset stepper) without memorizing every shortcut.
- **GitHub Callouts / Admonitions**: Automatically styles `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, and `> [!CAUTION]` blockquotes into clean colored cards with SVG icons that adapt across light and dark themes.
- **Presentation / Slide Mode (`Alt+P`)**: Converts your Markdown note into a full-screen slide deck (splitting on `---` horizontal rules, or `h2` headings when no `---` is present) with progress bar, slide counter, and `←` / `→` / `Space` navigation (`Esc` to exit).
- **10 Switchable Document Fonts (`Aa` / `Alt+F`)**: Switch reading typography live from the slide-down Font Picker popover (`#md-font-menu`) below the top HUD without reloading VS Code:
  - `System`, `Inter`, `Plus Jakarta Sans`, `DM Sans`, `Source Sans 3`, `Merriweather`, `Lora`, `Nunito`, `JetBrains Mono`, and `Poppins`.
  - Applies cleanly across body text, headings, lists, blockquotes, tables, Outline drawer, toasts, and lightbox captions while keeping inline code and code blocks safely monospace via `--md-code-font` (switching to `JetBrains Mono` aligns both).
  - Also configurable via `mdPreviewPlus.fontFamily` in VS Code settings.
- **Top Reading Progress Bar**: Fixed gradient progress bar at the top of the preview showing scroll progress and estimated reading time (~200 words/min). Click anywhere on the bar to jump to that position, or double-click to scroll back to the top.
- **Floating Collapsible HUD (Top-Right)**: Compact top-right toolbar (collapsing to the top-right edge) displaying:
  - Current scroll percentage and estimated reading time (`0% • 1m`).
  - Active step counter and saved highlight counter.
  - Controls for **`Aa` Font Switcher (`Alt+F`)**, Auto-Highlight toggle, **Undo (`↩`) / Redo (`↪`)**, Clean All Highlights (2-click confirm, undoable), White/Night theme toggle (`Alt+D`), Color Theme Palette (`Alt+C`, opening below the HUD), Quiz Mode (`Alt+Q`), Bookmark & Pin (`Alt+B` / `Alt+Shift+B`), Presentation Mode (`Alt+P`), Quick Command Palette (`Alt+K`), Outline drawer, Previous/Next heading jump, Reset Active Steps, Scroll to Top, and collapse-to-side toggle (persisted across sessions).
- **Manual White / Night & 20-Theme Color Switcher (`Alt+D` / `Alt+C`)**: Instant toggle between White and Night themes (`Alt+D`), quick theme cycle (`Alt+Shift+C`), plus 20 curated light and dark palettes with Zero-FOUC boot via `Alt+C`, saved in `localStorage` and restored before initial load to avoid flashing:
  - **Light (8):** `White`, `Sepia`, `Solarized Light`, `Nord Frost`, `Gruvbox Light`, `Rosé Pine Dawn`, `Everforest Light`, and `Paper Blueprint`.
  - **Dark (12):** `Night`, `Dracula`, `Solarized Dark`, `Monokai`, `One Dark Pro`, `Tokyo Night`, `Catppuccin Mocha`, `Gruvbox Dark`, `Nord Dark`, `Cyberpunk OLED`, `Matrix Terminal`, and `Crimson Obsidian`.
- **Slide-Out Outline (Table of Contents) Drawer**: Auto-generated heading outline (`h1`–`h3`) with a live filter search box (auto-reset on reopen), scroll-spy active section highlighting with a left accent indicator, hoverable `#` anchor links that copy the section hash and scroll smoothly, plus dedicated **`Highlights`** and **`Pins`** tabs.
- **Inverted Dark/Light Code Blocks with Line Numbers**:
  - Dark code card with a cyan-teal vertical left accent stripe in White Theme; inverted light code card with a royal blue accent stripe in Night Theme.
  - Header bar with an amber status dot, normalized lowercase language label (`tf`, `sh`, `ps1`, `yml`, etc.), and minimalist outline SVG buttons for **Copy** and **Wrap**.
  - Dynamic line-number gutter widths (`1`–`4` digits) and duplicate native VS Code copy button suppression.
  - Built-in client-side **HCL / Terraform syntax highlighting** fallback when a block is not already highlighted, while preserving inline Shiki/TextMate token colors for other languages.
  - Double-click any inline `` `code` `` pill to copy it cleanly without triggering the list stepper or auto-highlighter.
- **Theme-Matched Hairline Nib Cursor**: Custom `32x32` hairline nib cursor (blue in White Theme, slate/white in Night Theme) with an active accent ring on tracked lists, saved highlights, and the current section heading.
- **Image Lightbox with Zoom & Pan**: Click any image in the preview to open it in a modal dialog. Zoom between `50%` and `500%` using the toolbar buttons, mouse wheel (or `Ctrl`+wheel), double-click, or `+` / `-` keys. Drag to pan when zoomed in, press `0` to fit to screen, and press `Esc` or click the backdrop to close.
- **VS Code Settings Sync, Clean PDF Printing & Command Palette Actions**:
  - Syncs `mdPreviewPlus.autoHighlight`, `mdPreviewPlus.showHud`, `mdPreviewPlus.showProgressBar`, `mdPreviewPlus.codeBlockLineNumbers`, and `mdPreviewPlus.fontFamily` from VS Code settings.
  - Includes Command Palette actions (`Toggle Theme`, `Cycle Theme`, `Export Highlights`, `Reset Stepper`, `Print / Export Clean PDF`, and `Open Extension Settings`) with preview-focused keybindings (`Ctrl+Alt+D`, `Ctrl+Alt+E`, `Ctrl+Alt+R`, `Ctrl+Alt+P` / `Cmd+Alt+*` on macOS).
- **Clean Readability Styling**: Vertical dot connectors for unordered lists, numbered circular timeline markers for ordered lists, styled note/tip blockquotes (consecutive blockquotes or `.tip`), responsive table styling using CSS `:has()`, and narrow-screen layout adjustments below `560px`.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+K` or `Alt+/` | Open the Quick Command Palette |
| `Alt+F` | Toggle the Font Family picker (`Aa`) |
| `Alt+T` | Toggle the Outline / Highlights / Pins drawer |
| `Alt+D` | Toggle White / Night preview theme |
| `Alt+C` | Toggle the 20-theme Color Palette menu |
| `Alt+Shift+C` | Cycle color themes |
| `Alt+Q` | Toggle Quiz / Flashcard Mode |
| `Alt+B` | Jump to or save last bookmark scroll position |
| `Alt+Shift+B` | Drop a Bookmark Pin at the current heading |
| `Alt+P` | Open / exit Presentation (Slide) Mode |
| `←` / `→` / `Space` (Slides open) | Navigate previous / next slide |
| `Alt+ArrowDown` | Jump to the next heading section |
| `Alt+ArrowUp` | Jump to the previous heading section |
| `Alt+H` | Toggle Auto-Highlight mode ON / OFF |
| `Alt+Z` or `Ctrl+Z` | Undo last highlight step (ignored in text inputs) |
| `Alt+Y`, `Alt+Shift+Z`, `Ctrl+Y`, or `Ctrl+Shift+Z` | Redo highlight step (ignored in text inputs) |
| `Alt+Shift+H` | Clear all saved highlights in the current document (undoable via `Alt+Z`) |
| `Alt+Click` (on highlight) | Remove that single highlight (undoable via `Alt+Z`) |
| `Ctrl+Alt+D` / `Cmd+Alt+D` | Command Palette: Toggle Theme (Light / Dark) |
| `Ctrl+Alt+E` / `Cmd+Alt+E` | Command Palette: Export Highlights (Markdown) |
| `Ctrl+Alt+R` / `Cmd+Alt+R` | Command Palette: Reset Stepper |
| `Ctrl+Alt+P` / `Cmd+Alt+P` | Command Palette: Print / Export Clean PDF |
| `Esc` | Close Slide Mode / Command Palette / lightbox / pickers / Outline drawer / cancel clear confirmation / reset active list steps (highlights stay safe) |
| `+` / `-` (Lightbox open) | Zoom image in / out |
| `0` (Lightbox open) | Reset image zoom and pan to fit screen |

## Installation

### From the VS Code Marketplace
1. Open VS Code and click the **Extensions** icon (`Ctrl+Shift+X` / `Cmd+Shift+X`).
2. Search for **Markdown Preview Enhanced: Reader & Highlighter** (or `muhammad-hashim.markdown-preview-reader`).
3. Click **Install**.
4. Open any `.md` file and launch **Markdown: Open Preview** (`Ctrl+K V` or `Ctrl+Shift+V`).

## Notes & Known Limitations

* **Preview Theme & Code Blocks**: `style.css` and `themes-only.css` pair with `preview.js` and `theme-switcher.js` to apply contrast surfaces, 20 color palettes, Zero-FOUC boot, and built-in line numbers on fenced code blocks so code stays legible across modes.
* **Local Persistence Scope**: Step progress, highlights, Undo/Redo history (`md-highlights-history-v1:<hash>`), bookmark scroll positions (`md-bookmark-scroll-v1:<hash>`), bookmark pins (`md-bookmark-pins-v1:<hash>`), collapsed headings (`md-collapsed-headings-v1:<hash>`), HUD collapse state, auto-highlight toggle, selected font family, color palette, and theme preference are stored in the Markdown Preview webview's `localStorage`. Document-scoped keys use a hash of the preview path, document title, and first heading (`h1`/`h2`), so renaming the document title or first heading can create a separate storage key.
* **No Built-In Telemetry**: This extension makes zero external requests and never leaves your local VS Code environment.
* **Inline Code vs. Highlighter**: Double-clicking inline `` `code` `` copies it cleanly without unintentionally highlighting it.

## Feedback & Issues

Found a bug or want to request a feature (such as customizable highlight colors)? [Open an issue on GitHub](https://github.com/HashimThePassionate/markdown-preview-reader/issues).

## License

Licensed under the [MIT License](./LICENSE).