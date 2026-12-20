import * as vscode from 'vscode';
import { Context } from '../../../context';
import { StartupTreeNode } from '../../../views/startup/nodes/startupTreeNode';
import { addStartupMacro } from './addStartupMacro';
import { openStartupSettings } from './openStartupSettings';
import { removeStartupMacro } from './removeStartupMacro';
import { revealStartupMacroInExplorer } from './revealInExplorer';

export function registerStartupCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    cr('macros.startup.addMacro', (node?: StartupTreeNode) => addStartupMacro(context, node)),
    cr('macros.startup.removeMacro', (node?: StartupTreeNode) => removeStartupMacro(context, node)),
    cr('macros.startup.refresh', () => context.startupMacros.refresh()),
    cr('macros.startup.revealInMacrosView', (node?: StartupTreeNode) =>
      revealStartupMacroInExplorer(context, node),
    ),
    cr('macros.startup.settings', (node?: StartupTreeNode) => openStartupSettings(context, node)),
  );
}
