import * as vscode from 'vscode';
import { resolveUri, UriLocator } from '../../common/uri';
import { Context } from '../../context';
import { MacroTreeNode } from '../../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../../views/explorer/nodes/sourceTreeNode';
import { getExplorerTree } from '../../views/views';

export async function revealInExplorer(context: Context, locator?: UriLocator): Promise<void> {
  const explorerTree = getExplorerTree();
  if (!explorerTree) {
    throw new Error('Explorer tree not found');
  }

  const targetUri = locator ? resolveUri(locator) : vscode.window.activeTextEditor?.document.uri;
  if (!targetUri) {
    context.log.info('RevealInExplorer: No active macro');
    return;
  }

  const result = await context.sources.resolveFor(targetUri, { excludeNonCanonical: true });
  if (!result) {
    context.log.warn('RevealInExplorer: Unable to resolve source for URI.', targetUri);
    await vscode.window.showWarningMessage(
      'Macro is not listed in the Macros view. It may have been renamed or removed.',
    );
    return;
  }

  const node = new MacroTreeNode(result.macro, new SourceTreeNode(result.source));
  await explorerTree.reveal(node, { focus: true, select: true });
}
