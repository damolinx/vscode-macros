import * as vscode from 'vscode';
import { Context } from '../../context';
import { Macro } from '../../runtime/macros/macro';
import { AllMacroLanguages } from '../../runtime/macros/macroLanguages';

export const MacroFilter: Record<string, string[]> = Object.fromEntries(
  AllMacroLanguages.map(({ name, extensions }) => [
    name,
    extensions.map((ext) => ext.substring(1)),
  ]),
);

export async function showMacroFileOpenDialog(
  options?: Omit<vscode.OpenDialogOptions, 'canSelectMany'>,
): Promise<vscode.Uri | undefined> {
  const selectedUris = await vscode.window.showOpenDialog({
    ...options,
    filters: MacroFilter,
    canSelectMany: false,
  });

  return selectedUris?.[0];
}

export async function showMacroOpenDialog(
  context: Context,
  options?: Omit<vscode.OpenDialogOptions, 'canSelectMany'>,
): Promise<Macro | undefined> {
  const uri = await showMacroFileOpenDialog(options);
  return uri && (await context.sources.getMacroFor(uri, { excludeNonCanonical: true }));
}
