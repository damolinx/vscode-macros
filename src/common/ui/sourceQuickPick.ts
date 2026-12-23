import * as vscode from 'vscode';
import { Context } from '../../context';
import { NaturalComparer } from '../comparer';
import { isFileSystemBacked } from '../uri';

export async function showSourceQuickPick(context: Context): Promise<vscode.Uri | undefined> {
  const sources = context.sources
    .getSources({ excludeNonCanonical: true })
    .filter((source) => isFileSystemBacked(source.uri));

  if (!sources.length) {
    const option = await vscode.window.showInformationMessage(
      'No configured source directories',
      'Configure',
    );

    if (option === 'Configure') {
      await vscode.commands.executeCommand('macros.sourceDirectories.settings');
    }
    return;
  }

  const items = sources
    .map((source) => ({
      label: vscode.workspace.asRelativePath(source.uri),
      uri: source.uri,
    }))
    .sort(({ label: a }, { label: b }) => NaturalComparer.compare(a, b));

  const selected = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a source directory',
  });

  return selected?.uri;
}
