(() => {
  if (window.__mdStudyToolsInitialized) return;
  window.__mdStudyToolsInitialized = true;

  const IDS = {
    track: 'md-reading-progress-track',
    bar: 'md-reading-progress',
    hud: 'md-floating-hud',
    tocDrawer: 'md-toc-drawer',
    tocOverlay: 'md-toc-overlay',
    fontMenu: 'md-font-menu',
    themeMenu: 'md-theme-menu',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    tombstones: 'md-hh-tombstones',
    hhGroup: 'md-hh-group',
    // Study Tools IDs
    colorBtn: 'md-st-color-btn',
    palette: 'md-st-palette',
    tabs: 'md-st-tabs',
    hlPane: 'md-st-hl-pane',
    popover: 'md-st-popover',
    selBar: 'md-st-selbar',
    tooltip: 'md-st-tooltip',
  };

  const HIGHLIGHT_STORAGE_PREFIX = 'md-highlights-v1:';
  const HISTORY_STORAGE_PREFIX = 'md-highlights-history-v1:';
  const META_STORAGE_PREFIX = 'md-hl-meta-v1:';
  const ACTIVE_COLOR_KEY = 'md-hl-active-color-v1';
  const DRAWER_TAB_KEY = 'md-st-drawer-tab-v1';

  const COLORS = [
    { id: 'yellow', label: 'Important', short: 'Imp', emoji: '🟡' },
    { id: 'green', label: 'Definition', short: 'Def', emoji: '🟢' },
    { id: 'pink', label: 'Warning', short: 'Warn', emoji: '🩷' },
    { id: 'blue', label: 'Review', short: 'Rev', emoji: '🔵' },
  ];
  const COLOR_MAP = Object.fromEntries(COLORS.map((c) => [c.id, c]));
  const DEFAULT_COLOR = 'yellow';

  const SEL_BAR_TIMEOUT_MS = 4500;
  const FLASH_DURATION_MS = 950;

  const ICONS = {
    note: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    download: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    json: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/></svg>`,
  };

  /* ==========================================================
     State
     ========================================================== */
  let activeColor = DEFAULT_COLOR;
  let activeDrawerTab = 'outline'; // 'outline' | 'highlights'
  let activeColorFilter = 'all'; // 'all' | 'notes' | colorId
  let cachedDocHash = null;
  let metaMap = {}; // { [hlId]: { color, note, updatedAt } }
  let prevHighlights = [];
  let hasBootstrapped = false;

  let activePopoverId = null;
  let selBarTimer = null;
  let tooltipTimer = null;
  let syncRaf = null;
  let toastTimer = null;
  let observer = null;

  /* ==========================================================
     Utilities (Exact Doc Hash Parity with preview.js & highlight-history.js)
     ========================================================== */
  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function getHeadingCleanText(headingEl) {
    if (!headingEl) return '';
    return Array.from(headingEl.childNodes)
      .filter((n) => !(n.nodeType === 1 && n.classList.contains('md-anchor-link')))
      .map((n) => n.textContent)
      .join('')
      .trim();
  }

  function getDocHash() {
    const firstHeading = getHeadingCleanText(document.querySelector('h1, h2'));
    const title = document.title || '';
    const path = window.location.pathname || 'default';
    return hashString(`${path}|${title}|${firstHeading}`);
  }

  function getHighlightKey() {
    return HIGHLIGHT_STORAGE_PREFIX + getDocHash();
  }

  function getHistoryKey() {
    return HISTORY_STORAGE_PREFIX + getDocHash();
  }

  function getMetaKey() {
    return META_STORAGE_PREFIX + getDocHash();
  }

  function escapeAttr(val) {
    if (window.CSS && typeof window.CSS.escape === 'function') {
      return window.CSS.escape(val);
    }
    return String(val).replace(/["\\]/g, '\\$&');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeColor(color) {
    return COLOR_MAP[color] ? color : DEFAULT_COLOR;
  }

  function truncate(str, maxLen = 140) {
    const clean = String(str || '').replace(/\s+/g, ' ').trim();
    return clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
  }

  function isStudyUI(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest(
        `#${IDS.colorBtn}, #${IDS.palette}, #${IDS.tabs}, #${IDS.hlPane}, #${IDS.popover}, #${IDS.selBar}, #${IDS.tooltip}`
      )
    );
  }

  function isEditable(target) {
    if (!target || !target.closest) return false;
    return Boolean(
      target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
    );
  }

  function showToast(message) {
    let toast = document.getElementById(IDS.toast);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = IDS.toast;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2000);
  }

  /* ==========================================================
     Storage Helpers
     ========================================================== */
  function loadPrefs() {
    try {
      activeColor = normalizeColor(localStorage.getItem(ACTIVE_COLOR_KEY));
      const tab = localStorage.getItem(DRAWER_TAB_KEY);
      activeDrawerTab = tab === 'highlights' ? 'highlights' : 'outline';
    } catch {
      activeColor = DEFAULT_COLOR;
      activeDrawerTab = 'outline';
    }
  }

  function saveActiveColor(color) {
    activeColor = normalizeColor(color);
    try {
      localStorage.setItem(ACTIVE_COLOR_KEY, activeColor);
    } catch {
      // ignore
    }
    updatePaletteUI();
  }

  function saveDrawerTab(tab) {
    activeDrawerTab = tab === 'highlights' ? 'highlights' : 'outline';
    try {
      localStorage.setItem(DRAWER_TAB_KEY, activeDrawerTab);
    } catch {
      // ignore
    }
  }

  function readHighlights() {
    try {
      const raw = localStorage.getItem(getHighlightKey());
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed
            .filter((h) => h && h.id && typeof h.text === 'string')
            .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
        : [];
    } catch {
      return [];
    }
  }

  function readHistoryPoolIds() {
    const ids = new Set();
    try {
      const raw = localStorage.getItem(getHistoryKey());
      if (!raw) return ids;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.pool && typeof parsed.pool === 'object') {
        Object.keys(parsed.pool).forEach((id) => ids.add(id));
      }
    } catch {
      // ignore
    }
    return ids;
  }

  function loadMetaForCurrentDoc(force = false) {
    const hash = getDocHash();
    if (!force && cachedDocHash === hash) return;
    cachedDocHash = hash;
    prevHighlights = [];
    hasBootstrapped = false;

    try {
      const raw = localStorage.getItem(getMetaKey());
      const parsed = raw ? JSON.parse(raw) : {};
      metaMap = parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      metaMap = {};
    }
  }

  function saveMeta() {
    const key = getMetaKey();
    try {
      const keys = Object.keys(metaMap);
      if (!keys.length) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(metaMap));
      }
    } catch {
      // ignore quota errors
    }
  }

  function getMeta(hlId) {
    const entry = metaMap[hlId];
    return {
      color: normalizeColor(entry?.color),
      note: typeof entry?.note === 'string' ? entry.note : '',
      updatedAt: entry?.updatedAt || 0,
    };
  }

  function setMeta(hlId, patch) {
    if (!hlId) return;
    const current = getMeta(hlId);
    metaMap[hlId] = {
      color: patch.color !== undefined ? normalizeColor(patch.color) : current.color,
      note: patch.note !== undefined ? String(patch.note).trim() : current.note,
      updatedAt: Date.now(),
    };
    saveMeta();
    applyMetaToDom(hlId);
    renderHighlightsList();
  }

  function getVisibleMarks(hlId = null) {
    const selector = hlId
      ? `mark.md-perm-highlight[data-hl-id="${escapeAttr(hlId)}"]:not([data-hh-tombstone])`
      : 'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])';
    return Array.from(document.querySelectorAll(selector));
  }

  /* ==========================================================
     Sync Metadata, Merge Note Preservation & DOM Attributes
     ========================================================== */
  function applyMetaToDom(hlId = null) {
    const marks = getVisibleMarks(hlId);
    marks.forEach((mark) => {
      const id = mark.dataset.hlId;
      if (!id) return;
      const meta = getMeta(id);
      if (mark.dataset.hlColor !== meta.color) {
        mark.dataset.hlColor = meta.color;
      }
      const hasNote = Boolean(meta.note && meta.note.trim());
      if (hasNote) {
        if (mark.dataset.hlHasNote !== '1') mark.dataset.hlHasNote = '1';
      } else if (mark.dataset.hlHasNote) {
        delete mark.dataset.hlHasNote;
      }

      const colorLabel = COLOR_MAP[meta.color]?.label || 'Important';
      const wantTitle = hasNote
        ? `${colorLabel} • Has note (Click to edit • Alt+Click to remove)`
        : `${colorLabel} (Click to recolor/note • Alt+Click to remove)`;
      if (mark.title !== wantTitle) {
        mark.title = wantTitle;
      }
    });

    // Put a tiny visual note icon only on the LAST segment of a multi-node highlight
    if (!hlId) {
      const grouped = new Map();
      marks.forEach((m) => {
        const id = m.dataset.hlId;
        if (!grouped.has(id)) grouped.set(id, []);
        grouped.get(id).push(m);
      });
      grouped.forEach((list, id) => {
        const hasNote = Boolean(getMeta(id).note.trim());
        list.forEach((m, idx) => {
          const isEnd = hasNote && idx === list.length - 1;
          if (isEnd) m.dataset.hlNoteEnd = '1';
          else delete m.dataset.hlNoteEnd;
        });
      });
    } else {
      marks.forEach((m, idx) => {
        const hasNote = Boolean(getMeta(hlId).note.trim());
        if (hasNote && idx === marks.length - 1) m.dataset.hlNoteEnd = '1';
        else delete m.dataset.hlNoteEnd;
      });
    }
  }

  function syncHighlightsState({ allowSelBar = false } = {}) {
    loadMetaForCurrentDoc(false);
    const current = readHighlights();
    const prevIds = new Set(prevHighlights.map((h) => h.id));
    const currentIds = new Set(current.map((h) => h.id));
    const disappeared = prevHighlights.filter((h) => !currentIds.has(h.id));
    const added = current.filter((h) => !prevIds.has(h.id));

    let metaDirty = false;
    let brandNewEntry = null;

    if (hasBootstrapped && added.length > 0) {
      added.forEach((entry) => {
        if (metaMap[entry.id]) return;

        // Detect overlapping merge: preserve any sticky notes from replaced highlight(s)
        const overlappingOld = disappeared.filter(
          (old) =>
            typeof old.start === 'number' &&
            typeof old.end === 'number' &&
            typeof entry.start === 'number' &&
            typeof entry.end === 'number' &&
            old.start <= entry.end &&
            old.end >= entry.start
        );

        const mergedNotes = [];
        const seenNotes = new Set();
        overlappingOld.forEach((old) => {
          const oldNote = metaMap[old.id]?.note?.trim();
          if (oldNote && !seenNotes.has(oldNote)) {
            seenNotes.add(oldNote);
            mergedNotes.push(oldNote);
          }
        });

        metaMap[entry.id] = {
          color: activeColor,
          note: mergedNotes.join('\n\n'),
          updatedAt: Date.now(),
        };
        metaDirty = true;
        brandNewEntry = entry;
      });
    } else if (!hasBootstrapped) {
      // Ensure pre-existing highlights default cleanly to theme-matched yellow
      current.forEach((entry) => {
        if (!metaMap[entry.id]) {
          metaMap[entry.id] = { color: DEFAULT_COLOR, note: '', updatedAt: 0 };
          metaDirty = true;
        }
      });
    }

    // Prune metadata only when highlight is gone from BOTH active list and undo history pool
    const historyPoolIds = readHistoryPoolIds();
    Object.keys(metaMap).forEach((id) => {
      if (!currentIds.has(id) && !historyPoolIds.has(id)) {
        delete metaMap[id];
        metaDirty = true;
      }
    });

    if (metaDirty) saveMeta();

    prevHighlights = current;
    hasBootstrapped = true;

    applyMetaToDom(null);
    updateTabBadge(current.length);
    if (activeDrawerTab === 'highlights') {
      renderHighlightsList();
    }

    // Show quick floating swatch bar briefly when user creates a fresh highlight
    if (allowSelBar && brandNewEntry) {
      const targetMark = getVisibleMarks(brandNewEntry.id)[0];
      if (targetMark) showSelectionBar(brandNewEntry.id, targetMark);
    }
  }

  function scheduleSync(opts = {}) {
    if (syncRaf) cancelAnimationFrame(syncRaf);
    syncRaf = requestAnimationFrame(() => {
      syncRaf = null;
      syncHighlightsState(opts);
    });
  }

  /* ==========================================================
     Section Context, Jump & Delete (Undo-Safe via highlight-history.js)
     ========================================================== */
  function getSectionLabelForElement(el) {
    if (!el) return '';
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4')).filter(
      (h) => !h.closest(`#${IDS.tocDrawer}`)
    );
    let nearest = null;
    for (const h of headings) {
      const pos = h.compareDocumentPosition(el);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) {
        nearest = h;
      } else {
        break;
      }
    }
    return nearest ? getHeadingCleanText(nearest) : '';
  }

  function getSectionForHighlightId(hlId) {
    const mark = getVisibleMarks(hlId)[0];
    return getSectionLabelForElement(mark);
  }

  function flashHighlight(hlId) {
    const marks = getVisibleMarks(hlId);
    marks.forEach((mark) => {
      mark.classList.remove('md-hh-flash');
      void mark.offsetWidth;
      mark.classList.add('md-hh-flash');
      setTimeout(() => mark.classList.remove('md-hh-flash'), FLASH_DURATION_MS);
    });
  }

  function jumpToHighlight(hlId) {
    const mark = getVisibleMarks(hlId)[0];
    if (!mark) {
      showToast('Highlight not found in current view');
      return;
    }
    mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => flashHighlight(hlId), 140);
  }

  function removeOrphanHighlight(hlId) {
    // 1. Active highlights storage (md-highlights-v1:<hash>) se remove karein
    try {
      const key = getHighlightKey();
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const next = parsed.filter((h) => h && h.id !== hlId);
          if (next.length) {
            localStorage.setItem(key, JSON.stringify(next));
          } else {
            localStorage.removeItem(key);
          }
        }
      }
    } catch {
      // ignore
    }

    // 2. Undo/Redo history pool aur snapshots se bhi clean karein
    try {
      const hKey = getHistoryKey();
      const hRaw = localStorage.getItem(hKey);
      if (hRaw) {
        const hParsed = JSON.parse(hRaw);
        if (hParsed && typeof hParsed === 'object') {
          if (hParsed.pool && typeof hParsed.pool === 'object') {
            delete hParsed.pool[hlId];
          }
          if (Array.isArray(hParsed.entries)) {
            hParsed.entries = hParsed.entries.map((entry) =>
              Array.isArray(entry) ? entry.filter((id) => id !== hlId) : entry
            );
          }
          localStorage.setItem(hKey, JSON.stringify(hParsed));
        }
      }
    } catch {
      // ignore
    }

    // 3. Meta (color/note) remove karein aur UI update karein
    if (metaMap[hlId]) {
      delete metaMap[hlId];
      saveMeta();
    }

    // Cross-module listeners (e.g. HUD count badge) ko notify karein
    prevHighlights = readHighlights();
    updateTabBadge(prevHighlights.length);
    const hudCount = document.querySelector(`#${IDS.hhGroup} [data-hh-role="count"]`);
    if (hudCount) hudCount.textContent = `${prevHighlights.length} HL`;

    renderHighlightsList();
    showToast('Orphan highlight removed');
  }

  function deleteHighlightViaHistory(hlId) {
    closePopover();
    closeSelBar();

    const mark = getVisibleMarks(hlId)[0];
    if (!mark) {
      // DOM mein highlight na ho to direct storage + history + meta se remove karein
      removeOrphanHighlight(hlId);
      return;
    }

    // Delegate directly to highlight-history.js capture-phase Alt+Click handler
    // so deletion stays 100% undoable (Alt+Z / Ctrl+Z) with tombstone sync!
    const evt = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      altKey: true,
    });
    mark.dispatchEvent(evt);
    scheduleSync();
  }

  /* ==========================================================
     HUD Active-Color Button & Palette Popover
     ========================================================== */
  function injectHudColorButton() {
    const group = document.getElementById(IDS.hhGroup);
    if (!group) return false;

    let btn = document.getElementById(IDS.colorBtn);
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = IDS.colorBtn;
      btn.className = 'md-hud-btn md-st-color-btn';
      btn.setAttribute('aria-label', 'Highlight Color Palette');
      btn.setAttribute('aria-haspopup', 'true');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = `<span class="md-st-swatch-dot" data-color="${activeColor}"></span>`;

      ['mousedown', 'mouseup', 'dblclick'].forEach((ev) =>
        btn.addEventListener(ev, (e) => e.stopPropagation())
      );

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePalette();
      });

      const toggleBtn = group.querySelector('[data-hh-action="toggle"]');
      if (toggleBtn) {
        toggleBtn.insertAdjacentElement('afterend', btn);
      } else {
        group.appendChild(btn);
      }

      // Clicking "N HL" badge opens the drawer straight on Highlights tab
      const countEl = group.querySelector('[data-hh-role="count"]');
      if (countEl && !countEl.dataset.stBound) {
        countEl.dataset.stBound = '1';
        countEl.title = 'Click to open Highlights tab (Alt+Shift+L)';
        countEl.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openHighlightsTab();
        });
      }
    }

    updatePaletteUI();
    return true;
  }

  function updatePaletteUI() {
    const btn = document.getElementById(IDS.colorBtn);
    if (btn) {
      const meta = COLOR_MAP[activeColor] || COLOR_MAP[DEFAULT_COLOR];
      btn.title = `Highlight color: ${meta.label} (Click to switch)`;
      const dot = btn.querySelector('.md-st-swatch-dot');
      if (dot) dot.dataset.color = activeColor;
    }

    const palette = document.getElementById(IDS.palette);
    if (palette) {
      palette.querySelectorAll('.md-st-palette-item').forEach((item) => {
        const isSelected = item.dataset.color === activeColor;
        item.classList.toggle('is-active', isSelected);
        item.setAttribute('aria-pressed', String(isSelected));
      });
    }
  }

  function closePalette() {
    const palette = document.getElementById(IDS.palette);
    if (palette) palette.remove();
    document.getElementById(IDS.colorBtn)?.setAttribute('aria-expanded', 'false');
  }

  function togglePalette(force) {
    const existing = document.getElementById(IDS.palette);
    const willOpen = typeof force === 'boolean' ? force : !existing;
    if (!willOpen) {
      closePalette();
      return;
    }

    closePopover();
    closeSelBar();

    const btn = document.getElementById(IDS.colorBtn);
    const hud = document.getElementById(IDS.hud);
    if (!btn || !hud) return;

    const palette = document.createElement('div');
    palette.id = IDS.palette;
    palette.className = 'md-st-palette';
    palette.setAttribute('role', 'menu');
    palette.setAttribute('aria-label', 'Highlight Colors');

    COLORS.forEach((c) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `md-st-palette-item${c.id === activeColor ? ' is-active' : ''}`;
      item.dataset.color = c.id;
      item.dataset.label = c.label;
      item.setAttribute('aria-label', c.label);
      item.setAttribute('aria-pressed', String(c.id === activeColor));
      item.innerHTML = `<span class="md-st-swatch-dot" data-color="${c.id}"></span>`;
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveActiveColor(c.id);
        closePalette();
        showToast(`Highlighter: ${c.label}`);
      });
      palette.appendChild(item);
    });

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'md-st-palette-drawer-btn';
    openBtn.dataset.label = 'Highlights';
    openBtn.setAttribute('aria-label', 'Open Highlights Tab');
    openBtn.innerHTML = ICONS.note;
    openBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closePalette();
      openHighlightsTab();
    });
    palette.appendChild(openBtn);

    ['mousedown', 'mouseup', 'dblclick'].forEach((ev) =>
      palette.addEventListener(ev, (e) => e.stopPropagation())
    );

    // Mount inside #md-floating-hud so highlight-history.js skips it automatically
    hud.appendChild(palette);
    const hudRect = hud.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const rightOffset = Math.max(0, Math.round(hudRect.right - btnRect.right - 20));
    palette.style.right = `${rightOffset}px`;
    btn.setAttribute('aria-expanded', 'true');
  }

  /* ==========================================================
     Floating Quick-Pick Bar (Right After Selecting Text)
     ========================================================== */
  function closeSelBar() {
    clearTimeout(selBarTimer);
    selBarTimer = null;
    document.getElementById(IDS.selBar)?.remove();
  }

  function showSelectionBar(hlId, anchorEl) {
    closeSelBar();
    if (!anchorEl || document.getElementById(IDS.popover)) return;

    const bar = document.createElement('div');
    bar.id = IDS.selBar;
    bar.className = 'md-st-selbar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Quick highlight actions');

    const currentColor = getMeta(hlId).color;

    COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `md-st-selbar-swatch${c.id === currentColor ? ' is-active' : ''}`;
      btn.title = `${c.label}`;
      btn.setAttribute('aria-label', `Change to ${c.label}`);
      btn.innerHTML = `<span class="md-st-swatch-dot" data-color="${c.id}"></span>`;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setMeta(hlId, { color: c.id });
        saveActiveColor(c.id);
        bar.querySelectorAll('.md-st-selbar-swatch').forEach((s) => s.classList.remove('is-active'));
        btn.classList.add('is-active');
        resetSelBarTimer();
      });
      bar.appendChild(btn);
    });

    const sep = document.createElement('span');
    sep.className = 'md-st-selbar-sep';
    bar.appendChild(sep);

    const noteBtn = document.createElement('button');
    noteBtn.type = 'button';
    noteBtn.className = 'md-st-selbar-btn';
    noteBtn.title = 'Add sticky note';
    noteBtn.setAttribute('aria-label', 'Add sticky note');
    noteBtn.innerHTML = ICONS.note;
    noteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeSelBar();
      openPopover(hlId, anchorEl, true);
    });
    bar.appendChild(noteBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'md-st-selbar-btn is-danger';
    delBtn.title = 'Remove highlight (Alt+Z to undo)';
    delBtn.setAttribute('aria-label', 'Remove highlight');
    delBtn.innerHTML = ICONS.trash;
    delBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteHighlightViaHistory(hlId);
    });
    bar.appendChild(delBtn);

    ['mousedown', 'mouseup', 'dblclick'].forEach((ev) =>
      bar.addEventListener(ev, (e) => e.stopPropagation())
    );

    bar.addEventListener('mouseenter', () => clearTimeout(selBarTimer));
    bar.addEventListener('mouseleave', () => resetSelBarTimer());

    document.body.appendChild(bar);
    positionFloatingBox(bar, anchorEl, 8);
    resetSelBarTimer();
  }

  function resetSelBarTimer() {
    clearTimeout(selBarTimer);
    selBarTimer = setTimeout(closeSelBar, SEL_BAR_TIMEOUT_MS);
  }

  /* ==========================================================
     Sticky Note & Recolor Popover (Click Any Highlight)
     ========================================================== */
  function positionFloatingBox(box, anchorEl, gap = 8) {
    const rect = anchorEl.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left + rect.width / 2 - boxRect.width / 2;
    left = Math.max(10, Math.min(vw - boxRect.width - 10, left));

    let top = rect.top - boxRect.height - gap;
    if (top < 56) {
      top = rect.bottom + gap;
    }
    if (top + boxRect.height > vh - 10) {
      top = Math.max(12, vh - boxRect.height - 12);
    }

    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  }

  function closePopover() {
    activePopoverId = null;
    document.getElementById(IDS.popover)?.remove();
  }

  function openPopover(hlId, anchorEl, focusNote = false) {
    closePalette();
    closeSelBar();
    hideTooltip();

    if (activePopoverId === hlId && document.getElementById(IDS.popover)) {
      closePopover();
      return;
    }

    document.getElementById(IDS.popover)?.remove();
    const targetMark = anchorEl || getVisibleMarks(hlId)[0];
    if (!targetMark) return;

    activePopoverId = hlId;
    const meta = getMeta(hlId);

    const pop = document.createElement('div');
    pop.id = IDS.popover;
    pop.className = 'md-st-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Highlight Options and Note');

    // Row 1: Color swatches + Close
    const topRow = document.createElement('div');
    topRow.className = 'md-st-pop-top';

    const swatches = document.createElement('div');
    swatches.className = 'md-st-pop-swatches';
    COLORS.forEach((c) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `md-st-selbar-swatch${c.id === meta.color ? ' is-active' : ''}`;
      sw.title = c.label;
      sw.setAttribute('aria-label', c.label);
      sw.innerHTML = `<span class="md-st-swatch-dot" data-color="${c.id}"></span>`;
      sw.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setMeta(hlId, { color: c.id });
        swatches.querySelectorAll('.md-st-selbar-swatch').forEach((s) => s.classList.remove('is-active'));
        sw.classList.add('is-active');
      });
      swatches.appendChild(sw);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'md-st-pop-close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closePopover();
    });

    topRow.appendChild(swatches);
    topRow.appendChild(closeBtn);

    // Row 2: Sticky note textarea
    const textarea = document.createElement('textarea');
    textarea.className = 'md-st-note-input';
    textarea.placeholder = 'Write a sticky note or comment… (Ctrl+Enter to save)';
    textarea.rows = 3;
    textarea.value = meta.note;
    textarea.setAttribute('aria-label', 'Sticky note');

    // Row 3: Actions
    const actions = document.createElement('div');
    actions.className = 'md-st-pop-actions';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'md-st-btn md-st-btn-danger';
    delBtn.setAttribute('aria-label', 'Delete highlight');
    delBtn.dataset.label = 'Delete';
    delBtn.innerHTML = ICONS.trash;
    delBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteHighlightViaHistory(hlId);
    });

    const rightBtns = document.createElement('div');
    rightBtns.className = 'md-st-pop-actions-right';

    if (meta.note.trim()) {
      const clearNoteBtn = document.createElement('button');
      clearNoteBtn.type = 'button';
      clearNoteBtn.className = 'md-st-btn md-st-btn-ghost';
      clearNoteBtn.setAttribute('aria-label', 'Clear note');
      clearNoteBtn.dataset.label = 'Clear Note';
      clearNoteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setMeta(hlId, { note: '' });
        showToast('Sticky note cleared');
        closePopover();
      });
      rightBtns.appendChild(clearNoteBtn);
    }

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'md-st-btn md-st-btn-primary';
    saveBtn.setAttribute('aria-label', 'Save note');
    saveBtn.dataset.label = 'Save';

    const commitNote = () => {
      const next = textarea.value.trim();
      setMeta(hlId, { note: next });
      showToast(next ? 'Sticky note saved' : 'Note cleared');
      closePopover();
    };

    saveBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      commitNote();
    });

    textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        commitNote();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closePopover();
      }
    });

    rightBtns.appendChild(saveBtn);
    actions.appendChild(delBtn);
    actions.appendChild(rightBtns);

    pop.appendChild(topRow);
    pop.appendChild(textarea);
    pop.appendChild(actions);

    ['mousedown', 'mouseup', 'dblclick', 'click'].forEach((ev) =>
      pop.addEventListener(ev, (e) => e.stopPropagation())
    );

    document.body.appendChild(pop);
    positionFloatingBox(pop, targetMark, 10);

    if (focusNote) {
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
      }, 20);
    }
  }

  /* ==========================================================
     Note Hover Tooltip (Pure CSS Pseudo-Label: Zero Text Pollution)
     ========================================================== */
  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltipTimer = null;
    document.getElementById(IDS.tooltip)?.remove();
  }

  function showTooltip(mark, noteText) {
    hideTooltip();
    if (!noteText || !noteText.trim() || activePopoverId) return;
    if (document.body.classList.contains('is-alt-pressed')) return;

    const tip = document.createElement('div');
    tip.id = IDS.tooltip;
    tip.className = 'md-st-tooltip';
    tip.dataset.text = noteText.trim().length > 220 ? `${noteText.trim().slice(0, 220)}…` : noteText.trim();
    tip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tip);
    positionFloatingBox(tip, mark, 8);
  }

  /* ==========================================================
     Export Highlights (Markdown & JSON — Copy + Download)
     ========================================================== */
  function getSafeFilenameBase() {
    const firstH = getHeadingCleanText(document.querySelector('h1, h2'));
    const raw = (firstH || document.title || 'markdown-notes').toLowerCase();
    const slug = raw
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    return slug || 'markdown-notes';
  }

  function collectExportItems() {
    return readHighlights().map((h) => {
      const meta = getMeta(h.id);
      const colorInfo = COLOR_MAP[meta.color] || COLOR_MAP[DEFAULT_COLOR];
      return {
        id: h.id,
        color: meta.color,
        label: colorInfo.label,
        emoji: colorInfo.emoji,
        section: getSectionForHighlightId(h.id) || 'General',
        text: h.text.replace(/\s+/g, ' ').trim(),
        note: meta.note.trim(),
        start: h.start ?? 0,
        end: h.end ?? 0,
      };
    });
  }

  function buildMarkdownExport() {
    const items = collectExportItems();
    const title = getHeadingCleanText(document.querySelector('h1')) || document.title || 'Document';
    const stamp = new Date().toISOString().slice(0, 10);

    const lines = [
      `# ${title} — Highlights`,
      '',
      `> Exported on **${stamp}** • **${items.length}** highlight${items.length === 1 ? '' : 's'}`,
      '',
    ];

    // Group sequentially by section while preserving reading order
    let lastSection = null;
    items.forEach((item) => {
      if (item.section !== lastSection) {
        lines.push(`## ${item.section}`);
        lines.push('');
        lastSection = item.section;
      }
      lines.push(`- ${item.emoji} **[${item.label}]** ${item.text}`);
      if (item.note) {
        const noteLines = item.note.split(/\r?\n/).map((l) => `  ${l}`).join('\n');
        lines.push(`  > **Note:**\n${noteLines.replace(/^  /gm, '  > ')}`);
      }
      lines.push('');
    });

    return lines.join('\n').trim() + '\n';
  }

  function buildJsonExport() {
    const items = collectExportItems();
    const title = getHeadingCleanText(document.querySelector('h1')) || document.title || 'Document';
    return JSON.stringify(
      {
        version: 1,
        title,
        exportedAt: new Date().toISOString(),
        count: items.length,
        highlights: items.map(({ emoji, ...rest }) => rest),
      },
      null,
      2
    );
  }

  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(okMsg);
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
      showToast(ok ? okMsg : 'Copy blocked by preview sandbox');
      return ok;
    } catch {
      showToast('Copy failed');
      return false;
    }
  }

  function downloadFile(filename, content, mimeType) {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Download blocked — use Copy .md instead');
    }
  }

  /* ==========================================================
     #md-toc-drawer Upgrade: Outline | Highlights Tab
     ========================================================== */
  function ensureDrawerTabs() {
    const drawer = document.getElementById(IDS.tocDrawer);
    if (!drawer) return false;

    const header = drawer.querySelector('.md-toc-header');
    const search = drawer.querySelector('.md-toc-search');
    const list = drawer.querySelector('.md-toc-list');
    if (!header || !search || !list) return false;

    let tabs = document.getElementById(IDS.tabs);
    if (!tabs) {
      tabs = document.createElement('div');
      tabs.id = IDS.tabs;
      tabs.className = 'md-st-tabs';
      tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = `
        <button type="button" class="md-st-tab" role="tab" data-st-tab="outline" aria-selected="true">Outline</button>
        <button type="button" class="md-st-tab" role="tab" data-st-tab="highlights" aria-selected="false">Highlights <span class="md-st-tab-count" data-st-role="tab-count">0</span></button>
      `;

      tabs.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-st-tab]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        switchDrawerTab(btn.dataset.stTab);
      });

      header.insertAdjacentElement('afterend', tabs);
    }

    let pane = document.getElementById(IDS.hlPane);
    if (!pane) {
      pane = document.createElement('div');
      pane.id = IDS.hlPane;
      pane.className = 'md-st-hl-pane';
      pane.setAttribute('role', 'tabpanel');
      pane.innerHTML = `
        <input type="search" class="md-st-hl-search" placeholder="Filter highlights or notes…" aria-label="Filter highlights or notes" />
        <div class="md-st-filter-row" role="group" aria-label="Filter by color">
          <button type="button" class="md-st-chip is-active" data-st-filter="all">All</button>
          <button type="button" class="md-st-chip" data-st-filter="notes">Notes</button>
          ${COLORS.map(
            (c) =>
              `<button type="button" class="md-st-chip" data-st-filter="${c.id}" title="${c.label}"><span class="md-st-swatch-dot" data-color="${c.id}"></span>${c.short}</button>`
          ).join('')}
        </div>
        <div class="md-st-export-row">
          <button type="button" class="md-st-export-btn" data-st-export="copy-md" title="Copy all highlights as Markdown">${ICONS.copy}<span>Copy .md</span></button>
          <button type="button" class="md-st-export-btn" data-st-export="dl-md" title="Download highlights as .md file">${ICONS.download}<span>.md</span></button>
          <button type="button" class="md-st-export-btn" data-st-export="copy-json" title="Copy highlights as JSON">${ICONS.json}<span>JSON</span></button>
          <button type="button" class="md-st-export-btn" data-st-export="dl-json" title="Download highlights as .json file">${ICONS.download}<span>.json</span></button>
        </div>
        <div class="md-st-hl-list"></div>
      `;

      const hlSearch = pane.querySelector('.md-st-hl-search');
      hlSearch.addEventListener('input', () => renderHighlightsList());

      pane.querySelector('.md-st-filter-row').addEventListener('click', (e) => {
        const chip = e.target.closest('button[data-st-filter]');
        if (!chip) return;
        e.preventDefault();
        activeColorFilter = chip.dataset.stFilter;
        pane.querySelectorAll('.md-st-chip').forEach((el) =>
          el.classList.toggle('is-active', el.dataset.stFilter === activeColorFilter)
        );
        renderHighlightsList();
      });

      pane.querySelector('.md-st-export-row').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-st-export]');
        if (!btn) return;
        e.preventDefault();
        const items = readHighlights();
        if (!items.length) {
          showToast('No highlights to export');
          return;
        }
        const act = btn.dataset.stExport;
        const base = getSafeFilenameBase();
        if (act === 'copy-md') {
          copyText(buildMarkdownExport(), `Copied ${items.length} highlight(s) as Markdown`);
        } else if (act === 'dl-md') {
          downloadFile(`${base}-highlights.md`, buildMarkdownExport(), 'text/markdown;charset=utf-8');
        } else if (act === 'copy-json') {
          copyText(buildJsonExport(), `Copied ${items.length} highlight(s) as JSON`);
        } else if (act === 'dl-json') {
          downloadFile(`${base}-highlights.json`, buildJsonExport(), 'application/json;charset=utf-8');
        }
      });

      pane.querySelector('.md-st-hl-list').addEventListener('click', (e) => {
        const card = e.target.closest('.md-st-hl-card');
        if (!card) return;
        const hlId = card.dataset.hlId;
        const actBtn = e.target.closest('button[data-st-card-action]');
        if (actBtn) {
          e.preventDefault();
          e.stopPropagation();
          const act = actBtn.dataset.stCardAction;
          if (act === 'note') {
            jumpToHighlight(hlId);
            setTimeout(() => {
              const mark = getVisibleMarks(hlId)[0];
              if (mark) openPopover(hlId, mark, true);
            }, 220);
          } else if (act === 'delete') {
            deleteHighlightViaHistory(hlId);
          }
          return;
        }
        jumpToHighlight(hlId);
      });

      drawer.appendChild(pane);
    }

    applyDrawerTabState();
    return true;
  }

  function updateTabBadge(count) {
    const el = document.querySelector(`[data-st-role="tab-count"]`);
    if (el) el.textContent = String(count);
  }

  function applyDrawerTabState() {
    const drawer = document.getElementById(IDS.tocDrawer);
    if (!drawer) return;
    const isHl = activeDrawerTab === 'highlights';

    drawer.dataset.stTab = activeDrawerTab;
    drawer.querySelectorAll('.md-st-tab').forEach((btn) => {
      const active = btn.dataset.stTab === activeDrawerTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const titleStrong = drawer.querySelector('.md-toc-header strong');
    if (titleStrong) titleStrong.textContent = isHl ? 'Highlights' : 'Outline';

    const tocSearch = drawer.querySelector('.md-toc-search');
    const tocList = drawer.querySelector('.md-toc-list');
    const hlPane = document.getElementById(IDS.hlPane);

    if (tocSearch) tocSearch.hidden = isHl;
    if (tocList) tocList.hidden = isHl;
    if (hlPane) hlPane.hidden = !isHl;

    if (isHl) {
      renderHighlightsList();
    }
  }

  function switchDrawerTab(tab) {
    saveDrawerTab(tab);
    applyDrawerTabState();
    if (activeDrawerTab === 'highlights') {
      setTimeout(() => document.querySelector(`#${IDS.hlPane} .md-st-hl-search`)?.focus(), 20);
    } else {
      setTimeout(() => document.querySelector(`#${IDS.tocDrawer} .md-toc-search`)?.focus(), 20);
    }
  }

  function openHighlightsTab() {
    const drawer = document.getElementById(IDS.tocDrawer);
    const tocBtn = document.querySelector(`#${IDS.hud} [data-action="toc"]`);
    saveDrawerTab('highlights');

    if (drawer && drawer.classList.contains('is-open')) {
      ensureDrawerTabs();
      switchDrawerTab('highlights');
      return;
    }

    if (tocBtn) {
      tocBtn.click();
      setTimeout(() => {
        ensureDrawerTabs();
        switchDrawerTab('highlights');
      }, 25);
    }
  }

  function renderHighlightsList() {
    const pane = document.getElementById(IDS.hlPane);
    if (!pane) return;
    const listEl = pane.querySelector('.md-st-hl-list');
    if (!listEl) return;

    const query = (pane.querySelector('.md-st-hl-search')?.value || '').trim().toLowerCase();
    const all = readHighlights();
    updateTabBadge(all.length);

    const filtered = all.filter((h) => {
      const meta = getMeta(h.id);
      if (activeColorFilter === 'notes' && !meta.note.trim()) return false;
      if (
        activeColorFilter !== 'all' &&
        activeColorFilter !== 'notes' &&
        meta.color !== activeColorFilter
      ) {
        return false;
      }
      if (!query) return true;
      const section = getSectionForHighlightId(h.id).toLowerCase();
      return (
        h.text.toLowerCase().includes(query) ||
        meta.note.toLowerCase().includes(query) ||
        section.includes(query)
      );
    });

    if (!filtered.length) {
      const msg = all.length
        ? 'No highlights match your filter.'
        : 'No highlights yet. Select text in the document to highlight it!';
      listEl.innerHTML = `<div class="md-toc-empty">${escapeHtml(msg)}</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((h) => {
        const meta = getMeta(h.id);
        const colorInfo = COLOR_MAP[meta.color] || COLOR_MAP[DEFAULT_COLOR];
        const section = getSectionForHighlightId(h.id);
        const noteHtml = meta.note.trim()
          ? `<div class="md-st-hl-note">${escapeHtml(meta.note)}</div>`
          : '';
        return `
          <div class="md-st-hl-card" data-hl-id="${escapeHtml(h.id)}" data-color="${meta.color}" role="button" tabindex="0">
            <div class="md-st-hl-card-top">
              <span class="md-st-hl-tag">
                <span class="md-st-swatch-dot" data-color="${meta.color}"></span>
                ${escapeHtml(colorInfo.label)}
              </span>
              ${section ? `<span class="md-st-hl-sec" title="${escapeHtml(section)}">§ ${escapeHtml(truncate(section, 26))}</span>` : ''}
            </div>
            <div class="md-st-hl-text">${escapeHtml(truncate(h.text, 170))}</div>
            ${noteHtml}
            <div class="md-st-hl-card-actions">
              <button type="button" class="md-st-mini-btn" data-st-card-action="note" title="${meta.note.trim() ? 'Edit note & color' : 'Add note / recolor'}">${ICONS.note}<span>${meta.note.trim() ? 'Edit Note' : 'Note'}</span></button>
              <button type="button" class="md-st-mini-btn is-danger" data-st-card-action="delete" title="Remove highlight (undoable)">${ICONS.trash}</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ==========================================================
     Event Bindings
     ========================================================== */
  function bindEvents() {
    // 1. After mouseup text selection in document, sync and show quick swatch bar
    document.addEventListener('mouseup', (e) => {
      if (e.button !== 0 || e.altKey) return;
      if (isStudyUI(e.target)) return;
      if (isEditable(e.target)) return;
      setTimeout(() => scheduleSync({ allowSelBar: true }), 40);
    });

    // 2. Click on existing highlight -> open Recolor & Sticky Note popover
    document.addEventListener('click', (e) => {
      if (e.altKey) {
        hideTooltip();
        closePopover();
        closeSelBar();
        setTimeout(() => scheduleSync(), 25);
        return;
      }

      if (isStudyUI(e.target)) return;

      // Click outside floating menus closes them
      if (!e.target.closest?.(`#${IDS.colorBtn}, #${IDS.palette}`)) {
        closePalette();
      }

      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;

      const mark = e.target.closest?.(
        'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])'
      );
      if (mark) {
        // Respect links inside highlighted text
        if (e.target.closest?.('a[href]')) return;
        // Stop bubbling so clicking a highlight inside a cumulative <li> doesn't toggle step
        e.stopPropagation();
        openPopover(mark.dataset.hlId, mark, false);
        return;
      }

      closePopover();
      closeSelBar();
    });

    // 3. Hover note tooltip
    document.addEventListener('mouseover', (e) => {
      const mark = e.target.closest?.(
        'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])'
      );
      if (!mark || isStudyUI(e.target)) return;
      const note = getMeta(mark.dataset.hlId).note;
      if (!note.trim()) return;
      clearTimeout(tooltipTimer);
      tooltipTimer = setTimeout(() => showTooltip(mark, note), 240);
    });

    document.addEventListener('mouseout', (e) => {
      const mark = e.target.closest?.('mark.md-perm-highlight[data-hl-id]');
      if (!mark) return;
      if (mark.contains(e.relatedTarget)) return;
      hideTooltip();
    });

    // 4. Keyboard shortcuts & Escape closing
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.getElementById(IDS.popover)) {
          e.preventDefault();
          e.stopPropagation();
          closePopover();
          return;
        }
        if (document.getElementById(IDS.palette)) {
          e.preventDefault();
          e.stopPropagation();
          closePalette();
          return;
        }
        if (document.getElementById(IDS.selBar)) {
          closeSelBar();
        }
        hideTooltip();
      }

      // Alt+Shift+L opens Highlights tab in drawer
      if (e.altKey && e.shiftKey && !(e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'l') {
        e.preventDefault();
        e.stopPropagation();
        openHighlightsTab();
        return;
      }

      // Re-sync after Undo/Redo/Clear shortcuts
      const k = (e.key || '').toLowerCase();
      if ((k === 'z' || k === 'y' || k === 'h') && (e.altKey || e.ctrlKey || e.metaKey)) {
        setTimeout(() => scheduleSync(), 35);
      }
    });

    // Hide popups on scroll to avoid drifting anchors
    window.addEventListener(
      'scroll',
      () => {
        hideTooltip();
        closeSelBar();
        if (activePopoverId) {
          const mark = getVisibleMarks(activePopoverId)[0];
          const pop = document.getElementById(IDS.popover);
          if (mark && pop) positionFloatingBox(pop, mark, 10);
        }
      },
      { passive: true }
    );

    // Sync after cross-panel storage updates
    window.addEventListener('storage', (e) => {
      if (!e.key) return;
      if (
        e.key.startsWith(HIGHLIGHT_STORAGE_PREFIX) ||
        e.key.startsWith(META_STORAGE_PREFIX)
      ) {
        loadMetaForCurrentDoc(true);
        scheduleSync();
      }
    });

    // Sync on VS Code live Markdown reload
    window.addEventListener('vscode.markdown.updateContent', () => {
      setTimeout(() => {
        injectHudColorButton();
        ensureDrawerTabs();
        loadMetaForCurrentDoc(true);
        scheduleSync();
      }, 65);
    });
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver((mutations) => {
      let needHud = false;
      let needDrawer = false;
      let needHlSync = false;

      for (const m of mutations) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.id === IDS.hhGroup || n.id === IDS.hud || n.querySelector?.(`#${IDS.hhGroup}`)) {
            needHud = true;
          }
          if (n.id === IDS.tocDrawer || n.querySelector?.(`#${IDS.tocDrawer}`)) {
            needDrawer = true;
          }
          if (
            n.matches?.('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])') ||
            n.querySelector?.('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])')
          ) {
            needHlSync = true;
          }
        }
        for (const n of m.removedNodes) {
          if (n.nodeType !== 1) continue;
          if (
            n.matches?.('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])') ||
            n.querySelector?.('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])')
          ) {
            needHlSync = true;
          }
        }
      }

      if (needHud || (document.getElementById(IDS.hhGroup) && !document.getElementById(IDS.colorBtn))) {
        injectHudColorButton();
      }
      if (needDrawer || (document.getElementById(IDS.tocDrawer) && !document.getElementById(IDS.tabs))) {
        ensureDrawerTabs();
      }
      if (needHlSync) {
        scheduleSync();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    loadPrefs();
    loadMetaForCurrentDoc(true);
    injectHudColorButton();
    ensureDrawerTabs();
    syncHighlightsState({ allowSelBar: false });
    bindEvents();
    startObserver();

    let tries = 0;
    const retry = () => {
      const okHud = injectHudColorButton();
      ensureDrawerTabs();
      if (okHud || tries++ >= 25) return;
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