import * as vscode from 'vscode';
import { Context } from '../../../context';
import { CodeMacro } from '../../../runtime/macros/code/codeMacro';
import { getQuickActionCommandId } from '../../../runtime/macros/quickAction/quickActionCommandId';
import { QuickActionMacro } from '../../../runtime/macros/quickAction/quickActionMacro';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function addKeyboardShortcut(
  { log }: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode) {
    log.info('AddKeyboardShortcut: Nothing to add keyboard shortcuts for');
    return;
  }

  const { macro } = targetNode;
  if (macro instanceof CodeMacro) {
    await vscode.commands.executeCommand('workbench.action.openGlobalKeybindingsFile');
    log.debug('AddKeyboardShortcut: Opened Keyboard Shortcuts file', macro.id);
    return;
  }

  if (macro instanceof QuickActionMacro) {
    const commandId = getQuickActionCommandId(macro);
    if (!commandId) {
      log.debug(`AddKeyboardShortcut: Skipping macro '${macro.name}' (no generated command id)`);
      return;
    }

    await vscode.commands.executeCommand('workbench.action.openGlobalKeybindings', commandId);
    log.debug('AddKeyboardShortcut: Opened Keyboard Shortcuts editor', commandId);
    return;
  }

  log.debug(
    `AddKeyboardShortcut: Skipping macro '${macro.name}' (unsupported macro type '${macro.constructor.name}')`,
  );
}
