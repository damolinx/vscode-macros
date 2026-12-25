import * as vscode from 'vscode';
import { AgentLaunchMode } from './agentLaunchOptions';
import { AgentProvider } from './agentProvider';

export const AGENT_PROVIDERS: readonly AgentProvider[] = [
  {
    id: 'vscode',
    label: 'VS Code Chat',
    description: 'GitHub Copilot / native VS Code Agent mode',
    cmdId: 'workbench.action.chat.openagent',
    async launch(document, options) {
      const mode = options?.mode ?? 'create';
      await vscode.commands.executeCommand(this.cmdId, {
        query: buildPrompt(mode, 'the attached macro file', options?.promptContext),
        attachFiles: [document.uri],
        isPartialQuery: mode !== 'fix' || !options?.promptContext,
      });
    },
  },
  {
    id: 'cursor',
    label: 'Cursor Agent',
    description: 'Cursor Agent Composer',
    cmdId: 'composer.newAgentChat',
    async launch(document) {
      await vscode.window.showTextDocument(document);
      await vscode.commands.executeCommand(this.cmdId);
    },
  },
  {
    id: 'claude',
    label: 'Claude Code',
    description: 'Claude Code sidebar chat',
    cmdId: 'claude-vscode.sidebar.open',
    async launch(document, options) {
      const mode = options?.mode ?? 'create';
      const target = vscode.workspace.asRelativePath(document.uri);
      await vscode.commands.executeCommand(this.cmdId, {
        prompt: buildPrompt(mode, target, options?.promptContext),
      });
    },
  },
  {
    id: 'codex',
    label: 'Codex',
    description: "OpenAI's Codex sidebar agent",
    cmdId: 'chatgpt.newCodexPanel',
    async launch(document) {
      await vscode.window.showTextDocument(document);
      await vscode.commands.executeCommand(this.cmdId);
    },
  },
];

function buildPrompt(mode: AgentLaunchMode, targetLabel: string, promptContext?: string): string {
  switch (mode) {
    case 'fix':
      return promptContext
        ? `/create-macro Fix the runtime error in ${targetLabel}:\n\n${promptContext}`
        : `/create-macro Fix the runtime error in ${targetLabel}: `;
    case 'edit':
      return `/create-macro Edit ${targetLabel}: `;
    case 'create':
    default:
      return `/create-macro Create a macro in ${targetLabel}: `;
  }
}
