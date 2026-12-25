# Changelog

All notable changes to **markdown-preview-reader** will be documented in this file.

## [0.1.0] - 2026-12-25

### Added
- Initial public release of **markdown-preview-reader** (`markdown-preview-plus`).
- Cumulative list stepping (`ul` and `ol`) with per-document `localStorage` persistence.
- Automatic permanent yellow text highlighter with `Alt+H` toggle, `Alt+Click` single removal, and 2-click Eraser / `Alt+Shift+H` clear all.
- Fixed top reading progress bar with click-to-jump navigation, double-click scroll-to-top, and estimated reading time.
- Collapsible floating bottom-right HUD showing progress, reading time, active steps, highlight count, and quick actions.
- White / Night preview theme toggle (`Alt+D`) with high-contrast Night Theme highlight pills (`#0f172a` text on `#facc15` / `rgba(250, 204, 21, 0.92)`), clean HUD hover states, and matched `32x32` hairline nib cursor across both themes.
- Slide-out searchable Outline (Table of Contents) drawer (`Alt+T`) with scroll-spy active headings, hoverable anchor links, and automatic filter reset on reopen.
- Inverted dark/light code blocks with line numbers, auto-detected language badge, line wrap toggle, copy button, and safe multi-line / nested span splitting.
- Double-click copy support for inline `` `code` `` elements without triggering the list stepper.
- Interactive image lightbox with `50%`–`500%` zoom, drag-to-pan, double-click zoom, keyboard shortcuts (`+`, `-`, `0`, `Esc`), and fit-to-screen reset.
- Readability stylesheet (`style.css`) with blockquote callouts, smart `:has()` tables, reduced-motion support, and print styles.
- Contributed `configuration` settings in `package.json` for the VS Code Marketplace **FEATURES** tab (`mdPreviewPlus.*`).
- Expanded Marketplace search discoverability with 30 targeted keywords and updated `README.md` documentation.