import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';
import { SourceId } from '../../runtime/sources/sourceId';
import { TreeDataProvider } from '../tree/treeDataProvider';
import { TreeNode } from '../tree/treeNode';
import { TreeViewState } from '../tree/treeViewState';
import { ExplorerMode } from './explorerMode';
import { ExplorerModeProvider } from './explorerModeProvider';
import { FolderExplorerModeProvider } from './folder/folderExplorerModeProvider';
import { ExplorerTreeNode } from './nodes/explorerTreeNode';
import { SourceTreeNode } from './nodes/sourceTreeNode';

export class ExplorerTreeDataProvider extends TreeDataProvider<ExplorerTreeNode> {
  private provider: ExplorerModeProvider;

  constructor(
    context: Context,
    private readonly expansionState: TreeViewState<SourceId>,
    private mode = ExplorerMode.Folder,
  ) {
    super(context);
    this.provider = this.createProvider();

    this.disposables.push(
      this.provider,
      this.context.sources.onDidChangeSources(() => this.refresh()),
    );
  }

  public override getChildren(node?: ExplorerTreeNode): ProviderValue<ExplorerTreeNode[]> {
    return this.provider.getChildren(node);
  }

  public override getParent(node: ExplorerTreeNode): ProviderValue<ExplorerTreeNode> {
    return this.provider.getParent(node);
  }

  public override async getTreeItem(node: TreeNode): Promise<vscode.TreeItem> {
    const treeItem = await this.provider.getTreeItem(node);

    if (node instanceof SourceTreeNode) {
      treeItem.collapsibleState = this.expansionState.isExpanded(node.source.id)
        ? vscode.TreeItemCollapsibleState.Expanded
        : vscode.TreeItemCollapsibleState.Collapsed;
    }

    return treeItem;
  }

  private createProvider(mode = this.mode): ExplorerModeProvider {
    switch (mode) {
      case ExplorerMode.Folder:
        return new FolderExplorerModeProvider(
          this.context,
          (nodes?: ExplorerTreeNode[] | ExplorerTreeNode) => this.refresh(nodes),
        );
      default:
        this.context.log.error("Unsupported 'Macro Explorer' mode:", mode);
        return new FolderExplorerModeProvider(
          this.context,
          (nodes?: ExplorerTreeNode[] | ExplorerTreeNode) => this.refresh(nodes),
        );
    }
  }

  public setMode(mode: ExplorerMode): void {
    if (this.mode === mode) {
      return;
    }

    this.provider.dispose();
    this.provider = this.createProvider(mode);
    this.mode = mode;

    this.context.log.trace("Switched 'Macro Explorer' mode:", this.mode);
    this.refresh();
  }
}
