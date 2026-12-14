import * as vscode from 'vscode';

export type ScopeFieldName = 'globalValue' | 'workspaceValue' | 'workspaceFolderValue';

export function getScopeFieldName(target: vscode.ConfigurationTarget): ScopeFieldName {
  switch (target) {
    case vscode.ConfigurationTarget.Global:
      return 'globalValue';
    case vscode.ConfigurationTarget.Workspace:
      return 'workspaceValue';
    case vscode.ConfigurationTarget.WorkspaceFolder:
      return 'workspaceFolderValue';
  }
}
