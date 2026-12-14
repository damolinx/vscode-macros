import * as vscode from 'vscode';
import { JavaScriptExecutor } from '../../runtime/execution/code/javascriptExecutor';
import { Executor } from '../../runtime/execution/executor';
import { CodeSnapshot } from '../../runtime/macros/code/codeSnapshot';
import { TranspilationError } from '../../runtime/macros/code/typescript/transpilationError';
import { cleanError } from '../errors';
import { uriBasename } from '../uri';
import { showTextDocument } from '../vscodeEx';

interface ErrorLocation {
  uri: vscode.Uri;
  range?: vscode.Range;
}

export function showMacroErrorMessage(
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
      errorLocation = findTranspilationErrorLocation(executor, error);
    } else {
      const displayError = cleanError(error);
      message = displayError.message;
      if (displayError.stack) {
        filteredStack = displayError.stack;
        errorLocation = findErrorLocation(executor, filteredStack, snapshot.languageId);
      }
    }
  }

  return showErrorMessage(
    executor,
    snapshot,
    `Macro Error — ${message}`,
    filteredStack,
    errorLocation,
  );
}

function findTranspilationErrorLocation(
  executor: Executor,
  error: TranspilationError,
): ErrorLocation | undefined {
  const location: ErrorLocation = {
    uri: executor.macro.uri,
  };

  const first = error.diagnostics[0];
  if (first?.file && first.start !== undefined) {
    const { line, character } = first.file.getLineAndCharacterOfPosition(first.start);
    location.range = new vscode.Range(line, character, line, character);
  }

  return location;
}

function findErrorLocation(
  executor: Executor,
  stack: string,
  languageId: string,
): ErrorLocation | undefined {
  let location: ErrorLocation | undefined;

  const regex =
    languageId === 'typescript'
      ? /at\s+(?<prefix>.+?):(?<line>\d+)(:(?<offset>\d+))?(?:\)|$)/m
      : /(?<prefix>.+?):(?<line>\d+)(:(?<offset>\d+))?(?:\)|$)/m;

  const firstMatch = stack.match(regex);
  if (firstMatch) {
    const { prefix, line, offset } = firstMatch.groups!;
    const position = new vscode.Position(parseInt(line) - 1, offset ? parseInt(offset) - 1 : 0);
    if (prefix.endsWith(uriBasename(executor.macro.uri))) {
      location = {
        uri: executor.macro.uri,
        range: new vscode.Range(position, position),
      };
    } else {
      try {
        const parsedUri = vscode.Uri.parse(prefix, true);
        location = {
          uri: parsedUri,
          range: new vscode.Range(position, position),
        };
      } catch {
        // eslint-disable no-empty
      }
    }
  }

  return location;
}

async function showErrorMessage(
  executor: JavaScriptExecutor,
  snapshot: CodeSnapshot,
  message: string,
  stack?: string,
  errorLocation?: ErrorLocation,
  modal = false,
): Promise<void> {
  const actions: { title: string; execute: () => Thenable<any> | void }[] = [
    errorLocation
      ? {
          title: 'Go to Error Location',
          execute: () => showTextDocument(errorLocation.uri, { selection: errorLocation?.range }),
        }
      : {
          title: 'Open Macro',
          execute: () => showTextDocument(executor.macro.uri),
        },
  ];

  if (!snapshot.options.singleton || executor.executionCount === 0) {
    actions.push({
      title: 'Retry',
      execute: () =>
        vscode.commands.executeCommand('macros.run', executor.macro.uri, {
          ignoreDiagnosticErrors: true,
        }),
    });
  }

  if (snapshot.options.persistent || executor.hasPersistentContext) {
    actions.push({
      title: 'Reset Context',
      execute: () => executor.resetPersistentContext(),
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
        execute: () =>
          showErrorMessage(executor, snapshot, 'Macro Error', stack, errorLocation, true),
      });
    }
  }

  const action = await vscode.window.showErrorMessage(message, options, ...actions);
  if (action) {
    await action.execute();
  }
}
