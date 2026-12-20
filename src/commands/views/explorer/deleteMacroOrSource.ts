import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { isFileSystemBacked } from '../../../common/uri';
import { Context } from '../../../context';
import { Macro } from '../../../runtime/macros/macro';
import { UriSource } from '../../../runtime/sources/uriSource';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function deleteMacroOrSource(
  context: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(
    node,
    (n) => n instanceof MacroTreeNode || n instanceof SourceTreeNode,
  );
  if (!targetNode || !isFileSystemBacked(targetNode.uri)) {
    context.log.info('Delete: Nothing to delete');
    return;
  }

  if (targetNode instanceof MacroTreeNode) {
    await deleteMacro(context, targetNode.macro);
  } else if (targetNode.source instanceof UriSource) {
    await deleteSource(context, targetNode.source);
  } else {
    throw new Error(`Unsupported Source: ${targetNode.source.constructor.name}`);
  }
}

async function deleteMacro(context: Context, macro: Macro): Promise<void> {
  if (context.executions.getExecutionCount(macro.id) > 0) {
    vscode.window.showWarningMessage('Stop all running instances before deleting this macro.');
    return;
  }

  await context.startupMacros.unregister(undefined, macro.id);
  context.log.info('Delete: Removed startup registration for macro', formatDisplayUri(macro.uri));

  try {
    await vscode.workspace.fs.delete(macro.uri, { useTrash: !context.isRemote });
  } catch (err) {
    vscode.window.showErrorMessage(
      `Could not delete macro: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

async function deleteSource(context: Context, source: UriSource): Promise<void> {
  if (context.executions.hasRunningExecutionsForSource(source.id)) {
    vscode.window.showWarningMessage(
      'Stop all macro running instances before deleting this source.',
    );
    return;
  }

  const deleteItem: vscode.MessageItem = { title: 'Delete' };
  const items: (vscode.MessageItem & { target?: vscode.ConfigurationTarget })[] = [
    deleteItem,
    ...source.configuredValue.sites.map((site) => ({
      title: `Remove from ${site.target === vscode.ConfigurationTarget.Global ? 'User' : 'Workspace'} Settings`,
      target: site.target,
    })),
    { title: 'Cancel', isCloseAffordance: true },
  ];

  const result = await vscode.window.showInformationMessage(
    'Delete the folder or unregister it from settings?',
    {
      modal: true,
      detail: 'Deleting the folder also removes all associated settings entries.',
    },
    ...items,
  );
  if (!result || result.isCloseAffordance) {
    return;
  }

  if (result === deleteItem) {
    // Delete before removing from FS or Source won't be able to list its macros
    await deleteStartupItemsForSource(context, source);
    await vscode.workspace.fs.delete(source.uri, { recursive: true, useTrash: !context.isRemote });
  }

  await context.sources.unregister(result.target, source.id);
}

async function deleteStartupItemsForSource(context: Context, source: UriSource): Promise<void> {
  const startupMacros = (await source.getMacros()).filter((macro) =>
    context.startupMacros.isRegistered(macro.id),
  );
  if (startupMacros.length === 0) {
    return;
  }

  const remove = await vscode.window.showWarningMessage(
    `${startupMacros.length} startup macro registration(s) reference this source. Remove them as well?`,
    { modal: true },
    'Remove',
    'Keep',
  );

  if (remove === 'Remove') {
    await Promise.all(
      startupMacros.map((macro) => context.startupMacros.unregister(undefined, macro.id)),
    );
  }
}
