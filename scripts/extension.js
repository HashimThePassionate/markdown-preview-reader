'use strict';

const vscode = require('vscode');

/* ==========================================================================
   1. Constants & Frozen Config
   ========================================================================== */
const CONFIG_SECTION = 'mdPreviewPlus';
const PREVIEW_REFRESH_CMD = 'markdown.preview.refresh';
const OPEN_SETTINGS_CMD = 'workbench.action.openSettings';
const CONFIG_RULE_NAME = 'md_preview_plus_config';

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

const ATTR_ESCAPE_MAP = Object.freeze({
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;',
});
const ATTR_ESCAPE_RE = /[&"'<>]/g;

const PREVIEW_COMMANDS = Object.freeze([
  Object.freeze(['mdPreviewPlus.toggleTheme', 'toggle-theme']),
  Object.freeze(['mdPreviewPlus.cycleTheme', 'cycle-theme']),
  Object.freeze(['mdPreviewPlus.exportHighlights', 'export-highlights']),
  Object.freeze(['mdPreviewPlus.resetStepper', 'reset-stepper']),
  Object.freeze(['mdPreviewPlus.printPdf', 'print-pdf']),
]);

/* ==========================================================================
   2. Runtime State
   ========================================================================== */
let pendingCommand = null;

/* ==========================================================================
   3. Helpers
   ========================================================================== */
function escapeAttr(value) {
  return String(value ?? '').replace(ATTR_ESCAPE_RE, (ch) => ATTR_ESCAPE_MAP[ch]);
}

function getSettings() {
  const cfg = vscode.workspace.getConfiguration(CONFIG_SECTION);
  const rawFont = String(cfg.get('fontFamily', 'system'));
  return {
    autoHighlight: Boolean(cfg.get('autoHighlight', true)),
    showHud: Boolean(cfg.get('showHud', true)),
    showProgressBar: Boolean(cfg.get('showProgressBar', true)),
    codeBlockLineNumbers: Boolean(cfg.get('codeBlockLineNumbers', true)),
    fontFamily: VALID_FONTS.has(rawFont) ? rawFont : 'system',
  };
}

function buildConfigTag() {
  const s = getSettings();
  const cmd = pendingCommand;
  const cmdId = cmd ? cmd.id : '';
  const cmdAction = cmd ? cmd.action : '';
  const cmdTs = cmd ? String(cmd.ts) : '0';

  return (
    `<div id="md-preview-plus-config" class="md-pp-config" aria-hidden="true" hidden ` +
    `style="display:none!important" ` +
    `data-auto-highlight="${s.autoHighlight ? 'true' : 'false'}" ` +
    `data-show-hud="${s.showHud ? 'true' : 'false'}" ` +
    `data-show-progress-bar="${s.showProgressBar ? 'true' : 'false'}" ` +
    `data-code-block-line-numbers="${s.codeBlockLineNumbers ? 'true' : 'false'}" ` +
    `data-font-family="${escapeAttr(s.fontFamily)}" ` +
    `data-cmd-id="${escapeAttr(cmdId)}" ` +
    `data-cmd-action="${escapeAttr(cmdAction)}" ` +
    `data-cmd-ts="${escapeAttr(cmdTs)}"></div>`
  );
}

async function queuePreviewCommand(action) {
  const ts = Date.now();
  pendingCommand = {
    id: `${ts}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    ts,
  };

  try {
    await vscode.commands.executeCommand(PREVIEW_REFRESH_CMD);
  } catch {
    vscode.window.showWarningMessage(
      'Open a Markdown Preview first to run this Markdown Preview Plus command.'
    );
  }
}

/* ==========================================================================
   4. Extension Lifecycle
   ========================================================================== */
function activate(context) {
  const disposables = [
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(CONFIG_SECTION)) {
        vscode.commands.executeCommand(PREVIEW_REFRESH_CMD);
      }
    }),
    vscode.commands.registerCommand('mdPreviewPlus.openSettings', () =>
      vscode.commands.executeCommand(OPEN_SETTINGS_CMD, CONFIG_SECTION)
    ),
  ];

  for (let i = 0; i < PREVIEW_COMMANDS.length; i++) {
    const [commandId, action] = PREVIEW_COMMANDS[i];
    disposables.push(
      vscode.commands.registerCommand(commandId, () => queuePreviewCommand(action))
    );
  }

  context.subscriptions.push(...disposables);

  return {
    extendMarkdownIt(md) {
      if (!md || !md.core || !md.core.ruler || md.__mdppConfigInjected) {
        return md;
      }
      md.__mdppConfigInjected = true;

      md.core.ruler.push(CONFIG_RULE_NAME, (state) => {
        try {
          if (!state || !Array.isArray(state.tokens) || typeof state.Token !== 'function') {
            return;
          }
          const token = new state.Token('html_block', '', 0);
          token.block = true;
          token.content = `${buildConfigTag()}\n`;
          state.tokens.push(token);
        } catch {
          // Never break Markdown rendering if markdown-it internals differ
        }
      });

      return md;
    },
  };
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
};
