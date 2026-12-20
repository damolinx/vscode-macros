import * as vscode from 'vscode';
import { basename, extname } from 'path';
import { exists } from '../../../common/fsEx';
import { isFileSystemBacked, parentUri, uriBasename } from '../../../common/uri';
import { Context } from '../../../context';
import { isMacroFile } from '../../../runtime/macros/macroLanguages';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function renameFile(
  { executions, log, sources }: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    log.info('Rename: Nothing to rename');
    return;
  }

  const { uri } = targetNode;
  const macroId = sources.getMacroIdFor(uri);
  if (macroId && executions.getExecutionCount(macroId) > 0) {
    vscode.window.showWarningMessage('Stop all running instances before renaming this macro.');
    return;
  }

  const parent = parentUri(uri);
  const currentName = uriBasename(uri);
  const newName = await showRenameInputBox(currentName, parent);

  if (!newName || newName === currentName) {
    return;
  }

  log.info('Rename:', currentName, '->', newName);
  await vscode.workspace.fs.rename(uri, vscode.Uri.joinPath(parent, newName));
}

async function showRenameInputBox(name: string, parentUri: vscode.Uri) {
  const newName = await vscode.window.showInputBox({
    prompt: `Provide a new name for '${name}'`,
    value: name,
    valueSelection: [0, basename(basename(name, extname(name)), '.macro').length],
    validateInput: async (value) => {
      const normalizedValue = value.trim();
      if (normalizedValue.length === 0) {
        return 'A name must be provided.';
      } else if (normalizedValue === name) {
        return;
      } else if (!/^[^/\\:*?"<>|]+$/.test(normalizedValue)) {
        return 'This name contains invalid characters.';
      } else if (!isMacroFile(normalizedValue)) {
        return 'File extension must be .js or .ts';
      } else if (await exists(vscode.Uri.joinPath(parentUri, normalizedValue))) {
        return 'A file or folder with this name already exists.';
      }
      return;
    },
  });

  return newName?.trim();
}
