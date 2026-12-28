import * as vscode from 'vscode';
import { hasAvailableAgents, launchAgent, resolveAgent } from '../../common/ai/agents';
import { Context } from '../../context';
import { QuickActionSource } from '../../runtime/sources/quickActionSource';
import { ExplorerTreeNode } from '../../views/explorer/nodes/explorerTreeNode';
import { SourceTreeNode } from '../../views/explorer/nodes/sourceTreeNode';
import { resolveExplorerTreeNode } from '../views/explorer/utils';
import { openQuickActionByName } from './openQuickAction';

export async function createQuickAction(context: Context, node?: ExplorerTreeNode): Promise<void> {
  const targetNode = resolveExplorerTreeNode(node, (n) => n instanceof SourceTreeNode);
  const target =
    targetNode?.source instanceof QuickActionSource
      ? targetNode.source.configurationTarget
      : vscode.workspace.workspaceFolders?.length
        ? vscode.ConfigurationTarget.Workspace
        : vscode.ConfigurationTarget.Global;

  let useAgent = false;
  if (hasAvailableAgents(context)) {
    const picked = await vscode.window.showQuickPick(
      [
        {
          label: '$(sparkle) Create with Agent …',
          detail: 'Work with a Chat Agent to author your Quick Action',
          useAgent: true,
        },
        {
          label: '$(json) Edit in settings.json',
          detail: 'Open settings.json directly to define a Quick Action',
          useAgent: false,
        },
      ],
      { placeHolder: 'Select how to create a Quick Action' },
    );

    if (!picked) {
      return;
    }
    useAgent = picked.useAgent;
  }

  const agent = useAgent ? await resolveAgent(context) : undefined;
  if (useAgent && !agent) {
    return;
  }

  const editor = await openQuickActionByName(context, '', target, { asEditor: !!agent });
  if (agent && editor) {
    await launchAgent(context, agent, editor.document, {
      mode: 'create',
      target: 'quickAction',
    });
  }
}
