import * as vscode from 'vscode';
import { showMacroQuickPick } from '../common/ui/dialogs';
import { resolveUri, UriLocator } from '../common/uri';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';

export async function openMacro(
  { sources }: Context,
  locator?: UriLocator,
): Promise<vscode.TextEditor | undefined> {
  const uri = locator
    ? resolveUri(locator)
    : await showMacroQuickPick(sources, {
        hideOpenPerItem: true,
        placeHolder: 'Select a macro to open',
      });
  if (!uri) {
    return;
  }

  const editor = await showTextDocument(uri);
  return editor;
}
