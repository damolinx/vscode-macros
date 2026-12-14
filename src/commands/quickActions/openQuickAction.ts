import * as vscode from 'vscode';
import { Context } from '../../context';
import { QUICK_ACTION_CONFIGURATION_KEY } from '../../runtime/sources/quickActionSource';

export async function openQuickAction(
  _context: Context,
  name: string,
  target: vscode.ConfigurationTarget,
): Promise<void> {
  const openArgs = {
    revealSetting: {
      key: QUICK_ACTION_CONFIGURATION_KEY,
      edit: true,
    },
  };
  switch (target) {
    case vscode.ConfigurationTarget.Global:
      await vscode.commands.executeCommand('workbench.action.openSettingsJson', openArgs);
      break;
    case vscode.ConfigurationTarget.Workspace:
      await vscode.commands.executeCommand('workbench.action.openWorkspaceSettingsFile', openArgs);
      break;
    case vscode.ConfigurationTarget.WorkspaceFolder:
      await vscode.commands.executeCommand('workbench.action.openFolderSettingsFile', openArgs);
      break;
    default:
      throw new Error(`Unsupported ConfigurationTarget: ${target}`);
  }

  await revealSettingInActiveEditor(name);
}

async function revealSettingInActiveEditor(quickActionName: string): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  const text = editor.document.getText();
  const startOffset = editor.document.offsetAt(editor.selection.active);
  const offset = text.indexOf(`"${quickActionName}"`, startOffset);
  if (offset < 0) {
    return;
  }

  const position = editor.document.positionAt(offset);

  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
}
