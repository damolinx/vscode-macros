import * as vscode from 'vscode';
import { JavaScript, resolveMacroLanguageFor, TypeScript } from '../runtime/macros/macroLanguages';

export const IconColor = new vscode.ThemeColor('macros.general');
export const JsIconColor = new vscode.ThemeColor('macros.js');
export const TsIconColor = new vscode.ThemeColor('macros.ts');

export const Icon = new vscode.ThemeIcon('symbol-function', IconColor);
export const JsIcon = new vscode.ThemeIcon('symbol-function', JsIconColor);
export const TsIcon = new vscode.ThemeIcon('symbol-function', TsIconColor);

export const SettingsSourceIcon = new vscode.ThemeIcon('folder-library');
export const SourceIcon = new vscode.ThemeIcon('file-directory');
export const UntitledSourceIcon = new vscode.ThemeIcon('root-folder');

export const StartupRegistrationIcon = new vscode.ThemeIcon('settings-gear');

export function getIcon(languageId?: string): vscode.ThemeIcon {
  switch (languageId) {
    case 'javascript':
      return JsIcon;
    case 'typescript':
      return TsIcon;
    default:
      return Icon;
  }
}

export function getIconFromUri(uri: vscode.Uri): vscode.ThemeIcon {
  switch (resolveMacroLanguageFor(uri)) {
    case JavaScript:
      return getIcon('javascript');
    case TypeScript:
      return getIcon('typescript');
    default:
      return Icon;
  }
}
