import * as vscode from 'vscode';
import { Context } from '../../../context';
import { StartupMacroTreeNode } from '../../../views/startup/nodes/startupMacroTreeNode';
import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { getExplorerTree } from '../../../views/views';
import { resolveStartupTreeNode } from './utils';

export async function removeStartupMacro(context: Context, node?: StartupTreeNode): Promise<void> {
  const targetNode = resolveStartupTreeNode(node, (n) => n instanceof StartupMacroTreeNode);
  if (!targetNode) {
    context.log.info('RemoveStartupMacro: No startup macro selected');
    return;
  }

  const result = await context.startupMacros.unregister(
    targetNode.parent.configurationTarget,
    targetNode.macro.id,
  );

  let message: string;
  if (result[0].removed) {
    // Update explorer so node actions refresh
    getExplorerTree()?.treeDataProvider.refresh();
    message = 'RemoveStartupMacro: Removed startup macro';
  } else {
    message = 'RemoveStartupMacro: Macro not registered';
  }

  context.log.info(
    message,
    vscode.ConfigurationTarget[result[0].configurationTarget],
    result[0].value,
  );
}
