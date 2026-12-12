import * as vscode from 'vscode';
import { Context } from '../../context';
import { getCodeMacroId } from '../../runtime/macros/code/codeMacroId';
import { TreeDragAndDropController } from '../tree/treeDragAndDropController';
import { StartupConfigurationTreeNode } from './nodes/startupConfigurationTreeNode';
import { StartupMacroTreeNode } from './nodes/startupMacroTreeNode';
import { StartupTreeNode } from './nodes/startupTreeNode';

export class StartupTreeDragAndDropController extends TreeDragAndDropController<StartupTreeNode> {
  constructor(context: Context) {
    super(context, 'application/vnd.code.tree.macros.startup');
  }

  public override handleDrag(
    source: StartupTreeNode[],
    dataTransfer: vscode.DataTransfer,
    token: vscode.CancellationToken,
  ): void {
    const macroNodes = source.filter((item) => item instanceof StartupMacroTreeNode);
    if (macroNodes.length === 0) {
      this.context.log.trace('StartupTreeDragAndDrop: No macros to drag');
      return;
    }

    super.handleDrag(macroNodes, dataTransfer, token);
  }

  public override async handleDrop(
    target: StartupTreeNode | undefined,
    dataTransfer: vscode.DataTransfer,
    token: vscode.CancellationToken,
  ): Promise<void> {
    if (!target) {
      this.context.log.trace('StartupTreeDragAndDrop: No drop target');
      return;
    }

    const uris = await this.getUrisFromTransfer(dataTransfer, token);
    if (!uris?.length) {
      this.context.log.trace('StartupTreeDragAndDrop: No URI data');
      return;
    }

    const configurationTreeNode =
      target instanceof StartupConfigurationTreeNode ? target : target.parent;

    await this.context.startupMacros.register(
      configurationTreeNode.configurationTarget,
      ...uris.map((uri) => getCodeMacroId(uri)),
    );
  }
}
