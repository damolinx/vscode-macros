import * as vscode from 'vscode';
import { Context } from '../../context';
import { AgentLaunchOptions } from './agentLaunchOptions';
import { AgentId, AgentProvider } from './agentProvider';
import { AGENT_PROVIDERS } from './agentProviders';

let cachedAgents: readonly AgentProvider[] | undefined;

export async function getAvailableAgents(): Promise<readonly AgentProvider[]> {
  if (cachedAgents === undefined) {
    const commands = new Set(await vscode.commands.getCommands(true));
    cachedAgents = AGENT_PROVIDERS.filter((provider) => commands.has(provider.cmdId));
  }
  return cachedAgents;
}

export async function hasAvailableAgents(): Promise<boolean> {
  return (await getAvailableAgents()).length > 0;
}

export async function resolveAgent(context: Context): Promise<AgentProvider | undefined> {
  const available = await getAvailableAgents();
  if (available.length === 0) {
    return;
  }
  if (available.length === 1) {
    return available[0];
  }

  const preferred = context.configuration.value<AgentId | 'auto'>('preferredAgent', 'auto');
  const matched = available.find((agent) => agent.id === preferred);
  if (matched) {
    return matched;
  }

  const isMissingPreferred = preferred !== 'auto';
  const picked = await vscode.window.showQuickPick(
    available.map((agent) => ({
      label: agent.label,
      description: agent.description,
      agent,
    })),
    {
      placeHolder: isMissingPreferred
        ? `Preferred agent "${preferred}" is not available. Select an agent to use:`
        : 'Multiple AI chat agents detected. Select your preferred agent:',
    },
  );

  if (!picked) {
    return;
  }

  if (!isMissingPreferred) {
    await context.configuration.updateValue(
      'preferredAgent',
      picked.agent.id,
      undefined,
      vscode.ConfigurationTarget.Global,
    );
  }

  return picked.agent;
}

export async function launchAgent(
  context: Context,
  agent: AgentProvider,
  document: vscode.TextDocument,
  options: AgentLaunchOptions,
): Promise<void> {
  try {
    await agent.launch(document, options);
  } catch (error: unknown) {
    context.log.error(`LaunchAgent (${agent.id}): failed to start agent chat`, error);
  }
}
