import * as vscode from 'vscode';
import { NaturalComparer } from '../../common/comparer';
import { formatStartTimestampLabel } from '../../common/format';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';
import { Execution } from '../../runtime/execution/execution';
import { StartupRegistration } from '../../runtime/macros/startupManager';
import { TreeDataProvider } from '../tree/treeDataProvider';
import { TreeNode } from '../tree/treeNode';
import { StartupConfigurationTreeNode } from './nodes/startupConfigurationTreeNode';
import { StartupMacroTreeNode } from './nodes/startupMacroTreeNode';
import { StartupTreeNode } from './nodes/startupTreeNode';

export class StartupTreeDataProvider extends TreeDataProvider<StartupTreeNode> {
  constructor(context: Context) {
    super(context);

    const executionHandler = ({ startup }: Execution) => startup && this.refresh();
    this.disposables.push(
      this.context.executions.onExecutionStart(executionHandler),
      this.context.executions.onExecutionEnd(executionHandler),
      this.context.startupMacros.onDidChangeStartupRegistrations(() => this.refresh()),
    );
  }

  public override async getChildren(
    node?: StartupTreeNode,
  ): Promise<StartupTreeNode[] | undefined> {
    if (!node) {
      const visibleTargets = this.context.startupMacros.supportedConfigurationTargets.filter(
        (target) =>
          target !== vscode.ConfigurationTarget.Workspace ||
          vscode.workspace.workspaceFolders?.length,
      );

      const registrationsByTarget = new Map<vscode.ConfigurationTarget, StartupRegistration[]>(
        visibleTargets.map((target) => [target, []]),
      );

      for (const registration of this.context.startupMacros.startupRegistrations) {
        for (const site of registration.configuredValue.sites) {
          registrationsByTarget.get(site.target)?.push(registration);
        }
      }

      return visibleTargets.map(
        (target) => new StartupConfigurationTreeNode(target, registrationsByTarget.get(target)!),
      );
    }

    if (node instanceof StartupConfigurationTreeNode) {
      const macros = await Promise.all(
        node.macros.map((macroId) => this.context.sources.getMacroById(macroId)),
      );

      return macros
        .filter((macro): macro is NonNullable<typeof macro> => macro !== undefined)
        .sort((a, b) => NaturalComparer.compare(a.name, b.name))
        .map((macro) => new StartupMacroTreeNode(macro, node));
    }

    return;
  }

  public override getParent(_node: StartupTreeNode): ProviderValue<StartupTreeNode> {
    return;
  }

  public override getTreeItem(node: TreeNode): vscode.TreeItem {
    return node.createTreeItem(this.context);
  }

  public override resolveTreeItem(
    item: vscode.TreeItem,
    node: StartupTreeNode,
    token: vscode.CancellationToken,
  ): ProviderValue<vscode.TreeItem> {
    const resolvedItem = super.resolveTreeItem(item, node, token);
    if (node instanceof StartupMacroTreeNode) {
      this.decorateStartupMacroTreeItem(item, node);
    }
    return resolvedItem;
  }

  public decorateStartupMacroTreeItem(item: vscode.TreeItem, node: StartupMacroTreeNode) {
    const tooltip: string[] = [];
    const executions = this.context.executions
      .getExecutions(node.macro.id)
      ?.filter(({ startup }) => startup);
    if (executions?.length) {
      tooltip.push('Running');
      for (const execution of executions) {
        if (execution.startedOn !== undefined) {
          tooltip.push(`Started: ${formatStartTimestampLabel(execution.startedOn)}`);
        }
      }
    }

    if (tooltip.length) {
      if (item.tooltip instanceof vscode.MarkdownString) {
        item.tooltip.appendText(`  \n${tooltip.join('  \n')}`);
      } else {
        item.tooltip += `\n${tooltip.join('\n')}`;
      }
    }
  }
}
