'use strict';

const vscode = require('vscode');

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

let pendingCommand = null;

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getSettings() {
  const cfg = vscode.workspace.getConfiguration('mdPreviewPlus');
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
    await vscode.commands.executeCommand('markdown.preview.refresh');
  } catch {
    vscode.window.showWarningMessage(
      'Open a Markdown Preview first to run this Markdown Preview Plus command.'
    );
  }
}

function activate(context) {
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('mdPreviewPlus')) {
        vscode.commands.executeCommand('markdown.preview.refresh');
      }
    }),

    vscode.commands.registerCommand('mdPreviewPlus.toggleTheme', () =>
      queuePreviewCommand('toggle-theme')
    ),
    vscode.commands.registerCommand('mdPreviewPlus.cycleTheme', () =>
      queuePreviewCommand('cycle-theme')
    ),
    vscode.commands.registerCommand('mdPreviewPlus.exportHighlights', () =>
      queuePreviewCommand('export-highlights')
    ),
    vscode.commands.registerCommand('mdPreviewPlus.resetStepper', () =>
      queuePreviewCommand('reset-stepper')
    ),
    vscode.commands.registerCommand('mdPreviewPlus.printPdf', () =>
      queuePreviewCommand('print-pdf')
    ),
    vscode.commands.registerCommand('mdPreviewPlus.openSettings', () =>
      vscode.commands.executeCommand('workbench.action.openSettings', 'mdPreviewPlus')
    )
  );

  return {
    extendMarkdownIt(md) {
      if (!md || !md.core || !md.core.ruler || md.__mdppConfigInjected) {
        return md;
      }
      md.__mdppConfigInjected = true;

      md.core.ruler.push('md_preview_plus_config', (state) => {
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