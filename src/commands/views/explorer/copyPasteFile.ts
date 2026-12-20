import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { exists, getFileType } from '../../../common/fsEx';
import { isFileSystemBacked, parentUri, uriBasename } from '../../../common/uri';
import { Context } from '../../../context';
import { setContextValue } from '../../../contextValues';
import { resolveMacroFileExtension } from '../../../runtime/macros/macroLanguages';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from './utils';

let savedUri: vscode.Uri | undefined;
async function saveUri(uri?: vscode.Uri): Promise<void> {
  await setContextValue('macros:canPaste', Boolean(uri));
  savedUri = uri;
}

export async function copyFile({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    log.info('Copy: Nothing to copy');
    return;
  }

  const { uri } = targetNode;
  const formattedUri = formatDisplayUri(uri);

  await saveUri(uri);
  log.debug('Copy: Copied file', formattedUri);
}

export async function pasteFile({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const sourceUri = savedUri;
  if (!sourceUri) {
    log.info('Paste: Nothing to paste');
    return;
  }

  if (!(await exists(sourceUri, vscode.FileType.File))) {
    log.warn('Paste: File does not exist', formatDisplayUri(sourceUri));
    await saveUri();
    return;
  }

  const targetNode = resolveExplorerTreeNode(
    node,
    (n) => n instanceof MacroTreeNode || n instanceof SourceTreeNode,
  );
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    log.info('Paste: No target');
    return;
  }

  let { uri: targetUri } = targetNode;
  const targetUriType = await getFileType(targetUri);
  if (targetUriType && targetUriType & vscode.FileType.File) {
    targetUri = parentUri(targetUri);
  } else if (!targetUriType || !(targetUriType & vscode.FileType.Directory)) {
    log.error(
      `Paste: Target '${targetUriType}' type is not a supported target`,
      formatDisplayUri(targetUri),
    );
    return;
  }

  log.info(
    'Paste: Paste file into directory',
    formatDisplayUri(sourceUri),
    formatDisplayUri(targetUri),
  );

  const maxAttempts = 1000;
  const targetFileUri = await safeTargetName(targetUri, sourceUri, maxAttempts);
  if (!targetFileUri) {
    throw new Error(`Unable to find available filename after ${maxAttempts} attempts`);
  }

  await vscode.workspace.fs.copy(sourceUri, targetFileUri, { overwrite: false });
  log.debug('Paste: Created copy', formatDisplayUri(targetFileUri));
}

async function safeTargetName(
  parent: vscode.Uri,
  source: vscode.Uri,
  maxAttempts: number,
): Promise<vscode.Uri | undefined> {
  const ext = resolveMacroFileExtension(source);
  const nameWithoutExt = uriBasename(source, ext ?? true).replace(
    /(?:\s-\s)?[Cc]opy(?:\s\d+)?$/,
    '',
  );

  let candidateName = uriBasename(source);
  for (let i = 1; i <= maxAttempts; i++) {
    const candidate = vscode.Uri.joinPath(parent, candidateName);
    if (!(await exists(candidate, vscode.FileType.File))) {
      return candidate;
    }

    candidateName =
      i === 1 ? `${nameWithoutExt} - Copy${ext}` : `${nameWithoutExt} - Copy ${i}${ext}`;
  }

  return;
}
