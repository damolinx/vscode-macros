import * as vscode from 'vscode';
import { showMacroUriQuickPick } from '../common/ui/macroQuickPick';
import { resolveUri, UriLocator } from '../common/uri';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';

export async function openMacro(
  context: Context,
  locator?: UriLocator,
): Promise<vscode.TextEditor | undefined> {
  const uri = locator
    ? resolveUri(locator)
    : await showMacroUriQuickPick(context, {
        hideOpenPerItem: true,
        placeHolder: 'Select a macro to open',
      });
  if (!uri) {
    return;
  }

  const editor = await showTextDocument(uri);
  return editor;
}
