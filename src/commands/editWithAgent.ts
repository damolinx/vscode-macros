import { AgentLaunchOptions } from '../common/ai/agentLaunchOptions';
import { resolveAgent, launchAgent } from '../common/ai/agents';
import { UriLocator, resolveUri } from '../common/uri';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';
import { isMacroLanguage } from '../runtime/macros/macroLanguages';
import { activeMacroEditor } from './utils';

export async function editMacroWithAgent(
  context: Context,
  locator?: UriLocator,
  options?: AgentLaunchOptions,
): Promise<void> {
  const editor = await (locator ? showTextDocument(resolveUri(locator)) : activeMacroEditor(false));
  if (!editor || !isMacroLanguage(editor.document.languageId)) {
    return;
  }

  const agent = await resolveAgent(context);
  if (!agent) {
    return;
  }

  await launchAgent(context, agent, editor.document, {
    mode: 'edit',
    ...options,
  });
}
