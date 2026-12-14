import * as vscode from 'vscode';
import { NaturalComparer } from '../../../common/comparer';
import { ProviderValue } from '../../../common/providerValue';
import { Context } from '../../../context';
import { QuickActionSource } from '../../../runtime/sources/quickActionSource';
import { Source } from '../../../runtime/sources/source';
import { UnownedSource } from '../../../runtime/sources/unownedSource';
import { UntitledSource } from '../../../runtime/sources/untitledSource';
import { TreeNode } from '../../tree/treeNode';
import { ExplorerModeProvider } from '../explorerModeProvider';
import { ExecutionTreeNode } from '../nodes/executionTreeNode';
import { ExplorerTreeNode } from '../nodes/explorerTreeNode';
import { MacroTreeNode } from '../nodes/macroTreeNode';
import { SourceTreeNode } from '../nodes/sourceTreeNode';

export class FolderExplorerModeProvider implements ExplorerModeProvider {
  private readonly disposables: vscode.Disposable[];

  constructor(
    private readonly context: Context,
    private readonly refresh: (data?: ExplorerTreeNode[] | ExplorerTreeNode) => void,
  ) {
    this.disposables = [
      this.context.executions.onExecutionEnd(() => this.refresh()),
      this.context.executions.onExecutionStart(() => this.refresh()),
    ];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public async getChildren(node?: ExplorerTreeNode): Promise<ExplorerTreeNode[] | undefined> {
    if (!node) {
      return [...this.context.sources.getSources({ onlyCanonical: true })]
        .sort((a, b) => this.compareSources(a, b))
        .map((source) => new SourceTreeNode(source));
    }

    if (node instanceof SourceTreeNode) {
      return [...(await node.source.getMacros())]
        .sort((a, b) => NaturalComparer.compare(a.name, b.name))
        .map((macro) => new MacroTreeNode(macro, node));
    }

    if (node instanceof MacroTreeNode) {
      const executions = this.context.executions.getExecutions(node.macro.id);
      if (!executions) {
        return;
      }
      return [...executions]
        .sort((a, b) => NaturalComparer.compare(a.id, b.id))
        .map((execution) => new ExecutionTreeNode(execution, node.macro, node));
    }

    return;
  }

  public getParent(node: ExplorerTreeNode): ProviderValue<ExplorerTreeNode> {
    return node.parent as ExplorerTreeNode;
  }

  public getTreeItem(node: TreeNode): vscode.TreeItem {
    const item = node.createTreeItem(this.context);

    if (node instanceof MacroTreeNode) {
      this.decorateMacroTreeItem(item, node);
    }

    return item;
  }

  private compareSources(a: Source, b: Source): number {
    const rank = this.getSourceRank(a) - this.getSourceRank(b);
    if (rank !== 0) {
      return rank;
    }

    return NaturalComparer.compare(a.name, b.name);
  }

  private getSourceRank(source: Source): number {
    if (source instanceof UnownedSource) {
      return Number.MAX_SAFE_INTEGER;
    }

    if (source instanceof UntitledSource) {
      return 2;
    }

    if (source instanceof QuickActionSource) {
      return 1;
    }

    return 0;
  }

  private decorateMacroTreeItem(item: vscode.TreeItem, { macro }: MacroTreeNode): void {
    const executionCount = this.context.executions.getExecutionCount(macro.id);
    if (executionCount > 0) {
      item.collapsibleState = vscode.TreeItemCollapsibleState.Collapsed;
      item.contextValue += ' running';
      item.description = `(${executionCount})`;
    }
  }
}
