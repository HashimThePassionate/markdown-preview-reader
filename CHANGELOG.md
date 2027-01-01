# Changelog

All notable changes to **markdown-preview-reader** will be documented in this file.

## [0.1.12] - 2027-01-01

### Fixed
- **Presentation / Slide Mode Theme Sync & Layout** (`productivity-nav.js`, `productivity-nav.css`):
  - Synced `#md-pn-slide-overlay` background and foreground colors directly from `.markdown-body` (falling back to `document.body` / `document.documentElement`) so all 20 Light and Dark themes render uniformly across the top bar, viewport, stage, and navigation buttons.
  - Hid floating HUD (`#md-floating-hud`), reading progress bar, Quiz pill, and resume toast while `html.md-pn-presenting` is active so the slide counter and `Exit ×` button are never overlapped.
  - Enabled vertical scrolling (`overflow-y: auto`, `min-height: 0`) inside `.md-pn-slide-viewport` and added a high-specificity `.md-pn-slide-stage.markdown-body` padding/border reset so long slides and dark-theme cards display cleanly without clipping.
- **Orphan Highlight Deletion** (`study-tools.js`):
  - Added `removeOrphanHighlight(hlId)` fallback inside `deleteHighlightViaHistory(hlId)` so highlights missing from the DOM can be permanently deleted from `md-highlights-v1:<hash>`, `md-highlights-history-v1:<hash>`, and `md-hl-meta-v1:<hash>`, immediately syncing the Highlights tab badge and HUD count.
- **Font Family Popover Layout** (`reading-controls.css`):
  - Made `#md-font-menu` vertically scrollable (`max-height: calc(100vh - 96px)`), prevented header/footer/Reading Controls from shrinking, and ensured `.md-font-list` keeps a readable height (`min-height: 210px`) below Reading Controls.

### Changed
- Bumped extension version to **`0.1.12`** in `package.json` and updated `README.md` badge and feature notes.

## [0.1.11] - 2027-01-01

### Added
- **Quiz / Flashcard Mode Stats Pill** in `quiz-bookmark.js` / `quiz-bookmark.css`:
  - Added a floating bottom pill displaying live **`X/Y revealed`** progress along with **Reveal All**, **Hide All**, and **Exit (`×`)** controls during Quiz Mode (`Alt+Q`).
- **Multi-Pin Bookmarks (`Pins` Tab)** in `quiz-bookmark.js` / `quiz-bookmark.css`:
  - Added a dedicated **`Pins`** tab inside the Outline drawer (`#md-toc-drawer`) to view, jump to, and delete saved bookmark pins.
  - Added **`Alt+Shift+B`** shortcut, HUD Pin button, and `Shift+Click` support on the bookmark button to drop a named pin at the nearest heading.
  - Automatically expands collapsed parent sections when jumping to a pin inside a hidden heading.
- **Collapsible Headings (`h2` / `h3` Accordion)** in `quiz-bookmark.js` / `quiz-bookmark.css`:
  - Added subtle toggle chevrons (`▾`) to `h2` and `h3` headings to collapse or expand sections, persisted per document under `md-collapsed-headings-v1:<hash>`.
- **Productivity & Navigation Module** (`productivity-nav.js` / `productivity-nav.css`):
  - **Quick Command Palette (`Alt+K` / `Alt+/`)**: Searchable keyboard-first modal inside the preview to filter and run extension actions without memorizing every shortcut.
  - **GitHub Callouts / Admonitions**: Automatically styles `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, and `> [!CAUTION]` blockquotes into theme-adapted colored cards with SVG icons.
  - **Presentation / Slide Mode (`Alt+P`)**: Converts Markdown notes into a full-screen slide deck (splitting on `---` rules, or `h2` headings when no `---` is present) with progress bar, slide counter, and `←` / `→` / `Space` navigation (`Esc` to exit).

### Changed
- Updated extension version to **`0.1.11`** in `package.json`, `README.md` badge, and documentation.
- Registered `./scripts/quiz-bookmark.js`, `./scripts/productivity-nav.js`, `./styles/quiz-bookmark.css`, and `./styles/productivity-nav.css` in `package.json`.

### Fixed
- **Duplicate Bookmark Pins**: Updated `readPins()` and `dropBookmarkPin()` in `quiz-bookmark.js` to prevent duplicate pins on the same heading or nearby scroll position (`±30px`), auto-clean existing duplicates, and show an **"Already pinned"** toast while bumping the existing pin to the top.

## [0.1.10] - 2027-01-01

### Changed
- **Consistent Theme Hover & Heading Styling** in `themes-only.css`:
  - Removed the teal left accent bar (`border-left: 4px solid #2aa198`) and extra left padding (`padding-left: 10px`) from `h2` headings in **Solarized Light** (`solarized-light`) to match the clean bottom-bordered style of **Nord Frost**.
  - Removed the green left accent bar (`border-left: 4px solid #6f9952`) and extra left padding (`padding-left: 10px`) from `h2` headings in **Everforest Light** (`everforest-light`) for uniform heading presentation across light themes.
