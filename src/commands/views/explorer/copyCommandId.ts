import * as vscode from 'vscode';
import { Context } from '../../../context';
import { getQuickActionCommandId } from '../../../runtime/macros/quickAction/quickActionCommandId';
import { QuickActionMacro } from '../../../runtime/macros/quickAction/quickActionMacro';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../../../views/explorer/nodes/macroTreeNode';
import { resolveExplorerTreeNode } from './utils';

export async function copyCommandId({ log }: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof MacroTreeNode);
  if (!targetNode) {
    log.info('CopyId: Nothing to add keyboard shortcuts for');
    return;
  }

  const { macro } = targetNode;
  if (!(macro instanceof QuickActionMacro)) {
    log.debug(
      `CopyId: Skipping command-id operation for macro '${macro.name}' (macro type '${macro.constructor.name}' is not supported')`,
    );
    return;
  }

  const commandId = getQuickActionCommandId(macro);
  if (!commandId) {
    log.debug(
      `CopyId: Skipping command-id operation for macro '${macro.name}' (no generated command id)`,
    );
    return;
  }

  await vscode.env.clipboard.writeText(commandId);
  log.debug('CopyId: Copied value to clipboard', commandId);
}
