import { isUntitled } from '../../../common/uri';
import { showTextDocument } from '../../../common/vscodeEx';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function saveUntitledFile({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode || !isUntitled(targetNode.uri)) {
    log.info('Save: Nothing to save');
    return;
  }

  const editor = await showTextDocument(targetNode.uri);
  await editor.document.save();
}
