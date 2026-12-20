import * as vscode from 'vscode';
import { Context } from '../../../context';
import { ExplorerTreeNode } from '../../../views/explorer/nodes/explorerTreeNode';
import { addKeyboardShortcut } from './addKeyboardShortcut';
import { closeEditor } from './closeEditor';
import { copyCommandId } from './copyCommandId';
import { copyFile, pasteFile } from './copyPasteFile';
import { copyPath } from './copyPath';
import { deleteMacroOrSource } from './deleteMacroOrSource';
import { openExplorerTreeMacro } from './openExplorerTreeNode';
import { renameFile } from './renameFile';
import { revealInOS } from './revealInOS';
import { saveUntitledFile } from './saveUntitledFile';
import { setAsStartupMacro } from './setAsStartupMacro';
import { unsetAsStartupMacro } from './unsetAsStartupMacro';

export function registerExplorerCommands(context: Context): void {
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
