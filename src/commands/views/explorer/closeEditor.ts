import * as vscode from 'vscode';
import { showTextDocument } from '../../../common/vscodeEx';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function closeEditor({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode) {
    log.info('Close: Nothing to close');
    return;
  }

  await showTextDocument(targetNode.uri);
  await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
}
