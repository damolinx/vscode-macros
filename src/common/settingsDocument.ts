import * as vscode from 'vscode';

export type SettingsDocumentKind = 'settings' | 'workspace';

export const SettingsDocumentSelector: vscode.DocumentSelector = [
  { language: 'jsonc', pattern: '**/settings.json' },
  { language: 'jsonc', pattern: '**/*.code-workspace' },
];

export function getSettingsDocumentKind(
  document: vscode.TextDocument,
): SettingsDocumentKind | undefined {
  if (!vscode.languages.match(SettingsDocumentSelector, document)) {
    return;
  }

  return document.uri.path.endsWith('.code-workspace') ? 'workspace' : 'settings';
}

export function getSettingJsonPath(
  document: vscode.TextDocument,
  ...path: (string | number)[]
): (string | number)[] | undefined {
  const kind = getSettingsDocumentKind(document);
  if (!kind) {
    return;
  }

  return kind === 'workspace' ? ['settings', ...path] : path;
}
