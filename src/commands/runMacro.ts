import * as vscode from 'vscode';
import { showMacroQuickPick } from '../common/ui/dialogs';
import { showMacroErrorMessage } from '../common/ui/errors';
import { isUntitled, resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { JavaScriptExecutor } from '../runtime/execution/code/javascriptExecutor';
import { MacroValidationError } from '../runtime/execution/macroValidationError';
import { SingletonMacroAlreadyRunningError } from '../runtime/execution/singletonMacroAlreadyRunningError';
import { CodeSnapshot } from '../runtime/macros/code/codeSnapshot';
import { Macro } from '../runtime/macros/macro';
import { activeMacroEditor } from './utils';

export async function runMacro(
  context: Context,
  locator?: UriLocator,
  options?: { ignoreDiagnosticErrors?: true; startup?: true },
): Promise<void> {
  const uri = locator
    ? resolveUri(locator)
    : await showMacroQuickPick(context.sources, {
        activeUri: context.mruMacro?.uri,
        placeHolder: 'Select a macro to run',
      });
  if (!uri) {
    return;
  }

  if (!options?.ignoreDiagnosticErrors && hasDiagnosticErrors(uri)) {
    const yesOption: vscode.MessageItem = { title: 'Run Anyway' };
    if (
      (await vscode.window.showWarningMessage(
        'This macro contains errors. Do you still want to run it?',
        { modal: true },
        yesOption,
        { title: 'Cancel', isCloseAffordance: true },
      )) !== yesOption
    ) {
      return;
    }
  }

  const macro = await context.sources.getMacroFor(uri);
  if (!macro) {
    throw new Error('BUG: Inconsistent source<>URL selection');
  }

  await executeMacro(context, macro, options);
}

export async function executeMacro(
  context: Context,
  macro: Macro,
  options?: { startup?: true },
): Promise<void> {
  const executor = context.executions.ensureExecutor(macro);
  try {
    await executor.execute(
      {
        startup: options?.startup,
      },
      executor instanceof JavaScriptExecutor
        ? (error, { snapshot }) => showMacroErrorMessage(executor, snapshot as CodeSnapshot, error)
        : undefined,
    );
  } catch (error) {
    if (error instanceof SingletonMacroAlreadyRunningError) {
      vscode.window.setStatusBarMessage(
        `$(warning) Singleton macro '${error.macroName}' is already running`,
        5000,
      );
      return;
    } else if (error instanceof MacroValidationError) {
      vscode.window.showErrorMessage(error.message);
      return;
    }
    throw error;
  }
}

function hasDiagnosticErrors(uri: vscode.Uri) {
  const diagnostics = vscode.languages.getDiagnostics(uri);

  if (isUntitled(uri)) {
    return diagnostics.some(
      (d) =>
        d.severity === vscode.DiagnosticSeverity.Error &&
        (d.source !== 'ts' || (d.code !== 2304 && d.code !== 2307)),
    );
  }

  return diagnostics.some(({ severity }) => severity === vscode.DiagnosticSeverity.Error);
}

export async function runActiveEditor(context: Context) {
  const editor = await activeMacroEditor(false);
  if (editor) {
    await runMacro(context, editor.document.uri);
  }
}
