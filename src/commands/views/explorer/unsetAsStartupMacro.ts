import { formatDisplayUri } from '../../../common/format';
import { isFileSystemBacked } from '../../../common/uri';
import { Context } from '../../../context';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTree, getExplorerTreeSelectedNode } from '../../../views/views';

export async function unsetAsStartupMacro(context: Context, node?: MacroTreeNode): Promise<void> {
  const targetNode = node ?? getExplorerTreeSelectedNode((n) => n instanceof MacroTreeNode);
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
