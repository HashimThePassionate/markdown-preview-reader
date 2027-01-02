(() => {
  'use strict';

  if (window.__mdReadingControlsInitialized) return;
  window.__mdReadingControlsInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Precompiled Selectors
     ========================================================================== */
  const IDS = Object.freeze({
    hud: 'md-floating-hud',
    fontMenu: 'md-font-menu',
    themeMenu: 'md-theme-menu',
    tocDrawer: 'md-toc-drawer',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    progressTrack: 'md-reading-progress-track',
    tocOverlay: 'md-toc-overlay',
    // Reading Controls IDs
    hudGroup: 'md-rc-hud-group',
    fontPanel: 'md-rc-font-panel',
    searchBar: 'md-rc-search-bar',
    searchInput: 'md-rc-search-input',
  });

  const STORAGE_KEY = 'md-reading-controls-v1';
  const FONT_MIN = 12;
  const FONT_MAX = 24;
  const FONT_STEP = 0.5;
  const LH_MIN = 1.25;
  const LH_MAX = 2.3;
  const LH_STEP = 0.05;
  const MAX_SEARCH_MATCHES = 500;
  const TOAST_MS = 1700;
  const SEARCH_DEBOUNCE_MS = 90;
  const HYDRATE_DELAY_MS = 100;
  const SUPPORTED_WIDTHS = Object.freeze(['680', '820', 'full']);

  const TRAILING_ZERO_RE = /\.?0+$/;

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META']);
  const BLOCK_CHILD_TAGS = new Set(['P', 'UL', 'OL', 'PRE', 'BLOCKQUOTE', 'TABLE', 'LI']);
  const LI_DIRECT_SKIP_TAGS = new Set(['P', 'UL', 'OL', 'PRE', 'BLOCKQUOTE', 'TABLE', 'DIV']);

  const EXTENSION_ROOT_IDS = new Set([
    IDS.hud,
    IDS.fontMenu,
    IDS.themeMenu,
    IDS.tocDrawer,
    IDS.tocOverlay,
    IDS.lightbox,
    IDS.toast,
    IDS.progressTrack,
    IDS.searchBar,
    'md-hh-tombstones',
    'md-st-palette',
    'md-st-popover',
    'md-st-selbar',
    'md-st-tooltip',
  ]);

  const READING_UI_SELECTOR = `#${IDS.hudGroup}, #${IDS.fontPanel}, #${IDS.searchBar}`;
  const EXTENSION_SELECTOR =
    `#${IDS.hud}, #${IDS.fontMenu}, #${IDS.themeMenu}, #${IDS.tocDrawer}, #${IDS.tocOverlay}, ` +
    `#${IDS.lightbox}, #${IDS.toast}, #${IDS.progressTrack}, #${IDS.searchBar}, ` +
    `#md-st-palette, #md-st-popover, #md-st-selbar, #md-st-tooltip, #md-hh-tombstones`;
  const EDITABLE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
  const SEARCH_SKIP_SELECTOR =
    'script, style, noscript, template, input, textarea, select, .md-code-header, .md-code-actions, .md-anchor-link';
  const SEARCH_BLOCK_SELECTOR =
    'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, summary, figcaption';
  const SEARCH_EXCLUDE_MATCH_SELECTOR = '.md-code-header, .md-code-actions, .md-anchor-link';

  const ISOLATE_CLICK_EVENTS = Object.freeze(['mousedown', 'mouseup', 'click']);
  const ISOLATE_PRESS_EVENTS = Object.freeze(['mousedown', 'mouseup']);

  const ICONS = Object.freeze({
    search:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="11" cy="11" r="7"></circle>' +
        '<line x1="20" y1="20" x2="16.2" y2="16.2"></line>' +
      '</svg>',
    focus:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path>' +
        '<circle cx="12" cy="12" r="3"></circle>' +
      '</svg>',
    reset:
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>' +
        '<path d="M3 3v5h5"></path>' +
      '</svg>',
  });

  const DEFAULT_PREFS = Object.freeze({
    fontSize: null,   // null = active font default from style.css
    lineHeight: null, // null = active font default from style.css
    width: 'full',    // '680' | '820' | 'full'
    focusMode: false,
  });

  const supportsCustomHighlight =
    typeof window.Highlight === 'function' && Boolean(window.CSS && window.CSS.highlights);

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  let prefs = { ...DEFAULT_PREFS };
  let toastTimer = null;
  let focusRaf = null;
  let activeFocusEl = null;
  let lastPointerMoveAt = 0;
  let searchOpen = false;
  let searchCaseSensitive = false;
  let searchMatches = []; // Array<Range> (API) OR Array<HTMLElement> (DOM fallback)
  let searchCurrentIdx = -1;
  let searchCapped = false;
  let searchDebounce = null;
  let isFallbackMutating = false;
  let bodyObserver = null;
  let rootAttrObserver = null;
  let rehydrateTimer = null;

  /* ==========================================================================
     3. Utilities & Persistence
     ========================================================================== */
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const roundTo = (val, step) => Math.round(val / step) * step;
  const formatNumber = (val, decimals = 2) => Number(val).toFixed(decimals).replace(TRAILING_ZERO_RE, '');
  const stopEvent = (e) => e.stopPropagation();

  function isolateEvents(el, events = ISOLATE_CLICK_EVENTS) {
    for (let i = 0; i < events.length; i++) {
      el.addEventListener(events[i], stopEvent);
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      const parsed = JSON.parse(raw);
      return {
        fontSize:
          typeof parsed.fontSize === 'number' && Number.isFinite(parsed.fontSize)
            ? clamp(roundTo(parsed.fontSize, FONT_STEP), FONT_MIN, FONT_MAX)
            : null,
        lineHeight:
          typeof parsed.lineHeight === 'number' && Number.isFinite(parsed.lineHeight)
            ? clamp(roundTo(parsed.lineHeight, LH_STEP), LH_MIN, LH_MAX)
            : null,
        width: SUPPORTED_WIDTHS.includes(parsed.width) ? parsed.width : 'full',
        focusMode: Boolean(parsed.focusMode),
      };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage restrictions
    }
  }

  function isReadingUI(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return Boolean(el?.closest && el.closest(READING_UI_SELECTOR));
  }

  function isExtensionElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.id && (EXTENSION_ROOT_IDS.has(el.id) || el.id.startsWith('md-rc-'))) return true;
    return Boolean(el.closest?.(EXTENSION_SELECTOR));
  }

  function isEditable(target) {
    return Boolean(target?.closest && target.closest(EDITABLE_SELECTOR));
  }

  function getContentRoot() {
    return document.querySelector('.markdown-body') || document.body;
  }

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
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), TOAST_MS);
  }

  function getDefaultFontMetrics() {
    const root = document.documentElement;
    const prevFs = root.style.getPropertyValue('--md-doc-font-size');
    const prevLh = root.style.getPropertyValue('--md-doc-line-height');
    if (prevFs) root.style.removeProperty('--md-doc-font-size');
    if (prevLh) root.style.removeProperty('--md-doc-line-height');

    const cs = getComputedStyle(root);
    const fsRaw = parseFloat(cs.getPropertyValue('--md-doc-font-size'));
    const lhRaw = parseFloat(cs.getPropertyValue('--md-doc-line-height'));

    if (prevFs) root.style.setProperty('--md-doc-font-size', prevFs);
    if (prevLh) root.style.setProperty('--md-doc-line-height', prevLh);

    return {
      fontSize: Number.isFinite(fsRaw) ? clamp(roundTo(fsRaw, FONT_STEP), FONT_MIN, FONT_MAX) : 16,
      lineHeight: Number.isFinite(lhRaw) ? clamp(roundTo(lhRaw, LH_STEP), LH_MIN, LH_MAX) : 1.75,
    };
  }

  /* ==========================================================================
     4. Typography Controls (Font Size, Line Height, Max Width)
     ========================================================================== */
  function applyTypography({ notify = false, label = '' } = {}) {
    const root = document.documentElement;
    if (!root) return;

    if (prefs.fontSize !== null) root.style.setProperty('--md-doc-font-size', `${prefs.fontSize}px`);
    else root.style.removeProperty('--md-doc-font-size');

    if (prefs.lineHeight !== null) root.style.setProperty('--md-doc-line-height', String(prefs.lineHeight));
    else root.style.removeProperty('--md-doc-line-height');

    if (prefs.width === '680' || prefs.width === '820') root.setAttribute('data-md-width', prefs.width);
    else root.removeAttribute('data-md-width');

    syncFontPanelUI();
    window.dispatchEvent(new Event('resize'));

    if (notify && label) showToast(label);
  }

  function resetTypography() {
    prefs.fontSize = null;
    prefs.lineHeight = null;
    prefs.width = 'full';
    savePrefs();
    applyTypography({ notify: true, label: 'Reading controls reset to font defaults' });
  }

  function adjustFontSize(delta) {
    const base = prefs.fontSize !== null ? prefs.fontSize : getDefaultFontMetrics().fontSize;
    prefs.fontSize = clamp(roundTo(base + delta, FONT_STEP), FONT_MIN, FONT_MAX);
    savePrefs();
    applyTypography({ notify: true, label: `Font size: ${formatNumber(prefs.fontSize, 1)}px` });
  }

  function adjustLineHeight(delta) {
    const base = prefs.lineHeight !== null ? prefs.lineHeight : getDefaultFontMetrics().lineHeight;
    prefs.lineHeight = clamp(roundTo(base + delta, LH_STEP), LH_MIN, LH_MAX);
    savePrefs();
    applyTypography({ notify: true, label: `Line height: ${formatNumber(prefs.lineHeight, 2)}` });
  }

  function setReadingWidth(width) {
    if (!SUPPORTED_WIDTHS.includes(width)) return;
    prefs.width = width;
    savePrefs();
    applyTypography({
      notify: true,
      label: width === 'full' ? 'Reading width: Full' : `Reading width: ${width}px`,
    });
  }

  function syncFontPanelUI() {
    const panel = document.getElementById(IDS.fontPanel);
    if (!panel) return;

    const defaults = getDefaultFontMetrics();
    const effectiveFs = prefs.fontSize !== null ? prefs.fontSize : defaults.fontSize;
    const effectiveLh = prefs.lineHeight !== null ? prefs.lineHeight : defaults.lineHeight;

    const fsSlider = panel.querySelector('[data-rc-input="font-size"]');
    const fsVal = panel.querySelector('[data-rc-val="font-size"]');
    const fsDec = panel.querySelector('[data-rc-act="fs-dec"]');
    const fsInc = panel.querySelector('[data-rc-act="fs-inc"]');

    if (fsSlider) fsSlider.value = String(effectiveFs);
    if (fsVal) {
      fsVal.textContent =
        prefs.fontSize !== null
          ? `${formatNumber(prefs.fontSize, 1)}px`
          : `Auto (${formatNumber(defaults.fontSize, 1)})`;
    }
    if (fsDec) fsDec.disabled = effectiveFs <= FONT_MIN;
    if (fsInc) fsInc.disabled = effectiveFs >= FONT_MAX;

    const lhSlider = panel.querySelector('[data-rc-input="line-height"]');
    const lhVal = panel.querySelector('[data-rc-val="line-height"]');
    const lhDec = panel.querySelector('[data-rc-act="lh-dec"]');
    const lhInc = panel.querySelector('[data-rc-act="lh-inc"]');

    if (lhSlider) lhSlider.value = String(effectiveLh);
    if (lhVal) {
      lhVal.textContent =
        prefs.lineHeight !== null
          ? formatNumber(prefs.lineHeight, 2)
          : `Auto (${formatNumber(defaults.lineHeight, 2)})`;
    }
    if (lhDec) lhDec.disabled = effectiveLh <= LH_MIN;
    if (lhInc) lhInc.disabled = effectiveLh >= LH_MAX;

    const widthBtns = panel.querySelectorAll('[data-rc-width]');
    for (let i = 0; i < widthBtns.length; i++) {
      const btn = widthBtns[i];
      const active = btn.dataset.rcWidth === prefs.width;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    const isDefault = prefs.fontSize === null && prefs.lineHeight === null && prefs.width === 'full';
    const resetBtn = panel.querySelector('[data-rc-act="reset"]');
    if (resetBtn) resetBtn.disabled = isDefault;
  }

  function ensureFontPanel() {
    const menu = document.getElementById(IDS.fontMenu);
    if (!menu) return false;
    if (document.getElementById(IDS.fontPanel)) {
      syncFontPanelUI();
      return true;
    }

    const header = menu.querySelector('.md-font-header');
    if (!header) return false;

    const panel = document.createElement('div');
    panel.id = IDS.fontPanel;
    panel.className = 'md-rc-font-panel';
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'Reading and Accessibility Controls');
    panel.innerHTML = `
      <div class="md-rc-panel-head">
        <span class="md-rc-panel-title">Reading Controls</span>
        <button type="button" class="md-rc-reset-btn" data-rc-act="reset" title="Reset size, line height & width (Alt+Shift+R)" aria-label="Reset reading controls">
          ${ICONS.reset}<span>Reset</span>
        </button>
      </div>

      <div class="md-rc-control-row">
        <div class="md-rc-row-label">
          <span>Font Size</span>
          <span class="md-rc-val" data-rc-val="font-size">Auto</span>
        </div>
        <div class="md-rc-stepper-row">
          <button type="button" class="md-rc-step-btn" data-rc-act="fs-dec" title="Decrease font size" aria-label="Decrease font size">A-</button>
          <input type="range" class="md-rc-slider" data-rc-input="font-size" min="${FONT_MIN}" max="${FONT_MAX}" step="${FONT_STEP}" aria-label="Font size slider" />
          <button type="button" class="md-rc-step-btn" data-rc-act="fs-inc" title="Increase font size" aria-label="Increase font size">A+</button>
        </div>
      </div>

      <div class="md-rc-control-row">
        <div class="md-rc-row-label">
          <span>Line Height</span>
          <span class="md-rc-val" data-rc-val="line-height">Auto</span>
        </div>
        <div class="md-rc-stepper-row">
          <button type="button" class="md-rc-step-btn" data-rc-act="lh-dec" title="Tighter line spacing" aria-label="Decrease line height">−</button>
          <input type="range" class="md-rc-slider" data-rc-input="line-height" min="${LH_MIN}" max="${LH_MAX}" step="${LH_STEP}" aria-label="Line height slider" />
          <button type="button" class="md-rc-step-btn" data-rc-act="lh-inc" title="Looser line spacing" aria-label="Increase line height">+</button>
        </div>
      </div>

      <div class="md-rc-control-row md-rc-width-row">
        <div class="md-rc-row-label">
          <span>Reading Width</span>
        </div>
        <div class="md-rc-width-group" role="group" aria-label="Max reading width">
          <button type="button" class="md-rc-width-btn" data-rc-width="680">680px</button>
          <button type="button" class="md-rc-width-btn" data-rc-width="820">820px</button>
          <button type="button" class="md-rc-width-btn" data-rc-width="full">Full</button>
        </div>
      </div>
    `;

    // Prevent clicks/drags from bubbling into preview.js auto-highlight / list stepper
    isolateEvents(panel, ISOLATE_CLICK_EVENTS);

    panel.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-rc-act]');
      if (actBtn && !actBtn.disabled) {
        const act = actBtn.dataset.rcAct;
        if (act === 'fs-dec') adjustFontSize(-FONT_STEP);
        else if (act === 'fs-inc') adjustFontSize(FONT_STEP);
        else if (act === 'lh-dec') adjustLineHeight(-LH_STEP);
        else if (act === 'lh-inc') adjustLineHeight(LH_STEP);
        else if (act === 'reset') resetTypography();
        return;
      }

      const widthBtn = e.target.closest('[data-rc-width]');
      if (widthBtn) setReadingWidth(widthBtn.dataset.rcWidth);
    });

    panel.addEventListener('input', (e) => {
      const inputType = e.target.dataset?.rcInput;
      if (inputType !== 'font-size' && inputType !== 'line-height') return;
      const v = parseFloat(e.target.value);
      if (!Number.isFinite(v)) return;
      if (inputType === 'font-size') {
        prefs.fontSize = clamp(roundTo(v, FONT_STEP), FONT_MIN, FONT_MAX);
      } else {
        prefs.lineHeight = clamp(roundTo(v, LH_STEP), LH_MIN, LH_MAX);
      }
      applyTypography();
    });

    panel.addEventListener('change', (e) => {
      const type = e.target.dataset?.rcInput;
      if (type === 'font-size' || type === 'line-height') savePrefs();
    });

    header.insertAdjacentElement('afterend', panel);
    syncFontPanelUI();
    return true;
  }

  /* ==========================================================================
     5. Focus / Dim Reading Mode
     ========================================================================== */
  function tagFocusBlocks() {
    const root = getContentRoot();
    if (!root) return [];

    const blocks = [];
    const children = root.children;
    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      if (isExtensionElement(el)) continue;
      if (!el.classList.contains('md-rc-focus-block')) {
        el.classList.add('md-rc-focus-block');
      }
      blocks.push(el);
    }
    return blocks;
  }

  function setActiveFocusBlock(el) {
    if (el === activeFocusEl) return;
    if (activeFocusEl) activeFocusEl.classList.remove('md-rc-focus-active');
    activeFocusEl = el || null;
    if (activeFocusEl) activeFocusEl.classList.add('md-rc-focus-active');
  }

  function findFocusBlockFromTarget(target) {
    if (!target || isExtensionElement(target)) return null;
    const el = target.nodeType === 1 ? target : target.parentElement;
    if (!el) return null;
    const root = getContentRoot();
    let cur = el;
    while (cur && cur.parentElement && cur.parentElement !== root) {
      cur = cur.parentElement;
    }
    if (cur && cur.parentElement === root && cur.classList.contains('md-rc-focus-block')) {
      return cur;
    }
    return null;
  }

  function pickViewportFocusBlock() {
    const root = getContentRoot();
    if (!root) return null;
    const blocks = root.querySelectorAll(':scope > .md-rc-focus-block');
    if (!blocks.length) return null;

    const targetY = Math.round(window.innerHeight * 0.36);
    let best = null;
    let bestDist = Infinity;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const r = b.getBoundingClientRect();
      if (r.height === 0) continue;
      if (r.top <= targetY && r.bottom >= targetY) return b;
      const dist = Math.abs((r.top + r.bottom) / 2 - targetY);
      if (dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    return best;
  }

  function applyFocusMode(enabled, { persist = false, notify = false } = {}) {
    prefs.focusMode = Boolean(enabled);
    if (persist) savePrefs();

    document.documentElement.classList.toggle('md-rc-focus-mode', prefs.focusMode);

    if (prefs.focusMode) {
      tagFocusBlocks();
      const target =
        (activeFocusEl && document.contains(activeFocusEl) ? activeFocusEl : null) ||
        pickViewportFocusBlock();
      setActiveFocusBlock(target);
    } else {
      setActiveFocusBlock(null);
    }

    syncHudButtons();
    if (notify) {
      showToast(prefs.focusMode ? 'Focus reading mode ON' : 'Focus reading mode OFF');
    }
  }

  function toggleFocusMode() {
    applyFocusMode(!prefs.focusMode, { persist: true, notify: true });
  }

  /* ==========================================================================
     6. In-Preview Search / Highlight Matches
     ========================================================================== */
  function clearSearchHighlights() {
    if (supportsCustomHighlight) {
      try {
        window.CSS.highlights.delete('md-rc-match');
        window.CSS.highlights.delete('md-rc-current');
      } catch {
        // Ignore API quirks
      }
    }

    const marks = document.querySelectorAll('mark.md-rc-search-hit');
    if (marks.length) {
      isFallbackMutating = true;
      for (let i = 0; i < marks.length; i++) {
        const mark = marks[i];
        const parent = mark.parentNode;
        if (!parent) continue;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        parent.removeChild(mark);
        parent.normalize();
      }
      setTimeout(() => {
        isFallbackMutating = false;
      }, 20);
    }

    searchMatches = [];
    searchCurrentIdx = -1;
    searchCapped = false;
    updateSearchCounter();
  }

  function isSearchSkipNode(node) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || isExtensionElement(el)) return true;
    return Boolean(el.closest(SEARCH_SKIP_SELECTOR));
  }

  function getSearchableBlocks() {
    const root = getContentRoot();
    if (!root) return [];
    const candidates = root.querySelectorAll(SEARCH_BLOCK_SELECTOR);
    const blocks = [];

    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (isExtensionElement(el)) continue;
      // Avoid duplicate parent/child scanning when a block contains another searchable block
      if (
        el.tagName === 'LI' &&
        el.querySelector(':scope > p, :scope > ul, :scope > ol, :scope > pre, :scope > blockquote')
      ) {
        let hasDirectText = false;
        const nodes = el.childNodes;
        for (let j = 0; j < nodes.length; j++) {
          const n = nodes[j];
          if (
            (n.nodeType === 3 && n.nodeValue.trim()) ||
            (n.nodeType === 1 && !LI_DIRECT_SKIP_TAGS.has(n.tagName))
          ) {
            hasDirectText = true;
            break;
          }
        }
        if (!hasDirectText) continue;
      }
      if (el.tagName === 'BLOCKQUOTE' && el.querySelector('p, pre, ul, ol')) {
        continue;
      }
      blocks.push(el);
    }
    return blocks;
  }

  function collectDirectTextSegments(block) {
    const segments = [];
    const parts = [];
    let cursor = 0;

    function walk(node) {
      if (node.nodeType === 3) {
        if (!node.nodeValue || isSearchSkipNode(node)) return;
        const start = cursor;
        cursor += node.nodeValue.length;
        segments.push({ node, start, end: cursor });
        parts.push(node.nodeValue);
        return;
      }
      if (node.nodeType !== 1) return;
      if (isExtensionElement(node) || SKIP_TAGS.has(node.tagName)) return;
      if (node.matches?.(SEARCH_EXCLUDE_MATCH_SELECTOR)) return;
      if (node !== block && block.tagName === 'LI' && BLOCK_CHILD_TAGS.has(node.tagName)) return;

      const children = node.childNodes;
      for (let i = 0; i < children.length; i++) {
        walk(children[i]);
      }
    }

    walk(block);
    return {
      segments,
      text: parts.join(''),
    };
  }

  function findSegmentOffset(segments, charIndex, isEnd) {
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (isEnd ? charIndex <= seg.end : charIndex < seg.end) {
        return {
          node: seg.node,
          offset: clamp(charIndex - seg.start, 0, seg.node.nodeValue.length),
        };
      }
    }
    const last = segments[segments.length - 1];
    return {
      node: last.node,
      offset: last.node.nodeValue.length,
    };
  }

  function runSearch(rawQuery, { jumpToFirst = true } = {}) {
    clearSearchHighlights();
    const query = rawQuery;
    if (!query || !query.trim()) return;

    const needle = searchCaseSensitive ? query : query.toLowerCase();
    const blocks = getSearchableBlocks();

    if (supportsCustomHighlight) {
      const ranges = [];
      for (let b = 0; b < blocks.length; b++) {
        const { segments, text } = collectDirectTextSegments(blocks[b]);
        if (!text || !segments.length) continue;

        const haystack = searchCaseSensitive ? text : text.toLowerCase();
        let pos = 0;
        while (pos <= haystack.length - needle.length) {
          const idx = haystack.indexOf(needle, pos);
          if (idx === -1) break;

          const startPos = findSegmentOffset(segments, idx, false);
          const endPos = findSegmentOffset(segments, idx + needle.length, true);
          const r = document.createRange();
          try {
            r.setStart(startPos.node, startPos.offset);
            r.setEnd(endPos.node, endPos.offset);
            ranges.push(r);
          } catch {
            // Skip invalid edge offset
          }

          if (ranges.length >= MAX_SEARCH_MATCHES) {
            searchCapped = true;
            break;
          }
          pos = idx + Math.max(1, needle.length);
        }
        if (searchCapped) break;
      }

      searchMatches = ranges;
      if (ranges.length) {
        window.CSS.highlights.set('md-rc-match', new window.Highlight(...ranges));
        searchCurrentIdx = jumpToFirst ? 0 : Math.min(searchCurrentIdx, ranges.length - 1);
        if (searchCurrentIdx < 0) searchCurrentIdx = 0;
        applyCurrentMatchHighlight(jumpToFirst);
      }
    } else {
      // Safe DOM <mark> fallback (only used if browser lacks CSS Custom Highlight API)
      isFallbackMutating = true;
      const createdMarks = [];
      for (let b = 0; b < blocks.length; b++) {
        const { segments } = collectDirectTextSegments(blocks[b]);
        for (let s = 0; s < segments.length; s++) {
          const seg = segments[s];
          const val = seg.node.nodeValue;
          const hay = searchCaseSensitive ? val : val.toLowerCase();
          const indices = [];
          let pos = 0;
          while (pos <= hay.length - needle.length) {
            const idx = hay.indexOf(needle, pos);
            if (idx === -1) break;
            indices.push(idx);
            if (createdMarks.length + indices.length >= MAX_SEARCH_MATCHES) {
              searchCapped = true;
              break;
            }
            pos = idx + Math.max(1, needle.length);
          }
          if (!indices.length) continue;

          const frag = document.createDocumentFragment();
          let cursor = 0;
          for (let k = 0; k < indices.length; k++) {
            const idx = indices[k];
            if (idx > cursor) {
              frag.appendChild(document.createTextNode(val.slice(cursor, idx)));
            }
            const mark = document.createElement('mark');
            mark.className = 'md-rc-search-hit';
            mark.textContent = val.slice(idx, idx + needle.length);
            frag.appendChild(mark);
            createdMarks.push(mark);
            cursor = idx + needle.length;
          }
          if (cursor < val.length) {
            frag.appendChild(document.createTextNode(val.slice(cursor)));
          }
          seg.node.parentNode?.replaceChild(frag, seg.node);
          if (searchCapped) break;
        }
        if (searchCapped) break;
      }
      setTimeout(() => {
        isFallbackMutating = false;
      }, 20);

      searchMatches = createdMarks;
      if (createdMarks.length) {
        searchCurrentIdx = 0;
        applyCurrentMatchHighlight(jumpToFirst);
      }
    }

    updateSearchCounter();
  }

  function applyCurrentMatchHighlight(shouldScroll = true) {
    const total = searchMatches.length;
    if (!total || searchCurrentIdx < 0 || searchCurrentIdx >= total) return;

    const current = searchMatches[searchCurrentIdx];

    if (supportsCustomHighlight) {
      window.CSS.highlights.set('md-rc-current', new window.Highlight(current));
      if (shouldScroll) {
        const rect = current.getBoundingClientRect();
        const containerEl =
          current.startContainer.nodeType === 1
            ? current.startContainer
            : current.startContainer.parentElement;

        if (rect && (rect.width > 0 || rect.height > 0)) {
          const idealTop = Math.round(window.innerHeight * 0.36);
          if (rect.top < 74 || rect.bottom > window.innerHeight - 40) {
            window.scrollBy({ top: rect.top - idealTop, behavior: 'smooth' });
          }
        } else {
          containerEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        if (prefs.focusMode) {
          const block = findFocusBlockFromTarget(containerEl);
          if (block) setActiveFocusBlock(block);
        }
      }
    } else {
      const prev = document.querySelectorAll('mark.md-rc-search-hit.is-current');
      for (let i = 0; i < prev.length; i++) prev[i].classList.remove('is-current');
      current.classList.add('is-current');
      if (shouldScroll) {
        current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (prefs.focusMode) {
          const block = findFocusBlockFromTarget(current);
          if (block) setActiveFocusBlock(block);
        }
      }
    }

    updateSearchCounter();
  }

  function stepSearch(delta) {
    if (!searchMatches.length) {
      const input = document.getElementById(IDS.searchInput);
      if (input && input.value.trim()) runSearch(input.value, { jumpToFirst: true });
      return;
    }
    searchCurrentIdx = (searchCurrentIdx + delta + searchMatches.length) % searchMatches.length;
    applyCurrentMatchHighlight(true);
  }

  function updateSearchCounter() {
    const bar = document.getElementById(IDS.searchBar);
    if (!bar) return;

    const countEl = bar.querySelector('[data-rc-search="count"]');
    const prevBtn = bar.querySelector('[data-rc-search="prev"]');
    const nextBtn = bar.querySelector('[data-rc-search="next"]');
    const input = document.getElementById(IDS.searchInput);
    const hasQuery = Boolean(input?.value.trim());
    const total = searchMatches.length;

    if (countEl) {
      if (!hasQuery) {
        countEl.textContent = '';
        countEl.classList.remove('is-empty');
      } else if (total === 0) {
        countEl.textContent = '0/0';
        countEl.classList.add('is-empty');
      } else {
        countEl.textContent = `${searchCurrentIdx + 1}/${total}${searchCapped ? '+' : ''}`;
        countEl.classList.remove('is-empty');
      }
    }

    if (prevBtn) prevBtn.disabled = total === 0;
    if (nextBtn) nextBtn.disabled = total === 0;
  }

  function ensureSearchBar() {
    let bar = document.getElementById(IDS.searchBar);
    if (bar) return bar;

    bar = document.createElement('div');
    bar.id = IDS.searchBar;
    bar.className = 'md-rc-search-bar';
    bar.setAttribute('role', 'search');
    bar.setAttribute('aria-label', 'Find text in preview');
    bar.innerHTML = `
      <span class="md-rc-search-icon" aria-hidden="true">${ICONS.search}</span>
      <input
        type="search"
        id="${IDS.searchInput}"
        class="md-rc-search-input"
        placeholder="Find in note…"
        autocomplete="off"
        spellcheck="false"
        aria-label="Find in note"
      />
      <span class="md-rc-search-count" data-rc-search="count" aria-live="polite"></span>
      <button type="button" class="md-rc-sbtn" data-rc-search="case" title="Match Case" aria-label="Toggle match case" aria-pressed="false">Aa</button>
      <button type="button" class="md-rc-sbtn" data-rc-search="prev" title="Previous match (Shift+Enter)" aria-label="Previous match" disabled>↑</button>
      <button type="button" class="md-rc-sbtn" data-rc-search="next" title="Next match (Enter)" aria-label="Next match" disabled>↓</button>
      <button type="button" class="md-rc-sbtn md-rc-sbtn-close" data-rc-search="close" title="Close Search (Esc)" aria-label="Close search">×</button>
    `;

    isolateEvents(bar, ISOLATE_CLICK_EVENTS);

    const input = bar.querySelector(`#${IDS.searchInput}`);
    input.addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        runSearch(input.value, { jumpToFirst: true });
      }, SEARCH_DEBOUNCE_MS);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        stepSearch(e.shiftKey ? -1 : 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        toggleSearchBar(false);
      }
    });

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rc-search]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.rcSearch;
      if (act === 'case') {
        searchCaseSensitive = !searchCaseSensitive;
        btn.classList.toggle('is-active', searchCaseSensitive);
        btn.setAttribute('aria-pressed', String(searchCaseSensitive));
        runSearch(input.value, { jumpToFirst: true });
        input.focus();
      } else if (act === 'prev') {
        stepSearch(-1);
        input.focus();
      } else if (act === 'next') {
        stepSearch(1);
        input.focus();
      } else if (act === 'close') {
        toggleSearchBar(false);
      }
    });

    document.body.appendChild(bar);
    return bar;
  }

  function toggleSearchBar(forceState) {
    const bar = ensureSearchBar();
    const willOpen = typeof forceState === 'boolean' ? forceState : !searchOpen;
    searchOpen = willOpen;
    bar.classList.toggle('is-open', willOpen);

    const input = document.getElementById(IDS.searchInput);
    if (willOpen) {
      // Pre-fill selected text if user highlighted a short word/phrase before pressing Alt+S
      const sel = window.getSelection()?.toString().trim() || '';
      if (sel && sel.length <= 80 && !sel.includes('\n') && input && !input.value) {
        input.value = sel;
      }
      setTimeout(() => {
        input?.focus();
        input?.select();
      }, 20);
      if (input?.value.trim()) runSearch(input.value, { jumpToFirst: true });
    } else {
      clearTimeout(searchDebounce);
      clearSearchHighlights();
    }

    syncHudButtons();
  }

  /* ==========================================================================
     7. HUD Button Injection, Events & Lifecycle
     ========================================================================== */
  function syncHudButtons() {
    const group = document.getElementById(IDS.hudGroup);
    if (!group) return;

    const searchBtn = group.querySelector('[data-action="rc-search"]');
    const focusBtn = group.querySelector('[data-action="rc-focus"]');

    if (searchBtn) {
      searchBtn.classList.toggle('is-active', searchOpen);
      searchBtn.setAttribute('aria-pressed', String(searchOpen));
    }

    if (focusBtn) {
      focusBtn.classList.toggle('is-active', prefs.focusMode);
      focusBtn.setAttribute('aria-pressed', String(prefs.focusMode));
      focusBtn.title = prefs.focusMode
        ? 'Focus Reading Mode ON (Alt+R)'
        : 'Focus / Dim Reading Mode (Alt+R)';
    }
  }

  function ensureHudControls() {
    const hud = document.getElementById(IDS.hud);
    const body = hud?.querySelector('.md-hud-body');
    if (!hud || !body) return false;

    if (document.getElementById(IDS.hudGroup)) {
      syncHudButtons();
      return true;
    }

    const group = document.createElement('span');
    group.id = IDS.hudGroup;
    group.className = 'md-rc-hud-group';
    group.innerHTML = `
      <button type="button" class="md-hud-btn md-rc-hud-btn" data-action="rc-focus" title="Focus / Dim Reading Mode (Alt+R)" aria-label="Toggle Focus Reading Mode" aria-pressed="false">${ICONS.focus}</button>
      <button type="button" class="md-hud-btn md-rc-hud-btn" data-action="rc-search" title="Find in Note (Alt+S)" aria-label="Find in Note" aria-pressed="false">${ICONS.search}</button>
    `;

    isolateEvents(group, ISOLATE_PRESS_EVENTS);

    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.md-hud-btn');
      if (!btn) return;
      e.stopPropagation();
      const action = btn.dataset.action;
      if (action === 'rc-focus') toggleFocusMode();
      else if (action === 'rc-search') toggleSearchBar();
    });

    const fontBtn = body.querySelector('[data-action="font-toggle"]');
    const tocBtn = body.querySelector('[data-action="toc"]');
    if (tocBtn) body.insertBefore(group, tocBtn);
    else if (fontBtn) fontBtn.insertAdjacentElement('afterend', group);
    else body.appendChild(group);

    syncHudButtons();
    return true;
  }

  function bindEvents() {
    // Track hovered block smoothly for Focus Mode
    document.addEventListener(
      'mousemove',
      (e) => {
        if (!prefs.focusMode) return;
        lastPointerMoveAt = Date.now();
        if (focusRaf) return;
        const { target } = e;
        focusRaf = requestAnimationFrame(() => {
          focusRaf = null;
          if (!prefs.focusMode) return;
          const block = findFocusBlockFromTarget(target);
          if (block) setActiveFocusBlock(block);
        });
      },
      { passive: true }
    );

    // Keyboard / wheel scrolling fallback for Focus Mode
    window.addEventListener(
      'scroll',
      () => {
        if (!prefs.focusMode || Date.now() - lastPointerMoveAt < 250 || focusRaf) return;
        focusRaf = requestAnimationFrame(() => {
          focusRaf = null;
          const block = pickViewportFocusBlock();
          if (block) setActiveFocusBlock(block);
        });
      },
      { passive: true }
    );

    // Capture-phase shortcuts so Esc closes Search before preview.js clears list steps
    document.addEventListener(
      'keydown',
      (e) => {
        if (document.getElementById(IDS.lightbox)?.classList.contains('is-open')) return;

        if (e.key === 'Escape' && searchOpen) {
          e.preventDefault();
          e.stopPropagation();
          toggleSearchBar(false);
          return;
        }

        if (!e.altKey || e.ctrlKey || e.metaKey) return;
        const key = (e.key || '').toLowerCase();

        // Alt+S -> In-Preview Search
        if (!e.shiftKey && key === 's') {
          e.preventDefault();
          e.stopPropagation();
          toggleSearchBar();
        } else if (!e.shiftKey && key === 'r') {
          // Alt+R -> Focus / Dim Reading Mode
          if (isEditable(e.target)) return;
          e.preventDefault();
          e.stopPropagation();
          toggleFocusMode();
        } else if (e.shiftKey && key === 'r') {
          // Alt+Shift+R -> Reset font size, line height & width
          e.preventDefault();
          e.stopPropagation();
          resetTypography();
        }
      },
      true
    );
  }

  function hydrate() {
    ensureHudControls();
    ensureFontPanel();
    if (prefs.focusMode) {
      tagFocusBlocks();
      if (!activeFocusEl || !document.contains(activeFocusEl)) {
        setActiveFocusBlock(pickViewportFocusBlock());
      }
    }
    if (searchOpen) {
      const input = document.getElementById(IDS.searchInput);
      if (input?.value.trim()) runSearch(input.value, { jumpToFirst: false });
    }
  }

  function scheduleHydrate(delay = HYDRATE_DELAY_MS) {
    clearTimeout(rehydrateTimer);
    rehydrateTimer = setTimeout(hydrate, delay);
  }

  function startObservers() {
    if (!bodyObserver && document.body) {
      bodyObserver = new MutationObserver((mutations) => {
        if (isFallbackMutating) return;
        let needHydrate = false;
        for (let i = 0; i < mutations.length && !needHydrate; i++) {
          const m = mutations[i];
          if (isReadingUI(m.target)) continue;
          const added = m.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const n = added[j];
            if (n.nodeType !== 1 || isReadingUI(n) || n.classList?.contains('md-rc-search-hit')) {
              continue;
            }
            needHydrate = true;
            break;
          }
        }
        if (needHydrate) scheduleHydrate(HYDRATE_DELAY_MS);
      });
      bodyObserver.observe(document.body, { childList: true, subtree: true });
    }

    // Refresh "Auto (X)" readout whenever the user switches fonts via preview.js
    if (!rootAttrObserver && document.documentElement) {
      rootAttrObserver = new MutationObserver(() => {
        if (prefs.fontSize === null || prefs.lineHeight === null) {
          syncFontPanelUI();
        }
      });
      rootAttrObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-md-font'],
      });
    }
  }

  function init() {
    prefs = loadPrefs();
    applyTypography();
    if (prefs.focusMode) applyFocusMode(true);
    bindEvents();
    hydrate();
    startObservers();

    // Retry briefly in case preview.js injects HUD / font menu after DOMContentLoaded
    let tries = 0;
    const retry = setInterval(() => {
      tries++;
      const okHud = ensureHudControls();
      const okFont = ensureFontPanel();
      if ((okHud && okFont) || tries >= 15) clearInterval(retry);
    }, 150);

    window.addEventListener('vscode.markdown.updateContent', () => scheduleHydrate(80));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
