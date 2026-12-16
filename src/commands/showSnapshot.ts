import * as vscode from 'vscode';
import { showTextDocument } from '../common/vscodeEx';
import { createSnapshotUri } from '../providers/macroSnapshotContentProvider';
import { Execution } from '../runtime/execution/execution';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';

export async function showSnapshot(executionOrNode: Execution | ExecutionTreeNode): Promise<void> {
  const execution =
    executionOrNode instanceof ExecutionTreeNode ? executionOrNode.execution : executionOrNode;

  const document = await vscode.workspace.openTextDocument(execution.snapshot.macroUri);

  if (execution.snapshot.version === undefined || execution.snapshot.version === document.version) {
    await showTextDocument(document.uri);
  } else {
    await vscode.commands.executeCommand(
      'vscode.diff',
      createSnapshotUri(execution),
      execution.snapshot.macroUri,
    );
  }
}
