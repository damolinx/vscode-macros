import * as vscode from 'vscode';
import { formatDisplayUri, formatDisplayRelativePath } from '../../../common/format';
import { ProviderValue } from '../../../common/providerValue';
import { Context } from '../../../context';
import { Macro } from '../../../runtime/macros/macro';
import { getIcon } from '../../icons';
import { TreeNode } from '../../tree/treeNode';
import { StartupConfigurationTreeNode } from './startupConfigurationTreeNode';

export class StartupMacroTreeNode implements TreeNode {
  constructor(
    public readonly macro: Macro,
    public readonly parent: StartupConfigurationTreeNode,
  ) {}

  public get uri(): vscode.Uri {
    return this.macro.uri;
  }

  public createTreeItem(_context: Context): vscode.TreeItem {
    const item = new vscode.TreeItem(this.macro.name, vscode.TreeItemCollapsibleState.None);
    item.id = this.macro.id;
    item.resourceUri = this.uri;

    item.contextValue = 'startupMacro';
    item.description = formatDisplayRelativePath(this.macro.uri);
    item.iconPath = getIcon(this.macro);

    return item;
  }

  public resolveTreeItem(item: vscode.TreeItem): ProviderValue<vscode.TreeItem> {
    item.command ??= { arguments: [this.uri], command: 'vscode.open', title: 'Open' };
    item.tooltip ??= formatDisplayUri(this.uri);
    return item;
  }
}
