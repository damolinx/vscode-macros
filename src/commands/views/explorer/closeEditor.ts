import * as vscode from 'vscode';
import { showTextDocument } from '../../../common/vscodeEx';
import { Context } from '../../../context';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTreeSelectedNode } from '../../../views/views';

export async function closeEditor({ log }: Context, node?: MacroTreeNode): Promise<void> {
  const targetNode = node ?? getExplorerTreeSelectedNode((n) => n instanceof MacroTreeNode);
  if (!targetNode) {
    log.info('Close: Nothing to close');
    return;
  }

  await showTextDocument(targetNode.uri);
  await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
}
