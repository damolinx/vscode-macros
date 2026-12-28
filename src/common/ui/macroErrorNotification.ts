import * as vscode from 'vscode';
import * as inspector from 'node:inspector';
import { Context } from '../../context';
import { JavaScriptExecutor } from '../../runtime/execution/code/javascriptExecutor';
import { CodeSnapshot } from '../../runtime/macros/code/codeSnapshot';
import { TranspilationError } from '../../runtime/macros/code/typescript/transpilationError';
import { hasAvailableAgents } from '../ai/agents';
import { cleanError } from '../errors';
import { areUriEqual } from '../uri';
import { showTextDocument } from '../vscodeEx';

interface ErrorLocation {
  uri: vscode.Uri;
  range?: vscode.Range;
}

export function showMacroErrorNotification(
  context: Context,
  executor: JavaScriptExecutor,
  snapshot: CodeSnapshot,
  error: Error | string,
): Promise<void> {
  let message: string;
  let errorLocation: ErrorLocation | undefined;
  let filteredStack: string | undefined;

  if (typeof error === 'string') {
    message = error;
  } else {
    if (error instanceof TranspilationError) {
      message = error.message;
      errorLocation = findTranspilationErrorLocation(snapshot, error);
    } else {
      const displayError = cleanError(error);
      message = displayError.message;
      if (displayError.stack) {
        filteredStack = displayError.stack;
        errorLocation = findErrorLocation(snapshot, filteredStack);
      }
    }
  }

  message = message.trim();
  return showErrorMessage(
    context,
    executor,
    snapshot,
    `Macro failed: ${message || '(no message)'}`,
    filteredStack,
    errorLocation,
  );
}

export function findErrorLocation(
  { macroUri }: CodeSnapshot,
  stack: string,
): ErrorLocation | undefined {
  const firstMatch =
    /at\s+(?:[^(]*\()? *(?<prefix>.+?):(?<line>\d+)(:(?<offset>\d+))?(?:\)|$)/m.exec(stack);
  if (!firstMatch) {
    return;
  }

  const { prefix, line, offset } = firstMatch.groups!;
  const position = new vscode.Position(Number(line) - 1, offset ? Number(offset) - 1 : 0);
  const range = new vscode.Range(position, position);

  const isFilePath =
    /^[a-zA-Z]:[\\/]/.test(prefix) || prefix.startsWith('/') || prefix.startsWith('\\\\');

  const isUri = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(prefix) && !isFilePath;

  if (!isFilePath && !isUri) {
    const relativePath = prefix.replace(/\\/g, '/');
    if (macroUri.path === relativePath || macroUri.path.endsWith(`/${relativePath}`)) {
      return { uri: macroUri, range };
    }

    return;
  }

  try {
    const uri = isFilePath ? vscode.Uri.file(prefix) : vscode.Uri.parse(prefix, true);
    return { uri: areUriEqual(uri, macroUri) ? macroUri : uri, range };
  } catch {
    return;
  }
}

function findTranspilationErrorLocation(
  snapshot: CodeSnapshot,
  error: TranspilationError,
): ErrorLocation | undefined {
  const location: ErrorLocation = {
    uri: snapshot.macroUri,
  };

  const first = error.diagnostics[0];
  if (first?.file && first.start !== undefined) {
    const { line, character } = first.file.getLineAndCharacterOfPosition(first.start);
    location.range = new vscode.Range(line, character, line, character);
  }

  return location;
}

async function showErrorMessage(
  context: Context,
  executor: JavaScriptExecutor,
  snapshot: CodeSnapshot,
  message: string,
  stack?: string,
  errorLocation?: ErrorLocation,
  modal = false,
): Promise<void> {
  const actions: { title: string; run: () => Thenable<unknown> | void }[] = [
    errorLocation
      ? {
          title: 'Go to Error Location',
          run: () => showTextDocument(errorLocation.uri, { selection: errorLocation.range }),
        }
      : {
          title: 'Open Macro',
          run: () => showTextDocument(snapshot.macroUri),
        },
  ];

  if (!snapshot.options.singleton || executor.executionCount === 0) {
    if (!inspector.url()) {
      actions.push({
        title: 'Debug',
        run: () =>
          vscode.commands.executeCommand('macros.debug', snapshot.macroUri, {
            ignoreDiagnosticErrors: true,
          }),
      });
    }

    if (!modal && hasAvailableAgents(context)) {
      const locationSuffix = errorLocation?.range
        ? ` (line ${errorLocation.range.start.line + 1}, col ${errorLocation.range.start.character + 1})`
        : '';
      const promptContext = `${stack ?? message}${locationSuffix}`;
      actions.push({
        title: 'Fix with Agent',
        run: () =>
          vscode.commands.executeCommand('macros.editWithAgent', snapshot.macroUri, {
            mode: 'fix',
            promptContext,
          }),
      });
    }
  }

  if (snapshot.options.persistent || executor.hasPersistentContext) {
    actions.push({
      title: 'Reset Context',
      run: () => executor.resetPersistentContext(),
    });
  }

  const options: vscode.MessageOptions = {};
  if (stack) {
    if (modal) {
      options.detail = stack;
      options.modal = true;
    } else {
      actions.push({
        title: 'Details',
        run: () =>
          showErrorMessage(context, executor, snapshot, 'Macro Error', stack, errorLocation, true),
      });
    }
  }

  const action = await vscode.window.showErrorMessage(message, options, ...actions);
  if (action) {
    await action.run();
  }
}
