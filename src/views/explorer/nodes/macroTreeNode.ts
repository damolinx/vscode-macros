import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { ProviderValue } from '../../../common/providerValue';
import { isFileSystemBacked, isUntitled } from '../../../common/uri';
import { Context } from '../../../context';
import { Macro } from '../../../runtime/macros/macro';
import { getIcon } from '../../icons';
import { TreeNode } from '../../tree/treeNode';

export class MacroTreeNode implements TreeNode {
  constructor(
    public readonly macro: Macro,
    public readonly parent: TreeNode,
  ) {}

  public get uri(): vscode.Uri {
    return this.macro.uri;
  }

  public createTreeItem(context: Context): vscode.TreeItem {
    const item = new vscode.TreeItem(this.macro.name, vscode.TreeItemCollapsibleState.None);
    item.id = this.macro.id;
    item.resourceUri = this.uri;

    item.iconPath = getIcon(this.macro.languageId);

    item.contextValue = 'macro';
    if (isUntitled(this.uri)) {
      item.contextValue += ' untitled';
    } else {
      if (isFileSystemBacked(this.uri)) {
        item.contextValue += ' filesystem';
      }

      if (context.startupMacros.isRegistered(this.macro.id)) {
        item.contextValue += ' startup';
      }
    }

    const executions = context.executions.getExecutions(this.macro.id);
    if (executions?.some((e) => e.snapshot.options.singleton)) {
      item.contextValue += ' restartOnly';
    }

    return item;
  }

  public resolveTreeItem(item: vscode.TreeItem): ProviderValue<vscode.TreeItem> {
    item.command ??= { arguments: [this.uri], command: 'vscode.open', title: 'Open' };
    item.tooltip ??= formatDisplayUri(this.uri);
    return item;
  }
}
