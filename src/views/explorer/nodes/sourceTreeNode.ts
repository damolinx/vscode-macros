import * as vscode from 'vscode';
import { formatDisplayUri, formatDisplayRelativePath } from '../../../common/format';
import { ProviderValue } from '../../../common/providerValue';
import { SettingsSource } from '../../../runtime/sources/settingsSource';
import { Source } from '../../../runtime/sources/source';
import { UntitledSource } from '../../../runtime/sources/untitledSource';
import { UriSource } from '../../../runtime/sources/uriSource';
import { SettingsSourceIcon, SourceIcon, UntitledSourceIcon } from '../../icons';
import { TreeNode } from '../../tree/treeNode';
import { getSettingsLinkMarkdown } from '../../tree/utils';

export class SourceTreeNode implements TreeNode {
  constructor(
    public readonly source: Source,
    public readonly parent?: TreeNode,
  ) {}

  public get uri(): vscode.Uri {
    return this.source.uri;
  }

  public createTreeItem(): vscode.TreeItem {
    const item = new vscode.TreeItem(this.source.name, vscode.TreeItemCollapsibleState.Collapsed);
    item.id = this.source.id;
    item.resourceUri = this.source.uri;

    if (this.source instanceof SettingsSource) {
      item.contextValue = 'source settings';
      item.iconPath = SettingsSourceIcon;
    } else if (this.source instanceof UntitledSource) {
      item.contextValue = 'source untitled';
      item.iconPath = UntitledSourceIcon;
    } else if (this.source instanceof UriSource) {
      item.contextValue = 'source filesystem';
      item.description = formatDisplayRelativePath(this.source.uri);
      item.iconPath = SourceIcon;
    }

    if (this.source.supportedLanguages.length) {
      item.contextValue += ` ${this.source.supportedLanguages.join(' ')}`;
    }

    return item;
  }

  public resolveTreeItem(item: vscode.TreeItem): ProviderValue<vscode.TreeItem> {
    if (item.tooltip === undefined) {
      if (this.source instanceof SettingsSource) {
        item.tooltip = new vscode.MarkdownString(
          'This library includes quick actions, reusable sequences of VS Code commands defined in [Settings](command:workbench.action.openSettings?%5B%22macros.sourceDirectories%22%5D). They are useful for simple automation that does not require a script file.',
        );
      } else if (this.source instanceof UntitledSource) {
        item.tooltip = new vscode.MarkdownString(
          'This library includes all `untitled:` macro documents. They exist only in memory until saved, which limits IntelliSense and other tooling features.',
        );
      } else if (this.source instanceof UriSource) {
        item.tooltip = SourceTreeNode.createUriSourceTooltip(this.source);
      } else {
        item.tooltip = '';
      }
    }

    return item;
  }

  private static createUriSourceTooltip(source: UriSource): vscode.MarkdownString {
    const tooltip = new vscode.MarkdownString(formatDisplayUri(source.uri));
    tooltip.appendMarkdown(
      `  \nThis library is declared in ${source.configuredValue.sites.map(({ target }) => getSettingsLinkMarkdown(target)).join(', ')} settings.`,
    );
    tooltip.isTrusted = true;
    return tooltip;
  }
}
