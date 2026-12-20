import { formatDisplayUri } from '../../../common/format';
import { isFileSystemBacked } from '../../../common/uri';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTree } from '../../../views/views';
import { resolveExplorerTreeNode } from './utils';

export async function unsetAsStartupMacro(
  context: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    context.log.info('UnsetAsStartupMacro: Nothing to unset');
    return;
  }

  const { id, uri } = targetNode.macro;
  await context.startupMacros.unregister(undefined, id);
  getExplorerTree()?.treeDataProvider.refresh();

  context.log.info(
    'UnsetAsStartupMacro: Unregistered macro from all configurations',
    formatDisplayUri(uri),
  );
}
