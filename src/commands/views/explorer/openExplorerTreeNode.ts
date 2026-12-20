import { Context } from '../../../context';
import { QuickActionMacro } from '../../../runtime/macros/quickAction/quickActionMacro';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { openMacro } from '../../openMacro';
import { openQuickAction } from '../../quickActions/openQuickAction';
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

  if (targetNode.macro instanceof QuickActionMacro) {
    await openQuickAction(context, targetNode.macro.name, targetNode.macro.configurationTarget);
  } else {
    await openMacro(context, targetNode.uri);
  }
}
