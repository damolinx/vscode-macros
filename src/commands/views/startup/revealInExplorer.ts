import { Context } from '../../../context';
import { StartupMacroTreeNode } from '../../../views/startup/nodes/startupMacroTreeNode';
import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { revealInExplorer } from '../revealInExplorer';
import { resolveStartupTreeNode } from './utils';

export async function revealStartupMacroInExplorer(
  context: Context,
  node?: StartupTreeNode,
): Promise<void> {
  const targetNode = resolveStartupTreeNode(node, (n) => n instanceof StartupMacroTreeNode);
  if (!targetNode) {
    context.log.info('RevealInExplorer: Nothing to reveal');
    return;
  }

  return revealInExplorer(context, targetNode);
}
