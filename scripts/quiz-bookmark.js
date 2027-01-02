(() => {
  'use strict';

  if (window.__mdQuizBookmarkInitialized) return;
  window.__mdQuizBookmarkInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Precompiled Regexes
     ========================================================================== */
  const IDS = Object.freeze({
    hud: 'md-floating-hud',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    hudGroup: 'md-qb-hud-group',
    resumeToast: 'md-qb-resume-toast',
    quizPill: 'md-qb-quiz-pill',
    tocDrawer: 'md-toc-drawer',
    stTabs: 'md-st-tabs',
    stHlPane: 'md-st-hl-pane',
    bmTabBtn: 'md-qb-bm-tab-btn',
    bmPane: 'md-qb-bm-pane',
  });

  const SCROLL_STORAGE_PREFIX = 'md-bookmark-scroll-v1:';
  const PINS_STORAGE_PREFIX = 'md-bookmark-pins-v1:';
  const COLLAPSE_STORAGE_PREFIX = 'md-collapsed-headings-v1:';
  const MIN_RESUME_PX = 120;
  const TOAST_MS = 1900;
  const RESUME_TOAST_MS = 9000;
  const SCROLL_SAVE_DEBOUNCE_MS = 250;

  const EXTENSION_UI_SELECTOR =
    '#md-floating-hud, #md-toc-drawer, #md-font-menu, #md-theme-menu, #md-lightbox, #md-toast, #md-st-popover, #md-st-palette, #md-st-selbar, #md-rc-search-bar, #md-qb-resume-toast, #md-qb-quiz-pill';
  const EDITABLE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
  const ISOLATE_EVENTS = ['mousedown', 'mouseup', 'dblclick'];

  const HTML_ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  });
  const HTML_ESCAPE_RE = /[&<>"']/g;
  const ANSWER_PREFIX_RE = /^(A|Answer)\s*:/i;
  const HEADING_LEVEL_RE = /^H([1-6])$/;

  const ICONS = Object.freeze({
    quiz: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    bookmark: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
    trash: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    chevron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
  });

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  let quizMode = false;
  let bmTabActive = false;
  let toastTimer = null;
  let resumeTimer = null;
  let scrollSaveTimer = null;
  let resumeCheckedForKey = null;
  let bodyObserver = null;
  let rehydrateTimer = null;

  /* ==========================================================================
     3. Utility Helpers (Matches preview.js Doc Hash)
     ========================================================================== */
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
    let text = '';
    const nodes = headingEl.childNodes;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.nodeType === 1 && (n.classList.contains('md-anchor-link') || n.classList.contains('md-qb-collapse-btn'))) {
        continue;
      }
      text += n.textContent;
    }
    return text.trim();
  }

  function getDocHash() {
    const firstHeading = getHeadingCleanText(document.querySelector('h1, h2'));
    const title = document.title || '';
    const path = window.location.pathname || 'default';
    return hashString(`${path}|${title}|${firstHeading}`);
  }

  const getScrollKey = () => SCROLL_STORAGE_PREFIX + getDocHash();
  const getPinsKey = () => PINS_STORAGE_PREFIX + getDocHash();
  const getCollapseKey = () => COLLAPSE_STORAGE_PREFIX + getDocHash();

  function getScrollContainer() {
    const candidates = [document.scrollingElement, document.documentElement, document.body];
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el && el.scrollHeight - el.clientHeight > 20) return el;
    }
    return document.scrollingElement || document.documentElement;
  }

  function getCurrentScrollY() {
    const el = getScrollContainer();
    return Math.round(el ? el.scrollTop : window.scrollY || 0);
  }

  function getScrollPct(y = getCurrentScrollY()) {
    const el = getScrollContainer();
    const maxScroll = Math.max(1, (el?.scrollHeight || 1) - (el?.clientHeight || window.innerHeight));
    return Math.min(100, Math.max(0, Math.round((y / maxScroll) * 100)));
  }

  function scrollToY(y) {
    const el = getScrollContainer();
    if (el && el !== document.documentElement && el !== document.body) {
      el.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  function isEditable(target) {
    return Boolean(target && target.closest && target.closest(EDITABLE_SELECTOR));
  }

  function isExtensionUI(node) {
    const el = node?.nodeType === 1 ? node : node?.parentElement;
    return Boolean(el?.closest && el.closest(EXTENSION_UI_SELECTOR));
  }

  const stopEvent = (e) => e.stopPropagation();

  function isolateEvents(el, events = ISOLATE_EVENTS) {
    for (let i = 0; i < events.length; i++) {
      el.addEventListener(events[i], stopEvent);
    }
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

  /* ==========================================================================
     4. Flashcard / Quiz Mode + Stats Pill
     ========================================================================== */
  function getQuizAnswers() {
    return Array.from(document.querySelectorAll('.md-qb-answer')).filter((el) => !isExtensionUI(el));
  }

  function updateQuizPill() {
    let pill = document.getElementById(IDS.quizPill);
    if (!quizMode) {
      pill?.remove();
      return;
    }

    if (!pill && document.body) {
      pill = document.createElement('div');
      pill.id = IDS.quizPill;
      pill.className = 'md-qb-quiz-pill';
      pill.setAttribute('role', 'region');
      pill.setAttribute('aria-label', 'Quiz mode controls');
      pill.innerHTML = `
        <span class="md-qb-pill-stat" data-qb-role="stat">0/0 revealed</span>
        <button type="button" class="md-qb-pill-btn" data-qb-act="reveal-all">Reveal All</button>
        <button type="button" class="md-qb-pill-btn" data-qb-act="hide-all">Hide All</button>
        <button type="button" class="md-qb-pill-btn is-close" data-qb-act="close" title="Exit Quiz Mode (Alt+Q)" aria-label="Exit Quiz Mode">×</button>
      `;

      isolateEvents(pill);

      pill.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-qb-act]');
        if (!btn) return;
        e.stopPropagation();
        const act = btn.dataset.qbAct;
        if (act === 'reveal-all') {
          getQuizAnswers().forEach((el) => el.classList.add('is-revealed'));
          updateQuizPill();
        } else if (act === 'hide-all') {
          getQuizAnswers().forEach((el) => el.classList.remove('is-revealed'));
          updateQuizPill();
        } else if (act === 'close') {
          toggleQuizMode();
        }
      });

      document.body.appendChild(pill);
    }

    if (!pill) return;
    const answers = getQuizAnswers();
    const total = answers.length;
    let revealed = 0;
    for (let i = 0; i < total; i++) {
      if (answers[i].classList.contains('is-revealed')) revealed++;
    }

    const statEl = pill.querySelector('[data-qb-role="stat"]');
    if (statEl) {
      statEl.textContent = total ? `${revealed}/${total} revealed` : 'No answers detected';
    }

    const revealBtn = pill.querySelector('[data-qb-act="reveal-all"]');
    const hideBtn = pill.querySelector('[data-qb-act="hide-all"]');
    if (revealBtn) revealBtn.disabled = total === 0 || revealed === total;
    if (hideBtn) hideBtn.disabled = total === 0 || revealed === 0;
  }

  function clearQuizAnswers() {
    document.querySelectorAll('.md-qb-answer').forEach((el) => {
      if (el.dataset.qbWrapped === '1') {
        const parent = el.parentNode;
        if (!parent) return;
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
        parent.normalize();
      } else {
        el.classList.remove('md-qb-answer', 'is-revealed');
      }
    });
  }

  function applyQuizMode() {
    clearQuizAnswers();
    if (!quizMode) {
      updateQuizPill();
      return;
    }

    // 1. Blockquotes & definition descriptions
    document.querySelectorAll('blockquote, dd').forEach((el) => {
      if (!isExtensionUI(el)) el.classList.add('md-qb-answer');
    });

    // 2. "A: / Answer:" lines and "**Term:** definition" bullets
    document.querySelectorAll('li, p').forEach((el) => {
      if (isExtensionUI(el) || el.closest('blockquote')) return;
      if (el.querySelector('.md-qb-answer')) return;

      const text = (el.textContent || '').trim();
      if (ANSWER_PREFIX_RE.test(text)) {
        el.classList.add('md-qb-answer');
        return;
      }

      const firstStrong = el.firstElementChild;
      if (firstStrong && firstStrong.tagName === 'STRONG') {
        const nextNodes = [];
        let node = firstStrong.nextSibling;
        while (node) {
          if (node.nodeType === 1 && (node.tagName === 'UL' || node.tagName === 'OL')) break;
          nextNodes.push(node);
          node = node.nextSibling;
        }
        let trailingText = '';
        for (let i = 0; i < nextNodes.length; i++) {
          trailingText += nextNodes[i].textContent || '';
        }
        if (trailingText.trim().length > 0) {
          const span = document.createElement('span');
          span.className = 'md-qb-answer';
          span.dataset.qbWrapped = '1';
          for (let i = 0; i < nextNodes.length; i++) {
            span.appendChild(nextNodes[i]);
          }
          el.appendChild(span);
        }
      }
    });

    updateQuizPill();
  }

  function toggleQuizMode() {
    quizMode = !quizMode;
    applyQuizMode();
    syncHudButtons();
    showToast(quizMode ? 'Quiz Mode ON — click blurred answers to reveal' : 'Quiz Mode OFF');
  }

  /* ==========================================================================
     5. Auto-Scroll Resume + Multiple Bookmark Pins
     ========================================================================== */
  function readSavedScroll() {
    try {
      const raw = localStorage.getItem(getScrollKey());
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveScrollPosition({ notify = false } = {}) {
    const y = getCurrentScrollY();
    const pct = getScrollPct(y);

    try {
      localStorage.setItem(getScrollKey(), JSON.stringify({ y, pct, ts: Date.now() }));
    } catch {
      // Ignore storage quota errors
    }

    if (notify) {
      showToast(`Bookmark saved (${pct}%)`);
    }
  }

  function isDuplicatePin(a, b) {
    if (!a || !b) return false;
    if (a.headingId && b.headingId && a.headingId === b.headingId) return true;
    const sameLabel = (a.label || '').trim().toLowerCase() === (b.label || '').trim().toLowerCase();
    const closePos = Math.abs((a.y || 0) - (b.y || 0)) <= 30;
    return sameLabel && (closePos || a.pct === b.pct);
  }

  function readPins() {
    try {
      const raw = localStorage.getItem(getPinsKey());
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];

      // Existing duplicates ko auto-clean karein
      const unique = [];
      for (let i = 0; i < parsed.length; i++) {
        const p = parsed[i];
        if (!unique.some((u) => isDuplicatePin(u, p))) {
          unique.push(p);
        }
      }
      if (unique.length !== parsed.length) {
        localStorage.setItem(getPinsKey(), JSON.stringify(unique));
      }
      return unique;
    } catch {
      return [];
    }
  }

  function savePins(pins) {
    try {
      if (!pins.length) localStorage.removeItem(getPinsKey());
      else localStorage.setItem(getPinsKey(), JSON.stringify(pins));
    } catch {
      // Ignore storage quota errors
    }
    updateBookmarksBadge(pins.length);
  }

  function findNearestHeading() {
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4')).filter(
      (h) => !isExtensionUI(h)
    );
    let current = null;
    for (let i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top <= 130) current = headings[i];
      else break;
    }
    return current || headings[0] || null;
  }

  function dropBookmarkPin(customLabel = '') {
    const y = getCurrentScrollY();
    const pct = getScrollPct(y);
    const heading = findNearestHeading();
    const headingText = heading ? getHeadingCleanText(heading) : '';
    const headingId = heading?.id || '';

    const pins = readPins();
    const label = customLabel.trim() || headingText || `Position ${pct}%`;

    const pin = {
      id: `pin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      headingId,
      y,
      pct,
      ts: Date.now(),
    };

    const existingIdx = pins.findIndex((p) => isDuplicatePin(p, pin));
    if (existingIdx !== -1) {
      // Duplicate add karne ki bajaye toast dikhayein aur existing pin ko top par le aayein
      const existing = pins.splice(existingIdx, 1)[0];
      existing.y = y;
      existing.pct = pct;
      existing.ts = Date.now();
      pins.unshift(existing);
      savePins(pins);
      renderBookmarksList();
      showToast(`Already pinned: "${existing.label.slice(0, 32)}${existing.label.length > 32 ? '…' : ''}" (${pct}%)`);
      return;
    }

    pins.unshift(pin);
    savePins(pins);
    renderBookmarksList();
    showToast(`Pinned: "${label.slice(0, 32)}${label.length > 32 ? '…' : ''}" (${pct}%)`);
  }

  function deletePin(pinId) {
    savePins(readPins().filter((p) => p.id !== pinId));
    renderBookmarksList();
  }

  function clearAllPins() {
    if (!readPins().length) return;
    savePins([]);
    renderBookmarksList();
    showToast('All bookmark pins cleared');
  }

  function jumpToPin(pin) {
    if (!pin) return;
    if (pin.headingId) {
      const target = document.getElementById(pin.headingId);
      if (target) {
        // Expand heading if it's currently inside a collapsed section
        const collapsed = readCollapsedSet();
        if (collapsed.size) {
          let changed = false;
          getCollapsibleHeadings().forEach((h) => {
            const key = getHeadingKey(h);
            if (collapsed.has(key) && h.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
              collapsed.delete(key);
              changed = true;
            }
          });
          if (changed) {
            saveCollapsedSet(collapsed);
            applyCollapsedStates();
          }
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.remove('md-qb-pin-flash');
        void target.offsetWidth;
        target.classList.add('md-qb-pin-flash');
        setTimeout(() => target.classList.remove('md-qb-pin-flash'), 950);
        return;
      }
    }
    scrollToY(pin.y || 0);
  }

  function dismissResumeToast() {
    clearTimeout(resumeTimer);
    resumeTimer = null;
    document.getElementById(IDS.resumeToast)?.remove();
  }

  function maybeShowResumeToast() {
    const key = getScrollKey();
    if (resumeCheckedForKey === key) return;
    resumeCheckedForKey = key;

    const saved = readSavedScroll();
    if (!saved || typeof saved.y !== 'number' || saved.y < MIN_RESUME_PX) return;
    if (Math.abs(getCurrentScrollY() - saved.y) < 80) return;

    dismissResumeToast();

    const toast = document.createElement('div');
    toast.id = IDS.resumeToast;
    toast.setAttribute('role', 'status');

    const label = document.createElement('span');
    label.textContent = `Resume where you left off? (${saved.pct || 0}%)`;

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'is-primary';
    resumeBtn.textContent = 'Resume';
    resumeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollToY(saved.y);
      dismissResumeToast();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Dismiss';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissResumeToast();
    });

    isolateEvents(toast);

    toast.append(label, resumeBtn, closeBtn);
    document.body.appendChild(toast);

    resumeTimer = setTimeout(dismissResumeToast, RESUME_TOAST_MS);
  }

  function jumpToOrSaveBookmark() {
    const saved = readSavedScroll();
    const curY = getCurrentScrollY();
    if (saved && typeof saved.y === 'number' && saved.y >= MIN_RESUME_PX && Math.abs(curY - saved.y) > 80) {
      scrollToY(saved.y);
      showToast(`Jumped to bookmark (${saved.pct || 0}%)`);
    } else {
      saveScrollPosition({ notify: true });
    }
  }

  /* ==========================================================================
     6. Bookmarks Tab inside #md-toc-drawer
     ========================================================================== */
  function updateBookmarksBadge(count = readPins().length) {
    const btn = document.getElementById(IDS.bmTabBtn);
    const badge = btn?.querySelector('[data-qb-role="bm-count"]');
    if (badge) badge.textContent = String(count);
  }

  function setBookmarksTabActive(active) {
    const drawer = document.getElementById(IDS.tocDrawer);
    const pane = document.getElementById(IDS.bmPane);
    const bmBtn = document.getElementById(IDS.bmTabBtn);
    if (!drawer || !pane || !bmBtn) return;

    bmTabActive = Boolean(active);
    bmBtn.classList.toggle('is-active', bmTabActive);
    bmBtn.setAttribute('aria-selected', String(bmTabActive));

    const tocSearch = drawer.querySelector('.md-toc-search');
    const tocList = drawer.querySelector('.md-toc-list');
    const hlPane = document.getElementById(IDS.stHlPane);
    const titleStrong = drawer.querySelector('.md-toc-header strong');

    if (bmTabActive) {
      drawer.querySelectorAll('#md-st-tabs .md-st-tab').forEach((tab) => {
        if (tab === bmBtn) return;
        tab.classList.remove('is-active');
        tab.setAttribute('aria-selected', 'false');
      });
      if (titleStrong) titleStrong.textContent = 'Bookmarks';
      if (tocSearch) tocSearch.hidden = true;
      if (tocList) tocList.hidden = true;
      if (hlPane) hlPane.hidden = true;
      pane.hidden = false;
      renderBookmarksList();
    } else {
      pane.hidden = true;
    }
  }

  function renderBookmarksList() {
    const pane = document.getElementById(IDS.bmPane);
    if (!pane) return;
    const listEl = pane.querySelector('.md-qb-bm-list');
    const clearBtn = pane.querySelector('[data-qb-bm-act="clear-all"]');
    if (!listEl) return;

    const pins = readPins();
    updateBookmarksBadge(pins.length);
    if (clearBtn) clearBtn.disabled = pins.length === 0;

    if (!pins.length) {
      listEl.innerHTML = '<div class="md-toc-empty">No pins yet. Press <strong>Alt+Shift+B</strong> or click <strong>+ Pin Here</strong>.</div>';
      return;
    }

    const items = new Array(pins.length);
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      const safeId = escapeHtml(p.id);
      items[i] =
        `<div class="md-qb-bm-card" data-pin-id="${safeId}" role="button" tabindex="0">` +
          `<div class="md-qb-bm-meta">` +
            `<span class="md-qb-bm-label">${escapeHtml(p.label)}</span>` +
            `<span class="md-qb-bm-pct">${escapeHtml(p.pct ?? 0)}%</span>` +
          `</div>` +
          `<button type="button" class="md-qb-bm-del" data-qb-bm-del="${safeId}" title="Remove pin" aria-label="Remove pin">${ICONS.trash}</button>` +
        `</div>`;
    }

    listEl.innerHTML = items.join('');
  }

  function ensureBookmarksTab() {
    const drawer = document.getElementById(IDS.tocDrawer);
    const tabs = document.getElementById(IDS.stTabs);
    if (!drawer || !tabs) return false;

    if (!document.getElementById(IDS.bmTabBtn)) {
      const bmBtn = document.createElement('button');
      bmBtn.type = 'button';
      bmBtn.id = IDS.bmTabBtn;
      bmBtn.className = 'md-st-tab md-qb-bm-tab';
      bmBtn.setAttribute('role', 'tab');
      bmBtn.setAttribute('aria-selected', 'false');
      bmBtn.innerHTML = `Pins <span class="md-st-tab-count" data-qb-role="bm-count">${readPins().length}</span>`;

      bmBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setBookmarksTabActive(true);
      });

      // When user clicks Outline or Highlights, yield cleanly back to study-tools.js
      if (!tabs.dataset.qbBound) {
        tabs.dataset.qbBound = '1';
        tabs.addEventListener('click', (e) => {
          const otherTab = e.target.closest('button[data-st-tab]');
          if (otherTab) setBookmarksTabActive(false);
        });
      }

      tabs.appendChild(bmBtn);
    }

    if (!document.getElementById(IDS.bmPane)) {
      const pane = document.createElement('div');
      pane.id = IDS.bmPane;
      pane.className = 'md-qb-bm-pane';
      pane.setAttribute('role', 'tabpanel');
      pane.hidden = true;
      pane.innerHTML = `
        <div class="md-qb-bm-actions">
          <button type="button" class="md-qb-bm-action-btn is-primary" data-qb-bm-act="add-pin">${ICONS.pin}<span>+ Pin Here</span></button>
          <button type="button" class="md-qb-bm-action-btn" data-qb-bm-act="clear-all" disabled>${ICONS.trash}<span>Clear</span></button>
        </div>
        <div class="md-qb-bm-list"></div>
      `;

      pane.addEventListener('click', (e) => {
        e.stopPropagation();
        const actBtn = e.target.closest('[data-qb-bm-act]');
        if (actBtn) {
          if (actBtn.dataset.qbBmAct === 'add-pin') dropBookmarkPin();
          else if (actBtn.dataset.qbBmAct === 'clear-all') clearAllPins();
          return;
        }

        const delBtn = e.target.closest('[data-qb-bm-del]');
        if (delBtn) {
          deletePin(delBtn.dataset.qbBmDel);
          return;
        }

        const card = e.target.closest('.md-qb-bm-card');
        if (card) {
          const pin = readPins().find((p) => p.id === card.dataset.pinId);
          if (pin) jumpToPin(pin);
        }
      });

      drawer.appendChild(pane);
    }

    if (bmTabActive) setBookmarksTabActive(true);
    updateBookmarksBadge();
    return true;
  }

  /* ==========================================================================
     7. Collapsible Headings (h2 / h3 Accordion)
     ========================================================================== */
  function getHeadingLevel(el) {
    const m = HEADING_LEVEL_RE.exec(el?.tagName || '');
    return m ? Number(m[1]) : 0;
  }

  function getCollapsibleHeadings() {
    return Array.from(document.querySelectorAll('h2, h3')).filter((h) => !isExtensionUI(h));
  }

  function getHeadingKey(h) {
    return h.id || hashString(getHeadingCleanText(h));
  }

  function readCollapsedSet() {
    try {
      const raw = localStorage.getItem(getCollapseKey());
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveCollapsedSet(set) {
    try {
      if (!set.size) localStorage.removeItem(getCollapseKey());
      else localStorage.setItem(getCollapseKey(), JSON.stringify(Array.from(set)));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getContentRoot() {
    return document.querySelector('.markdown-body') || document.body;
  }

  function applyCollapsedStates() {
    const collapsed = readCollapsedSet();
    const root = getContentRoot();
    if (!root) return;

    let activeHideLevel = 0; // 0 = visible; 2/3 = hide until heading <= level
    const children = root.children;

    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      if (isExtensionUI(el)) continue;
      const lvl = getHeadingLevel(el);

      if (lvl > 0) {
        if (activeHideLevel > 0 && lvl <= activeHideLevel) {
          activeHideLevel = 0;
        }

        const isHidden = activeHideLevel > 0;
        el.classList.toggle('md-qb-section-hidden', isHidden);

        if (lvl === 2 || lvl === 3) {
          const isCollapsed = collapsed.has(getHeadingKey(el));
          el.classList.toggle('is-qb-collapsed', isCollapsed);
          const btn = el.querySelector('.md-qb-collapse-btn');
          if (btn) {
            btn.setAttribute('aria-expanded', String(!isCollapsed));
            btn.title = isCollapsed ? 'Expand section' : 'Collapse section';
          }
          if (!isHidden && isCollapsed) {
            activeHideLevel = lvl;
          }
        }
        continue;
      }

      el.classList.toggle('md-qb-section-hidden', activeHideLevel > 0);
    }
  }

  function enhanceCollapsibleHeadings() {
    const headings = getCollapsibleHeadings();
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (h.querySelector('.md-qb-collapse-btn')) continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'md-qb-collapse-btn';
      btn.setAttribute('aria-label', 'Toggle section');
      btn.setAttribute('aria-expanded', 'true');
      btn.title = 'Collapse section';
      btn.innerHTML = ICONS.chevron;

      isolateEvents(btn);

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const key = getHeadingKey(h);
        const set = readCollapsedSet();
        if (set.has(key)) set.delete(key);
        else set.add(key);
        saveCollapsedSet(set);
        applyCollapsedStates();
      });

      h.prepend(btn);
    }

    applyCollapsedStates();
  }

  /* ==========================================================================
     8. HUD Integration, Listeners & Lifecycle
     ========================================================================== */
  function syncHudButtons() {
    const group = document.getElementById(IDS.hudGroup);
    if (!group) return;
    const quizBtn = group.querySelector('[data-action="qb-quiz"]');
    if (quizBtn) {
      quizBtn.classList.toggle('is-active', quizMode);
      quizBtn.setAttribute('aria-pressed', String(quizMode));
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
    group.className = 'md-qb-hud-group';
    group.innerHTML = `
      <button type="button" class="md-hud-btn md-qb-hud-btn" data-action="qb-quiz" title="Toggle Quiz / Flashcard Mode (Alt+Q)" aria-label="Toggle Quiz Mode" aria-pressed="false">${ICONS.quiz}</button>
      <button type="button" class="md-hud-btn md-qb-hud-btn" data-action="qb-bookmark" title="Jump to / Save Bookmark (Alt+B • Shift+Click: Drop Pin)" aria-label="Bookmark position">${ICONS.bookmark}</button>
      <button type="button" class="md-hud-btn md-qb-hud-btn" data-action="qb-pin" title="Drop Bookmark Pin (Alt+Shift+B)" aria-label="Drop bookmark pin">${ICONS.pin}</button>
    `;

    isolateEvents(group);

    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.md-hud-btn');
      if (!btn) return;
      e.stopPropagation();
      if (btn.dataset.action === 'qb-quiz') toggleQuizMode();
      else if (btn.dataset.action === 'qb-bookmark') {
        if (e.shiftKey) dropBookmarkPin();
        else jumpToOrSaveBookmark();
      } else if (btn.dataset.action === 'qb-pin') {
        dropBookmarkPin();
      }
    });

    const anchor = body.querySelector('#md-rc-hud-group') || body.querySelector('[data-action="toc"]');
    if (anchor) anchor.insertAdjacentElement('afterend', group);
    else body.appendChild(group);

    syncHudButtons();
    return true;
  }

  function scheduleRefresh(delay = 90, full = false) {
    clearTimeout(rehydrateTimer);
    rehydrateTimer = setTimeout(() => {
      if (document.getElementById(IDS.hud) && !document.getElementById(IDS.hudGroup)) {
        ensureHudControls();
      }
      if (document.getElementById(IDS.stTabs) && !document.getElementById(IDS.bmTabBtn)) {
        ensureBookmarksTab();
      }
      if (full) {
        enhanceCollapsibleHeadings();
        if (quizMode) applyQuizMode();
      }
    }, delay);
  }

  function bindEvents() {
    // Click blurred answer to reveal/hide without triggering list stepper
    document.addEventListener(
      'click',
      (e) => {
        if (!quizMode) return;
        const ans = e.target?.closest?.('.md-qb-answer');
        if (!ans || isExtensionUI(ans)) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return;
        e.stopPropagation();
        ans.classList.toggle('is-revealed');
        updateQuizPill();
      },
      true
    );

    // Shortcuts: Alt+Q (Quiz Mode), Alt+B (Bookmark jump/save), Alt+Shift+B (Drop Pin)
    document.addEventListener(
      'keydown',
      (e) => {
        if (document.getElementById(IDS.lightbox)?.classList.contains('is-open')) return;
        if (isEditable(e.target)) return;
        if (!e.altKey || e.ctrlKey || e.metaKey) return;

        const k = (e.key || '').toLowerCase();
        if (!e.shiftKey && k === 'q') {
          e.preventDefault();
          e.stopPropagation();
          toggleQuizMode();
        } else if (!e.shiftKey && k === 'b') {
          e.preventDefault();
          e.stopPropagation();
          jumpToOrSaveBookmark();
        } else if (e.shiftKey && k === 'b') {
          e.preventDefault();
          e.stopPropagation();
          dropBookmarkPin();
        }
      },
      true
    );

    // Auto-save scroll position (debounced)
    const onScroll = () => {
      clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(() => saveScrollPosition({ notify: false }), SCROLL_SAVE_DEBOUNCE_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });

    window.addEventListener('vscode.markdown.updateContent', () => scheduleRefresh(90, true));
  }

  function startObserver() {
    if (bodyObserver || !document.body) return;
    bodyObserver = new MutationObserver(() => scheduleRefresh(120, false));
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    ensureHudControls();
    ensureBookmarksTab();
    enhanceCollapsibleHeadings();
    bindEvents();
    startObserver();

    let tries = 0;
    const retry = () => {
      const okHud = ensureHudControls();
      const okTabs = ensureBookmarksTab();
      if ((okHud && okTabs) || tries++ >= 25) return;
      setTimeout(retry, 150);
    };
    retry();

    setTimeout(maybeShowResumeToast, 320);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
