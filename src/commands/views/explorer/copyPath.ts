import * as vscode from 'vscode';
import { normalizeFsPath } from '../../../common/uri';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function copyPath({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(
    node,
    (n) => n instanceof MacroTreeNode || n instanceof SourceTreeNode,
  );
  if (!targetNode) {
    log.info('CopyPath: Nothing to copy');
    return;
  }

  const { uri } = targetNode;
  const value = uri.scheme === 'file' ? normalizeFsPath(uri) : uri.toString();

  await vscode.env.clipboard.writeText(value);
  log.debug('CopyPath: Copied value to clipboard', value);
}
