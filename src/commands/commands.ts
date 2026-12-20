import * as vscode from 'vscode';
import { UriLocator } from '../common/uri';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { StartupTreeNode } from '../views/startup/nodes/startupTreeNode';
import { addSource } from './addSource';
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
import { addKeyboardShortcut } from './views/explorer/addKeyboardShortcut';
import { closeEditor } from './views/explorer/closeEditor';
import { copyCommandId } from './views/explorer/copyCommandId';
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
import { openStartupSettings } from './views/startup/openStartupSettings';
import { removeStartupMacro } from './views/startup/removeStartupMacro';
import { revealStartupMacroInExplorer } from './views/startup/revealInExplorer';

export function registerCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    // General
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
    cr('macros.new.quickAction', (_node?: ExplorerTreeNode) => openQuickActionSettings(context)),
  );
}

function registerExplorerCommands(context: Context): void {
  const {
    commands: { registerCommand: cr },
  } = vscode;
  context.disposables.push(
    cr('macros.explorer.addKeyboardShortcut', (node?: ExplorerTreeNode) =>
      addKeyboardShortcut(context, node),
    ),
    cr('macros.explorer.close', (node?: ExplorerTreeNode) => closeEditor(context, node)),
    cr('macros.explorer.copyCommandId', (node?: ExplorerTreeNode) => copyCommandId(context, node)),
    cr('macros.explorer.copy', (node?: ExplorerTreeNode) => copyFile(context, node)),
    cr('macros.explorer.copyPath', (node?: ExplorerTreeNode) => copyPath(context, node)),
    cr('macros.explorer.delete', (node?: ExplorerTreeNode) => deleteMacroOrSource(context, node)),
    cr('macros.explorer.open', (node?: ExplorerTreeNode) => openExplorerTreeMacro(context, node)),
    cr('macros.explorer.paste', (node?: ExplorerTreeNode) => pasteFile(context, node)),
    cr('macros.explorer.refresh', () => context.sources.refresh()),
    cr('macros.explorer.rename', (node?: ExplorerTreeNode) => renameFile(context, node)),
    cr('macros.explorer.revealInExplorer', (node?: ExplorerTreeNode) => revealInOS(context, node)),
    cr('macros.explorer.revealInFinder', (node?: ExplorerTreeNode) => revealInOS(context, node)),
    cr('macros.explorer.revealInFiles', (node?: ExplorerTreeNode) => revealInOS(context, node)),
    cr('macros.explorer.save', (node?: ExplorerTreeNode) => saveUntitledFile(context, node)),
    cr('macros.explorer.setAsStartupMacro', (node?: ExplorerTreeNode) =>
      setAsStartupMacro(context, node),
    ),
    cr('macros.explorer.unsetAsStartupMacro', (node?: ExplorerTreeNode) =>
      unsetAsStartupMacro(context, node),
    ),
  );
}

function registerStartupCommands(context: Context): void {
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
