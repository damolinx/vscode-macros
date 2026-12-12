import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { TreeNode } from '../tree/treeNode';
import { ExplorerTreeNode } from './nodes/explorerTreeNode';

export interface ExplorerModeProvider extends vscode.Disposable {
  /** Get the children of `node` or root if no element is passed. */
  getChildren(node?: ExplorerTreeNode): ProviderValue<ExplorerTreeNode[]>;

  /** Return the parent of `node`, or `undefined` if  it is a root. */
  getParent(node: ExplorerTreeNode): ProviderValue<ExplorerTreeNode>;

  /** Get {@link TreeItem} representation of the `node` */
  getTreeItem(node: TreeNode): Promise<vscode.TreeItem> | vscode.TreeItem;
}
