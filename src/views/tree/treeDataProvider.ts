import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';
import { TreeNode } from './treeNode';

export abstract class TreeDataProvider<TNode extends TreeNode = TreeNode>
  implements vscode.TreeDataProvider<TNode>, vscode.Disposable
{
  protected readonly disposables: vscode.Disposable[];
  private readonly onDidChangeTreeDataEmitter: vscode.EventEmitter<TNode[] | TNode | void>;

  protected constructor(protected readonly context: Context) {
    this.disposables = [(this.onDidChangeTreeDataEmitter = new vscode.EventEmitter())];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public abstract getChildren(node?: TNode): ProviderValue<TNode[]>;

  public abstract getParent(node?: TNode): ProviderValue<TNode>;

  public abstract getTreeItem(node: TNode): Promise<vscode.TreeItem> | vscode.TreeItem;

  public get onDidChangeTreeData(): vscode.Event<TNode[] | TNode | void> {
    return this.onDidChangeTreeDataEmitter.event;
  }

  public refresh(data?: TNode | TNode[]): void {
    this.onDidChangeTreeDataEmitter.fire(data);
  }

  public resolveTreeItem(
    item: vscode.TreeItem,
    node: TNode,
    token: vscode.CancellationToken,
  ): ProviderValue<vscode.TreeItem> {
    return node.resolveTreeItem(item, token);
  }
}
