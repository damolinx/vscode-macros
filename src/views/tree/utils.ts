import * as vscode from 'vscode';

export function getSettingsLinkMarkdown(target: vscode.ConfigurationTarget): string {
  switch (target) {
    case vscode.ConfigurationTarget.Global:
      return '[User](command:workbench.action.openSettings?%5B%22macros.sourceDirectories%22%5D)';
    case vscode.ConfigurationTarget.Workspace:
      return '[Workspace](command:workbench.action.openWorkspaceSettings?%5B%22macros.sourceDirectories%22%5D)';
    case vscode.ConfigurationTarget.WorkspaceFolder:
      return '[Folder](command:workbench.action.openFolderSettings?%5B%22macros.sourceDirectories%22%5D)';
  }
}
