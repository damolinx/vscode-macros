import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { exists } from '../../../common/fsEx';
import { isFileSystemBacked } from '../../../common/uri';
import { revealUriInOS } from '../../../common/vscodeEx';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function revealInOS({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(
    node,
    (n) => n instanceof MacroTreeNode || n instanceof SourceTreeNode,
  );
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    log.info('RevealInOS: Nothing to reveal');
    return;
  }

  const { uri } = targetNode;
  const formattedUri = formatDisplayUri(uri);

  if (!(await exists(uri))) {
    log.warn('RevealInOS: Cannot reveal path (not found)', formattedUri);
    vscode.window.showWarningMessage(`Path not found: ${formattedUri}`);
    return;
  }

  log.info('RevealInOS: Reveal path', formattedUri);
  void revealUriInOS(uri);
}
