import * as vscode from 'vscode';
import { ProviderValue } from '../../../common/providerValue';
import { Context } from '../../../context';
import { MacroId } from '../../../runtime/macros/macroId';
import { StartupRegistration } from '../../../runtime/macros/startupManager';
import { StartupRegistrationIcon } from '../../icons';
import { TreeNode } from '../../tree/treeNode';
import { getStartupMacrosSettingsLinkMarkdown } from '../../tree/utils';

export class StartupConfigurationTreeNode implements TreeNode {
  constructor(
    public readonly configurationTarget: vscode.ConfigurationTarget,
    public readonly registrations: readonly StartupRegistration[],
  ) {}

  public get macros(): readonly MacroId[] {
    return this.registrations.map(({ macroId }) => macroId);
  }

  public createTreeItem(_context: Context): vscode.TreeItem {
    const item = new vscode.TreeItem(this.label, vscode.TreeItemCollapsibleState.Expanded);

    item.contextValue = 'startupConfiguration';
    item.iconPath = StartupRegistrationIcon;

    return item;
  }

  private get label(): string {
    switch (this.configurationTarget) {
      case vscode.ConfigurationTarget.Global:
        return 'User';

      case vscode.ConfigurationTarget.Workspace:
        return 'Workspace';

      case vscode.ConfigurationTarget.WorkspaceFolder:
        return 'Folder';
    }
  }

  public resolveTreeItem(item: vscode.TreeItem): ProviderValue<vscode.TreeItem> {
    switch (this.configurationTarget) {
      case vscode.ConfigurationTarget.Global:
        item.tooltip ??= StartupConfigurationTreeNode.createTooltip(
          vscode.ConfigurationTarget.Global,
          'Macros that run when any workspace is opened.',
        );
        break;
      case vscode.ConfigurationTarget.Workspace:
        item.tooltip ??= StartupConfigurationTreeNode.createTooltip(
          vscode.ConfigurationTarget.Workspace,
          'Macros that run when this workspace is opened.',
        );
        break;
      case vscode.ConfigurationTarget.WorkspaceFolder:
        item.tooltip ??= StartupConfigurationTreeNode.createTooltip(
          vscode.ConfigurationTarget.WorkspaceFolder,
          'Macros that run when this folder is opened.',
        );
        break;
    }
    return item;
  }

  private static createTooltip(
    target: vscode.ConfigurationTarget,
    message: string,
  ): vscode.MarkdownString {
    const tooltip = new vscode.MarkdownString(
      `${message}  \nThese are defined in ${getStartupMacrosSettingsLinkMarkdown(target)}.`,
    );
    tooltip.isTrusted = true;
    return tooltip;
  }
}
