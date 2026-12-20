import { Context } from '../../../context';
import { QuickActionMacro } from '../../../runtime/macros/quickAction/quickActionMacro';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTreeSelectedNode } from '../../../views/views';
import { openMacro } from '../../openMacro';
import { openQuickAction } from '../../quickActions/openQuickAction';

export async function openExplorerTreeMacro(
  context: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = node ?? getExplorerTreeSelectedNode();
  if (!targetNode) {
    context.log.info('Open: Nothing to open');
    return;
  }

  if (!(targetNode instanceof MacroTreeNode)) {
    context.log.info('Open: Selected node cannot be opened.');
    return;
  }

  if (targetNode.macro instanceof QuickActionMacro) {
    await openQuickAction(context, targetNode.macro.name, targetNode.macro.configurationTarget);
  } else {
    await openMacro(context, targetNode.uri);
  }
}
