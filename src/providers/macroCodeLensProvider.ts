import * as vscode from 'vscode';
import { formatDisplayUri } from '../common/format';
import { resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { JavaScriptExecutor } from '../runtime/execution/code/javascriptExecutor';
import { parseCodeMacroOptions } from '../runtime/macros/code/codeMacroOptions';
import { FeatureMacroDocumentSelector } from '../runtime/macros/macroSelectors';

const RESET_CONTEXT_CMD_ID = '_macros.resetContext';

export function registerMacroCodeLensProvider(context: Context): void {
  context.disposables.push(
    vscode.commands.registerCommand(RESET_CONTEXT_CMD_ID, (locator: UriLocator) =>
      resetContext(context, locator),
    ),
  );
  context.disposables.push(
    vscode.languages.registerCodeLensProvider(
      FeatureMacroDocumentSelector,
      new MacroCodeLensProvider(context),
    ),
  );
}

/**
 * Provides a CodeLens to reset the context of a persistent macro.
 */
export class MacroCodeLensProvider implements vscode.CodeLensProvider {
  constructor(private readonly context: Context) {}

  provideCodeLenses(
    document: vscode.TextDocument,
    _token: vscode.CancellationToken,
  ): vscode.CodeLens[] {
    const lenses: vscode.CodeLens[] = [];

    let persistent: boolean | undefined;
    if (document.lineCount > 1 || !document.lineAt(0).isEmptyOrWhitespace) {
      persistent = parseCodeMacroOptions(document.getText()).persistent;
    }

    if (!persistent) {
      const macroId = this.context.sources.getMacroIdFor(document.uri);
      if (macroId) {
        const executor = this.context.executions.getExecutor(macroId);
        if (executor instanceof JavaScriptExecutor) {
          {
            persistent = executor.hasPersistentContext;
          }
        }
      }
    }

    if (persistent) {
      lenses.push(
        new vscode.CodeLens(new vscode.Range(0, 0, 0, 0), {
          title: 'Reset Context',
          command: RESET_CONTEXT_CMD_ID,
          arguments: [document.uri],
          tooltip: 'Reset persistent macro shared-data context',
        }),
      );
    }

    return lenses;
  }
}

export async function resetContext(context: Context, locator: UriLocator): Promise<void> {
  const uri = resolveUri(locator);
  const macro = await context.sources.getMacroFor(uri);
  if (!macro) {
    context.log.debug('ResetContext: No macro could be resolved', formatDisplayUri(uri));
    return;
  }

  const executor = context.executions.getExecutor(macro.id);
  if (!executor || !(executor instanceof JavaScriptExecutor)) {
    context.log.info('ResetContext: No context to reset', formatDisplayUri(uri));
    vscode.window.setStatusBarMessage(`No persistent context for '${macro.name}'`, 3000);
    return;
  }

  executor.resetPersistentContext();
  context.log.info('ResetContext: Context reset', formatDisplayUri(uri));
  vscode.window.setStatusBarMessage(`Persistent context reset for '${macro.name}'`, 3000);
}
