import * as vscode from 'vscode';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExecutionId } from '../runtime/execution/executionId';

export const MACRO_SNAPSHOT_SCHEME = 'macro-snapshot';

export function createSnapshotUri({ id }: Execution): vscode.Uri {
  return vscode.Uri.from({
    scheme: MACRO_SNAPSHOT_SCHEME,
    authority: 'execution',
    query: id,
  });
}

export function getSnapshotExecutionId(uri: vscode.Uri): ExecutionId {
  return uri.query as ExecutionId;
}

export function registerMacroSnapshotContentProvider(context: Context): void {
  context.disposables.push(
    vscode.workspace.registerTextDocumentContentProvider(
      'macro-snapshot',
      new MacroSnapshotContentProvider(context),
    ),
  );
}

export class MacroSnapshotContentProvider implements vscode.TextDocumentContentProvider {
  constructor(private readonly context: Context) {}

  public async provideTextDocumentContent(
    uri: vscode.Uri,
    _token: vscode.CancellationToken,
  ): Promise<string | undefined> {
    const execution = this.context.executions.getExecution(getSnapshotExecutionId(uri));
    return execution?.snapshot.content;
  }
}
