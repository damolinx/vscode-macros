import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { TreeNode } from '../../../views/tree/treeNode';
import { getExplorerTreeSelectedNode } from '../../../views/views';

export function resolveExplorerTreeNode<T extends ExplorerTreeNode>(
  node: TreeNode | undefined,
  filter: (node: TreeNode) => node is T,
): T | undefined {
  const target = node ?? getExplorerTreeSelectedNode();
  return target && filter(target) ? target : undefined;
}
