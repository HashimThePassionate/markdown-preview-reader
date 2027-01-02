(() => {
  'use strict';

  if (window.__mdProductivityNavInitialized) return;
  window.__mdProductivityNavInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Precompiled Regexes
     ========================================================================== */
  const IDS = Object.freeze({
    hud: 'md-floating-hud',
    lightbox: 'md-lightbox',
    paletteOverlay: 'md-pn-cmd-overlay',
    paletteModal: 'md-pn-cmd-modal',
    paletteInput: 'md-pn-cmd-input',
    slideOverlay: 'md-pn-slide-overlay',
    hudGroup: 'md-pn-hud-group',
    toast: 'md-toast',
  });

  const EXTENSION_UI_SELECTOR =
    '#md-floating-hud, #md-toc-drawer, #md-toc-overlay, #md-font-menu, #md-theme-menu, #md-lightbox, #md-toast, #md-st-popover, #md-st-palette, #md-st-selbar, #md-st-tooltip, #md-rc-search-bar, #md-qb-resume-toast, #md-qb-quiz-pill, #md-pn-cmd-overlay, #md-pn-slide-overlay, #md-hh-tombstones, #md-preview-plus-config, #md-reading-progress-track';
  const EDITABLE_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""]';
  const ISOLATE_EVENTS = ['mousedown', 'mouseup', 'dblclick'];

  const ICONS = Object.freeze({
    cmd: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></svg>',
    slides: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    note: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    tip: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.74V17h8v-2.26A7 7 0 0 0 12 2z"/></svg>',
    important: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="7" x2="12" y2="11"/><line x1="12" y1="14" x2="12.01" y2="14"/></svg>',
    warning: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    caution: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  });

  const CALLOUT_TYPES = Object.freeze({
    NOTE: Object.freeze({ label: 'Note', icon: ICONS.note }),
    TIP: Object.freeze({ label: 'Tip', icon: ICONS.tip }),
    IMPORTANT: Object.freeze({ label: 'Important', icon: ICONS.important }),
    WARNING: Object.freeze({ label: 'Warning', icon: ICONS.warning }),
    CAUTION: Object.freeze({ label: 'Caution', icon: ICONS.caution }),
  });

  const HTML_ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  });
  const HTML_ESCAPE_RE = /[&<>"']/g;
  const CALLOUT_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

  const TOAST_MS = 1800;

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  let paletteOpen = false;
  let paletteIdx = 0;
  let filteredCommands = [];
  let slideOpen = false;
  let slides = [];
  let slideIdx = 0;
  let toastTimer = null;
  let rehydrateTimer = null;
  let bodyObserver = null;

  /* ==========================================================================
     3. Utility Helpers
     ========================================================================== */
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

  function showToast(msg) {
    let toast = document.getElementById(IDS.toast);
    if (!toast && document.body) {
      toast = document.createElement('div');
      toast.id = IDS.toast;
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), TOAST_MS);
  }

  function dispatchKey(key, { altKey = false, shiftKey = false, ctrlKey = false } = {}) {
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        code: key.length === 1 ? `Key${key.toUpperCase()}` : key,
        altKey,
        shiftKey,
        ctrlKey,
        bubbles: true,
        cancelable: true,
      })
    );
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  /* ==========================================================================
     4. Quick Command Palette (Alt+K / Alt+/)
     ========================================================================== */
  const COMMANDS = Object.freeze([
    { id: 'theme-menu', label: 'Open Theme Picker (20 Themes)', group: 'Appearance', shortcut: 'Alt+C', run: () => dispatchKey('c', { altKey: true }) },
    { id: 'theme-toggle', label: 'Toggle White / Night Theme', group: 'Appearance', shortcut: 'Alt+D', run: () => dispatchKey('d', { altKey: true }) },
    { id: 'theme-cycle', label: 'Cycle Next Theme', group: 'Appearance', shortcut: 'Alt+Shift+C', run: () => dispatchKey('c', { altKey: true, shiftKey: true }) },
    { id: 'font-menu', label: 'Open Font & Reading Controls', group: 'Appearance', shortcut: 'Alt+F', run: () => dispatchKey('f', { altKey: true }) },
    { id: 'font-cycle', label: 'Cycle Next Font Family', group: 'Appearance', shortcut: 'Alt+Shift+F', run: () => dispatchKey('f', { altKey: true, shiftKey: true }) },
    { id: 'focus-mode', label: 'Toggle Focus / Dim Reading Mode', group: 'Reading', shortcut: 'Alt+R', run: () => dispatchKey('r', { altKey: true }) },
    { id: 'reading-reset', label: 'Reset Font Size, Line Height & Width', group: 'Reading', shortcut: 'Alt+Shift+R', run: () => dispatchKey('r', { altKey: true, shiftKey: true }) },
    { id: 'search', label: 'Find in Note (In-Preview Search)', group: 'Navigation', shortcut: 'Alt+S', run: () => dispatchKey('s', { altKey: true }) },
    { id: 'toc', label: 'Toggle Outline Drawer', group: 'Navigation', shortcut: 'Alt+T', run: () => dispatchKey('t', { altKey: true }) },
    { id: 'highlights-tab', label: 'Open Highlights Tab', group: 'Study', shortcut: 'Alt+Shift+L', run: () => dispatchKey('l', { altKey: true, shiftKey: true }) },
    { id: 'quiz-mode', label: 'Toggle Quiz / Flashcard Mode', group: 'Study', shortcut: 'Alt+Q', run: () => dispatchKey('q', { altKey: true }) },
    { id: 'bookmark', label: 'Jump to / Save Bookmark Position', group: 'Navigation', shortcut: 'Alt+B', run: () => dispatchKey('b', { altKey: true }) },
    { id: 'pin', label: 'Drop Bookmark Pin Here', group: 'Study', shortcut: 'Alt+Shift+B', run: () => dispatchKey('b', { altKey: true, shiftKey: true }) },
    { id: 'slides', label: 'Start Presentation / Slide Mode', group: 'View', shortcut: 'Alt+P', run: () => openSlideMode() },
    { id: 'hl-toggle', label: 'Toggle Auto-Highlight ON/OFF', group: 'Highlights', shortcut: 'Alt+H', run: () => dispatchKey('h', { altKey: true }) },
    { id: 'hl-undo', label: 'Undo Last Highlight Change', group: 'Highlights', shortcut: 'Alt+Z', run: () => dispatchKey('z', { altKey: true }) },
    { id: 'hl-redo', label: 'Redo Highlight Change', group: 'Highlights', shortcut: 'Alt+Y', run: () => dispatchKey('y', { altKey: true }) },
    { id: 'hl-clear', label: 'Clean All Highlights', group: 'Highlights', shortcut: 'Alt+Shift+H', run: () => dispatchKey('h', { altKey: true, shiftKey: true }) },
    { id: 'export-hl', label: 'Export Highlights to Markdown', group: 'Export', shortcut: 'Ctrl+Alt+E', run: () => dispatchKey('e', { ctrlKey: true, altKey: true }) },
    { id: 'print-pdf', label: 'Print / Export Clean PDF', group: 'Export', shortcut: 'Ctrl+Alt+P', run: () => dispatchKey('p', { ctrlKey: true, altKey: true }) },
    { id: 'reset-steps', label: 'Reset Cumulative List Steps', group: 'Study', shortcut: 'Esc', run: () => document.querySelector('#md-floating-hud [data-action="reset"]')?.click() },
    { id: 'top', label: 'Scroll to Top', group: 'Navigation', shortcut: '', run: () => document.querySelector('#md-floating-hud [data-action="top"]')?.click() },
  ]);

  function renderPaletteList() {
    const listEl = document.querySelector(`#${IDS.paletteModal} .md-pn-cmd-list`);
    if (!listEl) return;

    if (!filteredCommands.length) {
      listEl.innerHTML = '<div class="md-pn-cmd-empty">No matching commands</div>';
      return;
    }

    const items = new Array(filteredCommands.length);
    for (let idx = 0; idx < filteredCommands.length; idx++) {
      const cmd = filteredCommands[idx];
      const selected = idx === paletteIdx;
      const kbdHtml = cmd.shortcut ? `<kbd class="md-pn-cmd-kbd">${escapeHtml(cmd.shortcut)}</kbd>` : '';
      items[idx] =
        `<button type="button" class="md-pn-cmd-item${selected ? ' is-selected' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${selected}">` +
          `<span class="md-pn-cmd-left">` +
            `<span class="md-pn-cmd-group">${escapeHtml(cmd.group)}</span>` +
            `<span class="md-pn-cmd-label">${escapeHtml(cmd.label)}</span>` +
          `</span>` +
          kbdHtml +
        `</button>`;
    }

    listEl.innerHTML = items.join('');
    listEl.querySelector('.md-pn-cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
  }

  function runPaletteCommand(idx) {
    const cmd = filteredCommands[idx];
    if (!cmd) return;
    closePalette();
    setTimeout(() => cmd.run(), 20);
  }

  function filterPalette(query) {
    const q = (query || '').trim().toLowerCase();
    filteredCommands = q
      ? COMMANDS.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.group.toLowerCase().includes(q) ||
            c.shortcut.toLowerCase().includes(q)
        )
      : COMMANDS.slice();
    paletteIdx = 0;
    renderPaletteList();
  }

  function ensurePalette() {
    let overlay = document.getElementById(IDS.paletteOverlay);
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = IDS.paletteOverlay;
    overlay.className = 'md-pn-cmd-overlay';
    overlay.innerHTML = `
      <div id="${IDS.paletteModal}" class="md-pn-cmd-modal" role="dialog" aria-modal="true" aria-label="Quick Command Palette">
        <div class="md-pn-cmd-head">
          <span class="md-pn-cmd-icon" aria-hidden="true">${ICONS.cmd}</span>
          <input type="text" id="${IDS.paletteInput}" class="md-pn-cmd-input" placeholder="Type a command or shortcut…" autocomplete="off" spellcheck="false" />
          <kbd class="md-pn-cmd-esc">Esc</kbd>
        </div>
        <div class="md-pn-cmd-list" role="listbox"></div>
      </div>
    `;

    isolateEvents(overlay);

    overlay.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === overlay) {
        closePalette();
        return;
      }
      const item = e.target.closest('.md-pn-cmd-item');
      if (item) runPaletteCommand(Number(item.dataset.cmdIdx));
    });

    const input = overlay.querySelector(`#${IDS.paletteInput}`);
    input.addEventListener('input', () => filterPalette(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredCommands.length) {
          paletteIdx = (paletteIdx + 1) % filteredCommands.length;
          renderPaletteList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredCommands.length) {
          paletteIdx = (paletteIdx - 1 + filteredCommands.length) % filteredCommands.length;
          renderPaletteList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runPaletteCommand(paletteIdx);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      }
    });

    document.body.appendChild(overlay);
    return overlay;
  }

  function openPalette() {
    const overlay = ensurePalette();
    paletteOpen = true;
    overlay.classList.add('is-open');
    const input = document.getElementById(IDS.paletteInput);
    if (input) {
      input.value = '';
      filterPalette('');
      setTimeout(() => input.focus(), 15);
    }
  }

  function closePalette() {
    paletteOpen = false;
    document.getElementById(IDS.paletteOverlay)?.classList.remove('is-open');
  }

  function togglePalette() {
    if (paletteOpen) closePalette();
    else openPalette();
  }

  /* ==========================================================================
     5. Custom GitHub Callouts / Admonitions
     ========================================================================== */
  function enhanceCallouts() {
    const blockquotes = document.querySelectorAll('blockquote:not(.md-pn-callout)');
    if (!blockquotes.length) return;

    blockquotes.forEach((bq) => {
      if (isExtensionUI(bq)) return;

      const firstP = bq.querySelector(':scope > p');
      if (!firstP) return;

      const firstTextNode = firstP.firstChild;
      if (!firstTextNode || firstTextNode.nodeType !== Node.TEXT_NODE) return;

      const match = CALLOUT_RE.exec(firstTextNode.nodeValue || '');
      if (!match) return;

      const typeKey = match[1].toUpperCase();
      const cfg = CALLOUT_TYPES[typeKey];
      if (!cfg) return;

      firstTextNode.nodeValue = firstTextNode.nodeValue.slice(match[0].length);
      if (firstP.firstChild === firstTextNode && firstTextNode.nodeValue === '') {
        const next = firstTextNode.nextSibling;
        if (next && next.nodeType === 1 && next.tagName === 'BR') next.remove();
        firstTextNode.remove();
      }
      if (!firstP.textContent.trim() && !firstP.children.length) {
        firstP.remove();
      }

      const header = document.createElement('div');
      header.className = 'md-pn-callout-title';
      header.innerHTML = `<span class="md-pn-callout-icon" aria-hidden="true">${cfg.icon}</span><span>${cfg.label}</span>`;

      bq.classList.add('md-pn-callout', `md-pn-callout-${typeKey.toLowerCase()}`);
      bq.dataset.callout = typeKey.toLowerCase();
      bq.prepend(header);
    });
  }

  /* ==========================================================================
     6. Presentation / Slide Mode (Alt+P)
     ========================================================================== */
  function buildSlidesFromDom() {
    const root = document.querySelector('.markdown-body:not(.md-pn-slide-stage)') || document.body;
    const children = Array.from(root.children).filter((el) => !isExtensionUI(el));
    const hasHr = children.some((el) => el.tagName === 'HR');
    const result = [];
    let current = [];

    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      if (hasHr && el.tagName === 'HR') {
        if (current.length) {
          result.push(current);
          current = [];
        }
        continue;
      }
      if (!hasHr && el.tagName === 'H2' && current.length) {
        result.push(current);
        current = [];
      }

      const clone = el.cloneNode(true);
      clone.querySelectorAll?.('.md-anchor-link, .md-qb-collapse-btn').forEach((n) => n.remove());
      current.push(clone);
    }

    if (current.length) result.push(current);
    return result;
  }

  function syncSlideTheme(overlay) {
    const mdBody = document.querySelector('.markdown-body:not(.md-pn-slide-stage)');
    const sources = [mdBody, document.body, document.documentElement].filter(Boolean);

    let bg = '';
    let fg = '';

    for (let i = 0; i < sources.length; i++) {
      const cs = window.getComputedStyle(sources[i]);
      if (!bg && cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') {
        bg = cs.backgroundColor;
      }
      if (!fg && cs.color) fg = cs.color;
    }

    const finalBg = bg || '#ffffff';
    const finalFg = fg || '#1f2328';

    overlay.style.setProperty('--pn-slide-bg', finalBg);
    overlay.style.setProperty('--pn-slide-fg', finalFg);
    overlay.style.backgroundColor = finalBg;
    overlay.style.color = finalFg;
  }

  function renderActiveSlide() {
    const overlay = document.getElementById(IDS.slideOverlay);
    if (!overlay || !slides.length) return;

    const stage = overlay.querySelector('.md-pn-slide-stage');
    const viewport = overlay.querySelector('.md-pn-slide-viewport');
    const counter = overlay.querySelector('.md-pn-slide-counter');
    const progressFill = overlay.querySelector('.md-pn-slide-progress-fill');
    const prevBtn = overlay.querySelector('[data-slide-act="prev"]');
    const nextBtn = overlay.querySelector('[data-slide-act="next"]');

    if (stage) {
      const frag = document.createDocumentFragment();
      const slideNodes = slides[slideIdx];
      for (let i = 0; i < slideNodes.length; i++) {
        frag.appendChild(slideNodes[i].cloneNode(true));
      }
      stage.replaceChildren(frag);
      stage.scrollTop = 0;
    }

    if (viewport) viewport.scrollTop = 0;
    if (counter) counter.textContent = `${slideIdx + 1} / ${slides.length}`;
    if (progressFill) progressFill.style.width = `${Math.round(((slideIdx + 1) / slides.length) * 100)}%`;
    if (prevBtn) prevBtn.disabled = slideIdx <= 0;
    if (nextBtn) nextBtn.disabled = slideIdx >= slides.length - 1;
  }

  function ensureSlideOverlay() {
    let overlay = document.getElementById(IDS.slideOverlay);
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = IDS.slideOverlay;
    overlay.className = 'md-pn-slide-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Presentation Slide Mode');
    overlay.innerHTML = `
      <div class="md-pn-slide-progress"><div class="md-pn-slide-progress-fill"></div></div>
      <div class="md-pn-slide-topbar">
        <span class="md-pn-slide-hint">← / → navigate &bull; Esc exit</span>
        <span class="md-pn-slide-counter">1 / 1</span>
        <button type="button" class="md-pn-slide-btn" data-slide-act="close" title="Exit Slide Mode (Esc)">Exit ×</button>
      </div>
      <div class="md-pn-slide-viewport">
        <article class="md-pn-slide-stage markdown-body"></article>
      </div>
      <div class="md-pn-slide-nav">
        <button type="button" class="md-pn-slide-btn" data-slide-act="prev" aria-label="Previous slide">← Prev</button>
        <button type="button" class="md-pn-slide-btn" data-slide-act="next" aria-label="Next slide">Next →</button>
      </div>
    `;

    isolateEvents(overlay);

    overlay.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-slide-act]');
      if (!btn) return;
      const act = btn.dataset.slideAct;
      if (act === 'close') closeSlideMode();
      else if (act === 'prev' && slideIdx > 0) {
        slideIdx -= 1;
        renderActiveSlide();
      } else if (act === 'next' && slideIdx < slides.length - 1) {
        slideIdx += 1;
        renderActiveSlide();
      }
    });

    document.body.appendChild(overlay);
    return overlay;
  }

  function openSlideMode() {
    slides = buildSlidesFromDom();
    if (!slides.length) {
      showToast('No content available for slides');
      return;
    }
    slideIdx = 0;
    slideOpen = true;
    const overlay = ensureSlideOverlay();
    syncSlideTheme(overlay);
    overlay.classList.add('is-open');
    document.documentElement.classList.add('md-pn-presenting');
    renderActiveSlide();
  }

  function closeSlideMode() {
    slideOpen = false;
    document.getElementById(IDS.slideOverlay)?.classList.remove('is-open');
    document.documentElement.classList.remove('md-pn-presenting');
  }

  function toggleSlideMode() {
    if (slideOpen) closeSlideMode();
    else openSlideMode();
  }

  /* ==========================================================================
     7. HUD Injection, Listeners & Lifecycle
     ========================================================================== */
  function ensureHudControls() {
    const hud = document.getElementById(IDS.hud);
    const body = hud?.querySelector('.md-hud-body');
    if (!hud || !body) return false;
    if (document.getElementById(IDS.hudGroup)) return true;

    const group = document.createElement('span');
    group.id = IDS.hudGroup;
    group.className = 'md-pn-hud-group';
    group.innerHTML = `
      <button type="button" class="md-hud-btn" data-action="pn-slides" title="Presentation / Slide Mode (Alt+P)" aria-label="Presentation Mode">${ICONS.slides}</button>
      <button type="button" class="md-hud-btn" data-action="pn-cmd" title="Quick Command Palette (Alt+K / Alt+/)" aria-label="Open Command Palette">${ICONS.cmd}</button>
    `;

    isolateEvents(group);

    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.md-hud-btn');
      if (!btn) return;
      e.stopPropagation();
      if (btn.dataset.action === 'pn-slides') toggleSlideMode();
      else if (btn.dataset.action === 'pn-cmd') togglePalette();
    });

    const anchor = body.querySelector('#md-qb-hud-group') || body.querySelector('[data-action="toc"]');
    if (anchor) anchor.insertAdjacentElement('afterend', group);
    else body.appendChild(group);
    return true;
  }

  function scheduleRefresh(delay = 90) {
    clearTimeout(rehydrateTimer);
    rehydrateTimer = setTimeout(() => {
      if (document.getElementById(IDS.hud) && !document.getElementById(IDS.hudGroup)) {
        ensureHudControls();
      }
      enhanceCallouts();
    }, delay);
  }

  function bindEvents() {
    document.addEventListener(
      'keydown',
      (e) => {
        if (document.getElementById(IDS.lightbox)?.classList.contains('is-open')) return;

        if (slideOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closeSlideMode();
          } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
            if (slideIdx < slides.length - 1) {
              e.preventDefault();
              e.stopPropagation();
              slideIdx += 1;
              renderActiveSlide();
            }
          } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
            if (slideIdx > 0) {
              e.preventDefault();
              e.stopPropagation();
              slideIdx -= 1;
              renderActiveSlide();
            }
          }
          return;
        }

        if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
          const k = (e.key || '').toLowerCase();
          if (k === 'k' || e.key === '/') {
            e.preventDefault();
            e.stopPropagation();
            togglePalette();
            return;
          }
          if (k === 'p' && !isEditable(e.target)) {
            e.preventDefault();
            e.stopPropagation();
            toggleSlideMode();
            return;
          }
        }

        if (e.key === 'Escape' && paletteOpen) {
          e.preventDefault();
          e.stopPropagation();
          closePalette();
        }
      },
      true
    );

    window.addEventListener('vscode.markdown.updateContent', () => scheduleRefresh(90));
  }

  function startObserver() {
    if (bodyObserver || !document.body) return;
    bodyObserver = new MutationObserver(() => scheduleRefresh(120));
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    enhanceCallouts();
    ensureHudControls();
    bindEvents();
    startObserver();

    let tries = 0;
    const retry = () => {
      if (ensureHudControls() || tries++ >= 25) return;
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
