import * as vscode from 'vscode';
import { launchAgent, resolveAgent } from '../../common/ai/agents';
import { Context } from '../../context';
import { QuickActionSource } from '../../runtime/sources/quickActionSource';
import { ExplorerTreeNode } from '../../views/explorer/nodes/explorerTreeNode';
import { SourceTreeNode } from '../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from '../views/explorer/utils';
import { openQuickActionByName } from './openQuickAction';

export async function createQuickActionWithAgent(
  context: Context,
  node?: ExplorerTreeNode,
): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof SourceTreeNode);
  if (!targetNode || !(targetNode.source instanceof QuickActionSource)) {
    return;
  }

  const agent = await resolveAgent(context);
  if (!agent) {
    return;
  }

  const target =
    targetNode.source.configurationTarget ??
    (vscode.workspace.workspaceFolders?.length
      ? vscode.ConfigurationTarget.Workspace
      : vscode.ConfigurationTarget.Global);

  const editor = await openQuickActionByName(context, '', target, { asEditor: true });
  if (!editor) {
    context.log.error('CreateQuickAction: No settings.json is open in a editor');
    return;
  }

  await launchAgent(context, agent, editor.document, {
    mode: 'create',
    target: 'quickAction',
  });
}
