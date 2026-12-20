import * as vscode from 'vscode';
import { UriLocator } from '../common/uri';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../views/explorer/nodes/macroTreeNode';
import { SourceTreeNode } from '../views/explorer/nodes/sourceTreeNode';
import { StartupConfigurationTreeNode } from '../views/startup/nodes/startupConfigurationTreeNode';
import { StartupMacroTreeNode } from '../views/startup/nodes/startupMacroTreeNode';
import { addKeyboardShortcut } from './addKeyboardShortcut';
import { addSource } from './addSource';
import { copyCommandId } from './copyCommandId';
import { createMacro, updateEditor } from './createMacro';
import { debugActiveEditor, debugMacro } from './debugMacro';
import { openMacro } from './openMacro';
import { openSettings } from './openSettings';
import { openQuickActionSettings } from './quickActions/openQuickActionSettings';
import { createRepl } from './repl/createRepl';
import { restartMacro } from './restartMacro';
import { runActiveEditor, runMacro } from './runMacro';
import { setupSourceDirectory } from './setupSourceDirectory';
import { showRunningMacros } from './showRunningMacros';
import { showSnapshot } from './showSnapshot';
import { stopMacro } from './stopMacro';
import { closeEditor } from './views/explorer/closeEditor';
import { copyFile, pasteFile } from './views/explorer/copyPasteFile';
import { copyPath } from './views/explorer/copyPath';
import { deleteMacroOrSource } from './views/explorer/deleteMacroOrSource';
import { openExplorerTreeMacro } from './views/explorer/openExplorerTreeNode';
import { renameFile } from './views/explorer/renameFile';
import { revealInOS } from './views/explorer/revealInOS';
import { saveUntitledFile } from './views/explorer/saveUntitledFile';
import { setAsStartupMacro } from './views/explorer/setAsStartupMacro';
import { unsetAsStartupMacro } from './views/explorer/unsetAsStartupMacro';
import { revealInExplorer } from './views/revealInExplorer';
import { addStartupMacro } from './views/startup/addStartupMacro';
import { removeStartupMacro } from './views/startup/removeStartupMacro';
import { revealStartupMacroInExplorer } from './views/startup/revealInExplorer';

export function registerCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    // General
    cr('macros.addKeyboardShortcut', (node: MacroTreeNode) =>
      addKeyboardShortcut(context, node.macro),
    ),
    cr('macros.copyCommandId', (node: MacroTreeNode) => copyCommandId(context, node.macro)),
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
    cr('macros.debug', (locator?: UriLocator) => debugMacro(context, locator)),
    cr('macros.debug.activeEditor', () => debugActiveEditor(context)),
    cr('macros.restart', (locator: UriLocator) => restartMacro(context, locator)),
    cr('macros.run', (locator?: UriLocator, ...args: any[]) => runMacro(context, locator, ...args)),
    cr('macros.run.activeEditor', () => runActiveEditor(context)),
    cr('macros.run.mru', (...args: any[]) => runMacro(context, context.mruMacro, ...args)),
    cr('macros.run.show', () => showRunningMacros(context)),
    cr('macros.showSnapshot', (executionOrNode: Execution | ExecutionTreeNode) =>
      showSnapshot(executionOrNode),
    ),
    cr('macros.stop', (executionOrLocator: ExecutionTreeNode | UriLocator) =>
      stopMacro(context, executionOrLocator),
    ),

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
    cr('macros.new.quickAction', (_node?: SourceTreeNode) => openQuickActionSettings(context)),
  );
}

function registerExplorerCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    cr('macros.explorer.close', (node?: MacroTreeNode) => closeEditor(context, node)),
    cr('macros.explorer.copy', (node?: MacroTreeNode) => copyFile(context, node)),
    cr('macros.explorer.copyPath', (node?: MacroTreeNode | SourceTreeNode) =>
      copyPath(context, node),
    ),
    cr('macros.explorer.delete', (node?: MacroTreeNode | SourceTreeNode) =>
      deleteMacroOrSource(context, node),
    ),
    cr('macros.explorer.open', (node?: ExplorerTreeNode) => openExplorerTreeMacro(context, node)),
    cr('macros.explorer.paste', (node?: MacroTreeNode | SourceTreeNode) =>
      pasteFile(context, node),
    ),
    cr('macros.explorer.refresh', () => context.sources.refresh()),
    cr('macros.explorer.rename', (node?: MacroTreeNode) => renameFile(context, node)),
    cr('macros.explorer.revealInExplorer', (node?: MacroTreeNode | SourceTreeNode) =>
      revealInOS(context, node),
    ),
    cr('macros.explorer.revealInFinder', (node?: MacroTreeNode | SourceTreeNode) =>
      revealInOS(context, node),
    ),
    cr('macros.explorer.revealInFiles', (node?: MacroTreeNode | SourceTreeNode) =>
      revealInOS(context, node),
    ),
    cr('macros.explorer.save', (node?: MacroTreeNode) => saveUntitledFile(context, node)),
    cr('macros.explorer.setAsStartupMacro', (node?: MacroTreeNode) =>
      setAsStartupMacro(context, node),
    ),
    cr('macros.explorer.unsetAsStartupMacro', (node?: MacroTreeNode) =>
      unsetAsStartupMacro(context, node),
    ),
  );
}

function registerStartupCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    cr('macros.startup.addMacro', (node?: StartupConfigurationTreeNode) =>
      addStartupMacro(context, node),
    ),
    cr('macros.startup.removeMacro', (node?: StartupMacroTreeNode) =>
      removeStartupMacro(context, node),
    ),
    cr('macros.startup.refresh', () => context.startupMacros.refresh()),
    cr('macros.startup.revealInMacrosView', (node: StartupMacroTreeNode) =>
      revealStartupMacroInExplorer(context, node),
    ),
    cr('macros.startup.settings', (node?: StartupConfigurationTreeNode) =>
      openSettings(context.startupMacros.configuration.configurationKey, node?.configurationTarget),
    ),
  );
}
