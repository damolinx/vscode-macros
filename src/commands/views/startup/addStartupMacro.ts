import * as vscode from 'vscode';
import { formatDisplayUri } from '../../../common/format';
import { showMacroQuickPick } from '../../../common/ui/macroQuickPick';
import { Context } from '../../../context';
import { StartupConfigurationTreeNode } from '../../../views/startup/nodes/startupConfigurationTreeNode';
import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { getExplorerTree } from '../../../views/views';
import { resolveStartupTreeNode } from './utils';

export async function addStartupMacro(context: Context, node?: StartupTreeNode): Promise<void> {
  const targetNode = resolveStartupTreeNode(node, (n) => n instanceof StartupConfigurationTreeNode);
  if (!targetNode) {
    context.log.info('AddStartupMacro: No startup configuration selected');
    return;
  }

  const macro = await showMacroQuickPick(context, {
    hideConfigure: true,
    hideOpenPerItem: true,
    sourceFilter: {
      excludeQuickActions: true,
      excludeUntitled: true,
      excludeNonCanonical: true,
    },
  });
  if (!macro) {
    return;
  }

  if (!macro.id) {
    const displayUri = formatDisplayUri(macro.uri);
    context.log.debug(`AddStartupMacro: No MacroId could be resolved for '${displayUri}'`);
    throw new Error(`Unable to add startup macro '${displayUri}'`);
  }

  const result = await context.startupMacros.register(targetNode.configurationTarget, macro.id);
  let message: string;
  if (result[0].added) {
    // Update explorer so node actions refresh
    getExplorerTree()?.treeDataProvider.refresh();
    message = 'AddStartupMacro: Set as startup macro';
  } else {
    message = 'AddStartupMacro: Macro already registered';
  }

  context.log.info(message, vscode.ConfigurationTarget[result[0].target], result[0].value);
}
