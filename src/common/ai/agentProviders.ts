import * as vscode from 'vscode';
import { Context } from '../../context';
import { exists } from '../fsEx';
import { AgentLaunchMode, AgentLaunchTarget } from './agentLaunchOptions';
import { AgentProvider } from './agentProvider';
import { getSkillName, getSkillUriForTarget, SKILL_FILE } from './skill';

export function createAgentProviders(context: Context): readonly AgentProvider[] {
  return [
    {
      id: 'vscode',
      label: 'VS Code Chat',
      description: 'GitHub Copilot / native VS Code Agent mode',
      launch: async (document, options) => {
        const mode = options?.mode ?? 'create';
        const target = options?.target ?? 'macro';
        const targetLabel =
          target === 'quickAction' ? 'the attached settings file' : 'the attached macro file';

        await vscode.commands.executeCommand('workbench.action.chat.openagent', {
          query: buildPrompt(mode, targetLabel, target, options?.promptContext),
          attachFiles: [document.uri],
          isPartialQuery: mode !== 'fix' || !options?.promptContext,
        });
      },
      verify: () =>
        context.appId === 'vscode' && !!vscode.extensions.getExtension('GitHub.copilot-chat'),
    },
    {
      id: 'cursor',
      label: 'Cursor Agent',
      description: 'Cursor Agent Composer',
      launch: async (document, _options) => {
        await vscode.window.showTextDocument(document);
        await vscode.commands.executeCommand('composer.newAgentChat');
      },
      verify: () => context.appId === 'cursor',
    },
    {
      id: 'claude',
      label: 'Claude Code',
      description: 'Claude Code sidebar chat',
      launch: async (document, options) => {
        const mode = options?.mode ?? 'create';
        const target = options?.target ?? 'macro';
        const targetLabel = `@${vscode.workspace.asRelativePath(document.uri)}`;

        const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
        const hasSkill = workspaceFolder
          ? await hasWorkspaceSkill(workspaceFolder, target, '.claude')
          : false;

        const prompt = [
          buildPrompt(mode, targetLabel, target, options?.promptContext),
          hasSkill
            ? undefined
            : `Read and follow the instructions in "${getSkillUriForTarget(context, target).fsPath}".`,
        ]
          .filter((part): part is string => !!part)
          .join('\n\n');

        await vscode.window.showTextDocument(document);
        await vscode.commands.executeCommand('claude-vscode.sidebar.open', {
          prompt,
        });
      },
      verify: () => !!vscode.extensions.getExtension('anthropic.claude-code'),
    },
    {
      id: 'codex',
      label: 'Codex',
      description: 'Codex sidebar chat',
      launch: async (document, options) => {
        const target = options?.target ?? 'macro';

        await vscode.window.showTextDocument(document);
        await vscode.commands.executeCommand('chatgpt.openSidebar');
        await vscode.commands.executeCommand('chatgpt.addFileToThread', document.uri);

        const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
        const hasSkill = workspaceFolder
          ? await hasWorkspaceSkill(workspaceFolder, target, '.agents')
          : false;

        if (!hasSkill) {
          const skillUri = getSkillUriForTarget(context, target);
          await vscode.commands.executeCommand('chatgpt.addFileToThread', skillUri);
        }
      },
      verify: () => !!vscode.extensions.getExtension('openai.chatgpt'),
    },
  ];
}

function buildPrompt(
  mode: AgentLaunchMode,
  targetLabel: string,
  target: AgentLaunchTarget,
  promptContext?: string,
): string {
  switch (mode) {
    case 'fix':
      return promptContext
        ? `Fix the runtime error in ${targetLabel}:\n\n${promptContext}`
        : `Fix the runtime error in ${targetLabel}:\n\n`;

    case 'edit':
      return target === 'quickAction' && promptContext
        ? `Make the following changes to the "${promptContext}" Quick Action in ${targetLabel}:\n\n`
        : `Make the following changes to ${targetLabel}:\n\n`;

    case 'create':
    default:
      return target === 'quickAction'
        ? `Create a Quick Action in ${targetLabel}:\n\n`
        : `Create a code macro in ${targetLabel}:\n\n`;
  }
}

async function hasWorkspaceSkill(
  workspaceFolder: vscode.WorkspaceFolder,
  target: AgentLaunchTarget,
  agentDir: '.claude' | '.agents',
): Promise<boolean> {
  const skillUri = vscode.Uri.joinPath(
    workspaceFolder.uri,
    agentDir,
    'skills',
    getSkillName(target),
    SKILL_FILE,
  );

  return exists(skillUri, vscode.FileType.File);
}
