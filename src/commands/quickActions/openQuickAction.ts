import * as vscode from 'vscode';
import { findNodeAtLocation, parseTree } from 'jsonc-parser';
import { exists } from '../../common/fsEx';
import { getSettingJsonPath } from '../../common/settingsDocument';
import { showTextDocument } from '../../common/vscodeEx';
import { Context } from '../../context';
import { QuickActionMacro } from '../../runtime/macros/quickAction/quickActionMacro';
import { QUICK_ACTION_CONFIGURATION_KEY } from '../../runtime/sources/quickActionSource';

export interface OpenQuickActionOptions {
  readonly asEditor?: boolean;
}

export async function openQuickAction(
  context: Context,
  { name, configurationTarget }: QuickActionMacro,
  options?: OpenQuickActionOptions,
): Promise<vscode.TextEditor | undefined> {
  return openQuickActionByName(context, name, configurationTarget, options);
}

export async function openQuickActionByName(
  context: Context,
  name: string,
  target: vscode.ConfigurationTarget,
  options?: OpenQuickActionOptions,
): Promise<vscode.TextEditor | undefined> {
  if (options?.asEditor) {
    const settingsUri = await resolveSettingsFileUri(context, target);
    if (!settingsUri) {
      return;
    }

    await showTextDocument(settingsUri);
    return name ? revealQuickActionInActiveEditor(name) : vscode.window.activeTextEditor;
  }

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

  return revealQuickActionInActiveEditor(name);
}

async function resolveSettingsFileUri(
  context: Context,
  target: vscode.ConfigurationTarget,
): Promise<vscode.Uri | undefined> {
  switch (target) {
    case vscode.ConfigurationTarget.Global: {
      const userDir = vscode.Uri.joinPath(context.extensionContext.globalStorageUri, '..', '..');
      const settingsUri = vscode.Uri.joinPath(userDir, 'settings.json');
      if (!(await exists(settingsUri, vscode.FileType.File))) {
        await vscode.workspace.fs.writeFile(settingsUri, new TextEncoder().encode('{\n}\n'));
      }
      return settingsUri;
    }
    case vscode.ConfigurationTarget.Workspace: {
      const folder = vscode.workspace.workspaceFolders?.[0];
      if (!folder) {
        return;
      }
      const settingsUri = vscode.Uri.joinPath(folder.uri, '.vscode', 'settings.json');
      if (!(await exists(settingsUri, vscode.FileType.File))) {
        await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(folder.uri, '.vscode'));
        await vscode.workspace.fs.writeFile(settingsUri, new TextEncoder().encode('{\n}\n'));
      }
      return settingsUri;
    }
    default:
      return;
  }
}

function revealQuickActionInActiveEditor(quickActionName: string): vscode.TextEditor | undefined {
  const editor = vscode.window.activeTextEditor;
  if (!editor || !quickActionName) {
    return editor;
  }

  const jsonPath = getSettingJsonPath(
    editor.document,
    QUICK_ACTION_CONFIGURATION_KEY,
    quickActionName,
  );
  if (!jsonPath) {
    return editor;
  }

  const root = parseTree(editor.document.getText());
  if (!root) {
    return editor;
  }

  const node = findNodeAtLocation(root, jsonPath);
  if (!node?.parent) {
    return editor;
  }

  const offset = node.parent.children?.[0]?.offset;
  if (offset === undefined) {
    return editor;
  }

  const position = editor.document.positionAt(offset);
  editor.selection = new vscode.Selection(position, position);
  editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
  return editor;
}
