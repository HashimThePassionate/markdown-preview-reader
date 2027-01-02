(() => {
  'use strict';

  if (window.__mdDirectoryTreeInitialized) return;
  window.__mdDirectoryTreeInitialized = true;

  /* ==========================================================================
     1. Constants & Precompiled Regexes
     ========================================================================== */
  const ICONS = Object.freeze({
    chevronRight:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    chevronDown:
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    folder:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    file:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    search:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    expandAll:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 8 12 3 17 8"/><polyline points="7 16 12 21 17 16"/></svg>',
    collapseAll:
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 4 12 9 17 4"/><polyline points="7 20 12 15 17 20"/></svg>',
    copy:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check:
      '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  });

  const TREE_LANGS = new Set(['tree', 'dirtree', 'directory', 'dir-tree']);
  const HTML_ESCAPE_MAP = Object.freeze({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  });

  const HTML_ESCAPE_RE = /[&<>"']/g;
  const BRANCH_DETECT_RE = /(?:├──|└──|\+--|\\--|\|--)/g;
  const COMMENT_RE = /^(.*?)\s+(?:#|\/\/)\s*(.+)$/;
  const SEPARATOR_LINE_RE = /^[│|─\s]+$/;
  const BRANCH_LINE_RE = /^([\s│|]*)(?:├──|└──|\|--|\+--|\\--)\s*(.+)$/;
  const INDENT_LINE_RE = /^(\s*)(.+)$/;
  const TRAILING_SLASH_RE = /\/+$/;

  const TOAST_MS = 1700;
  const COPY_FEEDBACK_MS = 1200;

  let toastTimer = null;
  let rehydrateTimer = null;
  let observer = null;
  const copyFeedbackTimers = new WeakMap();

  /* ==========================================================================
     2. Utility Helpers
     ========================================================================== */
  function showToast(msg) {
    let toast = document.getElementById('md-toast');
    if (!toast && document.body) {
      toast = document.createElement('div');
      toast.id = 'md-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    if (!toast) return;

    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), TOAST_MS);
  }

  async function copyText(text) {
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

  function flashButton(btn, tempHtml, restoreHtml, activeClass) {
    clearTimeout(copyFeedbackTimers.get(btn));
    btn.innerHTML = tempHtml;
    if (activeClass) btn.classList.add(activeClass);

    const timer = setTimeout(() => {
      btn.innerHTML = restoreHtml;
      if (activeClass) btn.classList.remove(activeClass);
      copyFeedbackTimers.delete(btn);
    }, COPY_FEEDBACK_MS);

    copyFeedbackTimers.set(btn, timer);
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(HTML_ESCAPE_RE, (ch) => HTML_ESCAPE_MAP[ch]);
  }

  function getRawCodeText(code) {
    const lines = code.querySelectorAll(':scope > .md-code-line');
    if (!lines.length) return code.textContent || '';

    const out = new Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      out[i] = lines[i].textContent || '';
    }
    return out.join('\n');
  }

  function isTreeCodeBlock(pre, rawText) {
    const lang = (pre.dataset.lang || '').toLowerCase();
    if (TREE_LANGS.has(lang)) return true;

    const branchMatches = rawText.match(BRANCH_DETECT_RE);
    return Boolean(branchMatches && branchMatches.length >= 2);
  }

  /* ==========================================================================
     3. Parser & Path Indexing
     ========================================================================== */
  function splitNameAndComment(raw) {
    const m = raw.match(COMMENT_RE);
    return m
      ? { name: m[1].trim(), comment: m[2].trim() }
      : { name: raw.trim(), comment: '' };
  }

  function parseTreeText(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.replace(/\t/g, '    '))
      .filter((l) => l.trim().length > 0 && !SEPARATOR_LINE_RE.test(l));

    if (!lines.length) return { roots: [], nodeMap: new Map() };

    const roots = [];
    const stack = [];

    for (const line of lines) {
      let depth;
      let rawEntry;

      const branchMatch = line.match(BRANCH_LINE_RE);
      if (branchMatch) {
        depth = Math.floor(branchMatch[1].length / 4) + 1;
        rawEntry = branchMatch[2];
      } else {
        const indentMatch = line.match(INDENT_LINE_RE);
        if (!indentMatch) continue;
        const spaces = indentMatch[1].length;
        depth = spaces === 0 ? 0 : Math.floor(spaces / 2);
        rawEntry = indentMatch[2];
      }

      const { name, comment } = splitNameAndComment(rawEntry);
      if (!name) continue;

      const node = {
        name,
        comment,
        isDir: name.endsWith('/'),
        children: [],
        expanded: true,
        path: '',
      };

      while (stack.length && stack[stack.length - 1].depth >= depth) {
        stack.pop();
      }

      if (stack.length === 0) {
        roots.push(node);
      } else {
        const parent = stack[stack.length - 1].node;
        parent.isDir = true;
        parent.children.push(node);
      }

      stack.push({ depth, node });
    }

    const nodeMap = new Map();
    function assignPaths(nodes, parentPath) {
      for (const n of nodes) {
        const cleanName = n.name.replace(TRAILING_SLASH_RE, '');
        const basePath = parentPath ? `${parentPath}/${cleanName}` : cleanName;
        n.path = n.isDir ? `${basePath}/` : basePath;
        nodeMap.set(n.path, n);
        if (n.children.length) assignPaths(n.children, basePath);
      }
    }
    assignPaths(roots, '');

    return { roots, nodeMap };
  }

  /* ==========================================================================
     4. Filtering & Rendering
     ========================================================================== */
  function nodeMatchesQuery(node, q) {
    if (!q) return true;
    const hay = `${node.name} ${node.comment} ${node.path}`.toLowerCase();
    return hay.includes(q) || node.children.some((c) => nodeMatchesQuery(c, q));
  }

  function renderNodes(nodes, depth, query, forceExpand) {
    const parts = [];
    for (const node of nodes) {
      if (query && !nodeMatchesQuery(node, query)) continue;

      const hasChildren = node.children.length > 0;
      const isExpanded = Boolean(forceExpand || (query ? true : node.expanded));
      const padLeft = 10 + depth * 18;
      const safePath = escapeHtml(node.path);
      const countBadge =
        node.isDir && hasChildren && !isExpanded
          ? `<span class="md-dt-count">${node.children.length} ${node.children.length === 1 ? 'item' : 'items'}</span>`
          : '';
      const commentHtml = node.comment
        ? `<span class="md-dt-comment">${escapeHtml(node.comment)}</span>`
        : '';
      const ariaExpanded = node.isDir ? ` aria-expanded="${isExpanded}"` : '';
      const chevron =
        node.isDir && hasChildren
          ? isExpanded
            ? ICONS.chevronDown
            : ICONS.chevronRight
          : '';

      parts.push(
        `<div class="md-dt-row ${node.isDir ? 'is-dir' : 'is-file'} ${isExpanded ? 'is-expanded' : 'is-collapsed'}" data-dt-path="${safePath}" data-dt-depth="${depth}" style="padding-left:${padLeft}px" role="${node.isDir ? 'button' : 'treeitem'}" tabindex="${node.isDir ? '0' : '-1'}"${ariaExpanded}>` +
          `<span class="md-dt-chevron">${chevron}</span>` +
          `<span class="md-dt-icon">${node.isDir ? ICONS.folder : ICONS.file}</span>` +
          `<span class="md-dt-name">${escapeHtml(node.name)}</span>` +
          countBadge +
          commentHtml +
          `<button type="button" class="md-dt-copy-path" data-dt-copy="${safePath}" title="Copy path: ${safePath}" aria-label="Copy path">${ICONS.copy}<span>Copy path</span></button>` +
        `</div>`
      );

      if (hasChildren && isExpanded) {
        parts.push(`<div class="md-dt-children">${renderNodes(node.children, depth + 1, query, forceExpand)}</div>`);
      }
    }
    return parts.join('');
  }

  function setAllExpanded(nodes, val) {
    for (const n of nodes) {
      if (n.children.length) {
        n.expanded = val;
        setAllExpanded(n.children, val);
      }
    }
  }

  /* ==========================================================================
     5. Block Enhancement & Events
     ========================================================================== */
  function enhanceTreeBlock(pre) {
    if (pre.dataset.dtEnhanced === '1') return;
    const code = pre.querySelector('code');
    if (!code) return;

    const rawText = getRawCodeText(code);
    if (!isTreeCodeBlock(pre, rawText)) return;

    const { roots, nodeMap } = parseTreeText(rawText);
    if (!roots.length) return;

    pre.dataset.dtEnhanced = '1';
    pre.dataset.dtMode = 'tree';
    pre.classList.add('md-dt-block');

    const wrapper = document.createElement('div');
    wrapper.className = 'md-dt-wrapper';

    const state = {
      mode: 'tree',
      searchOpen: false,
      query: '',
      allExpanded: true,
    };

    wrapper.innerHTML = `
      <div class="md-dt-header">
        <span class="md-dt-title">Directory tree</span>
        <div class="md-dt-controls">
          <div class="md-dt-toggle" role="tablist" aria-label="View mode">
            <button type="button" class="md-dt-tab is-active" data-dt-mode="tree" role="tab" aria-selected="true">Tree</button>
            <button type="button" class="md-dt-tab" data-dt-mode="code" role="tab" aria-selected="false">Code</button>
          </div>
          <button type="button" class="md-dt-btn" data-dt-act="search" title="Filter tree" aria-label="Filter tree">${ICONS.search}</button>
          <button type="button" class="md-dt-btn" data-dt-act="toggle-all" title="Collapse / Expand all folders" aria-label="Collapse or expand all">${ICONS.collapseAll}</button>
          <button type="button" class="md-dt-btn" data-dt-act="copy-raw" title="Copy raw tree" aria-label="Copy raw tree">${ICONS.copy}</button>
        </div>
      </div>
      <div class="md-dt-search-row" hidden>
        <input type="search" class="md-dt-search-input" placeholder="Filter files or folders…" aria-label="Filter directory tree" />
      </div>
      <div class="md-dt-body" role="tree"></div>
    `;

    const tabs = wrapper.querySelectorAll('.md-dt-tab');
    const bodyEl = wrapper.querySelector('.md-dt-body');
    const searchRow = wrapper.querySelector('.md-dt-search-row');
    const searchInput = wrapper.querySelector('.md-dt-search-input');
    const toggleAllBtn = wrapper.querySelector('[data-dt-act="toggle-all"]');

    function refresh() {
      const html = renderNodes(roots, 0, state.query, false);
      bodyEl.innerHTML = html || '<div class="md-dt-empty">No matching files or folders</div>';
      toggleAllBtn.innerHTML = state.allExpanded ? ICONS.collapseAll : ICONS.expandAll;
      toggleAllBtn.title = state.allExpanded ? 'Collapse all folders' : 'Expand all folders';
    }

    function setMode(nextMode) {
      state.mode = nextMode;
      pre.dataset.dtMode = nextMode;
      tabs.forEach((tab) => {
        const active = tab.dataset.dtMode === nextMode;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      bodyEl.hidden = nextMode !== 'tree';
      searchRow.hidden = nextMode !== 'tree' || !state.searchOpen;
    }

    // Isolate interactions from preview.js auto-highlight & list stepper
    const stopPropagation = (e) => e.stopPropagation();
    wrapper.addEventListener('mousedown', stopPropagation);
    wrapper.addEventListener('mouseup', stopPropagation);
    wrapper.addEventListener('dblclick', stopPropagation);

    wrapper.addEventListener('click', async (e) => {
      e.stopPropagation();

      const tab = e.target.closest('.md-dt-tab');
      if (tab) {
        setMode(tab.dataset.dtMode);
        return;
      }

      const copyPathBtn = e.target.closest('[data-dt-copy]');
      if (copyPathBtn) {
        const path = copyPathBtn.dataset.dtCopy;
        if (await copyText(path)) {
          flashButton(
            copyPathBtn,
            `${ICONS.check}<span>Copied</span>`,
            `${ICONS.copy}<span>Copy path</span>`,
            'is-copied'
          );
          showToast(`Copied: ${path}`);
        }
        return;
      }

      const actBtn = e.target.closest('[data-dt-act]');
      if (actBtn) {
        const act = actBtn.dataset.dtAct;
        if (act === 'search') {
          state.searchOpen = !state.searchOpen;
          if (state.mode !== 'tree') setMode('tree');
          searchRow.hidden = !state.searchOpen;
          actBtn.classList.toggle('is-active', state.searchOpen);
          if (state.searchOpen) {
            searchInput.focus();
          } else {
            state.query = '';
            searchInput.value = '';
            refresh();
          }
        } else if (act === 'toggle-all') {
          state.allExpanded = !state.allExpanded;
          setAllExpanded(roots, state.allExpanded);
          refresh();
        } else if (act === 'copy-raw') {
          if (await copyText(rawText)) {
            flashButton(actBtn, ICONS.check, ICONS.copy, '');
            showToast('Copied directory tree');
          }
        }
        return;
      }

      const row = e.target.closest('.md-dt-row.is-dir');
      if (row) {
        const node = nodeMap.get(row.dataset.dtPath);
        if (node && node.children.length) {
          node.expanded = !node.expanded;
          refresh();
        }
      }
    });

    wrapper.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('.md-dt-row.is-dir');
      if (row && e.target === row) {
        e.preventDefault();
        e.stopPropagation();
        row.click();
      }
    });

    searchInput.addEventListener('input', () => {
      state.query = searchInput.value.trim().toLowerCase();
      refresh();
    });

    refresh();
    pre.prepend(wrapper);
  }

  /* ==========================================================================
     6. Lifecycle & Mutation Observation
     ========================================================================== */
  function scanAndEnhance() {
    document.querySelectorAll('pre:not([data-dt-enhanced="1"])').forEach(enhanceTreeBlock);
  }

  function scheduleScan(delay) {
    clearTimeout(rehydrateTimer);
    rehydrateTimer = setTimeout(scanAndEnhance, delay);
  }

  function init() {
    scanAndEnhance();

    if (!observer && document.body) {
      observer = new MutationObserver(() => scheduleScan(120));
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('vscode.markdown.updateContent', () => scheduleScan(100));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