- **Matrix Terminal Typography Alignment** in `themes-only.css`:
  - Removed forced monospace `font-family` overrides from `h1`, `h2`, and table headers (`th`) in **Matrix Terminal** (`matrix-terminal`) so it uses the standard document font like all other themes while keeping its phosphor glow and dashed borders.

### Fixed
- **Solarized Light & Everforest Light `h2` Alignment**: Fixed the unexpected left vertical border and shift on `h2` headings when hovering or viewing active sections.

## [0.1.9] - 2026-12-31

### Added
- **Expanded Theme Switcher to 20 Themes** (`8` Light + `12` Dark, up from `14` in `0.1.3`) with backward-compatible IDs, unique layouts/accents, contrast tuning, and Zero-FOUC boot:
  - **Light (8):** `light`, `sepia`, `solarized-light`, `nord-light`, `gruvbox-light`, `rose-pine-dawn`, `everforest-light`, and new **`paper-blueprint`**.
  - **Dark (12):** `dark`, `dracula`, `solarized-dark`, `monokai`, `one-dark`, `tokyo-night`, `catppuccin-mocha`, plus new **`gruvbox-dark`**, **`nord-dark`**, **`cyberpunk-oled`**, **`matrix-terminal`**, and **`crimson-obsidian`**.

### Changed
- Updated extension version to `0.1.9` in `package.json`.
- Refactored theme CSS and switcher scripts (`themes-only.css` / `theme-switcher.js`) with DRY CSS, `localStorage` sync, Zero-FOUC boot, UI compatibility, and keyboard shortcuts.
- Updated extension entry point in `package.json` (`"main": "./scripts/extension.js"`) with `onLanguage:markdown` activation and registered commands (including `mdPreviewPlus.toggleTheme`), `markdownItPlugins`, `previewScripts`, and `previewStyles`.

### Fixed
- Resolved `@vscode/vsce package` packaging error where `extension/extension.js` was reported missing or ignored by `.vscodeignore` by aligning the `main` path with `scripts/extension.js`.

## [0.1.8] - 2026-12-30

### Changed
- Updated extension version to `0.1.8` in `package.json` and refreshed the Marketplace description (covering cumulative list stepping, theme-matched highlights, 10 switchable fonts including Poppins, reading progress bar, floating HUD, outline drawer, inverted code blocks with line numbers & HCL/Terraform highlighting, nib cursor, image lightbox, VS Code Settings sync, clean PDF printing, and Command Palette actions).

## [0.1.7] - 2026-12-30

### Changed
- **Monokai Classic Outline (TOC) & HUD Accent Polish** in `themes-only.css`:
  - Kept default/unselected Outline drawer headings crisp white (`#f8f8f2`, with `#d6d5cc` for `h3` sub-headings) for clean contrast.
  - Highlighted hovered and automatically selected/active Outline headings (`.is-active`, `.active`, `[aria-current="true"]`) in Monokai lime green (`#a6e22e`) with a matching left border and subtle green tint (`rgba(166, 226, 46, 0.14)`).
  - Aligned Outline search focus border, close/action button hover states, and custom scrollbar thumb hover to `#a6e22e`.
  - Updated Monokai HUD toggle buttons and highlight count badge to use `#a6e22e` lime green accents consistently.
- Updated extension version to `0.1.7` in `package.json` and `README.md`.

## [0.1.6] - 2026-12-30

### Changed
- **Monokai Classic Heading & Accent Polish** in `themes-only.css`:
  - Removed forced white lock on Monokai active/hover headings and added smooth transitions so `h1`–`h6` shift dynamically on scroll/hover to lime (`#a6e22e`) with `#a6e22e` bottom borders and synced `.header-anchor` accents.
  - Added a shared `--heading-active-color` fallback (`var(--accent-blue)`) for `.is-current-section` headings across custom themes.
