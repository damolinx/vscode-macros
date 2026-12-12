import * as vscode from 'vscode';

export interface ConfigurationSite {
  target: vscode.ConfigurationTarget;
  value: string;
}
