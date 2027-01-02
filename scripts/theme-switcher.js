(() => {
  'use strict';

  if (window.__mdThemeSwitcherInitialized) return;
  window.__mdThemeSwitcherInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Lookup Tables
     ========================================================================== */
  const IDS = Object.freeze({
    hud: 'md-floating-hud',
    fontMenu: 'md-font-menu',
    tocDrawer: 'md-toc-drawer',
    tocOverlay: 'md-toc-overlay',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    themeMenu: 'md-theme-menu',
  });

  const THEME_MODE_KEY = 'md-theme-mode-v1';     // Existing preview.js key (kept in sync)
  const THEME_PRESET_KEY = 'md-theme-preset-v1'; // Stores all 20 theme IDs
  const TOAST_MS = 1850;
  const HUD_CHECK_DELAY_MS = 60;

  const THEMES = Object.freeze([
    // ---- Original 2 Themes (100% Untouched) ----
    Object.freeze({ id: 'light', label: 'White (Default)', tag: 'Original Light', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#ffffff', text: '#111827', accent: '#0969da', codeBg: '#0d1117', codeA: '#c4b5fd', codeB: '#86d9a8' }) }),
    Object.freeze({ id: 'dark', label: 'Night', tag: 'Original Dark', tone: 'dark', codeTone: 'light', swatch: Object.freeze({ bg: '#0d1116', text: '#e6edf3', accent: '#94a3b8', codeBg: '#f6f8fb', codeA: '#7c3aed', codeB: '#047857' }) }),
    // ---- 7 Custom Light Themes (Total: 8 Light) ----
    Object.freeze({ id: 'sepia', label: 'Sepia Classic', tag: 'Warm Paper', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#f5efe2', text: '#382b1e', accent: '#9a4f1c', codeBg: '#1d1712', codeA: '#e69f67', codeB: '#a8c986' }) }),
    Object.freeze({ id: 'solarized-light', label: 'Solarized Light', tag: 'Classic Light', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#fdf6e3', text: '#384d54', accent: '#1c6fa8', codeBg: '#002b36', codeA: '#859900', codeB: '#2ec4b6' }) }),
    Object.freeze({ id: 'nord-light', label: 'Nord Frost', tag: 'Arctic Light', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#eceff4', text: '#2e3440', accent: '#406187', codeBg: '#2e3440', codeA: '#8fb2d9', codeB: '#a3be8c' }) }),
    Object.freeze({ id: 'gruvbox-light', label: 'Gruvbox Light', tag: 'Retro Warm', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#fbf1c7', text: '#3c3836', accent: '#a63803', codeBg: '#282828', codeA: '#fb6d5d', codeB: '#fabd2f' }) }),
    Object.freeze({ id: 'rose-pine-dawn', label: 'Rosé Pine Dawn', tag: 'Soft Editorial', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#faf4ed', text: '#464261', accent: '#7c5c9c', codeBg: '#191724', codeA: '#c4a7e7', codeB: '#f6c177' }) }),
    Object.freeze({ id: 'everforest-light', label: 'Everforest Light', tag: 'Forest Sage', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#f3f1e5', text: '#384540', accent: '#3f6e33', codeBg: '#2d353b', codeA: '#e68e8f', codeB: '#dbbc7f' }) }),
    Object.freeze({ id: 'paper-blueprint', label: 'Paper Blueprint', tag: 'Drafting Grid', tone: 'light', codeTone: 'dark', swatch: Object.freeze({ bg: '#f4f7fc', text: '#172544', accent: '#1d4ed8', codeBg: '#09152b', codeA: '#7dd3fc', codeB: '#6ee7b7' }) }),
    // ---- 11 Custom Dark Themes (Total: 12 Dark) ----
    Object.freeze({ id: 'dracula', label: 'Dracula', tag: 'Classic Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#282a36', text: '#f8f8f2', accent: '#bd93f9', codeBg: '#1b1c26', codeA: '#ff79c6', codeB: '#f1fa8c' }) }),
    Object.freeze({ id: 'solarized-dark', label: 'Solarized Dark', tag: 'Classic Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#002b36', text: '#cfd8d5', accent: '#38b2ac', codeBg: '#001f27', codeA: '#94ab00', codeB: '#2ec4b6' }) }),
    Object.freeze({ id: 'monokai', label: 'Monokai Classic', tag: 'Iconic Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#272822', text: '#f8f8f2', accent: '#ff4d8d', codeBg: '#1b1c17', codeA: '#ff4d8d', codeB: '#e6db74' }) }),
    Object.freeze({ id: 'one-dark', label: 'One Dark Pro', tag: 'Editor Classic', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#282c34', text: '#d7dae0', accent: '#61afef', codeBg: '#1b1e24', codeA: '#c678dd', codeB: '#98c379' }) }),
    Object.freeze({ id: 'tokyo-night', label: 'Tokyo Night', tag: 'Modern Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#1a1b26', text: '#cfd8f7', accent: '#7aa2f7', codeBg: '#111219', codeA: '#bb9af7', codeB: '#9ece6a' }) }),
    Object.freeze({ id: 'catppuccin-mocha', label: 'Catppuccin Mocha', tag: 'Velvet Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#1e1e2e', text: '#cdd6f4', accent: '#cba6f7', codeBg: '#11111b', codeA: '#cba6f7', codeB: '#a6e3a1' }) }),
    Object.freeze({ id: 'gruvbox-dark', label: 'Gruvbox Dark', tag: 'Retro Warm', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#282828', text: '#ebdbb2', accent: '#fe8019', codeBg: '#141617', codeA: '#fb4934', codeB: '#fabd2f' }) }),
    Object.freeze({ id: 'nord-dark', label: 'Nord Polar Night', tag: 'Arctic Dark', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#2e3440', text: '#e5e9f0', accent: '#88c0d0', codeBg: '#1d2129', codeA: '#81a1c1', codeB: '#a3be8c' }) }),
    Object.freeze({ id: 'cyberpunk-oled', label: 'Cyberpunk OLED', tag: 'True Black Neon', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#000000', text: '#eef2ff', accent: '#00f0ff', codeBg: '#020205', codeA: '#ff00a0', codeB: '#fcee0a' }) }),
    Object.freeze({ id: 'matrix-terminal', label: 'Matrix Terminal', tag: 'Phosphor CRT', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#020804', text: '#b8ffd2', accent: '#00e65c', codeBg: '#010603', codeA: '#00ff6a', codeB: '#c7ff8c' }) }),
    Object.freeze({ id: 'crimson-obsidian', label: 'Crimson Obsidian', tag: 'Dark Luxury', tone: 'dark', codeTone: 'dark', swatch: Object.freeze({ bg: '#0f0a0c', text: '#f3e8ea', accent: '#f43f5e', codeBg: '#0c0709', codeA: '#fb7185', codeB: '#e6b89c' }) }),
  ]);

  // O(1) lookup tables (built once)
  const THEME_MAP = new Map();
  const THEME_INDEX_MAP = new Map();
  let lightCount = 0;
  for (let i = 0; i < THEMES.length; i++) {
    const t = THEMES[i];
    THEME_MAP.set(t.id, t);
    THEME_INDEX_MAP.set(t.id, i);
    if (t.tone === 'light') lightCount++;
  }
  const LIGHT_COUNT = lightCount;
  const DARK_COUNT = THEMES.length - LIGHT_COUNT;

  const PALETTE_ICON_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="13.5" cy="6.5" r=".75" fill="currentColor"/>' +
      '<circle cx="17.5" cy="10.5" r=".75" fill="currentColor"/>' +
      '<circle cx="8.5" cy="7.5" r=".75" fill="currentColor"/>' +
      '<circle cx="6.5" cy="12.5" r=".75" fill="currentColor"/>' +
      '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>' +
    '</svg>';

  const ISOLATED_POINTER_EVENTS = Object.freeze([
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'dblclick',
    'contextmenu',
    'wheel',
    'touchstart',
  ]);
  const ISOLATED_BTN_EVENTS = Object.freeze([
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'dblclick',
    'contextmenu',
  ]);
  const PASSIVE_EVENTS = new Set(['wheel', 'touchstart']);

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  let currentThemeId = 'light';
  let activeFilter = 'all';
  let switchRaf1 = null;
  let switchRaf2 = null;
  let resizeRaf = null;
  let toastTimer = null;
  let hudCheckTimer = null;
  let isSyncingRootClass = false;
  let rootObserver = null;
  let bodyObserver = null;
  let hudObserver = null;
  let observedHud = null;

  /* ==========================================================================
     3. Utility Helpers
     ========================================================================== */
  const getThemeConfig = (id) => THEME_MAP.get(id) || THEMES[0];
  const stopEvent = (e) => e.stopPropagation();

  function isolateEvents(el, events, { allowPassive = false } = {}) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      el.addEventListener(ev, stopEvent, allowPassive && PASSIVE_EVENTS.has(ev) ? { passive: true } : false);
    }
  }

  function loadSavedThemeId() {
    try {
      const preset = localStorage.getItem(THEME_PRESET_KEY);
      if (preset && THEME_MAP.has(preset)) return preset;
      if (localStorage.getItem(THEME_MODE_KEY) === 'dark') return 'dark';
    } catch {
      // Ignore storage restrictions
    }
    return 'light';
  }

  function persistThemeId(themeId) {
    try {
      localStorage.setItem(THEME_PRESET_KEY, themeId);
      localStorage.setItem(THEME_MODE_KEY, themeId === 'dark' ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }

  function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function matchesAltShortcut(e, letter) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return false;
    const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
    return key === letter || e.code === `Key${letter.toUpperCase()}`;
  }

  function showThemeToast(message) {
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
     4. Theme Application & Root Attribute Sync
     ========================================================================== */
  function runWithSwitchFrame(applyDomChange) {
    const root = document.documentElement;
    if (!root) return applyDomChange();
    if (switchRaf1 !== null) {
      cancelAnimationFrame(switchRaf1);
      switchRaf1 = null;
    }
    if (switchRaf2 !== null) {
      cancelAnimationFrame(switchRaf2);
      switchRaf2 = null;
    }
    isSyncingRootClass = true;
    root.classList.add('md-theme-switching');
    applyDomChange();
    isSyncingRootClass = false;
    switchRaf1 = requestAnimationFrame(() => {
      switchRaf1 = null;
      switchRaf2 = requestAnimationFrame(() => {
        switchRaf2 = null;
        isSyncingRootClass = true;
        root.classList.remove('md-theme-switching');
        isSyncingRootClass = false;
      });
    });
  }

  function syncRootAttributes(theme) {
    const root = document.documentElement;
    if (!root) return;
    if (theme.id === 'light') {
      root.classList.remove('md-theme-dark');
      root.removeAttribute('data-md-theme');
      root.removeAttribute('data-md-theme-tone');
      root.removeAttribute('data-md-theme-code');
    } else if (theme.id === 'dark') {
      root.classList.add('md-theme-dark');
      root.removeAttribute('data-md-theme');
      root.removeAttribute('data-md-theme-tone');
      root.removeAttribute('data-md-theme-code');
    } else {
      root.classList.remove('md-theme-dark');
      root.setAttribute('data-md-theme', theme.id);
      root.setAttribute('data-md-theme-tone', theme.tone);
      root.setAttribute('data-md-theme-code', theme.codeTone);
    }
  }

  function updateHudButtons() {
    const hud = document.getElementById(IDS.hud);
    if (!hud) return;

    const theme = getThemeConfig(currentThemeId);
    const isDark = theme.tone === 'dark';
    const isCustom = theme.id !== 'light' && theme.id !== 'dark';
    const isOpen = Boolean(document.getElementById(IDS.themeMenu)?.classList.contains('is-open'));

    const menuBtn = hud.querySelector('[data-action="theme-menu"]');
    if (menuBtn) {
      menuBtn.classList.toggle('has-custom-theme', isCustom);
      menuBtn.classList.toggle('is-theme-menu-open', isOpen);
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.title = `Theme: ${theme.label} (Alt+C menu, Alt+Shift+C cycle)`;
      menuBtn.setAttribute('aria-label', `Switch color theme (current: ${theme.label})`);
    }

    const toggleBtn = hud.querySelector('[data-action="theme-toggle"]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.title = isDark ? 'Switch to White Theme (Alt+D)' : 'Switch to Night Theme (Alt+D)';
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to White Theme' : 'Switch to Night Theme');
    }
  }

  function updateMenuSelection() {
    const menu = document.getElementById(IDS.themeMenu);
    if (!menu) return;
    const options = menu.querySelectorAll('.md-theme-option');
    for (let i = 0; i < options.length; i++) {
      const btn = options[i];
      const active = btn.dataset.themeId === currentThemeId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    }
  }

  function applyTheme(themeId, { persist = true, notify = false } = {}) {
    const theme = getThemeConfig(themeId);
    const changed = theme.id !== currentThemeId;
    currentThemeId = theme.id;

    if (changed) {
      runWithSwitchFrame(() => syncRootAttributes(theme));
    } else {
      isSyncingRootClass = true;
      syncRootAttributes(theme);
      isSyncingRootClass = false;
    }

    updateHudButtons();
    updateMenuSelection();

    // Synchronous write prevents losing state on immediate VS Code webview reload
    if (persist) persistThemeId(theme.id);

    if (notify) {
      const num = String((THEME_INDEX_MAP.get(theme.id) ?? 0) + 1).padStart(2, '0');
      requestAnimationFrame(() => showThemeToast(`Theme (${num}/${THEMES.length}): ${theme.label}`));
    }
  }

  function toggleBaseLightDark() {
    applyTheme(getThemeConfig(currentThemeId).tone === 'dark' ? 'light' : 'dark', {
      persist: true,
      notify: true,
    });
  }

  function cycleTheme(direction = 1) {
    const idx = THEME_INDEX_MAP.get(currentThemeId) ?? 0;
    const next = THEMES[(idx + direction + THEMES.length) % THEMES.length];
    applyTheme(next.id, { persist: true, notify: true });
  }

  /* ==========================================================================
     5. Theme Picker Menu UI
     ========================================================================== */
  function closeOtherPanels() {
    const fontMenu = document.getElementById(IDS.fontMenu);
    if (fontMenu?.classList.contains('is-open')) {
      const fontBtn = document.querySelector('[data-action="font-toggle"]');
      if (fontBtn) fontBtn.click();
      else fontMenu.classList.remove('is-open');
    }
    const drawer = document.getElementById(IDS.tocDrawer);
    if (drawer?.classList.contains('is-open')) {
      const closeBtn = drawer.querySelector('.md-toc-close');
      if (closeBtn) closeBtn.click();
      else {
        drawer.classList.remove('is-open');
        document.getElementById(IDS.tocOverlay)?.classList.remove('is-open');
      }
    }
  }

  function positionThemeMenu() {
    const menu = document.getElementById(IDS.themeMenu);
    const hud = document.getElementById(IDS.hud);
    if (!menu || !hud) return;
    const hudRect = hud.getBoundingClientRect();
    const bottom = Math.max(12, Math.round(window.innerHeight - hudRect.top + 10));
    const availableHeight = Math.max(160, Math.round(hudRect.top - 22));
    const menuWidth = menu.offsetWidth || Math.min(326, window.innerWidth - 24);
    const maxRight = Math.max(12, window.innerWidth - menuWidth - 12);
    const desiredRight = Math.max(12, Math.round(window.innerWidth - hudRect.right));

    menu.style.bottom = `${bottom}px`;
    menu.style.right = `${Math.min(desiredRight, maxRight)}px`;
    menu.style.maxHeight = `${Math.min(468, availableHeight)}px`;
  }

  function applyMenuFilter(filter) {
    activeFilter = filter;
    const menu = document.getElementById(IDS.themeMenu);
    if (!menu) return;
    const filterBtns = menu.querySelectorAll('.md-theme-filter-btn');
    for (let i = 0; i < filterBtns.length; i++) {
      const btn = filterBtns[i];
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    const options = menu.querySelectorAll('.md-theme-option');
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      opt.hidden = !(filter === 'all' || opt.dataset.tone === filter);
    }
    const list = menu.querySelector('.md-theme-list');
    if (list) list.scrollTop = 0;
  }

  function buildThemeOptionsHtml() {
    const items = new Array(THEMES.length);
    for (let i = 0; i < THEMES.length; i++) {
      const t = THEMES[i];
      const num = String(i + 1).padStart(2, '0');
      const sw = t.swatch;
      items[i] =
        `<button type="button" class="md-theme-option" role="radio" aria-checked="false" data-theme-id="${t.id}" data-tone="${t.tone}">` +
          `<span class="md-theme-index">${num}</span>` +
          `<span class="md-theme-swatch" aria-hidden="true">` +
            `<span class="md-theme-swatch-top" style="background:${sw.bg};color:${sw.text}">` +
              `<span>Aa</span><span class="md-theme-swatch-dot" style="background:${sw.accent}"></span>` +
            `</span>` +
            `<span class="md-theme-swatch-code" style="background:${sw.codeBg}">` +
              `<span class="md-theme-swatch-bar" style="background:${sw.codeA}"></span>` +
              `<span class="md-theme-swatch-bar is-short" style="background:${sw.codeB}"></span>` +
            `</span>` +
          `</span>` +
          `<span class="md-theme-meta">` +
            `<span class="md-theme-name">${t.label}</span>` +
            `<span class="md-theme-sub"><span class="md-theme-tag">${t.tag}</span><span class="md-theme-tone-badge">${t.tone}</span></span>` +
          `</span>` +
          `<span class="md-theme-check" aria-hidden="true">✓</span>` +
        `</button>`;
    }
    return items.join('');
  }

  function ensureThemeMenu() {
    let menu = document.getElementById(IDS.themeMenu);
    if (menu || !document.body) return menu;

    menu = document.createElement('div');
    menu.id = IDS.themeMenu;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'false');
    menu.setAttribute('aria-label', 'Choose Color Theme');

    menu.innerHTML =
      `<div class="md-theme-header">` +
        `<div class="md-theme-title-group"><strong>Color Theme</strong><span class="md-theme-count-pill">${THEMES.length}</span></div>` +
        `<button type="button" class="md-theme-close" aria-label="Close theme picker" title="Close (Esc)">×</button>` +
      `</div>` +
      `<div class="md-theme-filters" role="group" aria-label="Filter themes">` +
        `<button type="button" class="md-theme-filter-btn is-active" data-filter="all" aria-pressed="true">All (${THEMES.length})</button>` +
        `<button type="button" class="md-theme-filter-btn" data-filter="light" aria-pressed="false">Light (${LIGHT_COUNT})</button>` +
        `<button type="button" class="md-theme-filter-btn" data-filter="dark" aria-pressed="false">Dark (${DARK_COUNT})</button>` +
      `</div>` +
      `<div class="md-theme-list" role="radiogroup" aria-label="Theme presets">${buildThemeOptionsHtml()}</div>` +
      `<div class="md-theme-footer">Alt+C menu &bull; Alt+Shift+C cycle &bull; Alt+D White/Night</div>`;

    // Isolate menu events from preview.js bubble listeners (scroll/drag/stepping)
    isolateEvents(menu, ISOLATED_POINTER_EVENTS, { allowPassive: true });

    menu.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.md-theme-close')) {
        toggleThemeMenu(false, { restoreFocus: true });
        return;
      }
      const filterBtn = e.target.closest('.md-theme-filter-btn');
      if (filterBtn) {
        applyMenuFilter(filterBtn.dataset.filter || 'all');
        return;
      }
      const option = e.target.closest('.md-theme-option');
      if (option) applyTheme(option.dataset.themeId, { persist: true, notify: true });
    });

    menu.addEventListener('keydown', (e) => {
      // Stop bubble propagation so preview.js key handlers never step bullets while using picker
      e.stopPropagation();

      const activeEl = document.activeElement;
      if (activeEl?.classList?.contains('md-theme-filter-btn')) {
        const filters = Array.from(menu.querySelectorAll('.md-theme-filter-btn'));
        const fIdx = filters.indexOf(activeEl);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          filters[(fIdx + dir + filters.length) % filters.length].focus();
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          menu.querySelector('.md-theme-option:not([hidden])')?.focus();
          return;
        }
      }

      const options = Array.from(menu.querySelectorAll('.md-theme-option')).filter((el) => !el.hidden);
      if (!options.length) return;
      const cur = options.indexOf(activeEl);
      let next = -1;
      if (e.key === 'ArrowDown') next = cur === -1 ? 0 : (cur + 1) % options.length;
      else if (e.key === 'ArrowUp') next = cur === -1 ? options.length - 1 : (cur - 1 + options.length) % options.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = options.length - 1;
      if (next !== -1) {
        e.preventDefault();
        options[next].focus();
      }
    });

    menu.addEventListener('keyup', stopEvent);

    document.body.appendChild(menu);
    updateMenuSelection();
    applyMenuFilter(activeFilter);
    return menu;
  }

  function toggleThemeMenu(forceState, { restoreFocus = false } = {}) {
    const menu = ensureThemeMenu();
    if (!menu) return;
    const wasOpen = menu.classList.contains('is-open');
    const willOpen = typeof forceState === 'boolean' ? forceState : !wasOpen;
    const hadFocusInside = menu.contains(document.activeElement);

    if (willOpen) {
      closeOtherPanels();
      updateMenuSelection();
      positionThemeMenu();
    }
    menu.classList.toggle('is-open', willOpen);
    updateHudButtons();

    if (willOpen) {
      const activeBtn =
        menu.querySelector('.md-theme-option.is-active:not([hidden])') ||
        menu.querySelector('.md-theme-option:not([hidden])');
      activeBtn?.focus({ preventScroll: true });
      activeBtn?.scrollIntoView({ block: 'nearest' });
    } else if (restoreFocus || (wasOpen && hadFocusInside)) {
      document.querySelector('[data-action="theme-menu"]')?.focus();
    }
  }

  /* ==========================================================================
     6. HUD Integration, Observers & Lifecycle
     ========================================================================== */
  function attachHudObserver(hud) {
    if (!hud || hud === observedHud) return;
    if (hudObserver) hudObserver.disconnect();
    observedHud = hud;
    hudObserver = new MutationObserver(() => {
      if (
        hud.classList.contains('is-collapsed') &&
        document.getElementById(IDS.themeMenu)?.classList.contains('is-open')
      ) {
        toggleThemeMenu(false);
      }
    });
    hudObserver.observe(hud, { attributes: true, attributeFilter: ['class'] });
  }

  function injectHudButton() {
    const hud = document.getElementById(IDS.hud);
    const body = hud?.querySelector('.md-hud-body');
    if (!hud || !body) return false;

    attachHudObserver(hud);

    let btn = body.querySelector('[data-action="theme-menu"]');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'md-hud-btn md-hud-theme-menu-btn';
      btn.dataset.action = 'theme-menu';
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-controls', IDS.themeMenu);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Switch color theme');
      btn.title = 'Switch Color Theme (Alt+C)';
      btn.innerHTML = PALETTE_ICON_SVG;

      isolateEvents(btn, ISOLATED_BTN_EVENTS);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleThemeMenu();
      });

      const anchor =
        body.querySelector('[data-action="theme-toggle"]') ||
        body.querySelector('[data-action="font-toggle"]');
      if (anchor && anchor.parentElement === body) anchor.insertAdjacentElement('afterend', btn);
      else body.appendChild(btn);
    }
    updateHudButtons();
    return true;
  }

  function scheduleHudCheck(delay = HUD_CHECK_DELAY_MS, { full = false } = {}) {
    clearTimeout(hudCheckTimer);
    hudCheckTimer = setTimeout(() => {
      const hud = document.getElementById(IDS.hud);
      if (full) {
        injectHudButton();
        ensureThemeMenu();
        applyTheme(currentThemeId, { persist: false });
      } else if (hud && (hud !== observedHud || !hud.querySelector('[data-action="theme-menu"]'))) {
        injectHudButton();
      }
    }, delay);
  }

  function startRootClassGuard() {
    if (rootObserver || !document.documentElement) return;
    rootObserver = new MutationObserver(() => {
      if (isSyncingRootClass) return;
      const root = document.documentElement;
      const theme = getThemeConfig(currentThemeId);
      const hasDark = root.classList.contains('md-theme-dark');
      if (theme.id !== 'dark' && hasDark) {
        isSyncingRootClass = true;
        root.classList.remove('md-theme-dark');
        isSyncingRootClass = false;
      } else if (theme.id === 'dark' && !hasDark) {
        isSyncingRootClass = true;
        root.classList.add('md-theme-dark');
        isSyncingRootClass = false;
      }
    });
    rootObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  function bindGlobalListeners() {
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target?.closest) return;
        if (target.closest('[data-action="theme-toggle"]')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleBaseLightDark();
          return;
        }
        if (!document.getElementById(IDS.themeMenu)?.classList.contains('is-open')) return;
        if (target.closest(`#${IDS.themeMenu}`) || target.closest('[data-action="theme-menu"]')) return;
        toggleThemeMenu(false);
      },
      true
    );

    document.addEventListener(
      'keydown',
      (e) => {
        const lbOpen = Boolean(document.getElementById(IDS.lightbox)?.classList.contains('is-open'));
        const menuOpen = Boolean(document.getElementById(IDS.themeMenu)?.classList.contains('is-open'));

        if (e.key === 'Escape' && menuOpen && !lbOpen) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleThemeMenu(false, { restoreFocus: true });
          return;
        }
        if (lbOpen || isEditableTarget(e.target)) return;

        if (!e.shiftKey && matchesAltShortcut(e, 'd')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleBaseLightDark();
        } else if (e.shiftKey && matchesAltShortcut(e, 'c')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          cycleTheme(1);
        } else if (!e.shiftKey && matchesAltShortcut(e, 'c')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleThemeMenu(undefined, { restoreFocus: menuOpen });
        }
      },
      true
    );

    window.addEventListener(
      'resize',
      () => {
        if (!document.getElementById(IDS.themeMenu)?.classList.contains('is-open')) return;
        if (resizeRaf !== null) return;
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = null;
          positionThemeMenu();
        });
      },
      { passive: true }
    );

    // Cross-tab / multi-pane preview sync
    window.addEventListener('storage', (e) => {
      if (e.key !== THEME_PRESET_KEY && e.key !== THEME_MODE_KEY) return;
      const nextId = loadSavedThemeId();
      if (nextId !== currentThemeId) applyTheme(nextId, { persist: false, notify: false });
    });

    window.addEventListener('vscode.markdown.updateContent', () =>
      scheduleHudCheck(HUD_CHECK_DELAY_MS, { full: true })
    );
  }

  function startBodyObserver() {
    if (bodyObserver || !document.body) return;
    // Watch childList only (no attributeFilter on body) to avoid thrashing on bullet hover/scroll class toggles
    bodyObserver = new MutationObserver(() => scheduleHudCheck(HUD_CHECK_DELAY_MS, { full: false }));
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    currentThemeId = loadSavedThemeId();
    applyTheme(currentThemeId, { persist: false });
    ensureThemeMenu();
    injectHudButton();
    startRootClassGuard();
    bindGlobalListeners();
    startBodyObserver();
    let attempts = 0;
    const retry = () => {
      if (injectHudButton() || attempts++ >= 20) return;
      setTimeout(retry, 150);
    };
    retry();
  }

  // Synchronous Zero-FOUC boot before DOMContentLoaded
  try {
    const bootId = loadSavedThemeId();
    currentThemeId = bootId;
    syncRootAttributes(getThemeConfig(bootId));
  } catch {
    // Ignore boot errors
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