- **Monokai Selection & Highlight Contrast**:
  - Updated drag selection (`::selection`) to a translucent amber tint (`rgba(230, 219, 116, 0.32)`) with `#f8f8f2` text.
  - Styled permanent paragraph highlights (`mark.md-perm-highlight`) with a soft yellow wash (`rgba(230, 219, 116, 0.82)`) and `#1d1e19` text, plus seamless inline `` `code` `` pill tints (`rgba(241, 232, 139, 0.92)`).
  - Preserved code-block (`pre`) syntax highlighting with translucent Monokai pink highlights (`rgba(249, 38, 114, 0.28)`) and selections (`rgba(249, 38, 114, 0.36)`).

## [0.1.5] - 2026-12-29

### Changed
- **Monokai Classic Highlight Alignment** in `highlight-history.css` (loaded after `themes-only.css`), replacing the harsh opaque yellow highlight with clean translucent theme-accent tokens (`--pulse-rgb`, fallback `#a6e22e`) and `#ffffff` text:
  - `--hl-yellow-bg`: `rgba(var(--pulse-rgb, 166, 226, 46), 0.28)` for balanced readability matching White theme opacity.
  - `--hl-yellow-hover`: `rgba(var(--pulse-rgb, 166, 226, 46), 0.38)` to sync hover states and inline `` `code` `` highlights.
  - `--hl-yellow-solid`, `--hl-text`, and `--hl-edge` aligned to `var(--accent-blue, #a6e22e)`, `#ffffff`, and `rgba(var(--pulse-rgb, 166, 226, 46), 0.45)`.
  - `--terminal-code-hl-bg` and `--terminal-code-hl-text` set to `rgba(var(--pulse-rgb, 166, 226, 46), 0.32)` and `#ffffff` so code-block highlights and selections match the Monokai accent.
- Updated extension version to `0.1.5`.

### Fixed
- **Monokai Alt+Hover Remove Preview**: Added `html[data-md-theme="monokai"] body.is-alt-pressed mark.md-perm-highlight:hover:not(pre mark)` with `#fecaca` text and `#f87171` outline for high contrast while keeping code-block previews (`#000000` on `#fca5a5`) untouched.

## [0.1.4] - 2026-12-29

### Added
- **Highlight Undo / Redo Engine** powered by new additive `highlight-history.js` and `highlight-history.css` modules (zero changes to `preview.js`, `style.css`, `theme-switcher.js`, or `themes-only.css`).
- Dedicated **Undo (`↩`)** and **Redo (`↪`)** arrow buttons inside the floating HUD between the Highlighter toggle and the Clear All Eraser button, with live tooltips previewing the next/previous step.
- Step-by-step history tracking for every highlight addition, overlap merge, single removal (`Alt+Click`), and Clear All / Reset All action (`Alt+Shift+H` or 2-click Eraser).
- Keyboard shortcuts: **`Alt+Z`** / **`Ctrl+Z`** for Undo and **`Alt+Y`**, **`Alt+Shift+Z`**, **`Ctrl+Y`**, or **`Ctrl+Shift+Z`** for Redo (safely ignored while typing inside the TOC search box or any input field).
- Deduplicated per-document persisted history stored under `md-highlights-history-v1:<hash>` (up to 120 steps with quota guard), keeping `md-highlights-v1:<hash>` 100% compatible.
- Automatic history seeding for pre-existing highlights (ordered by ID timestamp) so older saved highlights can be undone/redone one by one.
- Theme-matched styling across White, Night (balanced slate), and all 12 custom palettes, plus subtle pulse feedback (`md-hh-flash`) when a highlight is restored.

### Changed
- Registered `./highlight-history.js` (`markdown.previewScripts`) and `./highlight-history.css` (`markdown.previewStyles`) in `package.json`, and updated the extension version to `0.1.4`.
- Expanded `#md-floating-hud:not(.is-collapsed) .md-hud-body` `max-width` to `920px` (with horizontal scroll safety below `680px`) to cleanly accommodate the Undo and Redo controls.
- Updated `README.md` with Highlight Undo / Redo documentation, HUD controls, and keyboard shortcuts.

## [0.1.3] - 2026-12-28

### Added
- **14-Theme Color Palette Switcher** (`7` Light + `7` Dark) powered by new `theme-switcher.js` and `themes-only.css` modules:
  - **Light:** `White (Default)`, `Sepia Classic`, `Solarized Light`, `Nord Frost`, `Gruvbox Light`, `Rosé Pine Dawn`, `Everforest Light`.
  - **Dark:** `Night`, `Dracula`, `Solarized Dark`, `Monokai Classic`, `One Dark Pro`, `Tokyo Night`, `Catppuccin Mocha`.
