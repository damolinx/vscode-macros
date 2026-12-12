import * as vscode from 'vscode';

export function openSettings(setting: string, target?: vscode.ConfigurationTarget): Thenable<void> {
  switch (target ?? vscode.ConfigurationTarget.Global) {
    case vscode.ConfigurationTarget.Global:
      return vscode.commands.executeCommand('workbench.action.openSettings', setting);
    case vscode.ConfigurationTarget.Workspace:
      return vscode.commands.executeCommand('workbench.action.openWorkspaceSettings', setting);
    case vscode.ConfigurationTarget.WorkspaceFolder:
      return vscode.commands.executeCommand('workbench.action.openFolderSettings', setting);
    default:
      throw new Error(`Unsupported ConfigurationTarget: ${target}`);
  }
}
