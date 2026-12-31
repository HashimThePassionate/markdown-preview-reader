(() => {
  if (window.__mdHighlightHistoryInitialized) return;
  window.__mdHighlightHistoryInitialized = true;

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
  };

  const HIGHLIGHT_STORAGE_PREFIX = 'md-highlights-v1:';
  const HISTORY_STORAGE_PREFIX = 'md-highlights-history-v1:';
  const HIGHLIGHT_MODE_KEY = 'md-highlight-mode-v1';

  const HL_CONTEXT_LEN = 32;
  const HL_CLEAR_CONFIRM_MS = 3000;
  const MAX_HISTORY_STEPS = 120;
  const FLASH_DURATION_MS = 900;

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON',
  ]);
  const SKIP_IDS = new Set(Object.values(IDS));

  const HIGHLIGHTER_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m9 11-6 6v3h9l3-3"/>
      <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>
    </svg>
  `;

  const UNDO_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M9 14 4 9l5-5"/>
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>
    </svg>
  `;

  const REDO_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m15 14 5-5-5-5"/>
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>
    </svg>
  `;

  const ERASER_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/>
      <path d="M22 21H7"/>
      <path d="m5 11 9 9"/>
    </svg>
  `;

  /* ==========================================================
     Runtime State
     ========================================================== */
  let hlAutoEnabled = true;
  let hhClearArmed = false;
  let hhClearTimer = null;
  let suppressNextClick = false;
  let suppressClickTimer = null;
  let isMutating = false;
  let toastTimer = null;
  let rehydrateTimer = null;
  let bodyObserver = null;
  let cachedDocKey = null;

  // IDs that preview.js may hold in its internal highlightsCache
  // (seeded from localStorage on boot + any unexpected IDs re-injected by preview.js)
  const previewCachedIds = new Set();

  // Per-document history state:
  // { pool: { [id]: hlEntry }, stack: [ [id1, ...], ... ], index: number }
  let historyState = {
    pool: {},
    stack: [[]],
    index: 0,
  };

  /* ==========================================================
     Utilities (Exact Parity with preview.js)
     ========================================================== */
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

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

  function getHighlightStorageKey() {
    return HIGHLIGHT_STORAGE_PREFIX + getDocHash();
  }

  function getHistoryStorageKey() {
    return HISTORY_STORAGE_PREFIX + getDocHash();
  }

  function isExtensionUI(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest(
        `#${IDS.track}, #${IDS.hud}, #${IDS.fontMenu}, #${IDS.themeMenu}, #${IDS.tocDrawer}, #${IDS.tocOverlay}, #${IDS.lightbox}, #${IDS.toast}, #${IDS.tombstones}, #${IDS.hhGroup}, .md-code-header, .md-code-lang, .md-code-dot, .md-code-lang-text, .md-code-actions, .md-anchor-link`
      )
    );
  }

  function isEditableTarget(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
  }

  function truncateLabel(text, maxLen = 28) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return 'highlight';
    return clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
  }

  function escapeAttr(val) {
    if (window.CSS && typeof window.CSS.escape === 'function') {
      return window.CSS.escape(val);
    }
    return String(val).replace(/["\\]/g, '\\$&');
  }

  function generateHighlightId() {
    return `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function getCreatedTimestampFromId(id) {
    const m = /^hl-([0-9a-z]+)-/i.exec(String(id || ''));
    if (!m) return 0;
    const parsed = parseInt(m[1], 36);
    return Number.isFinite(parsed) ? parsed : 0;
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
    }, 1900);
  }

  function withMutationLock(fn) {
    isMutating = true;
    try {
      fn();
    } finally {
      if (bodyObserver) bodyObserver.takeRecords();
      isMutating = false;
    }
  }

  /* ==========================================================
     Storage Helpers (Exact preview.js Format + Deduplicated History)
     ========================================================== */
  function loadHighlightMode() {
    try {
      return localStorage.getItem(HIGHLIGHT_MODE_KEY) !== '0';
    } catch {
      return true;
    }
  }

  function saveHighlightMode(enabled) {
    try {
      localStorage.setItem(HIGHLIGHT_MODE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage restrictions
    }
  }

  function readSavedHighlightsFromStorage() {
    try {
      const raw = localStorage.getItem(getHighlightStorageKey());
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((h) => h && h.id && typeof h.text === 'string') : [];
    } catch {
      return [];
    }
  }

  function writeActiveHighlightsToStorage(list) {
    const key = getHighlightStorageKey();
    try {
      if (!list.length) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(list));
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  function getActiveIds() {
    const ids = historyState.stack[historyState.index];
    return Array.isArray(ids) ? ids : [];
  }

  function getActiveEntries() {
    return getActiveIds()
      .map((id) => historyState.pool[id])
      .filter(Boolean)
      .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  }

  function idsEqual(a, b) {
    if (a.length !== b.length) return false;
    const setB = new Set(b);
    return a.every((id) => setB.has(id));
  }

  function pruneHistoryPool(state) {
    const used = new Set();
    for (const snap of state.stack) {
      for (const id of snap) {
        used.add(id);
      }
    }
    const cleanPool = {};
    used.forEach((id) => {
      if (state.pool[id]) cleanPool[id] = state.pool[id];
    });
    state.pool = cleanPool;
  }

  function persistHistoryState() {
    const key = getHistoryStorageKey();
    while (historyState.stack.length > MAX_HISTORY_STEPS) {
      historyState.stack.shift();
      historyState.index = Math.max(0, historyState.index - 1);
    }
    pruneHistoryPool(historyState);

    try {
      if (historyState.stack.length <= 1 && getActiveIds().length === 0) {
        localStorage.removeItem(key);
        return;
      }
      localStorage.setItem(key, JSON.stringify(historyState));
    } catch {
      // Quota guard: shed oldest history snapshots while keeping current state intact
      while (historyState.stack.length > 2 && historyState.index > 0) {
        historyState.stack.shift();
        historyState.index -= 1;
        pruneHistoryPool(historyState);
        try {
          localStorage.setItem(key, JSON.stringify(historyState));
          return;
        } catch {
          // Continue trimming
        }
      }
    }
  }

  // Seed step-by-step history from pre-existing highlights (created before this add-on)
  // so the user can immediately Undo/Redo them one by one in creation order.
  function buildSeededHistory(savedList) {
    const pool = {};
    savedList.forEach((item) => {
      pool[item.id] = { ...item };
    });

    const ordered = [...savedList].sort((a, b) => {
      const ta = getCreatedTimestampFromId(a.id);
      const tb = getCreatedTimestampFromId(b.id);
      if (ta && tb && ta !== tb) return ta - tb;
      return (a.start ?? 0) - (b.start ?? 0);
    });

    const stack = [[]];
    const running = [];
    for (const item of ordered) {
      running.push(item.id);
      stack.push([...running]);
    }

    return {
      pool,
      stack,
      index: stack.length - 1,
    };
  }

  function loadHistoryForCurrentDocument({ force = false } = {}) {
    const docKey = getHighlightStorageKey();
    if (!force && cachedDocKey === docKey) return;
    cachedDocKey = docKey;

    const savedList = readSavedHighlightsFromStorage();
    savedList.forEach((h) => previewCachedIds.add(h.id));

    let loaded = null;
    try {
      const raw = localStorage.getItem(getHistoryStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed === 'object' &&
          parsed.pool &&
          Array.isArray(parsed.stack) &&
          parsed.stack.length > 0 &&
          typeof parsed.index === 'number'
        ) {
          const safeIndex = clamp(parsed.index, 0, parsed.stack.length - 1);
          const safeStack = parsed.stack.map((snap) =>
            Array.isArray(snap) ? snap.filter((id) => Boolean(parsed.pool[id])) : []
          );
          const activeFromHist = safeStack[safeIndex] || [];
          const savedIds = savedList.map((h) => h.id);
          if (idsEqual(activeFromHist, savedIds)) {
            loaded = {
              pool: parsed.pool,
              stack: safeStack,
              index: safeIndex,
            };
          }
        }
      }
    } catch {
      loaded = null;
    }

    historyState = loaded || buildSeededHistory(savedList);
    persistHistoryState();
  }

  function pushSnapshot(newEntries) {
    // Discard forward redo branch when user creates a brand new action
    if (historyState.index < historyState.stack.length - 1) {
      historyState.stack = historyState.stack.slice(0, historyState.index + 1);
    }

    const nextIds = [];
    for (const entry of newEntries) {
      historyState.pool[entry.id] = { ...entry };
      nextIds.push(entry.id);
    }

    const prevIds = getActiveIds();
    if (idsEqual(prevIds, nextIds)) return false;

    historyState.stack.push(nextIds);
    historyState.index = historyState.stack.length - 1;
    persistHistoryState();
    writeActiveHighlightsToStorage(getActiveEntries());
    return true;
  }

  function describeStepDelta(fromIds, toIds) {
    const fromSet = new Set(fromIds);
    const toSet = new Set(toIds);
    const added = toIds.filter((id) => !fromSet.has(id));
    const removed = fromIds.filter((id) => !toSet.has(id));
    return { added, removed };
  }

  /* ==========================================================
     DOM Text Walker & Highlight Wrapping (Exact preview.js Logic)
     ========================================================== */
  function collectContentTextEntries() {
    const entries = [];
    let cursor = 0;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (
              SKIP_IDS.has(node.id) ||
              SKIP_TAGS.has(node.tagName) ||
              node.classList.contains('md-code-header') ||
              node.classList.contains('md-code-actions') ||
              node.classList.contains('md-anchor-link')
            ) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_SKIP;
          }
          return node.nodeValue && node.nodeValue.length > 0
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        },
      }
    );

    let current;
    while ((current = walker.nextNode())) {
      const len = current.nodeValue.length;
      entries.push({ node: current, start: cursor, end: cursor + len });
      cursor += len;
    }

    return {
      entries,
      fullText: entries.map((e) => e.node.nodeValue).join(''),
    };
  }

  function isNodeAfterOrAt(node, ref) {
    if (node === ref || ref.contains(node)) return true;
    return Boolean(ref.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  function isStrictlyAfter(node, ref) {
    if (node === ref || ref.contains(node)) return false;
    return Boolean(ref.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  function getGlobalOffsetForPoint(container, offset, entries, fullLen) {
    if (!entries.length) return 0;

    if (container.nodeType === Node.TEXT_NODE) {
      const exact = entries.find((e) => e.node === container);
      if (exact) {
        return exact.start + clamp(offset, 0, exact.node.nodeValue.length);
      }
      const next = entries.find((e) => isStrictlyAfter(e.node, container));
      return next ? next.start : fullLen;
    }

    if (container.nodeType === Node.ELEMENT_NODE) {
      const childCount = container.childNodes.length;
      if (offset < childCount) {
        const ref = container.childNodes[offset];
        const found = entries.find((e) => isNodeAfterOrAt(e.node, ref));
        return found ? found.start : fullLen;
      }
      const targetRef = childCount > 0 ? container.childNodes[childCount - 1] : container;
      const next = entries.find((e) => isStrictlyAfter(e.node, targetRef));
      return next ? next.start : fullLen;
    }

    return fullLen;
  }

  function findBestMatchOffset(fullText, entry) {
    const { text, start, prefix = '', suffix = '' } = entry;
    if (!text) return -1;

    if (
      typeof start === 'number' &&
      start >= 0 &&
      start + text.length <= fullText.length &&
      fullText.slice(start, start + text.length) === text
    ) {
      return start;
    }

    let bestIdx = -1;
    let bestScore = -1;
    let searchFrom = 0;

    while (true) {
      const idx = fullText.indexOf(text, searchFrom);
      if (idx === -1) break;

      let score = 0;
      const actualPrefix = fullText.slice(Math.max(0, idx - prefix.length), idx);
      const actualSuffix = fullText.slice(
        idx + text.length,
        Math.min(fullText.length, idx + text.length + suffix.length)
      );

      for (let i = 1; i <= Math.min(prefix.length, actualPrefix.length); i++) {
        if (prefix[prefix.length - i] === actualPrefix[actualPrefix.length - i]) {
          score += 2;
        } else {
          break;
        }
      }

      for (let i = 0; i < Math.min(suffix.length, actualSuffix.length); i++) {
        if (suffix[i] === actualSuffix[i]) {
          score += 2;
        } else {
          break;
        }
      }

      if (typeof start === 'number') {
        score += 1 / (1 + Math.abs(idx - start) / 500);
      }

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }

      searchFrom = idx + 1;
    }

    return bestIdx;
  }

  function unwrapMarkElement(mark) {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    mark.remove();
    parent.normalize();
  }

  function getVisibleHighlightMarks(hlId = null) {
    const selector = hlId
      ? `mark.md-perm-highlight[data-hl-id="${escapeAttr(hlId)}"]:not([data-hh-tombstone])`
      : 'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])';
    return Array.from(document.querySelectorAll(selector));
  }

  function unwrapVisibleById(hlId) {
    withMutationLock(() => {
      getVisibleHighlightMarks(hlId).forEach(unwrapMarkElement);
    });
  }

  function flashHighlightIds(ids) {
    if (!ids.length) return;
    ids.forEach((id) => {
      getVisibleHighlightMarks(id).forEach((mark) => {
        mark.classList.remove('md-hh-flash');
        void mark.offsetWidth;
        mark.classList.add('md-hh-flash');
        setTimeout(() => {
          mark.classList.remove('md-hh-flash');
        }, FLASH_DURATION_MS);
      });
    });
  }

  function wrapGlobalRange(start, end, hlId, entries) {
    const slices = [];
    for (const entry of entries) {
      if (entry.end <= start || entry.start >= end) continue;
      const localStart = Math.max(0, start - entry.start);
      const localEnd = Math.min(entry.node.nodeValue.length, end - entry.start);
      if (localStart >= localEnd) continue;

      const sliceText = entry.node.nodeValue.slice(localStart, localEnd);
      if (sliceText.includes('\n') && sliceText.trim() === '') continue;

      slices.push({ node: entry.node, localStart, localEnd });
    }

    if (!slices.length) return false;

    withMutationLock(() => {
      for (let i = slices.length - 1; i >= 0; i--) {
        let target = slices[i].node;
        const { localStart, localEnd } = slices[i];
        if (!target.parentNode) continue;
        if (target.parentElement?.closest('mark.md-perm-highlight')) continue;

        if (localEnd < target.nodeValue.length) {
          target.splitText(localEnd);
        }
        if (localStart > 0) {
          target = target.splitText(localStart);
        }

        const mark = document.createElement('mark');
        mark.className = 'md-perm-highlight';
        mark.dataset.hlId = hlId;
        mark.title = 'Alt+Click to remove highlight';
        target.parentNode.insertBefore(mark, target);
        mark.appendChild(target);
      }
    });

    return true;
  }

  /* ==========================================================
     Tombstone Sync (Prevents preview.js Stale Cache Resurrection
     & Eliminates MutationObserver Loops Without Editing preview.js)
     ========================================================== */
  function ensureTombstoneContainer() {
    let box = document.getElementById(IDS.tombstones);
    if (!box) {
      box = document.createElement('div');
      box.id = IDS.tombstones;
      box.hidden = true;
      box.setAttribute('aria-hidden', 'true');
      document.body.appendChild(box);
    }
    return box;
  }

  function syncTombstones() {
    const activeSet = new Set(getActiveIds());
    const box = ensureTombstoneContainer();

    withMutationLock(() => {
      // Remove tombstones for any highlight that is currently active
      Array.from(box.querySelectorAll('mark[data-hh-tombstone]')).forEach((el) => {
        const id = el.dataset.hlId;
        if (!id || activeSet.has(id) || !previewCachedIds.has(id)) {
          el.remove();
        }
      });

      // Add empty hidden tombstones for inactive IDs that preview.js may hold in memory
      previewCachedIds.forEach((id) => {
        if (activeSet.has(id)) return;
        const existing = box.querySelector(`mark[data-hl-id="${escapeAttr(id)}"]`);
        if (existing) return;
        const stub = document.createElement('mark');
        stub.className = 'md-perm-highlight';
        stub.dataset.hlId = id;
        stub.dataset.hhTombstone = '1';
        stub.setAttribute('aria-hidden', 'true');
        box.appendChild(stub);
      });
    });
  }

  /* ==========================================================
     Apply Target Snapshot (Minimal DOM Diff — Zero Flicker)
     ========================================================== */
  function applyActiveSnapshotToDom({ flashIds = [] } = {}) {
    const targetEntries = getActiveEntries();
    const targetIdSet = new Set(targetEntries.map((h) => h.id));

    // 1. Unwrap any visible highlights that do NOT belong in target snapshot
    const visibleMarks = getVisibleHighlightMarks();
    const toRemove = new Set();
    visibleMarks.forEach((m) => {
      const id = m.dataset.hlId;
      if (!targetIdSet.has(id)) {
        toRemove.add(id);
      }
    });
    toRemove.forEach((id) => unwrapVisibleById(id));

    // 2. Keep tombstones synced before/after wrapping so preview.js ignores undone IDs
    syncTombstones();

    // 3. Re-wrap only target highlights missing from the visible DOM
    const remainingVisibleIds = new Set(getVisibleHighlightMarks().map((m) => m.dataset.hlId));
    const missing = targetEntries.filter((h) => !remainingVisibleIds.has(h.id));

    if (missing.length > 0) {
      const { entries, fullText } = collectContentTextEntries();
      if (entries.length) {
        const resolved = [];
        for (const h of missing) {
          const idx = findBestMatchOffset(fullText, h);
          if (idx !== -1) {
            resolved.push({ id: h.id, start: idx, end: idx + h.text.length });
          }
        }
        resolved.sort((a, b) => b.start - a.start);
        let lastStart = Infinity;
        for (const r of resolved) {
          const end = Math.min(r.end, lastStart);
          if (r.start >= end) continue;
          wrapGlobalRange(r.start, end, r.id, entries);
          lastStart = r.start;
        }
      }
    }

    if (flashIds.length) {
      flashHighlightIds(flashIds);
    }

    updateHudControls();
  }

  /* ==========================================================
     Highlight Actions (Add, Single Remove, Clear All, Undo, Redo)
     ========================================================== */
  function disarmClearHighlights() {
    hhClearArmed = false;
    clearTimeout(hhClearTimer);
    hhClearTimer = null;
  }

  function setHighlightMode(enabled) {
    hlAutoEnabled = Boolean(enabled);
    saveHighlightMode(hlAutoEnabled);
    updateHudControls();
    showToast(
      hlAutoEnabled
        ? 'Auto-Highlight ON — select text to highlight'
        : 'Auto-Highlight PAUSED (Alt+H to resume)'
    );
  }

  function highlightFromCurrentSelection() {
    if (!hlAutoEnabled) return;

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;

    const range = sel.getRangeAt(0);
    const rawSelected = sel.toString();
    if (!rawSelected || !rawSelected.trim()) return;

    const startEl =
      range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    const endEl =
      range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement;

    if (isExtensionUI(startEl) || isExtensionUI(endEl)) return;
    if (
      startEl?.closest('input, textarea, select, button') ||
      endEl?.closest('input, textarea, select, button')
    ) {
      return;
    }

    const { entries, fullText } = collectContentTextEntries();
    if (!entries.length) return;

    let start = getGlobalOffsetForPoint(range.startContainer, range.startOffset, entries, fullText.length);
    let end = getGlobalOffsetForPoint(range.endContainer, range.endOffset, entries, fullText.length);
    if (start > end) [start, end] = [end, start];

    const slice = fullText.slice(start, end);
    const leadTrim = slice.length - slice.trimStart().length;
    const trailTrim = slice.length - slice.trimEnd().length;
    start += leadTrim;
    end -= trailTrim;
    if (start >= end) return;

    const current = getActiveEntries();
    const overlapping = current.filter(
      (h) => typeof h.start === 'number' && typeof h.end === 'number' && h.start <= end && h.end >= start
    );

    if (overlapping.length > 0) {
      start = Math.min(start, ...overlapping.map((h) => h.start));
      end = Math.max(end, ...overlapping.map((h) => h.end));
      overlapping.forEach((h) => unwrapVisibleById(h.id));
    }

    const remaining = current.filter((h) => !overlapping.some((o) => o.id === h.id));
    const fresh = overlapping.length > 0 ? collectContentTextEntries() : { entries, fullText };
    const text = fresh.fullText.slice(start, end);
    if (!text.trim()) return;

    const hlEntry = {
      id: generateHighlightId(),
      text,
      start,
      end,
      prefix: fresh.fullText.slice(Math.max(0, start - HL_CONTEXT_LEN), start),
      suffix: fresh.fullText.slice(end, Math.min(fresh.fullText.length, end + HL_CONTEXT_LEN)),
    };

    const wrapped = wrapGlobalRange(start, end, hlEntry.id, fresh.entries);
    if (!wrapped) return;

    remaining.push(hlEntry);
    remaining.sort((a, b) => a.start - b.start);

    pushSnapshot(remaining);
    syncTombstones();
    disarmClearHighlights();
    updateHudControls();

    // Prevent trailing click event from toggling a cumulative bullet/step inside <li>
    suppressNextClick = true;
    clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressNextClick = false;
    }, 260);

    sel.removeAllRanges();
  }

  function removeSingleHighlight(hlId) {
    const current = getActiveEntries();
    const removedItem = current.find((h) => h.id === hlId);
    if (!removedItem) return;

    const updated = current.filter((h) => h.id !== hlId);
    pushSnapshot(updated);
    disarmClearHighlights();
    applyActiveSnapshotToDom();

    showToast(`Removed "${truncateLabel(removedItem.text)}" • Alt+Z to undo`);
  }

  function clearAllHighlights() {
    const count = getActiveIds().length;
    if (count === 0) {
      showToast('No highlights to clean');
      return;
    }

    pushSnapshot([]);
    disarmClearHighlights();
    applyActiveSnapshotToDom();

    showToast(`Cleaned ${count} highlight${count === 1 ? '' : 's'} • Alt+Z to undo`);
  }

  function handleClearHighlightsClick() {
    const count = getActiveIds().length;
    if (count === 0) return;

    if (!hhClearArmed) {
      hhClearArmed = true;
      updateHudControls();
      showToast(`Click again to clean ALL ${count} highlight${count === 1 ? '' : 's'}`);
      clearTimeout(hhClearTimer);
      hhClearTimer = setTimeout(() => {
        hhClearArmed = false;
        updateHudControls();
      }, HL_CLEAR_CONFIRM_MS);
      return;
    }

    clearAllHighlights();
  }

  function undoHighlight() {
    if (historyState.index <= 0) {
      showToast('Nothing to undo');
      return;
    }

    const fromIds = [...getActiveIds()];
    historyState.index -= 1;
    const toIds = [...getActiveIds()];

    persistHistoryState();
    writeActiveHighlightsToStorage(getActiveEntries());
    disarmClearHighlights();

    const { added, removed } = describeStepDelta(fromIds, toIds);
    applyActiveSnapshotToDom({ flashIds: added });

    const activeCount = toIds.length;
    if (removed.length === 1 && added.length === 0) {
      const label = truncateLabel(historyState.pool[removed[0]]?.text);
      showToast(`Undo: removed "${label}" (${activeCount} left)`);
    } else if (added.length === 1 && removed.length === 0) {
      const label = truncateLabel(historyState.pool[added[0]]?.text);
      showToast(`Undo: restored "${label}" (${activeCount} HL)`);
    } else if (added.length > 1 && removed.length === 0) {
      showToast(`Undo: restored all ${added.length} highlights`);
    } else if (removed.length > 1 && added.length === 0) {
      showToast(`Undo: removed ${removed.length} highlights (${activeCount} left)`);
    } else {
      showToast(`Undo applied (${activeCount} HL)`);
    }
  }

  function redoHighlight() {
    if (historyState.index >= historyState.stack.length - 1) {
      showToast('Nothing to redo');
      return;
    }

    const fromIds = [...getActiveIds()];
    historyState.index += 1;
    const toIds = [...getActiveIds()];

    persistHistoryState();
    writeActiveHighlightsToStorage(getActiveEntries());
    disarmClearHighlights();

    const { added, removed } = describeStepDelta(fromIds, toIds);
    applyActiveSnapshotToDom({ flashIds: added });

    const activeCount = toIds.length;
    if (added.length === 1 && removed.length === 0) {
      const label = truncateLabel(historyState.pool[added[0]]?.text);
      showToast(`Redo: restored "${label}" (${activeCount} HL)`);
    } else if (removed.length === 1 && added.length === 0) {
      const label = truncateLabel(historyState.pool[removed[0]]?.text);
      showToast(`Redo: removed "${label}" (${activeCount} left)`);
    } else if (removed.length > 1 && added.length === 0) {
      showToast(`Redo: cleaned all ${removed.length} highlights`);
    } else if (added.length > 1 && removed.length === 0) {
      showToast(`Redo: restored ${added.length} highlights (${activeCount} HL)`);
    } else {
      showToast(`Redo applied (${activeCount} HL)`);
    }
  }

  /* ==========================================================
     HUD Injection & Controls (Zero Edits to preview.js)
     ========================================================== */
  function buildStepPreviewTooltip(direction) {
    const targetIdx = direction < 0 ? historyState.index - 1 : historyState.index + 1;
    if (targetIdx < 0 || targetIdx >= historyState.stack.length) {
      return direction < 0
        ? 'No highlight steps to undo (Alt+Z)'
        : 'No highlight steps to redo (Alt+Y)';
    }

    const fromIds = getActiveIds();
    const toIds = historyState.stack[targetIdx] || [];
    const { added, removed } = describeStepDelta(fromIds, toIds);
    const remainingSteps =
      direction < 0 ? historyState.index : historyState.stack.length - 1 - historyState.index;
    const shortcut = direction < 0 ? 'Alt+Z / Ctrl+Z' : 'Alt+Y / Ctrl+Y';

    if (direction < 0) {
      if (removed.length === 1 && added.length === 0) {
        return `Undo: remove "${truncateLabel(historyState.pool[removed[0]]?.text, 22)}" (${shortcut}) — ${remainingSteps} left`;
      }
      if (added.length === 1 && removed.length === 0) {
        return `Undo: restore "${truncateLabel(historyState.pool[added[0]]?.text, 22)}" (${shortcut}) — ${remainingSteps} left`;
      }
      if (added.length > 1 && removed.length === 0) {
        return `Undo: restore all ${added.length} highlights (${shortcut})`;
      }
      return `Undo highlight step (${shortcut}) — ${remainingSteps} left`;
    }

    if (added.length === 1 && removed.length === 0) {
      return `Redo: restore "${truncateLabel(historyState.pool[added[0]]?.text, 22)}" (${shortcut}) — ${remainingSteps} left`;
    }
    if (removed.length === 1 && added.length === 0) {
      return `Redo: remove "${truncateLabel(historyState.pool[removed[0]]?.text, 22)}" (${shortcut}) — ${remainingSteps} left`;
    }
    if (removed.length > 1 && added.length === 0) {
      return `Redo: clean all ${removed.length} highlights (${shortcut})`;
    }
    return `Redo highlight step (${shortcut}) — ${remainingSteps} left`;
  }

  function injectHudGroup() {
    const hud = document.getElementById(IDS.hud);
    if (!hud) return false;

    const body = hud.querySelector('.md-hud-body');
    if (!body) return false;

    let group = document.getElementById(IDS.hhGroup);
    if (!group) {
      group = document.createElement('div');
      group.id = IDS.hhGroup;
      group.className = 'md-hh-group';
      group.innerHTML = `
        <span class="md-hh-count" data-hh-role="count" title="Active highlights"></span>
        <button type="button" class="md-hud-btn md-hh-toggle-btn" data-hh-action="toggle" aria-label="Toggle Auto-Highlight" aria-pressed="true">${HIGHLIGHTER_ICON_SVG}</button>
        <button type="button" class="md-hud-btn md-hh-undo-btn" data-hh-action="undo" aria-label="Undo highlight" disabled>${UNDO_ICON_SVG}</button>
        <button type="button" class="md-hud-btn md-hh-redo-btn" data-hh-action="redo" aria-label="Redo highlight" disabled>${REDO_ICON_SVG}</button>
        <button type="button" class="md-hud-btn md-hh-clear-btn" data-hh-action="clear" aria-label="Clean all highlights" disabled>${ERASER_ICON_SVG}</button>
      `;

      // Keep interactions strictly isolated from preview.js
      ['mousedown', 'mouseup', 'dblclick'].forEach((evName) => {
        group.addEventListener(evName, (e) => {
          e.stopPropagation();
        });
      });

      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-hh-action]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        if (btn.disabled) return;

        const action = btn.dataset.hhAction;
        if (action === 'toggle') {
          setHighlightMode(!hlAutoEnabled);
        } else if (action === 'undo') {
          undoHighlight();
        } else if (action === 'redo') {
          redoHighlight();
        } else if (action === 'clear') {
          handleClearHighlightsClick();
        }
      });

      const origClear = body.querySelector('[data-action="hl-clear"]');
      const divider = body.querySelector('.md-hud-divider');
      if (origClear && origClear.parentElement === body) {
        origClear.insertAdjacentElement('afterend', group);
      } else if (divider && divider.parentElement === body) {
        body.insertBefore(group, divider);
      } else {
        body.prepend(group);
      }
    }

    updateHudControls();
    return true;
  }

  function updateHudControls() {
    const group = document.getElementById(IDS.hhGroup);
    if (!group) return;

    const count = getActiveIds().length;
    const undoSteps = historyState.index;
    const redoSteps = Math.max(0, historyState.stack.length - 1 - historyState.index);

    const countEl = group.querySelector('[data-hh-role="count"]');
    const toggleBtn = group.querySelector('[data-hh-action="toggle"]');
    const undoBtn = group.querySelector('[data-hh-action="undo"]');
    const redoBtn = group.querySelector('[data-hh-action="redo"]');
    const clearBtn = group.querySelector('[data-hh-action="clear"]');

    if (countEl) {
      if (count > 0 || redoSteps > 0) {
        countEl.textContent = count > 0 ? `${count} HL` : '0 HL';
        countEl.title = `${count} active • ${undoSteps} undo / ${redoSteps} redo step(s)`;
        countEl.classList.add('is-visible');
        countEl.classList.toggle('is-empty-with-redo', count === 0 && redoSteps > 0);
      } else {
        countEl.textContent = '';
        countEl.classList.remove('is-visible', 'is-empty-with-redo');
      }
    }

    if (toggleBtn) {
      toggleBtn.classList.toggle('is-hl-on', hlAutoEnabled);
      toggleBtn.setAttribute('aria-pressed', String(hlAutoEnabled));
      toggleBtn.title = hlAutoEnabled
        ? 'Auto-Highlight ON (Alt+H to pause)'
        : 'Auto-Highlight OFF (Alt+H to enable)';
    }

    if (undoBtn) {
      undoBtn.disabled = undoSteps <= 0;
      undoBtn.classList.toggle('has-hh-steps', undoSteps > 0);
      undoBtn.title = buildStepPreviewTooltip(-1);
    }

    if (redoBtn) {
      redoBtn.disabled = redoSteps <= 0;
      redoBtn.classList.toggle('has-hh-steps', redoSteps > 0);
      redoBtn.title = buildStepPreviewTooltip(1);
    }

    if (clearBtn) {
      clearBtn.disabled = count === 0;
      clearBtn.classList.toggle('has-highlights', count > 0 && !hhClearArmed);
      clearBtn.classList.toggle('is-confirming', count > 0 && hhClearArmed);

      if (count > 0 && hhClearArmed) {
        if (clearBtn.dataset.mode !== 'confirm') {
          clearBtn.textContent = '?';
          clearBtn.dataset.mode = 'confirm';
        }
        clearBtn.title = 'Click again to clean ALL highlights (Esc to cancel, undoable)';
      } else {
        if (clearBtn.dataset.mode !== 'eraser') {
          clearBtn.innerHTML = ERASER_ICON_SVG;
          clearBtn.dataset.mode = 'eraser';
        }
        clearBtn.title =
          count > 0
            ? `Clean all ${count} highlight${count === 1 ? '' : 's'} (Alt+Shift+H, undoable)`
            : 'No highlights to clean';
      }
    }
  }

  /* ==========================================================
     Global Capture-Phase Event Delegation (Overrides Only Highlight Paths)
     ========================================================== */
  function bindCaptureListeners() {
    // 1. Intercept text-selection highlight creation before preview.js handles it
    document.addEventListener(
      'mouseup',
      (event) => {
        if (event.button !== 0 || event.altKey) return;
        if (isExtensionUI(event.target)) return;
        if (
          event.target?.closest?.(
            'input, textarea, select, button, .md-code-header, .md-code-actions, .md-anchor-link'
          )
        ) {
          return;
        }
        // Keep double-click copy on inline `code` 100% intact
        if (event.detail >= 2 && event.target?.closest?.('code:not(pre code)')) {
          return;
        }

        event.stopImmediatePropagation();

        if (!hlAutoEnabled) return;
        setTimeout(() => {
          highlightFromCurrentSelection();
        }, 10);
      },
      true
    );

    // 2. Intercept Alt+Click single highlight removal & post-selection click suppression
    document.addEventListener(
      'click',
      (event) => {
        if (isExtensionUI(event.target)) {
          // Safeguard if someone ever triggers original preview.js hl-toggle / hl-clear
          const origToggle = event.target.closest?.('[data-action="hl-toggle"]');
          if (origToggle) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            setHighlightMode(!hlAutoEnabled);
            return;
          }
          const origClear = event.target.closest?.('[data-action="hl-clear"]');
          if (origClear) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            handleClearHighlightsClick();
            return;
          }
          return;
        }

        if (event.altKey) {
          const mark = event.target?.closest?.(
            'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])'
          );
          if (mark) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            removeSingleHighlight(mark.dataset.hlId);
            return;
          }
        }

        if (hhClearArmed) {
          disarmClearHighlights();
          updateHudControls();
        }

        if (suppressNextClick) {
          suppressNextClick = false;
          event.stopPropagation();
          event.stopImmediatePropagation();
        }
      },
      true
    );

    // 3. Capture-phase shortcuts (Alt+Z / Ctrl+Z Undo, Alt+Y / Alt+Shift+Z / Ctrl+Y / Ctrl+Shift+Z Redo)
    document.addEventListener(
      'keydown',
      (event) => {
        const lbOpen = Boolean(document.getElementById(IDS.lightbox)?.classList.contains('is-open'));
        const fontOpen = Boolean(document.getElementById(IDS.fontMenu)?.classList.contains('is-open'));
        const themeOpen = Boolean(document.getElementById(IDS.themeMenu)?.classList.contains('is-open'));
        const tocOpen = Boolean(document.getElementById(IDS.tocDrawer)?.classList.contains('is-open'));

        if (event.key === 'Escape' && hhClearArmed && !lbOpen && !fontOpen && !themeOpen && !tocOpen) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          disarmClearHighlights();
          updateHudControls();
          showToast('Clean cancelled');
          return;
        }

        if (lbOpen) return;

        const key = (event.key || '').toLowerCase();
        const modCtrlOrMeta = event.ctrlKey || event.metaKey;

        // Highlight mode / clear-all shortcuts (keep exact original bindings, now undoable)
        if (event.altKey && event.shiftKey && !modCtrlOrMeta && key === 'h') {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          clearAllHighlights();
          return;
        }

        if (event.altKey && !event.shiftKey && !modCtrlOrMeta && key === 'h') {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          setHighlightMode(!hlAutoEnabled);
          return;
        }

        // Undo / Redo shortcuts (Alt+Z / Alt+Y / Alt+Shift+Z always; Ctrl/Cmd+Z / Y outside text inputs)
        const altUndo = event.altKey && !event.shiftKey && !modCtrlOrMeta && key === 'z';
        const altRedo =
          event.altKey && !modCtrlOrMeta && ((key === 'y' && !event.shiftKey) || (key === 'z' && event.shiftKey));

        const inEditable = isEditableTarget(event.target);
        const ctrlUndo = modCtrlOrMeta && !event.altKey && !event.shiftKey && key === 'z' && !inEditable;
        const ctrlRedo =
          modCtrlOrMeta &&
          !event.altKey &&
          ((key === 'y' && !event.shiftKey) || (key === 'z' && event.shiftKey)) &&
          !inEditable;

        if (altUndo || ctrlUndo) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          undoHighlight();
          return;
        }

        if (altRedo || ctrlRedo) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          redoHighlight();
        }
      },
      true
    );

    // 4. Sync on VS Code live Markdown content reload
    window.addEventListener('vscode.markdown.updateContent', () => {
      clearTimeout(rehydrateTimer);
      loadHistoryForCurrentDocument({ force: false });
      syncTombstones();
      rehydrateTimer = setTimeout(() => {
        injectHudGroup();
        loadHistoryForCurrentDocument({ force: false });
        applyActiveSnapshotToDom();
      }, 35);
    });
  }

  /* ==========================================================
     Microtask Mutation Guard (Catches Stale preview.js Marks Instantly)
     ========================================================== */
  function startBodyObserver() {
    if (bodyObserver || !document.body) return;

    bodyObserver = new MutationObserver((mutations) => {
      if (isMutating) return;

      const activeSet = new Set(getActiveIds());
      const staleIdsToUnwrap = new Set();
      let needHudInject = false;
      let needTombstoneCheck = false;

      for (const m of mutations) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;

          if (n.id === IDS.hud || n.querySelector?.(`#${IDS.hud}`)) {
            needHudInject = true;
          }

          if (n.matches?.('mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])')) {
            const id = n.dataset.hlId;
            if (id && !activeSet.has(id)) {
              staleIdsToUnwrap.add(id);
              previewCachedIds.add(id);
              needTombstoneCheck = true;
            }
          }

          if (n.querySelectorAll) {
            const nested = n.querySelectorAll(
              'mark.md-perm-highlight[data-hl-id]:not([data-hh-tombstone])'
            );
            nested.forEach((mark) => {
              const id = mark.dataset.hlId;
              if (id && !activeSet.has(id)) {
                staleIdsToUnwrap.add(id);
                previewCachedIds.add(id);
                needTombstoneCheck = true;
              }
            });
          }
        }
      }

      if (staleIdsToUnwrap.size > 0) {
        staleIdsToUnwrap.forEach((id) => unwrapVisibleById(id));
      }

      if (needTombstoneCheck || !document.getElementById(IDS.tombstones)) {
        syncTombstones();
      }

      if (needHudInject || (document.getElementById(IDS.hud) && !document.getElementById(IDS.hhGroup))) {
        injectHudGroup();
      }
    });

    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    hlAutoEnabled = loadHighlightMode();
    loadHistoryForCurrentDocument({ force: true });
    syncTombstones();
    applyActiveSnapshotToDom();
    injectHudGroup();
    bindCaptureListeners();
    startBodyObserver();

    // Retry briefly in case preview.js mounts #md-floating-hud slightly after DOMContentLoaded
    let attempts = 0;
    const retry = () => {
      if (injectHudGroup() || attempts++ >= 25) return;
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
