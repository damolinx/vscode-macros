import * as vscode from 'vscode';
import { AgentProvider } from './agentProvider';

export const AGENT_PROVIDERS: readonly AgentProvider[] = [
  {
    id: 'vscode',
    label: 'VS Code Chat',
    description: 'GitHub Copilot / native VS Code Agent mode',
    cmdId: 'workbench.action.chat.openagent',
    async launch(document) {
      await vscode.commands.executeCommand(this.cmdId, {
        query: '/create-macro Populate the attached macro file to: ',
        attachFiles: [document.uri],
        isPartialQuery: true,
      });
    },
  },
  {
    id: 'cursor',
    label: 'Cursor Agent',
    description: 'Cursor Agent Composer',
    cmdId: 'composer.newAgentChat',
    async launch() {
      await vscode.commands.executeCommand(this.cmdId);
    },
  },
  {
    id: 'claude',
    label: 'Claude Code',
    description: 'Claude Code sidebar chat',
    cmdId: 'claude-vscode.sidebar.open',
    async launch(document) {
      const target = vscode.workspace.asRelativePath(document.uri);
      await vscode.commands.executeCommand(this.cmdId, {
        prompt: `/create-macro Populate ${target} to: `,
      });
    },
  },
  {
    id: 'codex',
    label: 'Codex',
    description: "OpenAI's Codex sidebar agent",
    cmdId: 'chatgpt.newCodexPanel',
    async launch() {
      await vscode.commands.executeCommand(this.cmdId);
    },
  },
];
