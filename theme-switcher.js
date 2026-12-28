(() => {
  if (window.__mdThemeSwitcherInitialized) return;
  window.__mdThemeSwitcherInitialized = true;

  const IDS = {
    hud: 'md-floating-hud',
    fontMenu: 'md-font-menu',
    tocDrawer: 'md-toc-drawer',
    tocOverlay: 'md-toc-overlay',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
    themeMenu: 'md-theme-menu',
  };

  const THEME_MODE_KEY = 'md-theme-mode-v1';     // Existing preview.js key (kept in sync)
  const THEME_PRESET_KEY = 'md-theme-preset-v1'; // Stores all 14 theme IDs

  const THEMES = [
    // ---- Original 2 Themes (100% Untouched) ----
    {
      id: 'light',
      label: 'White (Default)',
      tag: 'Original Light',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#ffffff', text: '#111827', accent: '#0969da', codeBg: '#0d1117', codeA: '#c4b5fd', codeB: '#86d9a8' },
    },
    {
      id: 'dark',
      label: 'Night',
      tag: 'Original Dark',
      tone: 'dark',
      codeTone: 'light',
      swatch: { bg: '#0d1116', text: '#e6edf3', accent: '#94a3b8', codeBg: '#f6f8fb', codeA: '#7c3aed', codeB: '#047857' },
    },

    // ---- 6 Classic Light Themes ----
    {
      id: 'sepia',
      label: 'Sepia Classic',
      tag: 'Warm Paper',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#f5efe2', text: '#382b1e', accent: '#9a4f1c', codeBg: '#1d1712', codeA: '#e69f67', codeB: '#a8c986' },
    },
    {
      id: 'solarized-light',
      label: 'Solarized Light',
      tag: 'Classic Light',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#fdf6e3', text: '#384d54', accent: '#1c6fa8', codeBg: '#002b36', codeA: '#859900', codeB: '#2ec4b6' },
    },
    {
      id: 'nord-light',
      label: 'Nord Frost',
      tag: 'Arctic Light',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#eceff4', text: '#2e3440', accent: '#406187', codeBg: '#2e3440', codeA: '#88c0d0', codeB: '#a3be8c' },
    },
    {
      id: 'gruvbox-light',
      label: 'Gruvbox Light',
      tag: 'Retro Warm',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#fbf1c7', text: '#3c3836', accent: '#a63803', codeBg: '#282828', codeA: '#fb6d5d', codeB: '#fabd2f' },
    },
    {
      id: 'rose-pine-dawn',
      label: 'Rosé Pine Dawn',
      tag: 'Soft Editorial',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#faf4ed', text: '#464261', accent: '#7c5c9c', codeBg: '#191724', codeA: '#c4a7e7', codeB: '#f6c177' },
    },
    {
      id: 'everforest-light',
      label: 'Everforest Light',
      tag: 'Forest Sage',
      tone: 'light',
      codeTone: 'dark',
      swatch: { bg: '#f3f1e5', text: '#384540', accent: '#3f6e33', codeBg: '#2d353b', codeA: '#a7c080', codeB: '#dbbc7f' },
    },

    // ---- 6 Classic Dark Themes ----
    {
      id: 'dracula',
      label: 'Dracula',
      tag: 'Classic Dark',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#282a36', text: '#f8f8f2', accent: '#bd93f9', codeBg: '#1b1c26', codeA: '#ff79c6', codeB: '#50fa7b' },
    },
    {
      id: 'solarized-dark',
      label: 'Solarized Dark',
      tag: 'Classic Dark',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#002b36', text: '#cfd8d5', accent: '#38b2ac', codeBg: '#001f27', codeA: '#94ab00', codeB: '#52a9e3' },
    },
    {
      id: 'monokai',
      label: 'Monokai Classic',
      tag: 'Iconic Dark',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#272822', text: '#f8f8f2', accent: '#a6e22e', codeBg: '#1b1c17', codeA: '#f92672', codeB: '#e6db74' },
    },
    {
      id: 'one-dark',
      label: 'One Dark Pro',
      tag: 'Editor Classic',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#282c34', text: '#d7dae0', accent: '#61afef', codeBg: '#1b1e24', codeA: '#c678dd', codeB: '#98c379' },
    },
    {
      id: 'tokyo-night',
      label: 'Tokyo Night',
      tag: 'Modern Dark',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#1a1b26', text: '#cfd8f7', accent: '#7aa2f7', codeBg: '#111219', codeA: '#bb9af7', codeB: '#9ece6a' },
    },
    {
      id: 'catppuccin-mocha',
      label: 'Catppuccin Mocha',
      tag: 'Velvet Dark',
      tone: 'dark',
      codeTone: 'dark',
      swatch: { bg: '#1e1e2e', text: '#cdd6f4', accent: '#cba6f7', codeBg: '#11111b', codeA: '#cba6f7', codeB: '#a6e3a1' },
    },
  ];

  const PALETTE_ICON_SVG = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="13.5" cy="6.5" r=".75" fill="currentColor"/>
      <circle cx="17.5" cy="10.5" r=".75" fill="currentColor"/>
      <circle cx="8.5" cy="7.5" r=".75" fill="currentColor"/>
      <circle cx="6.5" cy="12.5" r=".75" fill="currentColor"/>
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
    </svg>
  `;

  let currentThemeId = 'light';
  let activeFilter = 'all';
  let switchRaf1 = null;
  let switchRaf2 = null;
  let persistTimer = null;
  let toastTimer = null;
  let isSyncingRootClass = false;
  let rootObserver = null;
  let bodyObserver = null;
  let hudCheckTimer = null;

  /* ==========================================================
     Helpers
     ========================================================== */
  function getThemeConfig(id) {
    return THEMES.find((t) => t.id === id) || THEMES[0];
  }

  function loadSavedThemeId() {
    try {
      const preset = localStorage.getItem(THEME_PRESET_KEY);
      if (preset && THEMES.some((t) => t.id === preset)) {
        return preset;
      }
      if (localStorage.getItem(THEME_MODE_KEY) === 'dark') {
        return 'dark';
      }
    } catch {
      // Ignore storage restrictions
    }
    return 'light';
  }

  function showThemeToast(message) {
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
    }, 1850);
  }

  function runWithSwitchFrame(applyDomChange) {
    const root = document.documentElement;
    if (!root) {
      applyDomChange();
      return;
    }
    if (switchRaf1 !== null) {
      window.cancelAnimationFrame(switchRaf1);
      switchRaf1 = null;
    }
    if (switchRaf2 !== null) {
      window.cancelAnimationFrame(switchRaf2);
      switchRaf2 = null;
    }

    isSyncingRootClass = true;
    root.classList.add('md-theme-switching');
    applyDomChange();
    isSyncingRootClass = false;

    switchRaf1 = window.requestAnimationFrame(() => {
      switchRaf1 = null;
      switchRaf2 = window.requestAnimationFrame(() => {
        switchRaf2 = null;
        isSyncingRootClass = true;
        root.classList.remove('md-theme-switching');
        isSyncingRootClass = false;
      });
    });
  }

  /* ==========================================================
     DOM Attribute Application (Zero Conflict with White/Night)
     ========================================================== */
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
    const theme = getThemeConfig(currentThemeId);
    const isDark = theme.tone === 'dark';
    const isCustom = theme.id !== 'light' && theme.id !== 'dark';
    const isOpen = Boolean(document.getElementById(IDS.themeMenu)?.classList.contains('is-open'));

    const hud = document.getElementById(IDS.hud);
    if (!hud) return;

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
      toggleBtn.title = isDark
        ? 'Switch to White Theme (Alt+D)'
        : 'Switch to Night Theme (Alt+D)';
      toggleBtn.setAttribute(
        'aria-label',
        isDark ? 'Switch to White Theme' : 'Switch to Night Theme'
      );
    }
  }

  function updateMenuSelection() {
    const menu = document.getElementById(IDS.themeMenu);
    if (!menu) return;

    menu.querySelectorAll('.md-theme-option').forEach((btn) => {
      const active = btn.dataset.themeId === currentThemeId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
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

    if (persist) {
      clearTimeout(persistTimer);
      persistTimer = setTimeout(() => {
        try {
          localStorage.setItem(THEME_PRESET_KEY, theme.id);
          localStorage.setItem(THEME_MODE_KEY, theme.id === 'dark' ? 'dark' : 'light');
        } catch {
          // Ignore storage restrictions
        }
      }, 0);
    }

    if (notify) {
      const idx = THEMES.findIndex((t) => t.id === theme.id) + 1;
      const num = String(idx).padStart(2, '0');
      window.requestAnimationFrame(() => {
        showThemeToast(`Theme (${num}/${THEMES.length}): ${theme.label}`);
      });
    }
  }

  function toggleBaseLightDark() {
    const current = getThemeConfig(currentThemeId);
    const nextId = current.tone === 'dark' ? 'light' : 'dark';
    applyTheme(nextId, { persist: true, notify: true });
  }

  function cycleTheme(direction = 1) {
    const idx = THEMES.findIndex((t) => t.id === currentThemeId);
    const nextIdx = (idx + direction + THEMES.length) % THEMES.length;
    applyTheme(THEMES[nextIdx].id, { persist: true, notify: true });
  }

  /* ==========================================================
     Floating Theme Picker Menu (Matches #md-font-menu)
     ========================================================== */
  function closeOtherPanels() {
    const fontMenu = document.getElementById(IDS.fontMenu);
    if (fontMenu?.classList.contains('is-open')) {
      const fontBtn = document.querySelector('[data-action="font-toggle"]');
      if (fontBtn) {
        fontBtn.click();
      } else {
        fontMenu.classList.remove('is-open');
      }
    }
    const drawer = document.getElementById(IDS.tocDrawer);
    if (drawer?.classList.contains('is-open')) {
      const closeBtn = drawer.querySelector('.md-toc-close');
      if (closeBtn) {
        closeBtn.click();
      } else {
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
    const bottomPx = Math.max(12, Math.round(window.innerHeight - hudRect.top + 10));
    const rightPx = Math.max(12, Math.round(window.innerWidth - hudRect.right));
    menu.style.bottom = `${bottomPx}px`;
    menu.style.right = `${Math.min(rightPx, Math.max(12, window.innerWidth - 336))}px`;
  }

  function applyMenuFilter(filter) {
    activeFilter = filter;
    const menu = document.getElementById(IDS.themeMenu);
    if (!menu) return;

    menu.querySelectorAll('.md-theme-filter-btn').forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    menu.querySelectorAll('.md-theme-option').forEach((opt) => {
      const tone = opt.dataset.tone;
      const show = filter === 'all' || tone === filter;
      opt.hidden = !show;
    });
  }

  function ensureThemeMenu() {
    let menu = document.getElementById(IDS.themeMenu);
    if (menu) return menu;

    const lightCount = THEMES.filter((t) => t.tone === 'light').length;
    const darkCount = THEMES.filter((t) => t.tone === 'dark').length;

    menu = document.createElement('div');
    menu.id = IDS.themeMenu;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Choose Color Theme');

    const optionsHtml = THEMES.map((t, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const sw = t.swatch;
      return `
        <button type="button" class="md-theme-option" role="menuitemradio" aria-checked="false" data-theme-id="${t.id}" data-tone="${t.tone}">
          <span class="md-theme-index">${num}</span>
          <span class="md-theme-swatch" aria-hidden="true">
            <span class="md-theme-swatch-top" style="background:${sw.bg}; color:${sw.text};">
              <span>Aa</span>
              <span class="md-theme-swatch-dot" style="background:${sw.accent};"></span>
            </span>
            <span class="md-theme-swatch-code" style="background:${sw.codeBg};">
              <span class="md-theme-swatch-bar" style="background:${sw.codeA};"></span>
              <span class="md-theme-swatch-bar is-short" style="background:${sw.codeB};"></span>
            </span>
          </span>
          <span class="md-theme-meta">
            <span class="md-theme-name">${t.label}</span>
            <span class="md-theme-sub">
              <span class="md-theme-tag">${t.tag}</span>
              <span class="md-theme-tone-badge">${t.tone}</span>
            </span>
          </span>
          <span class="md-theme-check" aria-hidden="true">✓</span>
        </button>
      `;
    }).join('');

    menu.innerHTML = `
      <div class="md-theme-header">
        <div class="md-theme-title-group">
          <strong>Color Theme</strong>
          <span class="md-theme-count-pill">${THEMES.length}</span>
        </div>
        <button type="button" class="md-theme-close" aria-label="Close theme picker" title="Close (Esc)">×</button>
      </div>
      <div class="md-theme-filters" role="group" aria-label="Filter themes">
        <button type="button" class="md-theme-filter-btn is-active" data-filter="all" aria-pressed="true">All (${THEMES.length})</button>
        <button type="button" class="md-theme-filter-btn" data-filter="light" aria-pressed="false">Light (${lightCount})</button>
        <button type="button" class="md-theme-filter-btn" data-filter="dark" aria-pressed="false">Dark (${darkCount})</button>
      </div>
      <div class="md-theme-list">${optionsHtml}</div>
      <div class="md-theme-footer">Alt+C menu &bull; Alt+Shift+C cycle &bull; Alt+D White/Night</div>
    `;

    // Isolate pointer events so preview.js auto-highlighter & stepper never react
    ['mousedown', 'mouseup', 'dblclick'].forEach((evName) => {
      menu.addEventListener(evName, (e) => {
        e.stopPropagation();
      });
    });

    menu.addEventListener('click', (e) => {
      e.stopPropagation();

      if (e.target.closest('.md-theme-close')) {
        toggleThemeMenu(false);
        document.querySelector('[data-action="theme-menu"]')?.focus();
        return;
      }

      const filterBtn = e.target.closest('.md-theme-filter-btn');
      if (filterBtn) {
        applyMenuFilter(filterBtn.dataset.filter || 'all');
        return;
      }

      const option = e.target.closest('.md-theme-option');
      if (option) {
        applyTheme(option.dataset.themeId, { persist: true, notify: true });
      }
    });

    menu.addEventListener('keydown', (e) => {
      const options = Array.from(menu.querySelectorAll('.md-theme-option')).filter((el) => !el.hidden);
      if (!options.length) return;
      const currentIdx = options.indexOf(document.activeElement);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % options.length;
        options[nextIdx].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        const prevIdx = currentIdx === -1 ? options.length - 1 : (currentIdx - 1 + options.length) % options.length;
        options[prevIdx].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        e.stopPropagation();
        options[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        e.stopPropagation();
        options[options.length - 1].focus();
      }
    });

    document.body.appendChild(menu);
    updateMenuSelection();
    applyMenuFilter(activeFilter);
    return menu;
  }

  function toggleThemeMenu(forceState) {
    const menu = ensureThemeMenu();
    const willOpen =
      typeof forceState === 'boolean' ? forceState : !menu.classList.contains('is-open');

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
    }
  }

  /* ==========================================================
     HUD Button Injection (Zero Edits to preview.js)
     ========================================================== */
  function injectHudButton() {
    const hud = document.getElementById(IDS.hud);
    if (!hud) return false;

    const body = hud.querySelector('.md-hud-body');
    if (!body) return false;

    let btn = body.querySelector('[data-action="theme-menu"]');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'md-hud-btn md-hud-theme-menu-btn';
      btn.dataset.action = 'theme-menu';
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Switch color theme');
      btn.title = 'Switch Color Theme (Alt+C)';
      btn.innerHTML = PALETTE_ICON_SVG;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleThemeMenu();
      });

      const themeToggleBtn = body.querySelector('[data-action="theme-toggle"]');
      if (themeToggleBtn && themeToggleBtn.parentElement === body) {
        themeToggleBtn.insertAdjacentElement('afterend', btn);
      } else {
        const fontBtn = body.querySelector('[data-action="font-toggle"]');
        if (fontBtn && fontBtn.parentElement === body) {
          fontBtn.insertAdjacentElement('afterend', btn);
        } else {
          body.appendChild(btn);
        }
      }
    }

    updateHudButtons();
    return true;
  }

  /* ==========================================================
     Guards & Global Events (Capture Phase Prevents Conflicts)
     ========================================================== */
  function startRootClassGuard() {
    if (rootObserver || !document.documentElement) return;
    rootObserver = new MutationObserver(() => {
      if (isSyncingRootClass) return;
      const root = document.documentElement;
      const theme = getThemeConfig(currentThemeId);
      const hasDark = root.classList.contains('md-theme-dark');

      if (theme.id === 'light' && hasDark) {
        isSyncingRootClass = true;
        root.classList.remove('md-theme-dark');
        isSyncingRootClass = false;
      } else if (theme.id === 'dark' && !hasDark) {
        isSyncingRootClass = true;
        root.classList.add('md-theme-dark');
        isSyncingRootClass = false;
      } else if (theme.id !== 'light' && theme.id !== 'dark' && hasDark) {
        isSyncingRootClass = true;
        root.classList.remove('md-theme-dark');
        isSyncingRootClass = false;
      }
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  function bindGlobalListeners() {
    // Capture-phase click handling for Moon/Sun toggle, outside-click close & HUD collapse
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target || !target.closest) return;

        // Keep Moon/Sun button perfectly synced across all 14 themes
        if (target.closest('[data-action="theme-toggle"]')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleBaseLightDark();
          return;
        }

        const menu = document.getElementById(IDS.themeMenu);
        if (!menu?.classList.contains('is-open')) return;

        const insideMenu = Boolean(target.closest(`#${IDS.themeMenu}`));
        const onMenuBtn = Boolean(target.closest('[data-action="theme-menu"]'));
        if (insideMenu || onMenuBtn) return;

        // Close theme menu cleanly when opening another HUD panel or clicking outside
        toggleThemeMenu(false);
      },
      true
    );

    // Capture-phase shortcuts: Alt+C (menu), Alt+Shift+C (cycle), Alt+D (White/Night), Esc (close menu)
    document.addEventListener(
      'keydown',
      (e) => {
        const lbOpen = Boolean(document.getElementById(IDS.lightbox)?.classList.contains('is-open'));
        const menu = document.getElementById(IDS.themeMenu);
        const menuOpen = Boolean(menu?.classList.contains('is-open'));

        if (e.key === 'Escape' && menuOpen && !lbOpen) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleThemeMenu(false);
          document.querySelector('[data-action="theme-menu"]')?.focus();
          return;
        }

        if (lbOpen) return;

        if (e.altKey && !e.shiftKey && (e.key === 'd' || e.key === 'D')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleBaseLightDark();
        } else if (e.altKey && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          cycleTheme(1);
        } else if (e.altKey && !e.shiftKey && (e.key === 'c' || e.key === 'C')) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          toggleThemeMenu();
        }
      },
      true
    );

    window.addEventListener(
      'resize',
      () => {
        if (document.getElementById(IDS.themeMenu)?.classList.contains('is-open')) {
          positionThemeMenu();
        }
      },
      { passive: true }
    );

    window.addEventListener('vscode.markdown.updateContent', () => {
      clearTimeout(hudCheckTimer);
      hudCheckTimer = setTimeout(() => {
        injectHudButton();
        ensureThemeMenu();
        applyTheme(currentThemeId, { persist: false });
      }, 60);
    });
  }

  function startBodyObserver() {
    if (bodyObserver || !document.body) return;
    bodyObserver = new MutationObserver(() => {
      const hud = document.getElementById(IDS.hud);
      if (hud && !hud.querySelector('[data-action="theme-menu"]')) {
        injectHudButton();
      }
      if (hud?.classList.contains('is-collapsed')) {
        const menu = document.getElementById(IDS.themeMenu);
        if (menu?.classList.contains('is-open')) {
          toggleThemeMenu(false);
        }
      }
    });
    bodyObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  function init() {
    currentThemeId = loadSavedThemeId();
    applyTheme(currentThemeId, { persist: false });
    ensureThemeMenu();
    injectHudButton();
    startRootClassGuard();
    bindGlobalListeners();
    startBodyObserver();

    // Retry briefly in case preview.js injects #md-floating-hud slightly after DOMContentLoaded
    let attempts = 0;
    const retry = () => {
      if (injectHudButton() || attempts++ >= 20) return;
      setTimeout(retry, 150);
    };
    retry();
  }

  // Zero-FOUC immediate boot before DOMContentLoaded
  try {
    const bootId = loadSavedThemeId();
    currentThemeId = bootId;
    syncRootAttributes(getThemeConfig(bootId));
  } catch {
    // Ignore storage restrictions
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
