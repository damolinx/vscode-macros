import * as vscode from 'vscode';
import { Macro } from '../runtime/macros/macro';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';

export const IconColor = new vscode.ThemeColor('macros.general');
export const JsIconColor = new vscode.ThemeColor('macros.js');
export const TsIconColor = new vscode.ThemeColor('macros.ts');

export const Icon = new vscode.ThemeIcon('symbol-function', IconColor);
export const JsIcon = new vscode.ThemeIcon('symbol-function', JsIconColor);
export const QuickActionIcon = new vscode.ThemeIcon('zap', IconColor);
export const TsIcon = new vscode.ThemeIcon('symbol-function', TsIconColor);

export const SettingsSourceIcon = new vscode.ThemeIcon('folder-library');
export const SourceIcon = new vscode.ThemeIcon('file-directory');
export const UntitledSourceIcon = new vscode.ThemeIcon('root-folder');

export const StartupRegistrationIcon = new vscode.ThemeIcon('settings-gear');

export function getIcon(macro: Macro): vscode.ThemeIcon {
  if (macro instanceof QuickActionMacro) {
    return QuickActionIcon;
  }

  switch (macro.languageId) {
    case 'javascript':
      return JsIcon;
    case 'typescript':
      return TsIcon;
    default:
      return Icon;
  }
}
