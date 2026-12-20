import * as vscode from 'vscode';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';
import { createSnapshotUri } from '../providers/macroSnapshotContentProvider';
import { Execution } from '../runtime/execution/execution';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { resolveExplorerTreeNode } from './views/explorer/utils';

export async function showSnapshot(
  context: Context,
  executionOrNode?: Execution | ExplorerTreeNode,
): Promise<void> {
  const execution =
    executionOrNode instanceof Execution
      ? executionOrNode
      : resolveExplorerTreeNode(executionOrNode, (n) => n instanceof ExecutionTreeNode)?.execution;
  if (!execution) {
    context.log.info('ShowSnapshot: No execution selected');
    return;
  }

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
