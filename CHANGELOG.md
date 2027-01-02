# Changelog

All notable changes to **Markdown Preview Reader** are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.2.0] — 2027-01-02

### Added
* **Interactive Directory Tree** — Automatically converts ```` ```tree ````, ```` ```dirtree ````, ```` ```directory ````, ```` ```text ````, and plain box-drawing blocks (`├──`, `└──`, `|--`, `+--`, `\--`) into collapsible folder trees.
  * Click any folder (or press `Enter` / `Space`) to expand/collapse with item count badges.
  * **Tree | Code** toggle to switch back to the raw code block (with line numbers, copy, and wrap).
  * Parses inline `#` / `//` comments and adds hover **Copy path** buttons on every file and folder.
  * Built-in toolbar with live **Search/Filter** (auto-expands matching branches), **Expand / Collapse All**, and **Copy raw tree**.
  * Isolated click/keyboard events so tree actions never trigger the highlighter or list stepper.

### Changed
* Bumped version to **`0.2.0`** and updated `README.md` with the new badge and feature docs.
* Added Marketplace keywords: `directory tree`, `folder tree`, and `file tree`.

### Fixed
* Scoped `white-space: normal` to tree containers so Code mode properly preserves `white-space: pre`.
* Fixed missing leading dot on `./styles/directory-tree.css` in `package.json`.

---

## [0.1.12] — 2027-01-01

### Fixed
* **Slide Mode Theme Sync & Layout** — Synced overlay colors directly with all 20 Light/Dark themes, hid floating HUD/progress bar/Quiz pill during presentations, and enabled smooth vertical scrolling on long slides.
* **Orphan Highlight Deletion** — Highlights missing from the DOM can now be permanently deleted from storage, immediately syncing the HUD and Highlights tab counts.
* **Font Picker Scrollability** — Made `#md-font-menu` vertically scrollable so the font list always keeps a readable height below Reading Controls.

---

## [0.1.11] — 2027-01-01

### Added
* **Quiz / Flashcard Mode Stats Pill** — Floating bottom pill showing live `X/Y revealed` progress with **Reveal All**, **Hide All**, and **Exit** buttons.
* **Multi-Pin Bookmarks (`Pins` Tab)** — View, jump to, and delete named heading pins from the Outline drawer using `Alt+Shift+B` or the HUD Pin button. Auto-expands collapsed parent sections on jump.
* **Collapsible Headings (`h2` / `h3`)** — Accordion chevrons (`▾`) persisted per document in `localStorage`.
* **Quick Command Palette (`Alt+K` / `Alt+/`)** — Searchable keyboard-first modal for all extension actions.
* **GitHub Callouts / Admonitions** — Auto-styles `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, and `CAUTION` blockquotes with SVG icons.
* **Presentation / Slide Mode (`Alt+P`)** — Full-screen slide deck splitting on `---` or `h2` with keyboard navigation (`←` / `→` / `Space` / `Esc`).

### Fixed
* **Duplicate Bookmark Pins** — Prevented duplicate pins on the same heading or nearby scroll position (`±30px`), auto-cleaning duplicates and bumping existing pins to the top.

---

<details>
<summary><b>Earlier Releases (v0.1.0 – v0.1.10)</b></summary>

<br />

### [0.1.10] — 2027-01-01
* **Changed:** Unified `h2` heading borders across **Solarized Light** and **Everforest Light** to match **Nord Frost**.
* **Changed:** Aligned **Matrix Terminal** headings and table headers to use the active document font while keeping its phosphor glow.
* **Fixed:** Removed unexpected left-border shift on `h2` hover/active states in Solarized Light and Everforest Light.

### [0.1.9] — 2026-12-31
* **Added:** Expanded theme switcher from 14 to **20 themes** (**8 Light** + **12 Dark**), adding `paper-blueprint`, `gruvbox-dark`, `nord-dark`, `cyberpunk-oled`, `matrix-terminal`, and `crimson-obsidian`.
* **Changed:** Refactored `themes-only.css` and `theme-switcher.js` with Zero-FOUC boot and updated `package.json` entry point to `./scripts/extension.js`.
* **Fixed:** Resolved `@vscode/vsce package` missing `extension.js` path error.

### [0.1.8] — 2026-12-30
* **Changed:** Bumped version to `0.1.8` and refreshed the Marketplace description with updated features.

### [0.1.7] — 2026-12-30
* **Changed:** Polished **Monokai Classic** Outline drawer and HUD accents—keeping unselected headings crisp white and highlighting active/hovered items in lime green (`#a6e22e`).

### [0.1.6] — 2026-12-30
* **Changed:** Enabled dynamic lime (`#a6e22e`) hover/active transitions on **Monokai Classic** headings and added `--heading-active-color` fallback across custom themes.
* **Changed:** Refined Monokai text selection, paragraph highlight, and code-block pink highlight contrast.

### [0.1.5] — 2026-12-29
* **Changed:** Aligned **Monokai Classic** highlights with translucent theme-accent tokens (`--pulse-rgb`) instead of opaque yellow.
* **Fixed:** Improved high-contrast `Alt+Hover` removal preview styling in Monokai.

### [0.1.4] — 2026-12-29
* **Added:** **Highlight Undo / Redo Engine** (`highlight-history.js` / `highlight-history.css`) with HUD `↩` / `↪` buttons, `Alt+Z` / `Alt+Y` shortcuts, 120-step persisted history, automatic seeding for older highlights, and flash feedback on restore.
* **Changed:** Widened expanded HUD body (`920px`) to cleanly fit Undo/Redo controls.

### [0.1.3] — 2026-12-28
* **Added:** **14-Theme Color Palette Switcher** (`7` Light + `7` Dark) with Palette HUD button, `Alt+C` picker, `Alt+Shift+C` theme cycling, and `localStorage` persistence.

### [0.1.2] — 2026-12-28
* **Added:** **10 Switchable Document Fonts** (`Aa` button / `Alt+F`), live-preview Font Picker popover, `mdPreviewPlus.fontFamily` setting, and typography discovery keywords.
* **Changed:** Applied selected fonts across body, headings, Outline drawer, toasts, and lightbox while keeping code safely monospace.

### [0.1.1] — 2026-12-27
* **Added:** `.md-code-body` wrapper, dynamic line-number gutters (`1`–`4` digits), dark-mode scrollbar styling, and Zero-FOUC Night Theme bootstrap.
* **Changed:** Redesigned inverted dark/light code blocks with amber status dot, accent stripe, and SVG Copy/Wrap icons; switched to theme-matched highlights and refined nib cursor accents.
* **Fixed:** Tightened HCL property regex (`=(?![=>])`), suppressed duplicate native VS Code copy buttons, and skipped auto-highlighting on double-clicked inline code.

### [0.1.0] — 2026-12-25
* **Added:** Initial public release featuring cumulative list stepping, persistent yellow highlighter, top reading progress bar, collapsible HUD, White/Night theme toggle (`Alt+D`), searchable Outline drawer (`Alt+T`), inverted code blocks with line numbers, inline code double-click copy, zoomable image lightbox, readability styles, `mdPreviewPlus.*` settings, and Marketplace keywords.

</details>