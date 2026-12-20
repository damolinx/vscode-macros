import { Context } from '../../../context';
import { StartupConfigurationTreeNode } from '../../../views/startup/nodes/startupConfigurationTreeNode';
import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { openSettings } from '../../openSettings';
import { resolveStartupTreeNode } from './utils';

export async function openStartupSettings(context: Context, node?: StartupTreeNode): Promise<void> {
  const targetNode = resolveStartupTreeNode(node, (n) => n instanceof StartupConfigurationTreeNode);
  if (!targetNode) {
    context.log.info('OpenStartupSettings: No startup configuration selected');
    return;
  }
  await openSettings(
    context.startupMacros.configuration.configurationKey,
    targetNode.configurationTarget,
  );
}
