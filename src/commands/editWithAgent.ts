import { AgentLaunchOptions } from '../common/ai/agentLaunchOptions';
import { launchAgent, resolveAgent } from '../common/ai/agents';
import { formatDisplayUri } from '../common/format';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';
import { isMacroLanguage } from '../runtime/macros/macroLanguages';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../views/explorer/nodes/macroTreeNode';
import { openQuickAction } from './quickActions/openQuickAction';
import { activeMacroEditor } from './utils';
import { resolveExplorerTreeNode } from './views/explorer/utils';

export async function editMacroWithAgent(
  context: Context,
  node?: ExplorerTreeNode,
  options?: AgentLaunchOptions,
): Promise<void> {
  const agent = await resolveAgent(context);
  if (!agent) {
    return;
  }

  const targetNode =
    node instanceof MacroTreeNode
      ? node
      : !(await activeMacroEditor(false))
        ? resolveExplorerTreeNode(undefined, (n) => n instanceof MacroTreeNode)
        : undefined;

  if (targetNode?.macro instanceof QuickActionMacro) {
    const editor = await openQuickAction(context, targetNode.macro, { asEditor: true });
    if (editor) {
      context.log.info('EditWithAgent: Edit Quick Action:', targetNode.macro.name);
      await launchAgent(context, agent, editor.document, {
        mode: 'edit',
        target: 'quickAction',
        promptContext: targetNode.macro.name,
        ...options,
      });
    }
    return;
  }

  const editor = targetNode?.uri
    ? await showTextDocument(targetNode.uri)
    : await activeMacroEditor(false);

  if (!editor || !isMacroLanguage(editor.document.languageId)) {
    context.log.info('EditWithAgent: No macro to edit');
    return;
  }

  context.log.info('EditWithAgent: Edit Macro:', formatDisplayUri(editor.document.uri));
  await launchAgent(context, agent, editor.document, {
    mode: 'edit',
    target: 'macro',
    ...options,
  });
}
