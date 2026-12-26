import * as vscode from 'vscode';
import { AgentLaunchOptions } from '../common/ai/agentLaunchOptions';
import { UriLocator } from '../common/uri';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { StartupTreeNode } from '../views/startup/nodes/startupTreeNode';
import { addSource } from './addSource';
import { createMacro, updateEditor } from './createMacro';
import { createRepl } from './createRepl';
import { debugActiveEditor, debugMacro, DebugMacroOptions } from './debugMacro';
import { editMacroWithAgent } from './editWithAgent';
import { exportAgentSkill } from './exportSkill';
import { openMacro } from './openMacro';
import { openSettings } from './openSettings';
import { createQuickAction } from './quickActions/createQuickAction';
import { restartMacro } from './restartMacro';
import { runActiveEditor, runMacro, RunMacroOptions } from './runMacro';
import { setupSourceDirectory } from './setupSourceDirectory';
import { showRunningMacros } from './showRunningMacros';
import { showSnapshot } from './showSnapshot';
import { stopMacro } from './stopMacro';
import { registerExplorerCommands } from './views/explorer/commands';
import { revealInExplorer } from './views/revealInExplorer';
import { registerStartupCommands } from './views/startup/commands';

export function registerCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    // General
    cr('macros.editWithAgent', (node?: ExplorerTreeNode, options?: AgentLaunchOptions) =>
      editMacroWithAgent(context, node, options),
    ),
    cr('macros.exportSkill', () => exportAgentSkill(context)),
    cr('macros.new.macro', (locator?: UriLocator) => createMacro(context, locator)),
    cr('macros.new.macro.activeEditor', (locator?: UriLocator) => updateEditor(context, locator)),
    cr('macros.new.macro.javascript', (locator?: UriLocator) =>
      createMacro(context, locator, { languageId: 'javascript' }),
    ),
    cr('macros.new.macro.typescript', (locator?: UriLocator) =>
      createMacro(context, locator, { languageId: 'typescript' }),
    ),
    cr('macros.new.source', () => addSource(context)),
    cr('macros.open', (locator?: UriLocator) => openMacro(context, locator)),
    cr('macros.revealInMacrosView', (locator?: UriLocator) => revealInExplorer(context, locator)),
    cr('macros.sourceDirectories.settings', () => openSettings(context.sources.configurationKey)),
    cr('macros.sourceDirectories.setup', (uri: vscode.Uri) => setupSourceDirectory(context, uri)),

    // Run / Debug
    cr('macros.debug', (locator?: UriLocator, options?: DebugMacroOptions) =>
      debugMacro(context, locator, options),
    ),
    cr('macros.debug.activeEditor', (options?: DebugMacroOptions) =>
      debugActiveEditor(context, options),
    ),
    cr('macros.restart', (locator: UriLocator, options?: RunMacroOptions) =>
      restartMacro(context, locator, options),
    ),
    cr('macros.run', (locator?: UriLocator, options?: RunMacroOptions) =>
      runMacro(context, locator, options),
    ),
    cr('macros.run.activeEditor', (options?: RunMacroOptions) => runActiveEditor(context, options)),
    cr('macros.run.mru', (options?: RunMacroOptions) =>
      runMacro(context, context.mruMacro, options),
    ),
    cr('macros.run.show', () => showRunningMacros(context)),
    cr('macros.showSnapshot', (executionOrNode?: Execution | ExplorerTreeNode) =>
      showSnapshot(context, executionOrNode),
    ),
    cr('macros.stop', (node?: StartupTreeNode | ExplorerTreeNode) => stopMacro(context, node)),

    // REPL
    cr('macros.repl.new', () => createRepl(context)),
  );

  registerQuickActionCommands(context);
  registerExplorerCommands(context);
  registerStartupCommands(context);
}

function registerQuickActionCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    cr('macros.new.quickAction', (node?: ExplorerTreeNode) => createQuickAction(context, node)),
  );
}
