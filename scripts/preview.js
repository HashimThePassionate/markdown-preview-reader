(() => {
  'use strict';

  if (window.__mdCumulativeStepperInitialized) return;
  window.__mdCumulativeStepperInitialized = true;

  /* ==========================================================================
     1. Constants, Frozen Config & Precompiled Selectors
     ========================================================================== */
  const IDS = Object.freeze({
    track: 'md-reading-progress-track',
    bar: 'md-reading-progress',
    hud: 'md-floating-hud',
    tocDrawer: 'md-toc-drawer',
    tocOverlay: 'md-toc-overlay',
    fontMenu: 'md-font-menu',
    lightbox: 'md-lightbox',
    toast: 'md-toast',
  });

  const STORAGE_PREFIX = 'md-stepper-v2:';
  const HIGHLIGHT_STORAGE_PREFIX = 'md-highlights-v1:';
  const HIGHLIGHT_MODE_KEY = 'md-highlight-mode-v1';
  const HUD_COLLAPSE_KEY = 'md-hud-collapsed-v1';
  const THEME_MODE_KEY = 'md-theme-mode-v1';
  const FONT_FAMILY_KEY = 'md-font-family-v1';

  const HL_CONTEXT_LEN = 32;
  const HL_CLEAR_CONFIRM_MS = 3000;
  const TOAST_MS = 1800;
  const LB_MIN_ZOOM = 0.5;
  const LB_MAX_ZOOM = 5;
  const LB_STEP = 0.25;

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON',
  ]);
  const SKIP_IDS = new Set(Object.values(IDS));

  const EXTENSION_UI_SELECTOR =
    `#${IDS.track}, #${IDS.hud}, #${IDS.fontMenu}, #${IDS.tocDrawer}, #${IDS.tocOverlay}, ` +
    `#${IDS.lightbox}, #${IDS.toast}, .md-code-header, .md-code-lang, .md-code-dot, ` +
    `.md-code-lang-text, .md-code-actions, .md-anchor-link`;
  const LIST_SELECTOR = 'ol:not(.toc ol), ul:not(.toc ul)';
  const ACTIVE_LI_SELECTOR = 'ol:not(.toc ol) > li.is-active, ul:not(.toc ul) > li.is-active';
  const MOUSEUP_SKIP_SELECTOR =
    'input, textarea, select, button, .md-code-header, .md-code-actions, .md-anchor-link';
  const FORM_CONTROL_SELECTOR = 'input, textarea, select, button';
  const CODE_HIGHLIGHT_CHECK_SELECTOR =
    '[class*="hljs-"], [class*="token"], [style*="color"], .md-tok-kw';

  const SLUG_STRIP_RE = /[^\w\s-]/g;
  const SLUG_SPACE_RE = /\s+/g;
  const LANG_CLASS_RE = /(?:language-|lang-)([a-z0-9+#_-]+)/i;
  const NEWLINE_RE = /\r?\n/;
  const HTML_ESCAPE_RE = /[&<>"]/g;
  const HTML_ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  });

  // Order matters:
  // 1. comments, 2. strings, 3. HCL block/meta keywords,
  // 4. property keys before '=' (so null = ... highlights as a property, not a literal, while == / => stay intact),
  // 5. literals (true/false/null), 6. numbers, 7. function calls, 8. operators, 9. dot attributes
  const HCL_HIGHLIGHT_RE =
    /(#[^\r\n]*|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*")|\b(resource|data|variable|output|locals|module|provider|terraform|required_providers|required_version|backend|dynamic|content|for_each|count|depends_on|lifecycle|provisioner|connection|moved|removed|import|check|assert|for|in|if|else|endif|try)\b|\b([a-zA-Z_][\w-]*)(?=\s*=(?![=>]))|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_][\w-]*)(?=\s*\()|([=+\-*/!<>?:]+)|(\.[a-zA-Z_][\w-]*)/g;

  const LANG_ALIASES = Object.freeze({
    tf: 'terraform',
    terraform: 'terraform',
    hcl: 'hcl',
    sh: 'bash',
    shell: 'bash',
    zsh: 'bash',
    bash: 'bash',
    ps1: 'powershell',
    pwsh: 'powershell',
    powershell: 'powershell',
    js: 'javascript',
    jsx: 'jsx',
    javascript: 'javascript',
    ts: 'typescript',
    tsx: 'tsx',
    typescript: 'typescript',
    py: 'python',
    python: 'python',
    yml: 'yaml',
    yaml: 'yaml',
    md: 'markdown',
    markdown: 'markdown',
    txt: 'text',
    plaintext: 'text',
    dockerfile: 'docker',
    docker: 'docker',
  });

  const FONT_FAMILIES = Object.freeze([
    Object.freeze({
      id: 'system',
      label: 'System Default',
      tag: 'Native',
      stack: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
      googleFont: null,
    }),
    Object.freeze({
      id: 'inter',
      label: 'Inter',
      tag: 'UI Sans',
      stack: '"Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
      googleFont: 'Inter:wght@400;500;600;700;800',
    }),
    Object.freeze({
      id: 'jakarta',
      label: 'Plus Jakarta Sans',
      tag: 'Modern',
      stack: '"Plus Jakarta Sans", "Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif',
      googleFont: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    }),
    Object.freeze({
      id: 'dmsans',
      label: 'DM Sans',
      tag: 'Minimal',
      stack: '"DM Sans", "Bahnschrift", "Helvetica Neue", Arial, sans-serif',
      googleFont: 'DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600',
    }),
    Object.freeze({
      id: 'sourcesans',
      label: 'Source Sans 3',
      tag: 'Reading',
      stack: '"Source Sans 3", "Source Sans Pro", "Calibri", "Verdana", sans-serif',
      googleFont: 'Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600',
    }),
    Object.freeze({
      id: 'merriweather',
      label: 'Merriweather',
      tag: 'Serif',
      stack: '"Merriweather", "Georgia", "Cambria", "Times New Roman", serif',
      googleFont: 'Merriweather:ital,wght@0,400;0,700;0,900;1,400;1,700',
    }),
    Object.freeze({
      id: 'lora',
      label: 'Lora',
      tag: 'Book Serif',
      stack: '"Lora", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
      googleFont: 'Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600',
    }),
    Object.freeze({
      id: 'nunito',
      label: 'Nunito',
      tag: 'Rounded',
      stack: '"Nunito", "Segoe UI Variable Display", "Century Gothic", "Trebuchet MS", sans-serif',
      googleFont: 'Nunito:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400',
    }),
    Object.freeze({
      id: 'jetbrains',
      label: 'JetBrains Mono',
      tag: 'Mono',
      stack: '"JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, "Courier New", monospace',
      googleFont: 'JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400',
    }),
    Object.freeze({
      id: 'poppins',
      label: 'Poppins',
      tag: 'Geometric',
      stack: '"Poppins", "Montserrat", "Century Gothic", "Segoe UI", sans-serif',
      googleFont: 'Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600',
    }),
  ]);

  const ICONS = Object.freeze({
    highlighter:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="m9 11-6 6v3h9l3-3"/>' +
        '<path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>' +
      '</svg>',
    eraser:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/>' +
        '<path d="M22 21H7"/>' +
        '<path d="m5 11 9 9"/>' +
      '</svg>',
    copy:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>' +
        '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>' +
      '</svg>',
    check:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="20 6 9 17 4 12"/>' +
      '</svg>',
    wrap:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 6h18"/>' +
        '<path d="M3 12h15a3 3 0 1 1 0 6h-4"/>' +
        '<polyline points="16 16 14 18 16 20"/>' +
        '<path d="M3 18h7"/>' +
      '</svg>',
  });

  /* ==========================================================================
     2. Runtime State
     ========================================================================== */
  const lbState = {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    dragMoved: false,
    pointerDownOnBackdrop: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
  };

  let rafId = null;
  let toastTimer = null;
  let mutateTimer = null;
  let themeSwitchRaf1 = null;
  let themeSwitchRaf2 = null;
  let themePersistTimer = null;
  let observer = null;

  let hlAutoEnabled = true;
  let currentTheme = 'light';
  let currentFontId = 'system';
  let allGoogleFontsRequested = false;
  const loadedGoogleFonts = new Set();
  let hlClearArmed = false;
  let hlClearTimer = null;
  let isApplyingHighlights = false;
  let suppressNextClick = false;
  let suppressClickTimer = null;
  let highlightsCacheKey = null;
  let highlightsCache = null;

  /* ==========================================================================
     3. Utilities
     ========================================================================== */
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const escapeHtmlForCode = (str) => str.replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch]);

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
    const parts = [];
    const nodes = headingEl.childNodes;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.nodeType === 1 && n.classList.contains('md-anchor-link')) continue;
      parts.push(n.textContent);
    }
    return parts.join('').trim();
  }

  function getStorageKey() {
    const firstHeading = document.querySelector('h1, h2')?.textContent?.trim() || '';
    const title = document.title || '';
    const path = window.location.pathname || 'default';
    return STORAGE_PREFIX + hashString(`${path}|${title}|${firstHeading}`);
  }

  function getHighlightStorageKey() {
    const firstHeading = getHeadingCleanText(document.querySelector('h1, h2'));
    const title = document.title || '';
    const path = window.location.pathname || 'default';
    return HIGHLIGHT_STORAGE_PREFIX + hashString(`${path}|${title}|${firstHeading}`);
  }

  function isExtensionUI(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return Boolean(el?.closest && el.closest(EXTENSION_UI_SELECTOR));
  }

  function getScrollContainer() {
    const candidates = [document.scrollingElement, document.documentElement, document.body];
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el && el.scrollHeight - el.clientHeight > 20) return el;
    }
    return document.scrollingElement || document.documentElement;
  }

  function scrollToTop() {
    const el = getScrollContainer();
    if (el && el !== document.documentElement && el !== document.body) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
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
  }

  function slugify(text) {
    return (
      text.toLowerCase().replace(SLUG_STRIP_RE, '').trim().replace(SLUG_SPACE_RE, '-') || 'section'
    );
  }

  function estimateReadingMinutes() {
    const text = (document.body.innerText || '').trim();
    const words = text ? text.split(SLUG_SPACE_RE).length : 0;
    return Math.max(1, Math.round(words / 200));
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
     4. Progress Bar, Headings, Anchors & Scroll Spy
     ========================================================================== */
  function ensureProgressBar() {
    let track = document.getElementById(IDS.track);
    let bar = document.getElementById(IDS.bar);
    if (track && bar) return bar;

    track = document.createElement('div');
    track.id = IDS.track;
    track.title = 'Click to jump to position / double-click to scroll to top';

    bar = document.createElement('div');
    bar.id = IDS.bar;
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', 'Reading progress');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', '0');
    bar.dataset.readMinutes = '1';

    track.addEventListener('click', (e) => {
      const ratio = clamp(e.clientX / window.innerWidth, 0, 1);
      const el = getScrollContainer();
      const maxScroll = el
        ? Math.max(0, el.scrollHeight - el.clientHeight)
        : Math.max(0, (document.body?.scrollHeight || 0) - window.innerHeight);
      const targetTop = Math.round(ratio * maxScroll);

      if (el && el !== document.documentElement && el !== document.body) {
        el.scrollTo({ top: targetTop, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      }
    });

    track.addEventListener('dblclick', (e) => {
      e.preventDefault();
      scrollToTop();
    });

    track.appendChild(bar);
    document.body.prepend(track);
    return bar;
  }

  function computeProgress() {
    const el = getScrollContainer();
    const scrollTop = el ? el.scrollTop : window.scrollY || 0;
    const maxScroll = el
      ? Math.max(1, el.scrollHeight - el.clientHeight)
      : Math.max(1, (document.body?.scrollHeight || 1) - window.innerHeight);
    return clamp((scrollTop / maxScroll) * 100, 0, 100);
  }

  function getContentHeadings() {
    const all = document.querySelectorAll('h1, h2, h3');
    const out = [];
    for (let i = 0; i < all.length; i++) {
      if (!isExtensionUI(all[i])) out.push(all[i]);
    }
    return out;
  }

  function enhanceHeadings() {
    const usedIds = new Set();
    const headings = getContentHeadings();

    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      if (!h.id) {
        const base = slugify(h.textContent || 'section');
        let candidate = base;
        let n = 2;
        while (usedIds.has(candidate) || document.getElementById(candidate)) {
          candidate = `${base}-${n++}`;
        }
        h.id = candidate;
      }
      usedIds.add(h.id);

      if (h.querySelector('.md-anchor-link')) continue;

      const a = document.createElement('a');
      a.className = 'md-anchor-link';
      a.href = `#${h.id}`;
      a.textContent = '#';
      a.title = 'Copy section anchor link';

      let resetTimer = null;
      a.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const hash = `#${h.id}`;
        await copyToClipboard(hash);
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });

        a.textContent = '✓';
        a.classList.add('is-copied');
        showToast(`Copied link: ${hash}`);

        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          a.textContent = '#';
          a.classList.remove('is-copied');
        }, 1200);
      });

      h.appendChild(a);
    }
  }

  function updateSectionSpy() {
    const headings = getContentHeadings();
    if (!headings.length) return;

    let current = headings[0];
    for (let i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top <= 115) current = headings[i];
      else break;
    }

    for (let i = 0; i < headings.length; i++) {
      headings[i].classList.toggle('is-current-section', headings[i] === current);
    }

    const tocLinks = document.querySelectorAll(`#${IDS.tocDrawer} .md-toc-item`);
    for (let i = 0; i < tocLinks.length; i++) {
      tocLinks[i].classList.toggle('is-active-toc', Boolean(current && tocLinks[i].dataset.targetId === current.id));
    }
  }

  function jumpHeading(direction) {
    const headings = getContentHeadings();
    if (!headings.length) return;

    const currentIdx = headings.findIndex((h) => h.classList.contains('is-current-section'));
    const nextIdx = currentIdx === -1 ? 0 : clamp(currentIdx + direction, 0, headings.length - 1);
    headings[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ==========================================================================
     5. Theme & Font Family Switchers (Persisted in localStorage)
     ========================================================================== */
  function loadThemeMode() {
    try {
      return localStorage.getItem(THEME_MODE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function applyTheme(theme, { persist = true, notify = false } = {}) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    const isDark = nextTheme === 'dark';
    const root = document.documentElement;
    const classChanged = Boolean(root && root.classList.contains('md-theme-dark') !== isDark);

    currentTheme = nextTheme;

    if (classChanged && root) {
      if (themeSwitchRaf1 !== null) {
        window.cancelAnimationFrame(themeSwitchRaf1);
        themeSwitchRaf1 = null;
      }
      if (themeSwitchRaf2 !== null) {
        window.cancelAnimationFrame(themeSwitchRaf2);
        themeSwitchRaf2 = null;
      }

      // Suppress mass CSS transitions for the single repaint frame of theme switch
      root.classList.add('md-theme-switching');
      root.classList.toggle('md-theme-dark', isDark);

      themeSwitchRaf1 = window.requestAnimationFrame(() => {
        themeSwitchRaf1 = null;
        themeSwitchRaf2 = window.requestAnimationFrame(() => {
          themeSwitchRaf2 = null;
          root.classList.remove('md-theme-switching');
        });
      });
    }

    if (persist) {
      clearTimeout(themePersistTimer);
      themePersistTimer = setTimeout(() => {
        try {
          localStorage.setItem(THEME_MODE_KEY, currentTheme);
        } catch {
          // Ignore storage restrictions
        }
      }, 0);
    }

    if (notify) {
      window.requestAnimationFrame(() => {
        showToast(isDark ? 'Night Theme ON (Alt+D)' : 'White Theme ON (Alt+D)');
      });
    }
  }

  function toggleTheme() {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark', { persist: true, notify: true });
  }

  function getFontConfig(fontId) {
    for (let i = 0; i < FONT_FAMILIES.length; i++) {
      if (FONT_FAMILIES[i].id === fontId) return FONT_FAMILIES[i];
    }
    return FONT_FAMILIES[0];
  }

  function loadFontFamily() {
    try {
      const saved = localStorage.getItem(FONT_FAMILY_KEY);
      if (saved && FONT_FAMILIES.some((f) => f.id === saved)) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'system';
  }

  function appendGoogleFontLink(id, familiesQuery) {
    if (document.getElementById(id) || !familiesQuery) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${familiesQuery}&display=swap`;
    link.addEventListener('load', () => {
      document.fonts?.ready?.then(scheduleProgressUpdate).catch(() => {});
    });
    document.head.appendChild(link);
  }

  function ensureGoogleFontStylesheet(fontOrAll) {
    if (!document.head) return;
    try {
      if (fontOrAll === 'all') {
        if (allGoogleFontsRequested) return;
        allGoogleFontsRequested = true;
        const query = FONT_FAMILIES.filter((f) => f.googleFont)
          .map((f) => `family=${f.googleFont}`)
          .join('&');
        appendGoogleFontLink('md-gf-all-fonts', query);
        for (let i = 0; i < FONT_FAMILIES.length; i++) {
          if (FONT_FAMILIES[i].googleFont) loadedGoogleFonts.add(FONT_FAMILIES[i].id);
        }
        return;
      }

      if (!fontOrAll || !fontOrAll.googleFont) return;
      if (allGoogleFontsRequested || loadedGoogleFonts.has(fontOrAll.id)) return;
      loadedGoogleFonts.add(fontOrAll.id);
      appendGoogleFontLink(`md-gf-font-${fontOrAll.id}`, `family=${fontOrAll.googleFont}`);
    } catch {
      // Ignore blocked external stylesheet requests under strict CSP / offline mode
    }
  }

  function updateHudFontButton() {
    const fontBtn = document.getElementById(IDS.hud)?.querySelector('[data-action="font-toggle"]');
    if (!fontBtn) return;

    const font = getFontConfig(currentFontId);
    const isOpen = Boolean(document.getElementById(IDS.fontMenu)?.classList.contains('is-open'));

    fontBtn.classList.toggle('has-custom-font', font.id !== 'system');
    fontBtn.classList.toggle('is-font-menu-open', isOpen);
    fontBtn.setAttribute('aria-expanded', String(isOpen));
    fontBtn.title = `Font: ${font.label} (Alt+F menu, Alt+Shift+F cycle)`;
    fontBtn.setAttribute('aria-label', `Switch document font (current: ${font.label})`);
  }

  function updateFontMenuSelection() {
    const menu = document.getElementById(IDS.fontMenu);
    if (!menu) return;

    const btns = menu.querySelectorAll('.md-font-option');
    for (let i = 0; i < btns.length; i++) {
      const active = btns[i].dataset.fontId === currentFontId;
      btns[i].classList.toggle('is-active', active);
      btns[i].setAttribute('aria-checked', String(active));
    }
  }

  function applyFont(fontId, { persist = true, notify = false } = {}) {
    const font = getFontConfig(fontId);
    currentFontId = font.id;

    const root = document.documentElement;
    if (root && root.getAttribute('data-md-font') !== font.id) {
      root.setAttribute('data-md-font', font.id);
    }

    ensureGoogleFontStylesheet(font);
    updateHudFontButton();
    updateFontMenuSelection();

    if (persist) {
      try {
        localStorage.setItem(FONT_FAMILY_KEY, currentFontId);
      } catch {
        // Ignore storage restrictions
      }
    }

    scheduleProgressUpdate();
    document.fonts?.ready?.then(scheduleProgressUpdate).catch(() => {});

    if (notify) {
      const idx = FONT_FAMILIES.findIndex((f) => f.id === font.id) + 1;
      showToast(`Font (${idx}/${FONT_FAMILIES.length}): ${font.label}`);
    }
  }

  function cycleFont(direction = 1) {
    const idx = FONT_FAMILIES.findIndex((f) => f.id === currentFontId);
    const nextIdx = (idx + direction + FONT_FAMILIES.length) % FONT_FAMILIES.length;
    applyFont(FONT_FAMILIES[nextIdx].id, { persist: true, notify: true });
  }

  function positionFontMenu() {
    const menu = document.getElementById(IDS.fontMenu);
    const hud = document.getElementById(IDS.hud);
    if (!menu || !hud) return;

    const hudRect = hud.getBoundingClientRect();
    const bottomPx = Math.max(12, Math.round(window.innerHeight - hudRect.top + 10));
    const rightPx = Math.max(12, Math.round(window.innerWidth - hudRect.right));
    menu.style.bottom = `${bottomPx}px`;
    menu.style.right = `${Math.min(rightPx, Math.max(12, window.innerWidth - 310))}px`;
  }

  function ensureFontMenu() {
    let menu = document.getElementById(IDS.fontMenu);
    if (menu) return menu;

    menu = document.createElement('div');
    menu.id = IDS.fontMenu;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Choose Document Font Family');

    const optionsHtml = FONT_FAMILIES.map((f, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const safeStack = f.stack.replace(/"/g, '&quot;');
      return `
        <button type="button" class="md-font-option" role="menuitemradio" aria-checked="false" data-font-id="${f.id}">
          <span class="md-font-index">${num}</span>
          <span class="md-font-sample" style="font-family: ${safeStack};">Aa</span>
          <span class="md-font-meta">
            <span class="md-font-name" style="font-family: ${safeStack};">${f.label}</span>
            <span class="md-font-tag">${f.tag}</span>
          </span>
          <span class="md-font-check" aria-hidden="true">✓</span>
        </button>
      `;
    }).join('');

    menu.innerHTML = `
      <div class="md-font-header">
        <div class="md-font-title-group">
          <strong>Font Family</strong>
          <span class="md-font-count-pill">${FONT_FAMILIES.length}</span>
        </div>
        <button type="button" class="md-font-close" aria-label="Close font picker" title="Close (Esc)">×</button>
      </div>
      <div class="md-font-list">${optionsHtml}</div>
      <div class="md-font-footer">Alt+F menu &bull; Alt+Shift+F cycle</div>
    `;

    menu.querySelector('.md-font-close').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFontMenu(false);
      document.querySelector('[data-action="font-toggle"]')?.focus();
    });

    menu.addEventListener('click', (e) => {
      const option = e.target.closest('.md-font-option');
      if (!option) return;
      e.stopPropagation();
      applyFont(option.dataset.fontId, { persist: true, notify: true });
    });

    menu.addEventListener('keydown', (e) => {
      const options = Array.from(menu.querySelectorAll('.md-font-option'));
      if (!options.length) return;
      const currentIdx = options.indexOf(document.activeElement);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        options[currentIdx === -1 ? 0 : (currentIdx + 1) % options.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        options[currentIdx === -1 ? options.length - 1 : (currentIdx - 1 + options.length) % options.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        options[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        options[options.length - 1].focus();
      }
    });

    document.body.appendChild(menu);
    updateFontMenuSelection();
    return menu;
  }

  function toggleFontMenu(forceState) {
    const menu = ensureFontMenu();
    const willOpen = typeof forceState === 'boolean' ? forceState : !menu.classList.contains('is-open');

    if (willOpen) {
      if (document.getElementById(IDS.tocDrawer)?.classList.contains('is-open')) {
        toggleTocDrawer(false);
      }
      ensureGoogleFontStylesheet('all');
      updateFontMenuSelection();
      positionFontMenu();
    }

    menu.classList.toggle('is-open', willOpen);
    updateHudFontButton();

    if (willOpen) {
      const activeBtn = menu.querySelector('.md-font-option.is-active') || menu.querySelector('.md-font-option');
      activeBtn?.focus({ preventScroll: true });
      activeBtn?.scrollIntoView({ block: 'nearest' });
    }
  }

  /* ==========================================================================
     6. Floating Collapsible HUD & Auto TOC Drawer
     ========================================================================== */
  function setHudCollapsed(hud, collapsed, persist = true) {
    hud.classList.toggle('is-collapsed', collapsed);
    const toggleBtn = hud.querySelector('[data-action="toggle-hud"]');
    if (toggleBtn) {
      toggleBtn.textContent = collapsed ? '‹' : '›';
      toggleBtn.title = collapsed ? 'Show toolbar' : 'Hide toolbar to side';
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
      toggleBtn.setAttribute('aria-label', collapsed ? 'Show toolbar' : 'Hide toolbar to side');
    }

    if (collapsed && document.getElementById(IDS.fontMenu)?.classList.contains('is-open')) {
      toggleFontMenu(false);
    }

    if (persist) {
      try {
        localStorage.setItem(HUD_COLLAPSE_KEY, collapsed ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  function ensureFloatingHUD() {
    let hud = document.getElementById(IDS.hud);
    if (hud) return hud;

    hud = document.createElement('div');
    hud.id = IDS.hud;
    hud.innerHTML = `
      <div class="md-hud-body">
        <span class="md-hud-stat" data-role="progress-stat">0% • 1m</span>
        <span class="md-hud-steps" data-role="steps-stat" title="Active list items"></span>
        <span class="md-hud-hl-count" data-role="hl-stat" title="Saved highlights"></span>
        <button type="button" class="md-hud-btn" data-action="hl-toggle" title="Auto-Highlight ON (Alt+H to pause)" aria-label="Toggle Auto-Highlight" aria-pressed="true">${ICONS.highlighter}</button>
        <button type="button" class="md-hud-btn" data-action="hl-clear" title="No highlights to clean" aria-label="Clean all highlights" disabled>${ICONS.eraser}</button>
        <span class="md-hud-divider" aria-hidden="true"></span>
        <button type="button" class="md-hud-btn md-hud-font-btn" data-action="font-toggle" title="Switch Font Family (Alt+F)" aria-label="Switch Font Family" aria-haspopup="menu" aria-expanded="false">Aa</button>
        <button type="button" class="md-hud-btn" data-action="toc" title="Toggle Outline (Alt+T)" aria-label="Toggle Table of Contents">≡</button>
        <button type="button" class="md-hud-btn" data-action="prev" title="Previous Section (Alt+↑)" aria-label="Previous Section">↑</button>
        <button type="button" class="md-hud-btn" data-action="next" title="Next Section (Alt+↓)" aria-label="Next Section">↓</button>
        <button type="button" class="md-hud-btn" data-action="reset" title="Reset Active Steps (Esc)" aria-label="Reset Active Steps">↺</button>
        <button type="button" class="md-hud-btn" data-action="top" title="Scroll to Top" aria-label="Scroll to Top">⤒</button>
      </div>
      <button type="button" class="md-hud-btn md-hud-toggle" data-action="toggle-hud" title="Hide toolbar to side" aria-label="Hide toolbar to side" aria-expanded="true">›</button>
    `;

    hud.addEventListener('click', (e) => {
      const btn = e.target.closest('.md-hud-btn');
      if (!btn || btn.disabled) return;
      e.stopPropagation();

      const action = btn.dataset.action;
      if (action === 'toggle-hud') setHudCollapsed(hud, !hud.classList.contains('is-collapsed'));
      else if (action === 'hl-toggle') setHighlightMode(!hlAutoEnabled);
      else if (action === 'hl-clear') handleClearHighlightsClick();
      else if (action === 'font-toggle') toggleFontMenu();
      else if (action === 'toc') toggleTocDrawer();
      else if (action === 'prev') jumpHeading(-1);
      else if (action === 'next') jumpHeading(1);
      else if (action === 'reset') {
        clearAllActive();
        showToast('List steps reset');
      } else if (action === 'top') scrollToTop();
    });

    let savedCollapsed = false;
    try {
      savedCollapsed = localStorage.getItem(HUD_COLLAPSE_KEY) === '1';
    } catch {
      savedCollapsed = false;
    }
    setHudCollapsed(hud, savedCollapsed, false);

    document.body.appendChild(hud);
    updateHudFontButton();
    return hud;
  }

  function updateHudStepStats() {
    const hud = ensureFloatingHUD();
    const activeCount = document.querySelectorAll(ACTIVE_LI_SELECTOR).length;
    const statEl = hud.querySelector('[data-role="steps-stat"]');
    const resetBtn = hud.querySelector('[data-action="reset"]');

    if (activeCount > 0) {
      statEl.textContent = `${activeCount} ✓`;
      statEl.classList.add('is-visible');
      resetBtn?.classList.add('has-active-steps');
    } else {
      statEl.textContent = '';
      statEl.classList.remove('is-visible');
      resetBtn?.classList.remove('has-active-steps');
    }
  }

  function updateHudHighlightControls() {
    const hud = ensureFloatingHUD();
    const count = loadHighlights().length;

    const statEl = hud.querySelector('[data-role="hl-stat"]');
    const toggleBtn = hud.querySelector('[data-action="hl-toggle"]');
    const clearBtn = hud.querySelector('[data-action="hl-clear"]');

    if (statEl) {
      statEl.textContent = count > 0 ? `${count} HL` : '';
      statEl.classList.toggle('is-visible', count > 0);
    }

    if (toggleBtn) {
      toggleBtn.classList.toggle('is-hl-on', hlAutoEnabled);
      toggleBtn.setAttribute('aria-pressed', String(hlAutoEnabled));
      toggleBtn.title = hlAutoEnabled
        ? 'Auto-Highlight ON (Alt+H to pause)'
        : 'Auto-Highlight OFF (Alt+H to enable)';
    }

    if (clearBtn) {
      clearBtn.disabled = count === 0;
      clearBtn.classList.toggle('has-highlights', count > 0 && !hlClearArmed);
      clearBtn.classList.toggle('is-confirming', count > 0 && hlClearArmed);

      if (count > 0 && hlClearArmed) {
        if (clearBtn.dataset.mode !== 'confirm') {
          clearBtn.textContent = '?';
          clearBtn.dataset.mode = 'confirm';
        }
        clearBtn.title = 'Click again to clean ALL highlights (Esc to cancel)';
      } else {
        if (clearBtn.dataset.mode !== 'eraser') {
          clearBtn.innerHTML = ICONS.eraser;
          clearBtn.dataset.mode = 'eraser';
        }
        clearBtn.title =
          count > 0
            ? `Clean all ${count} highlight${count === 1 ? '' : 's'} (Alt+Shift+H)`
            : 'No highlights to clean';
      }
    }
  }

  function ensureTocDrawer() {
    let overlay = document.getElementById(IDS.tocOverlay);
    let drawer = document.getElementById(IDS.tocDrawer);
    if (overlay && drawer) return drawer;

    overlay = document.createElement('div');
    overlay.id = IDS.tocOverlay;
    overlay.addEventListener('click', () => toggleTocDrawer(false));

    drawer = document.createElement('aside');
    drawer.id = IDS.tocDrawer;
    drawer.setAttribute('aria-label', 'Document Outline');
    drawer.innerHTML = `
      <div class="md-toc-header">
        <strong>Outline</strong>
        <button type="button" class="md-toc-close" aria-label="Close Outline">×</button>
      </div>
      <input type="search" class="md-toc-search" placeholder="Filter sections..." aria-label="Filter sections" />
      <nav class="md-toc-list"></nav>
    `;

    drawer.querySelector('.md-toc-close').addEventListener('click', () => toggleTocDrawer(false));

    const searchInput = drawer.querySelector('.md-toc-search');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      const items = drawer.querySelectorAll('.md-toc-item');
      let visible = 0;
      for (let i = 0; i < items.length; i++) {
        const match = !q || items[i].textContent.toLowerCase().includes(q);
        items[i].style.display = match ? '' : 'none';
        if (match) visible++;
      }

      let emptyEl = drawer.querySelector('.md-toc-empty');
      if (visible === 0) {
        if (!emptyEl) {
          emptyEl = document.createElement('div');
          emptyEl.className = 'md-toc-empty';
          emptyEl.textContent = 'No matching sections';
          drawer.querySelector('.md-toc-list').appendChild(emptyEl);
        }
      } else {
        emptyEl?.remove();
      }
    });

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
    return drawer;
  }

  function rebuildTocList() {
    const drawer = ensureTocDrawer();
    const list = drawer.querySelector('.md-toc-list');
    const headings = getContentHeadings();

    list.innerHTML = '';
    if (!headings.length) {
      list.innerHTML = '<div class="md-toc-empty">No headings found</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i];
      const level = Number(h.tagName.replace('H', '')) || 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `md-toc-item md-toc-level-${level}`;
      btn.dataset.targetId = h.id;
      btn.textContent = getHeadingCleanText(h);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });
        toggleTocDrawer(false);
      });

      frag.appendChild(btn);
    }

    list.appendChild(frag);
    updateSectionSpy();
  }

  function toggleTocDrawer(forceState) {
    const drawer = ensureTocDrawer();
    const overlay = document.getElementById(IDS.tocOverlay);
    const willOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('is-open');

    if (willOpen) {
      if (document.getElementById(IDS.fontMenu)?.classList.contains('is-open')) {
        toggleFontMenu(false);
      }
      if (!drawer.querySelector('.md-toc-list')?.children.length) rebuildTocList();
    }

    drawer.classList.toggle('is-open', willOpen);
    overlay?.classList.toggle('is-open', willOpen);

    if (willOpen) {
      const items = drawer.querySelectorAll('.md-toc-item');
      for (let i = 0; i < items.length; i++) items[i].style.display = '';
      drawer.querySelector('.md-toc-empty')?.remove();
      drawer.querySelector('input[type="search"], input')?.focus();
    }
  }

  function updateProgressBar() {
    rafId = null;
    const bar = ensureProgressBar();
    const hud = ensureFloatingHUD();
    const pct = computeProgress();
    const rounded = Math.round(pct);
    const totalMins = Number(bar.dataset.readMinutes || 1);
    const leftMins = Math.max(0, Math.ceil(totalMins * (1 - pct / 100)));

    bar.style.width = `${pct.toFixed(2)}%`;
    bar.setAttribute('aria-valuenow', String(rounded));
    bar.classList.toggle('is-complete', pct >= 99.2);

    const track = document.getElementById(IDS.track);
    if (track) {
      track.title = `${rounded}% read (~${leftMins} min left) — click to seek, double-click for top`;
    }

    const statEl = hud.querySelector('[data-role="progress-stat"]');
    if (statEl) {
      statEl.textContent = pct >= 99.2 ? '100% • Done' : `${rounded}% • ${leftMins}m`;
    }

    updateSectionSpy();
  }

  function scheduleProgressUpdate() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(updateProgressBar);
  }

  /* ==========================================================================
     7. Permanent Theme-Matched Text Highlighter (Persisted in localStorage)
     ========================================================================== */
  function withHighlightMutationLock(fn) {
    isApplyingHighlights = true;
    try {
      fn();
    } finally {
      if (observer) observer.takeRecords();
      isApplyingHighlights = false;
    }
  }

  function loadHighlightMode() {
    try {
      return localStorage.getItem(HIGHLIGHT_MODE_KEY) !== '0';
    } catch {
      return true;
    }
  }

  function setHighlightMode(enabled) {
    hlAutoEnabled = Boolean(enabled);
    try {
      localStorage.setItem(HIGHLIGHT_MODE_KEY, hlAutoEnabled ? '1' : '0');
    } catch {
      // Ignore storage restrictions
    }
    updateHudHighlightControls();
    showToast(
      hlAutoEnabled
        ? 'Auto-Highlight ON — select text to highlight'
        : 'Auto-Highlight PAUSED (Alt+H to resume)'
    );
  }

  function loadHighlights() {
    const key = getHighlightStorageKey();
    if (highlightsCacheKey === key && highlightsCache !== null) return highlightsCache;
    try {
      const raw = localStorage.getItem(key);
      highlightsCacheKey = key;
      highlightsCache = raw ? (JSON.parse(raw) || []) : [];
      if (!Array.isArray(highlightsCache)) highlightsCache = [];
      return highlightsCache;
    } catch {
      return [];
    }
  }

  function saveHighlights(list) {
    const key = getHighlightStorageKey();
    highlightsCacheKey = key;
    highlightsCache = list;
    try {
      if (!list.length) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Ignore storage restrictions in sandboxed webviews
    }
  }

  const generateHighlightId = () =>
    `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  function collectContentTextEntries() {
    const entries = [];
    const parts = [];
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
      const val = current.nodeValue;
      entries.push({ node: current, start: cursor, end: cursor + val.length });
      parts.push(val);
      cursor += val.length;
    }

    return { entries, fullText: parts.join('') };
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
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].node === container) {
          return entries[i].start + clamp(offset, 0, entries[i].node.nodeValue.length);
        }
      }
      for (let i = 0; i < entries.length; i++) {
        if (isStrictlyAfter(entries[i].node, container)) return entries[i].start;
      }
      return fullLen;
    }

    if (container.nodeType === Node.ELEMENT_NODE) {
      const childCount = container.childNodes.length;
      if (offset < childCount) {
        const ref = container.childNodes[offset];
        for (let i = 0; i < entries.length; i++) {
          if (isNodeAfterOrAt(entries[i].node, ref)) return entries[i].start;
        }
        return fullLen;
      }
      const targetRef = childCount > 0 ? container.childNodes[childCount - 1] : container;
      for (let i = 0; i < entries.length; i++) {
        if (isStrictlyAfter(entries[i].node, targetRef)) return entries[i].start;
      }
      return fullLen;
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
        if (prefix[prefix.length - i] === actualPrefix[actualPrefix.length - i]) score += 2;
        else break;
      }

      for (let i = 0; i < Math.min(suffix.length, actualSuffix.length); i++) {
        if (suffix[i] === actualSuffix[i]) score += 2;
        else break;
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
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    mark.remove();
    parent.normalize();
  }

  function unwrapHighlightById(hlId) {
    withHighlightMutationLock(() => {
      const marks = document.querySelectorAll(`mark.md-perm-highlight[data-hl-id="${CSS.escape(hlId)}"]`);
      for (let i = 0; i < marks.length; i++) unwrapMarkElement(marks[i]);
    });
  }

  function unwrapAllHighlights() {
    withHighlightMutationLock(() => {
      const marks = document.querySelectorAll('mark.md-perm-highlight');
      for (let i = 0; i < marks.length; i++) unwrapMarkElement(marks[i]);
    });
  }

  function wrapGlobalRange(start, end, hlId, entries) {
    const slices = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.end <= start || entry.start >= end) continue;
      const localStart = Math.max(0, start - entry.start);
      const localEnd = Math.min(entry.node.nodeValue.length, end - entry.start);
      if (localStart >= localEnd) continue;

      const sliceText = entry.node.nodeValue.slice(localStart, localEnd);
      if (sliceText.includes('\n') && sliceText.trim() === '') continue;

      slices.push({ node: entry.node, localStart, localEnd });
    }

    if (!slices.length) return false;

    withHighlightMutationLock(() => {
      for (let i = slices.length - 1; i >= 0; i--) {
        let target = slices[i].node;
        const { localStart, localEnd } = slices[i];
        if (!target.parentNode) continue;
        if (target.parentElement?.closest('mark.md-perm-highlight')) continue;

        if (localEnd < target.nodeValue.length) target.splitText(localEnd);
        if (localStart > 0) target = target.splitText(localStart);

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
    if (startEl?.closest(FORM_CONTROL_SELECTOR) || endEl?.closest(FORM_CONTROL_SELECTOR)) return;

    const { entries, fullText } = collectContentTextEntries();
    if (!entries.length) return;

    let start = getGlobalOffsetForPoint(range.startContainer, range.startOffset, entries, fullText.length);
    let end = getGlobalOffsetForPoint(range.endContainer, range.endOffset, entries, fullText.length);
    if (start > end) [start, end] = [end, start];

    const slice = fullText.slice(start, end);
    start += slice.length - slice.trimStart().length;
    end -= slice.length - slice.trimEnd().length;
    if (start >= end) return;

    // Merge seamlessly with any existing highlights overlapping or touching this selection
    const saved = loadHighlights();
    const overlapping = [];
    const remaining = [];
    for (let i = 0; i < saved.length; i++) {
      const h = saved[i];
      if (typeof h.start === 'number' && typeof h.end === 'number' && h.start <= end && h.end >= start) {
        overlapping.push(h);
        if (h.start < start) start = h.start;
        if (h.end > end) end = h.end;
      } else {
        remaining.push(h);
      }
    }

    for (let i = 0; i < overlapping.length; i++) unwrapHighlightById(overlapping[i].id);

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

    if (!wrapGlobalRange(start, end, hlEntry.id, fresh.entries)) return;

    remaining.push(hlEntry);
    remaining.sort((a, b) => a.start - b.start);
    saveHighlights(remaining);

    disarmClearHighlights();
    updateHudHighlightControls();

    // Prevent the trailing click event from toggling a bullet/step inside <li>
    suppressNextClick = true;
    clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressNextClick = false;
    }, 250);

    sel.removeAllRanges();
  }

  function restoreHighlights() {
    const saved = loadHighlights();
    if (!saved.length) {
      updateHudHighlightControls();
      return;
    }

    const existingIds = new Set();
    const existingMarks = document.querySelectorAll('mark.md-perm-highlight[data-hl-id]');
    for (let i = 0; i < existingMarks.length; i++) {
      existingIds.add(existingMarks[i].dataset.hlId);
    }

    const missing = saved.filter((h) => !existingIds.has(h.id));
    if (!missing.length) {
      updateHudHighlightControls();
      return;
    }

    const { entries, fullText } = collectContentTextEntries();
    if (!entries.length) return;

    const resolved = [];
    for (let i = 0; i < missing.length; i++) {
      const h = missing[i];
      const idx = findBestMatchOffset(fullText, h);
      if (idx !== -1) resolved.push({ id: h.id, start: idx, end: idx + h.text.length });
    }

    // Wrap from bottom of document upward so earlier offsets stay untouched
    resolved.sort((a, b) => b.start - a.start);
    let lastStart = Infinity;
    for (let i = 0; i < resolved.length; i++) {
      const r = resolved[i];
      const end = Math.min(r.end, lastStart);
      if (r.start >= end) continue;
      wrapGlobalRange(r.start, end, r.id, entries);
      lastStart = r.start;
    }

    updateHudHighlightControls();
  }

  function removeSingleHighlight(hlId) {
    unwrapHighlightById(hlId);
    saveHighlights(loadHighlights().filter((h) => h.id !== hlId));
    disarmClearHighlights();
    updateHudHighlightControls();
    showToast('Highlight removed');
  }

  function disarmClearHighlights() {
    hlClearArmed = false;
    clearTimeout(hlClearTimer);
    hlClearTimer = null;
  }

  function clearAllHighlights() {
    const count = loadHighlights().length;
    unwrapAllHighlights();
    saveHighlights([]);
    disarmClearHighlights();
    updateHudHighlightControls();
    showToast(count > 0 ? `Cleaned ${count} highlight${count === 1 ? '' : 's'}` : 'No highlights to clean');
  }

  function handleClearHighlightsClick() {
    const count = loadHighlights().length;
    if (count === 0) return;

    if (!hlClearArmed) {
      hlClearArmed = true;
      updateHudHighlightControls();
      showToast('Click again to clean ALL highlights');
      clearTimeout(hlClearTimer);
      hlClearTimer = setTimeout(() => {
        hlClearArmed = false;
        updateHudHighlightControls();
      }, HL_CLEAR_CONFIRM_MS);
      return;
    }

    clearAllHighlights();
  }

  /* ==========================================================================
     8. Cumulative List Stepper (ul / ol) + Persistence
     ========================================================================== */
  function getListItems(list) {
    const out = [];
    const children = list.children;
    for (let i = 0; i < children.length; i++) {
      if (children[i].tagName === 'LI') out.push(children[i]);
    }
    return out;
  }

  function getTrackableLists() {
    const all = document.querySelectorAll(LIST_SELECTOR);
    const out = [];
    for (let i = 0; i < all.length; i++) {
      if (!isExtensionUI(all[i])) out.push(all[i]);
    }
    return out;
  }

  function syncListProgressAttr(list) {
    const siblings = getListItems(list);
    let activeCount = 0;
    for (let i = 0; i < siblings.length; i++) {
      if (siblings[i].classList.contains('is-active')) activeCount++;
    }
    list.setAttribute('data-progress', `${activeCount}/${siblings.length}`);
    list.classList.toggle('has-progress', activeCount > 0);
  }

  function saveState() {
    try {
      const lists = getTrackableLists();
      const state = {};
      for (let idx = 0; idx < lists.length; idx++) {
        const siblings = getListItems(lists[idx]);
        let currentIdx = -1;
        let activeCount = 0;
        for (let i = 0; i < siblings.length; i++) {
          if (siblings[i].classList.contains('is-active')) activeCount++;
          if (currentIdx === -1 && siblings[i].classList.contains('is-current')) currentIdx = i;
        }
        if (activeCount > 0 || currentIdx !== -1) state[idx] = { activeCount, currentIdx };
      }
      localStorage.setItem(getStorageKey(), JSON.stringify(state));
    } catch {
      // Ignore storage restrictions in sandboxed webviews
    }
  }

  function restoreState() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (!raw) return;
      const state = JSON.parse(raw);
      const lists = getTrackableLists();

      for (let idx = 0; idx < lists.length; idx++) {
        const entry = state[idx];
        if (!entry) continue;
        const siblings = getListItems(lists[idx]);
        for (let i = 0; i < siblings.length; i++) {
          siblings[i].classList.toggle('is-active', i < entry.activeCount);
          siblings[i].classList.toggle('is-current', i === entry.currentIdx);
        }
        syncListProgressAttr(lists[idx]);
      }
    } catch {
      // Ignore storage restrictions in sandboxed webviews
    }
    updateHudStepStats();
  }

  function clearAllActive() {
    const items = document.querySelectorAll('li.is-active, li.is-current');
    for (let i = 0; i < items.length; i++) {
      items[i].classList.remove('is-active', 'is-current');
    }
    const lists = getTrackableLists();
    for (let i = 0; i < lists.length; i++) syncListProgressAttr(lists[i]);
    updateHudStepStats();
    saveState();
  }

  function clearList(list) {
    const items = list.querySelectorAll(':scope > li.is-active, :scope > li.is-current');
    for (let i = 0; i < items.length; i++) {
      items[i].classList.remove('is-active', 'is-current');
    }
    syncListProgressAttr(list);
    updateHudStepStats();
    saveState();
  }

  function activateCumulative(li) {
    const parentList = li.parentElement;
    if (!parentList || !parentList.matches(LIST_SELECTOR)) return;

    const siblings = getListItems(parentList);
    const idx = siblings.indexOf(li);
    if (idx === -1) return;

    for (let i = 0; i < siblings.length; i++) {
      siblings[i].classList.toggle('is-active', i <= idx);
      siblings[i].classList.toggle('is-current', i === idx);
    }
    syncListProgressAttr(parentList);
    updateHudStepStats();
    saveState();
  }

  /* ==========================================================================
     9. Code Block Enhancements & Image Lightbox
     ========================================================================== */
  function detectLanguage(pre, code) {
    const match = `${pre.className || ''} ${code.className || ''}`.match(LANG_CLASS_RE);
    if (!match) return 'code';
    const raw = match[1].toLowerCase();
    return LANG_ALIASES[raw] || raw;
  }

  function getCleanCodeText(code) {
    const lines = code.querySelectorAll(':scope > .md-code-line');
    if (lines.length) {
      const parts = [];
      for (let i = 0; i < lines.length; i++) parts.push(lines[i].textContent);
      return parts.join('\n');
    }
    return code.innerText;
  }

  function highlightHclIfPlain(codeEl, lang) {
    if (lang !== 'hcl' && lang !== 'terraform') return;
    if (codeEl.querySelector(CODE_HIGHLIGHT_CHECK_SELECTOR)) return;

    const raw = codeEl.textContent || '';
    if (!raw.trim()) return;

    HCL_HIGHLIGHT_RE.lastIndex = 0;
    let out = '';
    let lastIndex = 0;
    let m;

    while ((m = HCL_HIGHLIGHT_RE.exec(raw)) !== null) {
      if (m.index > lastIndex) out += escapeHtmlForCode(raw.slice(lastIndex, m.index));

      const token = m[0];
      const safe = escapeHtmlForCode(token);

      if (m[1]) out += `<span class="md-tok-comment">${safe}</span>`;
      else if (m[2]) out += `<span class="md-tok-str">${safe}</span>`;
      else if (m[3]) out += `<span class="md-tok-kw">${safe}</span>`;
      else if (m[4]) out += `<span class="md-tok-prop">${safe}</span>`;
      else if (m[5] || m[6]) out += `<span class="md-tok-num">${safe}</span>`;
      else if (m[7]) out += `<span class="md-tok-fn">${safe}</span>`;
      else if (m[8]) out += `<span class="md-tok-op">${safe}</span>`;
      else if (m[9]) {
        out += `<span class="md-tok-op">.</span><span class="md-tok-type">${escapeHtmlForCode(token.slice(1))}</span>`;
      } else {
        out += safe;
      }

      lastIndex = HCL_HIGHLIGHT_RE.lastIndex;
    }

    if (lastIndex < raw.length) out += escapeHtmlForCode(raw.slice(lastIndex));
    codeEl.innerHTML = out;
  }

  function splitCodeIntoLines(codeEl) {
    if (!codeEl) return 0;
    const existing = codeEl.querySelectorAll(':scope > .md-code-line');
    if (existing.length) return existing.length;

    const lines = [];
    let currentLine = document.createElement('span');
    currentLine.className = 'md-code-line';
    const openAncestors = [];
    let currentTarget = currentLine;

    function getAppendTarget() {
      let target = currentLine;
      for (let i = 0; i < openAncestors.length; i++) {
        const clone = openAncestors[i].source.cloneNode(false);
        target.appendChild(clone);
        openAncestors[i].target = clone;
        target = clone;
      }
      return target;
    }

    function startNewLine() {
      lines.push(currentLine);
      currentLine = document.createElement('span');
      currentLine.className = 'md-code-line';
      currentTarget = getAppendTarget();
    }

    function pushText(text) {
      if (!text) return;
      const parts = text.split(NEWLINE_RE);
      for (let i = 0; i < parts.length; i++) {
        if (parts[i]) currentTarget.appendChild(document.createTextNode(parts[i]));
        if (i < parts.length - 1) startNewLine();
      }
    }

    function walkNodes(nodeList) {
      for (let i = 0; i < nodeList.length; i++) {
        const node = nodeList[i];
        if (node.nodeType === Node.TEXT_NODE) {
          pushText(node.nodeValue || '');
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'BR') {
            startNewLine();
            continue;
          }
          const clone = node.cloneNode(false);
          currentTarget.appendChild(clone);
          openAncestors.push({ source: node, target: clone });
          currentTarget = clone;
          walkNodes(node.childNodes);
          openAncestors.pop();
          currentTarget = openAncestors.length
            ? openAncestors[openAncestors.length - 1].target
            : currentLine;
        }
      }
    }

    walkNodes(codeEl.childNodes);
    lines.push(currentLine);

    if (lines.length > 1 && lines[lines.length - 1].textContent === '') lines.pop();

    const frag = document.createDocumentFragment();
    for (let i = 0; i < lines.length; i++) {
      lines[i].dataset.line = String(i + 1);
      frag.appendChild(lines[i]);
    }

    codeEl.textContent = '';
    codeEl.appendChild(frag);
    return lines.length;
  }

  function enhanceCodeBlocks() {
    const pres = document.querySelectorAll('pre');
    for (let i = 0; i < pres.length; i++) {
      const pre = pres[i];
      if (isExtensionUI(pre)) continue;
      const code = pre.querySelector('code');
      if (!code) continue;

      const lang = detectLanguage(pre, code);
      pre.dataset.lang = lang;

      if (pre.classList.contains('md-code-enhanced')) {
        const langText = pre.querySelector('.md-code-lang-text');
        if (langText && langText.textContent !== lang) langText.textContent = lang;
        continue;
      }

      withHighlightMutationLock(() => {
        highlightHclIfPlain(code, lang);
        const lineCount = splitCodeIntoLines(code);
        pre.dataset.lineDigits = String(Math.max(1, String(lineCount || 1).length));

        const header = document.createElement('div');
        header.className = 'md-code-header';

        const langGroup = document.createElement('div');
        langGroup.className = 'md-code-lang';

        const dot = document.createElement('span');
        dot.className = 'md-code-dot';
        dot.setAttribute('aria-hidden', 'true');

        const langText = document.createElement('span');
        langText.className = 'md-code-lang-text';
        langText.textContent = lang;

        langGroup.appendChild(dot);
        langGroup.appendChild(langText);

        const actions = document.createElement('div');
        actions.className = 'md-code-actions';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'md-code-btn md-copy-btn';
        copyBtn.innerHTML = ICONS.copy;
        copyBtn.title = 'Copy code';
        copyBtn.setAttribute('aria-label', 'Copy code');

        let copyTimer = null;
        copyBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const ok = await copyToClipboard(getCleanCodeText(code));
          if (ok) {
            copyBtn.innerHTML = ICONS.check;
            copyBtn.classList.add('is-copied');
            copyBtn.title = 'Copied!';
            showToast(`Copied ${pre.dataset.lang} snippet`);
          } else {
            copyBtn.title = 'Copy failed';
            showToast('Copy failed');
          }

          clearTimeout(copyTimer);
          copyTimer = setTimeout(() => {
            copyBtn.innerHTML = ICONS.copy;
            copyBtn.classList.remove('is-copied');
            copyBtn.title = 'Copy code';
          }, 1500);
        });

        const wrapBtn = document.createElement('button');
        wrapBtn.type = 'button';
        wrapBtn.className = 'md-code-btn md-wrap-btn';
        wrapBtn.innerHTML = ICONS.wrap;
        wrapBtn.title = 'Toggle line wrap';
        wrapBtn.setAttribute('aria-label', 'Toggle line wrap');
        wrapBtn.setAttribute('aria-pressed', 'false');

        wrapBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wrapped = pre.classList.toggle('is-wrapped');
          wrapBtn.classList.toggle('is-wrapped', wrapped);
          wrapBtn.setAttribute('aria-pressed', String(wrapped));
          wrapBtn.title = wrapped ? 'Disable line wrap' : 'Toggle line wrap';
        });

        actions.appendChild(copyBtn);
        actions.appendChild(wrapBtn);
        header.appendChild(langGroup);
        header.appendChild(actions);

        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'md-code-body';
        pre.insertBefore(bodyWrap, code);
        bodyWrap.appendChild(code);
        pre.insertBefore(header, bodyWrap);

        pre.classList.add('md-code-enhanced');
      });
    }
  }

  function clampLightboxPan() {
    const lb = document.getElementById(IDS.lightbox);
    const stage = lb?.querySelector('#md-lightbox-stage');
    const img = lb?.querySelector('#md-lightbox-img');
    if (!stage || !img) return;

    if (lbState.zoom <= 1.001) {
      lbState.panX = 0;
      lbState.panY = 0;
      return;
    }

    const innerW = Math.max(1, stage.clientWidth - 48);
    const innerH = Math.max(1, stage.clientHeight - 136);
    const maxPanX = Math.max(0, ((img.offsetWidth || 0) * lbState.zoom - innerW) / 2 + 24);
    const maxPanY = Math.max(0, ((img.offsetHeight || 0) * lbState.zoom - innerH) / 2 + 24);

    lbState.panX = clamp(lbState.panX, -maxPanX, maxPanX);
    lbState.panY = clamp(lbState.panY, -maxPanY, maxPanY);
  }

  function updateLightboxControls() {
    const lb = document.getElementById(IDS.lightbox);
    if (!lb) return;

    const zoomLabel = lb.querySelector('#md-lightbox-zoom-label');
    const zoomOutBtn = lb.querySelector('[data-lb-action="zoom-out"]');
    const zoomInBtn = lb.querySelector('[data-lb-action="zoom-in"]');
    const resetBtn = lb.querySelector('.md-lb-reset-btn');

    if (zoomLabel) zoomLabel.textContent = `${Math.round(lbState.zoom * 100)}%`;
    if (zoomOutBtn) zoomOutBtn.disabled = lbState.zoom <= LB_MIN_ZOOM + 0.001;
    if (zoomInBtn) zoomInBtn.disabled = lbState.zoom >= LB_MAX_ZOOM - 0.001;
    if (resetBtn) {
      resetBtn.disabled =
        Math.abs(lbState.zoom - 1) < 0.001 && lbState.panX === 0 && lbState.panY === 0;
    }
  }

  function applyLightboxTransform({ instant = false } = {}) {
    const img = document.getElementById(IDS.lightbox)?.querySelector('#md-lightbox-img');
    if (!img) return;

    const wasInstant = img.classList.contains('is-instant');
    img.classList.toggle('is-instant', Boolean(instant));
    if (!instant && wasInstant) void img.offsetWidth;

    img.classList.toggle('is-zoomed', lbState.zoom > 1.001);
    img.style.transform = `translate3d(${lbState.panX.toFixed(2)}px, ${lbState.panY.toFixed(2)}px, 0px) scale(${lbState.zoom.toFixed(4)})`;
  }

  function setLightboxZoom(targetZoom, { clientX = null, clientY = null, instant = false } = {}) {
    const lb = ensureLightbox();
    const stage = lb.querySelector('#md-lightbox-stage');
    if (!stage) return;

    const oldZoom = lbState.zoom;
    const newZoom = clamp(targetZoom, LB_MIN_ZOOM, LB_MAX_ZOOM);

    if (Math.abs(newZoom - oldZoom) < 0.0001) {
      updateLightboxControls();
      return;
    }

    if (newZoom <= 1.001) {
      lbState.panX = 0;
      lbState.panY = 0;
    } else if (clientX !== null && clientY !== null) {
      const rect = stage.getBoundingClientRect();
      const cx = clientX - (rect.left + rect.width / 2);
      const cy = clientY - (rect.top + rect.height / 2);
      const scaleRatio = newZoom / oldZoom;
      lbState.panX = cx - (cx - lbState.panX) * scaleRatio;
      lbState.panY = cy - (cy - lbState.panY) * scaleRatio;
    } else {
      const scaleRatio = newZoom / oldZoom;
      lbState.panX *= scaleRatio;
      lbState.panY *= scaleRatio;
    }

    lbState.zoom = newZoom;
    clampLightboxPan();
    applyLightboxTransform({ instant });
    updateLightboxControls();
  }

  function stepLightboxZoom(direction) {
    const next =
      direction > 0
        ? Math.floor(lbState.zoom / LB_STEP + 1e-6) * LB_STEP + LB_STEP
        : Math.ceil(lbState.zoom / LB_STEP - 1e-6) * LB_STEP - LB_STEP;
    setLightboxZoom(next);
  }

  function resetLightboxView({ instant = false } = {}) {
    lbState.zoom = 1;
    lbState.panX = 0;
    lbState.panY = 0;
    applyLightboxTransform({ instant });
    updateLightboxControls();
  }

  function clampLightboxOnResize() {
    if (!document.getElementById(IDS.lightbox)?.classList.contains('is-open')) return;
    clampLightboxPan();
    applyLightboxTransform({ instant: true });
    updateLightboxControls();
  }

  function ensureLightbox() {
    let lb = document.getElementById(IDS.lightbox);
    if (lb) return lb;

    lb = document.createElement('div');
    lb.id = IDS.lightbox;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = `
      <div id="md-lightbox-toolbar" role="toolbar" aria-label="Image zoom controls">
        <button type="button" class="md-lb-btn" data-lb-action="zoom-out" title="Zoom Out (-)" aria-label="Zoom out">−</button>
        <button type="button" id="md-lightbox-zoom-label" data-lb-action="zoom-reset" title="Reset zoom to 100% (0)" aria-label="Reset zoom to 100%">100%</button>
        <button type="button" class="md-lb-btn" data-lb-action="zoom-in" title="Zoom In (+)" aria-label="Zoom in">+</button>
        <span class="md-lb-divider" aria-hidden="true"></span>
        <button type="button" class="md-lb-btn md-lb-reset-btn" data-lb-action="zoom-reset" title="Fit to screen (0)" aria-label="Fit to screen">↺</button>
      </div>
      <button type="button" id="md-lightbox-close" aria-label="Close image" title="Close (Esc)">×</button>
      <div id="md-lightbox-stage">
        <img id="md-lightbox-img" alt="" draggable="false" />
      </div>
      <div id="md-lightbox-caption"></div>
    `;

    const toolbar = lb.querySelector('#md-lightbox-toolbar');
    const stage = lb.querySelector('#md-lightbox-stage');
    const img = lb.querySelector('#md-lightbox-img');
    const closeBtn = lb.querySelector('#md-lightbox-close');

    toolbar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lb-action]');
      if (!btn) return;
      e.stopPropagation();
      const action = btn.dataset.lbAction;
      if (action === 'zoom-in') stepLightboxZoom(1);
      else if (action === 'zoom-out') stepLightboxZoom(-1);
      else if (action === 'zoom-reset') resetLightboxView();
    });

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeLightbox();
    });

    lb.addEventListener(
      'wheel',
      (e) => {
        if (!lb.classList.contains('is-open')) return;
        e.preventDefault();
        e.stopPropagation();
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
        setLightboxZoom(lbState.zoom * factor, { clientX: e.clientX, clientY: e.clientY, instant: true });
      },
      { passive: false }
    );

    lb.addEventListener('pointerdown', (e) => {
      lbState.pointerDownOnBackdrop = e.target === lb || e.target === stage;
      lbState.dragMoved = false;
    });

    img.addEventListener('dragstart', (e) => e.preventDefault());
    img.addEventListener('load', () => {
      if (lb.classList.contains('is-open')) {
        clampLightboxPan();
        applyLightboxTransform({ instant: true });
        updateLightboxControls();
      }
    });

    img.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (lbState.zoom > 1.05) resetLightboxView();
      else setLightboxZoom(2, { clientX: e.clientX, clientY: e.clientY });
    });

    img.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation();
      lbState.pointerDownOnBackdrop = false;
      lbState.dragMoved = false;
      if (lbState.zoom <= 1.001) return;

      lbState.isDragging = true;
      lbState.startX = e.clientX;
      lbState.startY = e.clientY;
      lbState.startPanX = lbState.panX;
      lbState.startPanY = lbState.panY;
      img.classList.add('is-dragging');
      try {
        img.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
    });

    img.addEventListener('pointermove', (e) => {
      if (!lbState.isDragging) return;
      const dx = e.clientX - lbState.startX;
      const dy = e.clientY - lbState.startY;
      if (Math.hypot(dx, dy) > 4) lbState.dragMoved = true;
      lbState.panX = lbState.startPanX + dx;
      lbState.panY = lbState.startPanY + dy;
      clampLightboxPan();
      applyLightboxTransform({ instant: true });
    });

    const endDrag = (e) => {
      if (!lbState.isDragging) return;
      lbState.isDragging = false;
      img.classList.remove('is-dragging');
      try {
        img.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release failure
      }
    };

    img.addEventListener('pointerup', endDrag);
    img.addEventListener('pointercancel', endDrag);

    lb.addEventListener('click', (e) => {
      if ((e.target === lb || e.target === stage) && lbState.pointerDownOnBackdrop && !lbState.dragMoved) {
        closeLightbox();
      }
      lbState.pointerDownOnBackdrop = false;
      lbState.dragMoved = false;
    });

    document.body.appendChild(lb);
    return lb;
  }

  function openLightbox(imgEl) {
    if (document.getElementById(IDS.fontMenu)?.classList.contains('is-open')) {
      toggleFontMenu(false);
    }
    const lb = ensureLightbox();
    const img = lb.querySelector('#md-lightbox-img');
    const caption = lb.querySelector('#md-lightbox-caption');

    lbState.zoom = 1;
    lbState.panX = 0;
    lbState.panY = 0;
    lbState.isDragging = false;
    lbState.dragMoved = false;
    lbState.pointerDownOnBackdrop = false;

    img.classList.remove('is-dragging');
    img.src = imgEl.currentSrc || imgEl.src;
    img.alt = imgEl.alt || '';
    caption.textContent = `${imgEl.alt || imgEl.getAttribute('src') || 'Image'} • Scroll / Double-click to zoom • Drag when zoomed`;

    lb.classList.add('is-open');
    applyLightboxTransform({ instant: true });
    updateLightboxControls();
  }

  function closeLightbox() {
    const lb = document.getElementById(IDS.lightbox);
    if (!lb) return;
    lb.classList.remove('is-open');
    lbState.isDragging = false;
    lbState.dragMoved = false;
    lbState.pointerDownOnBackdrop = false;
    lb.querySelector('#md-lightbox-img')?.classList.remove('is-dragging');
    resetLightboxView({ instant: true });
  }

  /* ==========================================================================
     10. Global Event Delegation, Hydration & Lifecycle
     ========================================================================== */
  function bindInteractions() {
    document.addEventListener('mouseup', (event) => {
      if (event.button !== 0 || event.altKey || !hlAutoEnabled) return;
      if (isExtensionUI(event.target) || event.target.closest(MOUSEUP_SKIP_SELECTOR)) return;
      if (event.detail >= 2 && event.target.closest('code:not(pre code)')) return;
      setTimeout(highlightFromCurrentSelection, 10);
    });

    document.addEventListener('click', (event) => {
      const fontMenu = document.getElementById(IDS.fontMenu);
      if (fontMenu?.classList.contains('is-open')) {
        const clickedInsideMenu = Boolean(event.target.closest(`#${IDS.fontMenu}`));
        const clickedFontBtn = Boolean(event.target.closest('[data-action="font-toggle"]'));
        if (!clickedInsideMenu && !clickedFontBtn) {
          toggleFontMenu(false);
          if (!isExtensionUI(event.target)) return;
        }
      }

      if (isExtensionUI(event.target)) return;

      if (event.altKey) {
        const mark = event.target.closest('mark.md-perm-highlight[data-hl-id]');
        if (mark) {
          event.preventDefault();
          event.stopPropagation();
          removeSingleHighlight(mark.dataset.hlId);
          return;
        }
      }

      if (hlClearArmed) {
        disarmClearHighlights();
        updateHudHighlightControls();
      }

      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }

      const selection = window.getSelection()?.toString();
      if (selection && selection.trim().length > 0) return;

      const img = event.target.closest('img');
      if (img) {
        event.stopPropagation();
        openLightbox(img);
        return;
      }

      if (event.target.closest('a, summary, pre, button, input')) return;

      const li = event.target.closest('ol:not(.toc ol) > li, ul:not(.toc ul) > li');
      if (!li) return;
      if (li.classList.contains('is-current')) clearList(li.parentElement);
      else activateCumulative(li);
    });

    document.addEventListener('dblclick', async (event) => {
      const inlineCode = event.target.closest('code:not(pre code)');
      if (!inlineCode || isExtensionUI(inlineCode)) return;
      const text = inlineCode.innerText.trim();
      if (!text) return;

      if (await copyToClipboard(text)) {
        inlineCode.classList.add('is-copied-inline');
        showToast(`Copied: ${text.length > 32 ? `${text.slice(0, 32)}…` : text}`);
        setTimeout(() => inlineCode.classList.remove('is-copied-inline'), 900);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Alt') document.body.classList.add('is-alt-pressed');

      const isLbOpen = Boolean(document.getElementById(IDS.lightbox)?.classList.contains('is-open'));
      const key = (event.key || '').toLowerCase();

      if (event.key === 'Escape') {
        if (isLbOpen) {
          closeLightbox();
          return;
        }
        if (document.getElementById(IDS.fontMenu)?.classList.contains('is-open')) {
          toggleFontMenu(false);
          document.querySelector('[data-action="font-toggle"]')?.focus();
          return;
        }
        if (document.getElementById(IDS.tocDrawer)?.classList.contains('is-open')) {
          toggleTocDrawer(false);
          return;
        }
        if (hlClearArmed) {
          disarmClearHighlights();
          updateHudHighlightControls();
          showToast('Clean cancelled');
          return;
        }
        clearAllActive();
        showToast('List steps cleared');
        return;
      }

      if (isLbOpen && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (event.key === '+' || event.key === '=') {
          event.preventDefault();
          stepLightboxZoom(1);
        } else if (event.key === '-' || event.key === '_') {
          event.preventDefault();
          stepLightboxZoom(-1);
        } else if (event.key === '0') {
          event.preventDefault();
          resetLightboxView();
        }
        return;
      }

      if (isLbOpen || !event.altKey) return;

      if (key === 'h') {
        event.preventDefault();
        if (event.shiftKey) clearAllHighlights();
        else setHighlightMode(!hlAutoEnabled);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        jumpHeading(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        jumpHeading(-1);
      } else if (key === 't') {
        event.preventDefault();
        toggleTocDrawer();
      } else if (!event.shiftKey && key === 'd') {
        event.preventDefault();
        toggleTheme();
      } else if (key === 'f') {
        event.preventDefault();
        if (event.shiftKey) cycleFont(1);
        else toggleFontMenu();
      }
    });

    document.addEventListener('keyup', (event) => {
      if (event.key === 'Alt') document.body.classList.remove('is-alt-pressed');
    });

    window.addEventListener('blur', () => {
      document.body.classList.remove('is-alt-pressed');
    });
  }

  function hydrateDocument() {
    ensureProgressBar();
    ensureFloatingHUD();
    ensureFontMenu();
    ensureTocDrawer();
    enhanceCodeBlocks();
    enhanceHeadings();
    const lists = getTrackableLists();
    for (let i = 0; i < lists.length; i++) syncListProgressAttr(lists[i]);
    restoreState();
    restoreHighlights();
    applyTheme(currentTheme, { persist: false });
    applyFont(currentFontId, { persist: false });

    const bar = document.getElementById(IDS.bar);
    if (bar) bar.dataset.readMinutes = String(estimateReadingMinutes());

    rebuildTocList();
    updateProgressBar();
  }

  function scheduleHydrate(delay) {
    clearTimeout(mutateTimer);
    mutateTimer = setTimeout(hydrateDocument, delay);
  }

  function isIgnoredMutationNode(node) {
    return (
      isExtensionUI(node) ||
      Boolean(
        node.nodeType === 1 &&
          (node.classList?.contains('md-perm-highlight') ||
            node.classList?.contains('md-code-body') ||
            node.classList?.contains('md-code-line'))
      )
    );
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      if (isApplyingHighlights) return;
      let hasContentChange = false;
      for (let i = 0; i < mutations.length && !hasContentChange; i++) {
        const m = mutations[i];
        if (isIgnoredMutationNode(m.target)) continue;
        const added = m.addedNodes;
        for (let j = 0; j < added.length; j++) {
          if (!isIgnoredMutationNode(added[j])) {
            hasContentChange = true;
            break;
          }
        }
      }
      if (hasContentChange) scheduleHydrate(120);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    hlAutoEnabled = loadHighlightMode();
    currentTheme = loadThemeMode();
    currentFontId = loadFontFamily();
    applyTheme(currentTheme, { persist: false });
    applyFont(currentFontId, { persist: false });
    hydrateDocument();
    bindInteractions();
    startObserver();

    window.addEventListener('scroll', scheduleProgressUpdate, { passive: true });
    document.addEventListener('scroll', scheduleProgressUpdate, { passive: true, capture: true });
    window.addEventListener(
      'resize',
      () => {
        scheduleProgressUpdate();
        clampLightboxOnResize();
        if (document.getElementById(IDS.fontMenu)?.classList.contains('is-open')) {
          positionFontMenu();
        }
      },
      { passive: true }
    );
    window.addEventListener('vscode.markdown.updateContent', () => scheduleHydrate(50));
  }

  try {
    if (localStorage.getItem(THEME_MODE_KEY) === 'dark') {
      document.documentElement?.classList.add('md-theme-dark');
    }
    const savedFont = localStorage.getItem(FONT_FAMILY_KEY);
    if (savedFont && FONT_FAMILIES.some((f) => f.id === savedFont)) {
      document.documentElement?.setAttribute('data-md-font', savedFont);
    }
  } catch {
    // Ignore storage restrictions
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
