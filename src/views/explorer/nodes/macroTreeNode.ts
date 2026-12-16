import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { ProviderValue } from '../../../common/providerValue';
import { isFileSystemBacked, isUntitled } from '../../../common/uri';
import { Context } from '../../../context';
import { Macro } from '../../../runtime/macros/macro';
import { QuickActionMacro } from '../../../runtime/macros/quickAction/quickActionMacro';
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

    item.iconPath = getIcon(this.macro);

    item.contextValue = 'macro';
    if (isUntitled(this.uri)) {
      item.contextValue += ' untitled';
    } else if (this.macro instanceof QuickActionMacro) {
      item.contextValue += ' quickaction';
      if (this.macro.quickAction.createCommand) {
        item.contextValue += ' keybindable';
      }
    } else {
      item.contextValue += ' keybindable';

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
    if (!this.uri.scheme.startsWith('macro-')) {
      item.command ??= { arguments: [this.uri], command: 'vscode.open', title: 'Open' };
      item.tooltip ??= formatDisplayUri(this.uri);
    } else if (this.macro instanceof QuickActionMacro) {
      const count = this.macro.quickAction.commands?.length;
      const label = this.macro.quickAction.description ?? this.macro.name;
      const commandLabel = !count
        ? 'defines no commands'
        : count === 1
          ? '1 command'
          : `${count} commands`;
      item.tooltip ??= `${label} (${commandLabel})`;
      item.command ??= {
        arguments: [this.macro.configurationTarget, this.macro.name],
        command: '_macros.explorer.quickAction.open',
        title: 'Open Settings',
      };
    } else {
      item.tooltip ??= this.macro.name;
    }

    return item;
  }
}
