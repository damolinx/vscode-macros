import * as vscode from 'vscode';
import { showMacroQuickPick } from '../common/ui/macroQuickPick';
import { resolveUri, UriLocator } from '../common/uri';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';
import { Macro } from '../runtime/macros/macro';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';
import { openQuickAction } from './quickActions/openQuickAction';

export async function openMacro(
  context: Context,
  macroOrLocator?: Macro | UriLocator,
): Promise<vscode.TextEditor | undefined> {
  const macro =
    macroOrLocator instanceof Macro
      ? macroOrLocator
      : macroOrLocator
        ? await context.sources.getMacroFor(resolveUri(macroOrLocator))
        : await showMacroQuickPick(context, {
            hideOpenPerItem: true,
            placeHolder: 'Select a macro to open',
            sourceFilter: { excludeNonCanonical: true },
          });

  if (!macro) {
    return;
  }

  if (macro instanceof QuickActionMacro) {
    return openQuickAction(context, macro);
  }
  return showTextDocument(macro.uri);
}
