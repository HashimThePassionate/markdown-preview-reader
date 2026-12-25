# Markdown Preview Reader

[![VS Code Marketplace](https://img.shields.io/badge/VS%20Code%20Marketplace-v0.1.0-007ACC)](https://marketplace.visualstudio.com/items?itemName=muhammad-hashim.markdown-preview-reader)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Turn VS Code's built-in Markdown Preview into an interactive study and reading workspace—complete with **cumulative list stepping**, **persistent yellow text highlights**, a **top reading progress bar**, a **collapsible floating HUD**, a **searchable Outline drawer**, **inverted dark/light code blocks with line numbers**, a **hairline nib cursor**, and a **zoomable image lightbox**.

Everything runs locally inside VS Code's Markdown Preview with **zero external network requests**.

![Markdown Preview Plus](https://raw.githubusercontent.com/HashimThePassionate/markdown-preview-reader/main/images/demo.gif)

*Click any list item to step cumulatively; progress and highlights persist locally.*

## Quick Start

1. Open any `.md` file in VS Code.
2. Launch **Markdown: Open Preview** (`Ctrl+K V` or `Ctrl+Shift+V`).
3. Click any bullet/numbered item to step through it cumulatively, or select text to highlight it in yellow.

## Features

- **Cumulative List Stepper (`ul` and `ol`)**: Click any list item to mark progress cumulatively through that item. Click the currently active item again to clear that list. Progress is saved in `localStorage` per document so you can pick up where you left off.
- **Persistent Yellow Text Highlighter**: Select any text to automatically highlight it in yellow and persist it in `localStorage`.
  - Toggle auto-highlighting ON/OFF with the HUD highlighter button or `Alt+H`.
  - Remove a single highlight with `Alt+Click` on the highlight.
  - Clear all highlights via the 2-click Eraser button in the HUD or `Alt+Shift+H`.
- **Top Reading Progress Bar**: Fixed gradient progress bar at the top of the preview showing scroll progress and estimated reading time (~200 words/min). Click anywhere on the bar to jump to that position, or double-click to scroll back to the top.
- **Floating Collapsible HUD**: Compact bottom-right toolbar displaying:
  - Current scroll percentage and estimated reading time (`0% • 1m`).
  - Active step counter and saved highlight counter.
  - Controls for Auto-Highlight toggle, Clean All Highlights (2-click confirm), White/Night theme toggle (`Alt+D`), Outline drawer, Previous/Next heading jump, Reset Active Steps, Scroll to Top, and collapse-to-side toggle.
- **Slide-Out Outline (Table of Contents) Drawer**: Auto-generated heading outline with a live filter search box, scroll-spy active section highlighting, and hoverable anchor links on headings.
- **Inverted Dark/Light Code Blocks with Line Numbers**:
  - Automatic inverted contrast styling for code blocks with built-in line numbers.
  - Automatic language badge detection.
  - `Wrap` / `Unwrap` line toggle and one-click `Copy` button with toast feedback.
  - Double-click any inline `` `code` `` pill to copy it cleanly without triggering the list stepper.
- **Hairline Nib Cursor**: Subtle precision cursor styling for clean reading and text highlighting inside the preview.
- **Image Lightbox with Zoom & Pan**: Click any image in the preview to open it in a modal dialog. Zoom between `50%` and `500%` using the toolbar buttons, mouse wheel (or `Ctrl`+wheel), double-click, or `+` / `-` keys. Drag to pan when zoomed in, press `0` to fit to screen, and press `Esc` or click the backdrop to close.
- **Clean Readability Styling**: Vertical dot connectors for unordered lists, numbered circular timeline markers for ordered lists, styled note/tip blockquotes (consecutive blockquotes or `.tip`), responsive table styling using CSS `:has()`, `@media (prefers-reduced-motion: reduce)` support, and print styles.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+T` | Toggle the Outline (Table of Contents) drawer |
| `Alt+D` | Toggle White / Night preview theme |
| `Alt+ArrowDown` | Jump to the next heading section |
| `Alt+ArrowUp` | Jump to the previous heading section |
| `Alt+H` | Toggle Auto-Highlight mode ON / OFF |
| `Alt+Shift+H` | Clear all saved yellow highlights in the current document |
| `Alt+Click` (on highlight) | Remove that single highlight |
| `Esc` | Close lightbox / close Outline drawer / cancel clear confirmation / reset active list steps (highlights stay safe) |
| `+` / `-` (Lightbox open) | Zoom image in / out |
| `0` (Lightbox open) | Reset image zoom and pan to fit screen |

## Installation

### From the VS Code Marketplace
1. Open VS Code and click the **Extensions** icon (`Ctrl+Shift+X` / `Cmd+Shift+X`).
2. Search for **Markdown Preview Plus**.
3. Click **Install**.
4. Open any `.md` file and launch **Markdown: Open Preview** (`Ctrl+K V` or `Ctrl+Shift+V`).

## Notes & Known Limitations

* **Preview Theme & Code Blocks**: `style.css` applies the preview reading surface with inverted dark/light code blocks and line numbers so code stays legible against the active view.
* **Local Persistence Scope**: Step progress and yellow highlights are stored in the Markdown Preview webview's `localStorage`, keyed by a hash of the preview path, document title, and first heading (`h1`/`h2`). Changing the document title or first heading can create a separate storage key.
* **No Built-In Telemetry**: This extension makes zero external requests and never leaves your local VS Code environment.
* **Inline Code vs. Highlighter**: Double-clicking inline ``code`` copies it cleanly without unintentionally highlighting it.

## Feedback & Issues

Found a bug or want to request a feature (such as customizable highlight colors)? [Open an issue on GitHub](https://github.com/HashimThePassionate/markdown-preview-reader/issues).

## License

Licensed under the [MIT License](./LICENSE).
