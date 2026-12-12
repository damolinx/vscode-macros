import * as vscode from 'vscode';
import { Context } from '../../context';
import { SourceId } from '../../runtime/sources/sourceId';
import { Tree } from '../tree/tree';
import { TreeViewState } from '../tree/treeViewState';
import { ExplorerTreeDataProvider } from './explorerTreeDataProvider';
import { ExplorerTreeDragAndDropController } from './explorerTreeDragAndDropController';
import { ExplorerTreeNode } from './nodes/explorerTreeNode';
import { SourceTreeNode } from './nodes/sourceTreeNode';

export class ExplorerTree extends Tree<ExplorerTreeNode> {
  public readonly treeDataProvider: ExplorerTreeDataProvider;

  constructor(context: Context) {
    const expansionState = new TreeViewState<SourceId>(context, 'macros.explorer.expanded');
    const treeDataProvider = new ExplorerTreeDataProvider(context, expansionState);
    super(
      context,
      vscode.window.createTreeView('macros.explorer', {
        dragAndDropController: new ExplorerTreeDragAndDropController(context),
        showCollapseAll: true,
        treeDataProvider,
      }),
    );

    this.disposables.push(
      (this.treeDataProvider = treeDataProvider),
      this.treeDataProvider.onDidChangeTreeData(async (_elementOrElements) =>
        expansionState.prune(context.sources.getSources().map(({ id }) => id)),
      ),
      this.view.onDidCollapseElement(({ element }) => {
        if (element instanceof SourceTreeNode) {
          expansionState.onCollapse(element.source.id);
        }
      }),
      this.view.onDidExpandElement(({ element }) => {
        if (element instanceof SourceTreeNode) {
          expansionState.onExpand(element.source.id);
        }
      }),
    );
  }
}
