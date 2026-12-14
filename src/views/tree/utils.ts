import * as vscode from 'vscode';
import { QUICK_ACTION_CONFIGURATION_KEY } from '../../runtime/sources/quickActionSource';

export function getQuickActionSettingsLinkMarkdown(target: vscode.ConfigurationTarget) {
  return getSettingsLinkMarkdown(QUICK_ACTION_CONFIGURATION_KEY, target);
}

export function getSourceDirectoriesSettingsLinkMarkdown(target: vscode.ConfigurationTarget) {
  return getSettingsLinkMarkdown('macros.sourceDirectories', target);
}

export function getStartupMacrosSettingsLinkMarkdown(target: vscode.ConfigurationTarget) {
  return getSettingsLinkMarkdown('macros.startupMacros', target);
}

function getSettingsLinkMarkdown(settingKey: string, target: vscode.ConfigurationTarget): string {
  const query = encodeURIComponent(JSON.stringify([settingKey]));

  switch (target) {
    case vscode.ConfigurationTarget.Global:
      return `[User Settings](command:workbench.action.openSettings?${query})`;

    case vscode.ConfigurationTarget.Workspace:
      return `[Workspace Settings](command:workbench.action.openWorkspaceSettings?${query})`;

    case vscode.ConfigurationTarget.WorkspaceFolder:
      return `[Folder Settings](command:workbench.action.openFolderSettings?${query})`;
  }
}
