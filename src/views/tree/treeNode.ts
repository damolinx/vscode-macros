import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';

export interface TreeNode {
  createTreeItem(context: Context): vscode.TreeItem;
  resolveTreeItem(
    item: vscode.TreeItem,
    token: vscode.CancellationToken,
  ): ProviderValue<vscode.TreeItem>;
  readonly parent?: TreeNode;
  readonly uri?: vscode.Uri;
}
