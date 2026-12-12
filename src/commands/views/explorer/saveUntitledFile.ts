import { isUntitled } from '../../../common/uri';
import { showTextDocument } from '../../../common/vscodeEx';
import { Context } from '../../../context';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { getExplorerTreeSelectedNode } from '../../../views/views';

export async function saveUntitledFile({ log }: Context, node?: MacroTreeNode): Promise<void> {
  const targetNode = node ?? getExplorerTreeSelectedNode((n) => n instanceof MacroTreeNode);
  if (!targetNode || !isUntitled(targetNode.uri)) {
    log.info('Save: Nothing to save');
    return;
  }

  const editor = await showTextDocument(targetNode.uri);
  await editor.document.save();
}
