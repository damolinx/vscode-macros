import * as vscode from 'vscode';
import { isFileSystemBacked } from '../../../common/uri';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTree } from '../../../views/views';
import { resolveExplorerTreeNode } from './utils';

export async function setAsStartupMacro(context: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    context.log.info('SetAsStartupMacro: Nothing to set');
    return;
  }

  const result = await context.startupMacros.register(undefined, targetNode.macro.id);
  let message: string;
  if (result[0].added) {
    getExplorerTree()?.treeDataProvider.refresh(targetNode);
    message = 'SetAsStartupMacro: Set as startup macro';
  } else {
    message = 'SetAsStartupMacro: Macro not set as startup macro';
  }

  context.log.info(message, vscode.ConfigurationTarget[result[0].target], result[0].value);
}
