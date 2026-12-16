import * as vscode from 'vscode';
import { SourceManager } from '../../runtime/sources/sourceManager';
import { NaturalComparer } from '../comparer';
import { isFileSystemBacked } from '../uri';
import { MacroQuickPickOptions, pickMacroFile, UriQuickPickItem } from './ui';

export async function selectMacroFile(
  manager: SourceManager,
  options?: MacroQuickPickOptions,
): Promise<vscode.Uri | undefined> {
  const macroFiles = await getMacroFiles(manager, options);
  const targetUri = await pickMacroFile(macroFiles, options);
  return targetUri;
}

export async function selectSourceDirectory(
  manager: SourceManager,
): Promise<vscode.Uri | undefined> {
  const sources = manager
    .getSources({ onlyCanonical: true })
    .filter((source) => isFileSystemBacked(source.uri));
  if (sources.length === 0) {
    const option = await vscode.window.showInformationMessage(
      'No configured source directories',
      'Configure',
    );
    if (option === 'Configure') {
      await vscode.commands.executeCommand('macros.sourceDirectories.settings');
    }
    return;
  }

  const selectedItem = await vscode.window.showQuickPick<UriQuickPickItem>(
    sources
      .map((library) => ({
        label: vscode.workspace.asRelativePath(library.uri),
        uri: library.uri,
      }))
      .sort((t1, t2) => NaturalComparer.compare(t1.label, t2.label)),
    {
      placeHolder: 'Select a source directory',
    },
  );

  return selectedItem?.uri;
}

async function getMacroFiles(
  manager: SourceManager,
  options?: MacroQuickPickOptions,
): Promise<Record<string, vscode.Uri[]>> {
  const canonicalSources = manager.getSources({
    onlyCanonical: true,
    excludeQuickActions: true, // TODO: need a protocol handler
    excludeUntitled: options?.hideUntitled,
  });
  const entries: [string, vscode.Uri[]][] = await Promise.all(
    canonicalSources.map(async (source) => {
      const macros = await source.getMacros();
      const uris = macros.map(({ uri }) => uri);
      return [source.uri.fsPath, uris];
    }),
  );

  return Object.fromEntries(entries.filter(([, uris]) => uris.length > 0));
}
