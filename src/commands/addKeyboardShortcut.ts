import * as vscode from 'vscode';
import { Context } from '../context';
import { CodeMacro } from '../runtime/macros/code/codeMacro';
import { Macro } from '../runtime/macros/macro';
import { getQuickActionCommandId } from '../runtime/macros/quickAction/quickActionCommandId';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';

export async function addKeyboardShortcut({ log }: Context, macro: Macro): Promise<void> {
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