- Dedicated **Palette** button in the floating HUD to pick any theme preset.
- Theme keyboard shortcuts: **`Alt+C`** to open the theme picker menu and **`Alt+Shift+C`** to cycle through themes (alongside **`Alt+D`** for light/dark mode toggling).
- Local persistence using `md-theme-mode-v1` and `md-theme-preset-v1` in `localStorage`.
- Theme-scoped CSS rules via `html[data-md-theme="..."]` and `body.md-theme-dark` overrides, covering backgrounds, code blocks, syntax highlighting, persistent highlights, cursors, Outline drawer, and WCAG-oriented contrast across light and dark palettes.

### Changed
- Registered `./theme-switcher.js` (`markdown.previewScripts`) and `./themes-only.css` (`markdown.previewStyles`) in `package.json`, and updated the extension version to `0.1.3`.
- Updated `README.md` with theme switcher documentation and updated keyboard shortcuts.

## [0.1.2] - 2026-12-28

### Added
- **10 Switchable Document Fonts** controllable via the new **`Aa`** HUD button or **`Alt+F`**: `System`, `Inter`, `Plus Jakarta Sans`, `DM Sans`, `Source Sans 3`, `Merriweather`, `Lora`, `Nunito`, `JetBrains Mono`, and `Poppins`.
- Floating Font Picker popover (`#md-font-menu`) with live font previews, active selection badge, slim custom scrollbar, `focus-visible` states, and balanced slate hover overrides in Night Theme.
- CSS font tokens (`--md-doc-font`, `--md-code-font`, `--md-doc-font-size`, `--md-doc-line-height`) with per-font `html[data-md-font="..."]` rules.
- New `mdPreviewPlus.fontFamily` configuration setting in `package.json` for selecting the default preview font family.
- Marketplace discoverability keywords: `fonts`, `typography`, `font switcher`, and `poppins`.

### Changed
- Expanded `#md-floating-hud .md-hud-body` `max-width` to `780px` so the new `Aa` font button never clips.
- Applied selected document font across body text, headings, lists, blockquotes, tables, Outline drawer (`#md-toc-drawer`), `#md-toast`, and `#md-lightbox-caption` while keeping inline code and code blocks safely monospace via `--md-code-font` (switching to `JetBrains Mono` aligns both).
- Updated `package.json` version to `0.1.2` and refreshed the extension description.

## [0.1.1] - 2026-12-27

### Added
- Dedicated `.md-code-body` wrapper inside enhanced code blocks so the vertical left accent stripe stays pinned to the code body below the header bar.
- Dynamic line-number gutter widths (`data-line-digits`) supporting 1- to 4-digit line counts cleanly.
- Custom dark-mode scrollbar styling (`::-webkit-scrollbar`) matched to the `#0d1116` Night Theme surface.
- Early `md-theme-dark` class bootstrap on `document.documentElement` before `DOMContentLoaded` to prevent a white flash when Night Theme is saved.

### Changed
- Redesigned inverted dark/light code blocks with a header bar, amber status dot (`#ddbf51` / `#e0c155`), lowercase language label, vertical left accent stripe (cyan-teal gradient in White Theme, royal blue gradient in Night Theme), and minimalist outline SVG icons for Copy and Wrap actions.
- Replaced yellow persistent highlights with theme-matched accents: blue tint (`rgba(9, 105, 218, 0.28)`) with `#0f172a` text in White Theme, and high-contrast slate/silver (`rgba(203, 213, 225, 0.88)`) with `#0d1117` text in Night Theme; aligned HUD highlight badge, toggle, and eraser styling to match.
- Refined the Night Theme palette with balanced slate/graphite accents across headings, links, active list bullets/steps, progress bar, Outline drawer, and HUD controls to remove harsh blue hover and scroll glows.
- Updated `32x32` hairline nib cursor accents to match each theme (blue in White Theme, slate/white in Night Theme), with an active accent ring on tracked list items, highlights, and current headings.
- Switched page horizontal overflow handling to `overflow-x: clip` and refined responsive padding (`28px 62px 76px` desktop, `24px 28px 72px` below `560px`).
- Updated `mdPreviewPlus.autoHighlight` description and `README.md` documentation to reflect theme-matched highlights and current code block styling.

### Fixed
- Tightened HCL property key matching (`=(?![=>])`) so property names like `null` highlight as properties while `==` and `=>` operators remain intact.
- Excluded `.md-code-body` and `.md-code-line` mutations from the `MutationObserver` to avoid unnecessary re-hydration cycles.
- Hidden duplicate native VS Code copy buttons inside enhanced `<pre>` blocks (`pre.md-code-enhanced > button`).
- Skipped auto-highlighting on double-clicks inside inline `` `code` `` elements so double-click copying stays clean.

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