import * as vscode from 'vscode';
import { showTextDocument } from '../common/vscodeEx';
import { createSnapshotUri } from '../providers/macroSnapshotContentProvider';
import { Execution } from '../runtime/execution/execution';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';

export async function showSnapshot(executionOrNode: Execution | ExecutionTreeNode): Promise<void> {
  const execution =
    executionOrNode instanceof ExecutionTreeNode ? executionOrNode.execution : executionOrNode;

  const macroDocument = await vscode.workspace.openTextDocument(execution.macro.uri);
  const snapshotVersion = execution.snapshot.version;

  if (snapshotVersion === undefined || snapshotVersion === macroDocument.version) {
    await showTextDocument(macroDocument.uri);
  } else {
    await vscode.commands.executeCommand(
      'vscode.diff',
      createSnapshotUri(execution),
      execution.macro.uri,
      `${execution.macro.name}: v${snapshotVersion} (running) vs v${macroDocument.version} (current)`,
    );
  }
}
