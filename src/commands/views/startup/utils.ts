import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { getStartupTreeSelectedNode } from '../../../views/views';

export function resolveStartupTreeNode<T extends StartupTreeNode>(
  node: StartupTreeNode | undefined,
  filter: (node: StartupTreeNode) => node is T,
): T | undefined {
  const target = node ?? getStartupTreeSelectedNode();
  return target && filter(target) ? target : undefined;
}
