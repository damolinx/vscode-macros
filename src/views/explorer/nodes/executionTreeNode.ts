import * as vscode from 'vscode';
import { formatStartTimestampLabel } from '../../../common/format';
import { ProviderValue } from '../../../common/providerValue';
import { CodeExecution } from '../../../runtime/execution/code/codeExecution';
import { Execution } from '../../../runtime/execution/execution';
import { getExecutionIdDisplayName } from '../../../runtime/execution/executionId';
import { Macro } from '../../../runtime/macros/macro';
import { IconColor } from '../../icons';
import { TreeNode } from '../../tree/treeNode';
import { ExplorerTreeNode } from './explorerTreeNode';

const RunInfoIcon = new vscode.ThemeIcon('circle-outline', IconColor);
const StartupRunInfoIcon = new vscode.ThemeIcon('record-small', IconColor);

export class ExecutionTreeNode implements TreeNode {
  constructor(
    public readonly execution: Execution,
    public readonly macro: Macro,
    public readonly parent?: ExplorerTreeNode,
  ) {}

  public createTreeItem(): vscode.TreeItem {
    const id = getExecutionIdDisplayName(this.execution.id);
    const item = new vscode.TreeItem(id, vscode.TreeItemCollapsibleState.None);

    item.contextValue = 'execution';
    item.iconPath = this.execution.startup ? StartupRunInfoIcon : RunInfoIcon;

    return item;
  }

  public resolveTreeItem(item: vscode.TreeItem): ProviderValue<vscode.TreeItem> {
    item.tooltip ??= ExecutionTreeNode.createTooltip(this.execution);
    return item;
  }

  private static createTooltip(execution: Execution): vscode.MarkdownString {
    const entries = [];
    if (execution.startedOn) {
      entries.push(`Started: ${formatStartTimestampLabel(execution.startedOn)}`);
    }

    if (execution instanceof CodeExecution) {
      if (execution.snapshot.version) {
        entries.push(`Version: ${execution.snapshot.version}`);
      }
    }

    const tooltip = new vscode.MarkdownString(entries.join(' • '));
    return tooltip;
  }
}
