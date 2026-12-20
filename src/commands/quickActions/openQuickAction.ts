import * as vscode from 'vscode';
import { findNodeAtLocation, parseTree } from 'jsonc-parser';
import { getSettingJsonPath } from '../../common/settingsDocument';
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

  revealQuickActionInActiveEditor(name);
}

function revealQuickActionInActiveEditor(quickActionName: string): void {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }

  const jsonPath = getSettingJsonPath(
    editor.document,
    QUICK_ACTION_CONFIGURATION_KEY,
    quickActionName,
  );
  if (!jsonPath) {
    return;
  }

  const root = parseTree(editor.document.getText());
  if (!root) {
    return;
  }

  const node = findNodeAtLocation(root, jsonPath);
  if (!node?.parent) {
    return;
  }

  const offset = node.parent.children?.[0]?.offset;
  if (offset === undefined) {
    return;
  }

  const position = editor.document.positionAt(offset);
  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
}
