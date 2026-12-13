import * as vscode from 'vscode';
import * as jsonc from 'jsonc-parser';
import { Context } from '../../context';
import { QUICK_ACTION_CONFIGURATION_KEY } from '../../runtime/sources/quickActionSource';

export async function openQuickAction(
  _context: Context,
  name: string,
  target: vscode.ConfigurationTarget,
): Promise<void> {
  switch (target) {
    case vscode.ConfigurationTarget.Global:
      await vscode.commands.executeCommand('workbench.action.openSettingsJson');
      break;
    case vscode.ConfigurationTarget.Workspace:
      await vscode.commands.executeCommand('workbench.action.openWorkspaceSettingsFile');
      revealSettingInActiveEditor(QUICK_ACTION_CONFIGURATION_KEY, 'hello');
      break;
    case vscode.ConfigurationTarget.WorkspaceFolder:
      await vscode.commands.executeCommand('workbench.action.openFolderSettingsFile');
      break;
    default:
      throw new Error(`Unsupported ConfigurationTarget: ${target}`);
  }

  await revealSettingInActiveEditor(QUICK_ACTION_CONFIGURATION_KEY, name);
}

async function revealSettingInActiveEditor(
  settingKey: string,
  quickActionName?: string,
): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  const text = editor.document.getText();
  const root = jsonc.parseTree(text);
  if (!root) {
    return;
  }

  const path = quickActionName ? [settingKey, quickActionName] : [settingKey];

  const node = jsonc.findNodeAtLocation(root, path);
  if (!node) {
    return;
  }

  const position = editor.document.positionAt(node.offset);
  const range = new vscode.Range(position, position);

  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
}
