import * as vscode from 'vscode';
import { Context } from '../../context';
import { Tree } from '../tree/tree';
import { StartupTreeNode } from './nodes/startupTreeNode';
import { StartupTreeDataProvider } from './startupTreeDataProvider';
import { StartupTreeDragAndDropController } from './startupTreeDragAndDropController';

export class StartupTree extends Tree<StartupTreeNode> {
  public readonly treeDataProvider: StartupTreeDataProvider;

  constructor(context: Context) {
    const treeDataProvider = new StartupTreeDataProvider(context);
    super(
      context,
      vscode.window.createTreeView('macros.startup', {
        dragAndDropController: new StartupTreeDragAndDropController(context),
        showCollapseAll: true,
        treeDataProvider,
      }),
    );

    this.treeDataProvider = treeDataProvider;
  }
}
