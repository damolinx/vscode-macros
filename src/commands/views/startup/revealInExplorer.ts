import { Context } from '../../../context';
import { StartupMacroTreeNode } from '../../../views/startup/nodes/startupMacroTreeNode';
import { getStartupTreeSelectedNode } from '../../../views/views';
import { revealInExplorer } from '../revealInExplorer';

export async function revealStartupMacroInExplorer(
  context: Context,
  node?: StartupMacroTreeNode,
): Promise<void> {
  const targetNode = node ?? getStartupTreeSelectedNode((n) => n instanceof StartupMacroTreeNode);
  if (!targetNode) {
    context.log.info('RevealInExplorer: Nothing to reveal');
    return;
  }

  return revealInExplorer(context, targetNode);
}
