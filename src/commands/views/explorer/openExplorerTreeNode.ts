import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { openMacro } from '../../openMacro';
import { resolveExplorerTreeNode } from './utils';

export async function openExplorerTreeMacro(
  context: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode) {
    context.log.info('Open: Nothing to open');
    return;
  }

  await openMacro(context, targetNode.macro);
}
