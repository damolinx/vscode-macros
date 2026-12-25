import * as vscode from 'vscode';

export type AgentId = 'vscode' | 'cursor' | 'claude' | 'codex';

export interface AgentProvider {
  readonly id: AgentId;
  readonly label: string;
  readonly description: string;
  readonly cmdId: string;
  launch(document: vscode.TextDocument): Promise<void>;
}
