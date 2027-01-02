(() => {
  'use strict';

  if (window.__mdPreviewPlusBridgeInitialized) return;
  window.__mdPreviewPlusBridgeInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Precompiled Regexes
     ========================================================================== */
  const IDS = Object.freeze({
    config: 'md-preview-plus-config',
    hud: 'md-floating-hud',
    tocDrawer: 'md-toc-drawer',
    tocOverlay: 'md-toc-overlay',
    fontMenu: 'md-font-menu',
    themeMenu: 'md-theme-menu',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    palette: 'md-st-palette',
    popover: 'md-st-popover',
    selBar: 'md-st-selbar',
    tooltip: 'md-st-tooltip',
  });

  const HIGHLIGHT_MODE_KEY = 'md-highlight-mode-v1';
  const FONT_FAMILY_KEY = 'md-font-family-v1';
  const META_STORAGE_PREFIX = 'md-hl-meta-v1:';
  const LAST_SYNCED_SETTINGS_KEY = 'md-pp-synced-settings-v1';
  const LAST_CMD_KEY = 'md-pp-last-cmd-id-v1';

  const CMD_MAX_AGE_MS = 15000;
  const TOAST_MS = 2400;
  const PRINT_CLEANUP_MS = 1500;

  const VALID_FONTS = new Set([
    'system',
    'inter',
    'jakarta',
    'dmsans',
    'sourcesans',
    'merriweather',
    'lora',
    'nunito',
    'jetbrains',
    'poppins',
  ]);

  const COLOR_INFO = Object.freeze({
    yellow: Object.freeze({ label: 'Important', emoji: '🟡' }),
    green: Object.freeze({ label: 'Definition', emoji: '🟢' }),
    pink: Object.freeze({ label: 'Warning', emoji: '🩷' }),
    blue: Object.freeze({ label: 'Review', emoji: '🔵' }),
  });

  const HTML_ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  });
  const HTML_ESCAPE_RE = /[&<>"']/g;
  const WHITESPACE_RE = /\s+/g;
  const SAFE_FILENAME_RE = /[^a-z0-9]+/g;
  const TRIM_DASH_RE = /^-+|-+$/g;
  const RGB_RE = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i;
  const NEWLINE_RE = /\r?\n/;

  const OVERLAY_CLOSE_IDS = [
    IDS.fontMenu,
    IDS.themeMenu,
    IDS.tocDrawer,
    IDS.tocOverlay,
    IDS.lightbox,
  ];
  const OVERLAY_REMOVE_IDS = [IDS.palette, IDS.popover, IDS.selBar, IDS.tooltip];
  const PRINT_REMOVE_SELECTORS = [
    '#md-reading-progress-track',
    '#md-floating-hud',
    '#md-toc-drawer',
    '#md-toc-overlay',
    '#md-font-menu',
    '#md-theme-menu',
    '#md-lightbox',
    '#md-toast',
    '#md-hh-tombstones',
    '#md-preview-plus-config',
    '#md-st-palette',
    '#md-st-popover',
    '#md-st-selbar',
    '#md-st-tooltip',
    '.md-code-actions',
    '.md-anchor-link',
    'script',
  ].join(',');

  const PRINT_ICON_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="6 9 6 2 18 2 18 9"/>' +
      '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>' +
      '<rect x="6" y="14" width="12" height="8"/>' +
    '</svg>';

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  let toastTimer = null;
  let syncTimer = null;
  let observer = null;
  let lastHandledCmdId = '';
  let cleanupPrintTimer = null;

  /* ==========================================================================
     3. Utility Helpers
     ========================================================================== */
  function showToast(message) {
    let toast = document.getElementById(IDS.toast);
    if (!toast && document.body) {
      toast = document.createElement('div');
      toast.id = IDS.toast;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, TOAST_MS);
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  function getHeadingText(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.md-anchor-link').forEach((n) => n.remove());
    return (clone.textContent || '').replace(WHITESPACE_RE, ' ').trim();
  }

  function getDocTitle() {
    const h1Text = getHeadingText(document.querySelector('h1'));
    return h1Text || (document.title || 'Markdown Document').trim();
  }

  function getSafeFilenameBase() {
    return (
      getDocTitle()
        .toLowerCase()
        .replace(SAFE_FILENAME_RE, '-')
        .replace(TRIM_DASH_RE, '')
        .slice(0, 50) || 'markdown-notes'
    );
  }

  function dispatchAltShortcut(key, { shiftKey = false, ctrlKey = false } = {}) {
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
        altKey: true,
        shiftKey,
        ctrlKey,
        bubbles: true,
        cancelable: true,
      })
    );
  }

  /* ==========================================================================
     4. VS Code Settings Sync (Diff-Aware)
     ========================================================================== */
  function readConfigFromDom() {
    const el = document.getElementById(IDS.config);
    if (!el) return null;
    const rawFont = el.dataset.fontFamily || 'system';
    return {
      autoHighlight: el.dataset.autoHighlight !== 'false',
      showHud: el.dataset.showHud !== 'false',
      showProgressBar: el.dataset.showProgressBar !== 'false',
      codeBlockLineNumbers: el.dataset.codeBlockLineNumbers !== 'false',
      fontFamily: VALID_FONTS.has(rawFont) ? rawFont : 'system',
      cmdId: el.dataset.cmdId || '',
      cmdAction: el.dataset.cmdAction || '',
      cmdTs: Number(el.dataset.cmdTs || '0'),
    };
  }

  function readLastSyncedSettings() {
    try {
      const raw = localStorage.getItem(LAST_SYNCED_SETTINGS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveLastSyncedSettings(settings) {
    try {
      localStorage.setItem(LAST_SYNCED_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage restrictions
    }
  }

  function getCurrentAutoHighlightState() {
    const toggleBtn =
      document.querySelector('#md-hh-group [aria-pressed]') ||
      document.querySelector('#md-floating-hud [data-action="hl-toggle"]');
    if (toggleBtn && toggleBtn.hasAttribute('aria-pressed')) {
      return toggleBtn.getAttribute('aria-pressed') === 'true';
    }
    try {
      return localStorage.getItem(HIGHLIGHT_MODE_KEY) !== '0';
    } catch {
      return true;
    }
  }

  function applyAutoHighlightSetting(desired) {
    const current = getCurrentAutoHighlightState();
    try {
      localStorage.setItem(HIGHLIGHT_MODE_KEY, desired ? '1' : '0');
    } catch {
      // Ignore storage restrictions
    }

    if (current !== desired) {
      dispatchAltShortcut('h');
    }
  }

  function applyFontSetting(fontId) {
    if (!VALID_FONTS.has(fontId)) return;

    try {
      localStorage.setItem(FONT_FAMILY_KEY, fontId);
    } catch {
      // Ignore storage restrictions
    }

    document.documentElement?.setAttribute('data-md-font', fontId);

    const fontMenu = document.getElementById(IDS.fontMenu);
    const wasOpen = Boolean(fontMenu?.classList.contains('is-open'));
    const opt = fontMenu?.querySelector(`.md-font-option[data-font-id="${fontId}"]`);
    if (opt) {
      opt.click();
      if (!wasOpen) fontMenu.classList.remove('is-open');
    }
  }

  function applySettings(cfg) {
    const root = document.documentElement;
    if (!root || !cfg) return;

    // Immediate layout/visibility classes (always match VS Code Settings UI)
    root.classList.toggle('md-pp-hide-hud', !cfg.showHud);
    root.classList.toggle('md-pp-hide-progress', !cfg.showProgressBar);
    root.classList.toggle('md-pp-hide-line-numbers', !cfg.codeBlockLineNumbers);

    // Stateful preferences: override live state when setting actually changed
    const last = readLastSyncedSettings();
    let changed = false;

    if (last.autoHighlight !== cfg.autoHighlight) {
      applyAutoHighlightSetting(cfg.autoHighlight);
      last.autoHighlight = cfg.autoHighlight;
      changed = true;
    }

    if (last.fontFamily !== cfg.fontFamily) {
      applyFontSetting(cfg.fontFamily);
      last.fontFamily = cfg.fontFamily;
      changed = true;
    }

    if (changed) saveLastSyncedSettings(last);
  }

  /* ==========================================================================
     5. Export Highlights to Markdown (Clipboard + Download)
     ========================================================================== */
  function readMergedHighlightMeta() {
    const merged = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(META_STORAGE_PREFIX)) continue;
        const parsed = JSON.parse(localStorage.getItem(key) || '{}');
        if (parsed && typeof parsed === 'object') Object.assign(merged, parsed);
      }
    } catch {
      // Ignore storage errors
    }
    return merged;
  }

  function findSectionLabel(el, headings) {
    let current = 'General';
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      const pos = h.compareDocumentPosition(el);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING || h === el) {
        const txt = getHeadingText(h);
        if (txt) current = txt;
      } else {
        break;
      }
    }
    return current;
  }

  function collectActiveHighlightsFromDom() {
    const marks = document.querySelectorAll('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])');
    if (!marks.length) return [];

    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(
      (h) => !h.closest(`#${IDS.tocDrawer}, #${IDS.hud}`)
    );
    const metaMap = readMergedHighlightMeta();
    const byId = new Map();

    for (let i = 0; i < marks.length; i++) {
      const mark = marks[i];
      const id = mark.dataset.hlId;
      if (!id) continue;
      const chunk = mark.textContent || '';
      const existing = byId.get(id);
      if (existing) {
        existing.parts.push(chunk);
        continue;
      }
      const rawMeta = metaMap[id] || {};
      const candidateColor = rawMeta.color || mark.dataset.hlColor;
      const color = COLOR_INFO[candidateColor] ? candidateColor : 'yellow';
      const info = COLOR_INFO[color];
      const note = typeof rawMeta.note === 'string' ? rawMeta.note.trim() : '';
      byId.set(id, {
        id,
        color,
        label: info.label,
        emoji: info.emoji,
        section: findSectionLabel(mark, headings),
        parts: [chunk],
        note,
      });
    }

    const result = [];
    byId.forEach((item) => {
      const text = item.parts.join('').replace(WHITESPACE_RE, ' ').trim();
      if (text.length > 0) {
        result.push({
          id: item.id,
          color: item.color,
          label: item.label,
          emoji: item.emoji,
          section: item.section,
          note: item.note,
          text,
        });
      }
    });
    return result;
  }

  function buildMarkdownHighlights(items) {
    const title = getDocTitle();
    const stamp = new Date().toISOString().slice(0, 10);
    const lines = [
      `# ${title} — Highlights`,
      '',
      `> Exported on **${stamp}** • **${items.length}** highlight${items.length === 1 ? '' : 's'}`,
      '',
    ];

    let lastSection = null;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.section !== lastSection) {
        lines.push(`## ${item.section}`, '');
        lastSection = item.section;
      }
      lines.push(`- ${item.emoji} **[${item.label}]** ${item.text}`);
      if (item.note) {
        const quoted = item.note
          .split(NEWLINE_RE)
          .map((l) => `  > ${l}`)
          .join('\n');
        lines.push(`  > **Note:**\n${quoted}`);
      }
      lines.push('');
    }
    return `${lines.join('\n').trim()}\n`;
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function triggerDownload(filename, content, mimeType) {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return true;
    } catch {
      return false;
    }
  }

  async function exportHighlightsCommand() {
    const items = collectActiveHighlightsFromDom();
    if (!items.length) {
      showToast('No highlights found to export');
      return;
    }

    const md = buildMarkdownHighlights(items);
    const filename = `${getSafeFilenameBase()}-highlights.md`;
    const copied = await copyToClipboard(md);
    const downloaded = triggerDownload(filename, md, 'text/markdown;charset=utf-8');

    // Open Highlights tab visually if study-tools.js is loaded
    if (document.getElementById('md-st-tabs')) {
      dispatchAltShortcut('l', { shiftKey: true });
    }

    if (copied && downloaded) {
      showToast(`Exported ${items.length} highlights (copied + ${filename})`);
    } else if (copied) {
      showToast(`Copied ${items.length} highlights as Markdown`);
    } else if (downloaded) {
      showToast(`Downloaded ${filename}`);
    } else {
      showToast('Export blocked by preview sandbox');
    }
  }

  /* ==========================================================================
     6. Clean Print / PDF Export (+ Standalone Printable HTML)
     ========================================================================== */
  function parseRgb(colorStr) {
    const m = String(colorStr || '').match(RGB_RE);
    if (!m) return null;
    const alpha = m[4] === undefined ? 1 : Number(m[4]);
    if (alpha === 0) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }

  function detectPrintTone() {
    const rgb =
      parseRgb(window.getComputedStyle(document.body).backgroundColor) ||
      parseRgb(window.getComputedStyle(document.documentElement).backgroundColor);
    if (rgb) {
      const luminance = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
      return luminance < 0.45 ? 'dark' : 'light';
    }
    return document.documentElement.classList.contains('md-theme-dark') ? 'dark' : 'light';
  }

  function closeOpenOverlays() {
    for (let i = 0; i < OVERLAY_CLOSE_IDS.length; i++) {
      document.getElementById(OVERLAY_CLOSE_IDS[i])?.classList.remove('is-open');
    }
    for (let i = 0; i < OVERLAY_REMOVE_IDS.length; i++) {
      document.getElementById(OVERLAY_REMOVE_IDS[i])?.remove();
    }
  }

  function exportStandalonePrintableHtml() {
    const tone = detectPrintTone();
    const cs = window.getComputedStyle(document.body);
    const bg = tone === 'dark' ? '#ffffff' : cs.backgroundColor || '#ffffff';
    const fg = tone === 'dark' ? '#111827' : cs.color || '#111827';
    const fontFamily = cs.fontFamily || 'system-ui, sans-serif';

    const clone = document.body.cloneNode(true);
    clone.querySelectorAll(PRINT_REMOVE_SELECTORS).forEach((el) => el.remove());

    const title = escapeHtml(getDocTitle());
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  @page { margin: 14mm 14mm 16mm 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body {
    max-width: 820px;
    margin: 0 auto;
    padding: 28px 24px 48px;
    background: ${bg};
    color: ${fg};
    font-family: ${fontFamily};
    line-height: 1.65;
    font-size: 14px;
  }
  .print-banner {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 16px;
  }
  .print-banner button {
    background: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 8px 14px;
    font-weight: 600;
    cursor: pointer;
  }
  h1, h2, h3, h4, h5, h6 { break-after: avoid; page-break-after: avoid; line-height: 1.3; }
  pre {
    background: #f6f8fa;
    color: #111827;
    border: 1px solid #d0d7de;
    border-radius: 8px;
    padding: 12px 14px;
    overflow: visible;
    white-space: pre-wrap;
    word-break: break-word;
    font-size: 12px;
    line-height: 1.55;
  }
  .md-code-header {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #475569;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 6px;
    margin-bottom: 8px;
  }
  .md-code-line { display: block; white-space: pre-wrap; break-inside: avoid; }
  code:not(pre code) {
    background: rgba(175, 184, 193, 0.25);
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 0.92em;
  }
  mark.md-perm-highlight {
    background: #fef08a;
    color: #111827;
    padding: 1px 2px;
    border-radius: 3px;
  }
  mark.md-perm-highlight[data-hl-color="green"] { background: #bbf7d0; }
  mark.md-perm-highlight[data-hl-color="pink"] { background: #fbcfe8; }
  mark.md-perm-highlight[data-hl-color="blue"] { background: #bfdbfe; }
  blockquote {
    margin: 14px 0;
    padding: 6px 14px;
    border-left: 3px solid #64748b;
    background: rgba(100, 116, 139, 0.08);
    break-inside: avoid;
  }
  table { border-collapse: collapse; width: 100%; margin: 14px 0; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
  tr { break-inside: avoid; }
  img { max-width: 100%; height: auto; break-inside: avoid; }
  @media print {
    body { max-width: none; padding: 0; font-size: 10.5pt; }
    .print-banner { display: none !important; }
  }
</style>
</head>
<body>
  <div class="print-banner">
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>
  ${clone.innerHTML}
</body>
</html>`;

    const filename = `${getSafeFilenameBase()}-printable.html`;
    if (triggerDownload(filename, html, 'text/html;charset=utf-8')) {
      showToast(`Saved ${filename} — open in browser & press Ctrl+P`);
    } else {
      showToast('HTML export blocked by preview sandbox');
    }
  }

  function runPrintPdf({ forceHtml = false } = {}) {
    if (forceHtml) {
      exportStandalonePrintableHtml();
      return;
    }

    closeOpenOverlays();
    const root = document.documentElement;
    root.dataset.mdPpPrintTone = detectPrintTone();

    let printFired = false;
    const cleanup = () => {
      clearTimeout(cleanupPrintTimer);
      delete root.dataset.mdPpPrintTone;
    };

    window.addEventListener(
      'afterprint',
      () => {
        printFired = true;
        cleanup();
      },
      { once: true }
    );

    clearTimeout(cleanupPrintTimer);
    cleanupPrintTimer = setTimeout(() => {
      cleanup();
      if (!printFired) {
        showToast('VS Code blocked print — use Shift+Click for HTML export');
      }
    }, PRINT_CLEANUP_MS);

    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          if (typeof window.print === 'function') window.print();
          else exportStandalonePrintableHtml();
        } catch {
          exportStandalonePrintableHtml();
        }
      }, 60);
    });
  }

  /* ==========================================================================
     7. Command Palette Queue Runner, HUD Print Button & Lifecycle
     ========================================================================== */
  function readLastHandledCmdId() {
    if (lastHandledCmdId) return lastHandledCmdId;
    try {
      return sessionStorage.getItem(LAST_CMD_KEY) || '';
    } catch {
      return '';
    }
  }

  function markCmdHandled(id) {
    lastHandledCmdId = id;
    try {
      sessionStorage.setItem(LAST_CMD_KEY, id);
    } catch {
      // Ignore storage restrictions
    }
  }

  function handlePendingCommand(cfg) {
    if (!cfg || !cfg.cmdId || !cfg.cmdAction) return;
    if (cfg.cmdId === readLastHandledCmdId()) return;
    if (cfg.cmdTs && Date.now() - cfg.cmdTs > CMD_MAX_AGE_MS) {
      markCmdHandled(cfg.cmdId);
      return;
    }

    markCmdHandled(cfg.cmdId);

    switch (cfg.cmdAction) {
      case 'toggle-theme': {
        const btn = document.querySelector('[data-action="theme-toggle"]');
        if (btn) btn.click();
        else dispatchAltShortcut('d');
        break;
      }
      case 'cycle-theme':
        dispatchAltShortcut('c', { shiftKey: true });
        break;
      case 'reset-stepper': {
        const btn = document.querySelector('#md-floating-hud [data-action="reset"]');
        if (btn) btn.click();
        else showToast('Reset button not ready yet');
        break;
      }
      case 'export-highlights':
        exportHighlightsCommand();
        break;
      case 'print-pdf':
        runPrintPdf();
        break;
      default:
        break;
    }
  }

  function injectPrintHudButton() {
    const hud = document.getElementById(IDS.hud);
    const body = hud?.querySelector('.md-hud-body');
    if (!hud || !body) return false;
    if (body.querySelector('[data-action="print-pdf"]')) return true;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'md-hud-btn md-pp-print-btn';
    btn.dataset.action = 'print-pdf';
    btn.title = 'Print / Export Clean PDF (Ctrl+Alt+P • Shift+Click: Printable HTML)';
    btn.setAttribute('aria-label', 'Print or export clean PDF');
    btn.innerHTML = PRINT_ICON_SVG;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      runPrintPdf({ forceHtml: e.shiftKey });
    });

    const topBtn = body.querySelector('[data-action="top"]');
    if (topBtn) body.insertBefore(btn, topBtn);
    else body.appendChild(btn);
    return true;
  }

  function syncFromDom() {
    const cfg = readConfigFromDom();
    if (cfg) {
      applySettings(cfg);
      handlePendingCommand(cfg);
    }
    injectPrintHudButton();
  }

  function scheduleSync(delay = 50) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncFromDom, delay);
  }

  function bindListeners() {
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || !e.altKey || e.shiftKey) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'p') {
        e.preventDefault();
        e.stopPropagation();
        runPrintPdf();
      } else if (k === 'e') {
        e.preventDefault();
        e.stopPropagation();
        exportHighlightsCommand();
      } else if (k === 'r') {
        e.preventDefault();
        e.stopPropagation();
        document.querySelector('#md-floating-hud [data-action="reset"]')?.click();
      }
    });

    window.addEventListener('vscode.markdown.updateContent', () => scheduleSync(70));
  }

  function startObserver() {
    if (observer || !document.body) return;
    const selector = `#${IDS.config}, #${IDS.hud}`;
    observer = new MutationObserver((mutations) => {
      let needsSync = false;
      for (let i = 0; i < mutations.length && !needsSync; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const n = added[j];
          if (n.nodeType !== 1) continue;
          if (n.id === IDS.config || n.id === IDS.hud || n.querySelector?.(selector)) {
            needsSync = true;
            break;
          }
        }
      }
      if (needsSync || (document.getElementById(IDS.hud) && !document.querySelector('[data-action="print-pdf"]'))) {
        scheduleSync(40);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    syncFromDom();
    bindListeners();
    startObserver();

    let attempts = 0;
    const retry = () => {
      const ok = injectPrintHudButton();
      const cfg = readConfigFromDom();
      if (cfg) applySettings(cfg);
      if (ok || attempts++ >= 25) return;
      setTimeout(retry, 150);
    };
    retry();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
