import * as vscode from 'vscode';
import { AllMacroLanguages } from '../../runtime/macros/macroLanguages';
import { SourceManager } from '../../runtime/sources/sourceManager';
import { selectMacroFile } from './selectMacroFile';
import { MacroQuickPickOptions } from './ui';

export const MacroFilter: Record<string, string[]> = Object.fromEntries(
  AllMacroLanguages.map(({ name, extensions }) => [
    name,
    extensions.map((ext) => ext.substring(1)),
  ]),
);

export async function showMacroOpenDialog(
  options?: vscode.OpenDialogOptions,
): Promise<vscode.Uri | undefined> {
  const selectedUris = await vscode.window.showOpenDialog({
    canSelectMany: false,
    filters: MacroFilter,
    ...options,
  });

  return selectedUris?.[0];
}

export async function showMacroQuickPick(
  manager: SourceManager,
  options?: MacroQuickPickOptions,
): Promise<vscode.Uri | undefined> {
  return selectMacroFile(manager, options);
}
