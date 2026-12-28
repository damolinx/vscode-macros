import * as vscode from 'vscode';
import { showMacroErrorNotification } from '../common/ui/macroErrorNotification';
import { showMacroQuickPick } from '../common/ui/macroQuickPick';
import { isUntitled, resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { JavaScriptExecutor } from '../runtime/execution/code/javascriptExecutor';
import { SingletonMacroAlreadyRunningError } from '../runtime/execution/singletonMacroAlreadyRunningError';
import { CodeSnapshot } from '../runtime/macros/code/codeSnapshot';
import { Macro } from '../runtime/macros/macro';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';
import { activeMacroEditor } from './utils';

export interface RunMacroOptions {
  debug?: true;
  ignoreDiagnosticErrors?: true;
  startup?: true;
}

export async function runMacro(
  context: Context,
  locator?: UriLocator,
  options?: RunMacroOptions,
): Promise<void> {
  const macro = locator
    ? await context.sources.getMacroFor(resolveUri(locator))
    : await showMacroQuickPick(context, {
        activeId: context.mruMacro?.id,
        placeHolder: 'Select a macro to run',
        sourceFilter: { excludeNonCanonical: true },
      });

  if (!macro) {
    if (locator) {
      throw new Error('BUG: Inconsistent source<>URL selection');
    }
    return;
  }

  if (
    !(macro instanceof QuickActionMacro) &&
    !options?.ignoreDiagnosticErrors &&
    hasDiagnosticErrors(macro.uri)
  ) {
    const yesOption: vscode.MessageItem = { title: 'Run' };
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

  await executeMacro(context, macro, options);
}

export async function executeMacro(
  context: Context,
  macro: Macro,
  options?: { debug?: true; startup?: true },
): Promise<void> {
  const executor = await context.executions.ensureExecutor(macro);
  try {
    await executor.execute(
      options,
      executor instanceof JavaScriptExecutor
        ? (error, { snapshot }) =>
            showMacroErrorNotification(context, executor, snapshot as CodeSnapshot, error)
        : undefined,
    );
  } catch (error) {
    if (error instanceof SingletonMacroAlreadyRunningError) {
      void vscode.window.setStatusBarMessage(
        `$(warning) Singleton macro '${error.macroName}' is already running`,
        5000,
      );
      return;
    } else if (error instanceof Error) {
      // TODO: expand openMacro
      void vscode.window.showErrorMessage(`Macro '${macro.name}' failed: ${error.message}`);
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

export async function runActiveEditor(context: Context, options?: RunMacroOptions) {
  const editor = await activeMacroEditor(false);
  if (editor) {
    await runMacro(context, editor.document.uri, options);
  }
}
