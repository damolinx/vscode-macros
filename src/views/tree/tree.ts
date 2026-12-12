import * as vscode from 'vscode';
import { Context } from '../../context';
import { TreeNode } from './treeNode';

export abstract class Tree<TNode extends TreeNode = TreeNode> implements vscode.Disposable {
  protected readonly disposables: vscode.Disposable[];

  protected constructor(
    protected readonly context: Context,
    protected readonly view: vscode.TreeView<TNode>,
  ) {
    this.disposables = [this.view];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public async reveal(
    node: TNode,
    options?: {
      select?: true;
      focus?: true;
      expand?: true | number;
    },
  ): Promise<void> {
    await this.view.reveal(node, options);
  }

  public get selection(): readonly TNode[] {
    return this.view.selection;
  }
}
