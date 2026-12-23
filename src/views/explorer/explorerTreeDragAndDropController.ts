import * as vscode from 'vscode';
import { exists } from '../../common/fsEx';
import { areUriEqual, isUntitled, uriBasename } from '../../common/uri';
import { saveTextEditor } from '../../common/vscodeEx';
import { Context } from '../../context';
import { PreferredMacroLanguage, resolveMacroLanguage } from '../../runtime/macros/macroLanguages';
import { Source } from '../../runtime/sources/source';
import { TreeDragAndDropController } from '../tree/treeDragAndDropController';
import { ExplorerTreeNode } from './nodes/explorerTreeNode';
import { MacroTreeNode } from './nodes/macroTreeNode';
import { SourceTreeNode } from './nodes/sourceTreeNode';

interface MoveOperation {
  source: vscode.Uri;
  target: vscode.Uri;
}

export class ExplorerTreeDragAndDropController extends TreeDragAndDropController<ExplorerTreeNode> {
  constructor(context: Context) {
    super(context, 'application/vnd.code.tree.macros.macros');
  }

  public override handleDrag(
    source: ExplorerTreeNode[],
    dataTransfer: vscode.DataTransfer,
    token: vscode.CancellationToken,
  ): void {
    const macroNodes = source.filter((item) => item instanceof MacroTreeNode);
    if (macroNodes.length === 0) {
      this.context.log.trace('ExplorerTreeDragAndDrop: No macros to drag');
      return;
    }

    super.handleDrag(macroNodes, dataTransfer, token);
  }

  public override async handleDrop(
    target: ExplorerTreeNode | undefined,
    dataTransfer: vscode.DataTransfer,
    token: vscode.CancellationToken,
  ): Promise<void> {
    if (!target) {
      this.context.log.trace('ExplorerTreeDragAndDrop: No drop target');
      return;
    }

    let source: Source | undefined;
    if (target instanceof SourceTreeNode) {
      source = target.source;
    } else if (target instanceof MacroTreeNode) {
      source = this.context.sources.getSourceFor(target.uri, { excludeNonCanonical: true });
    }
    if (!source) {
      this.context.log.trace('ExplorerTreeDragAndDrop: No source for drop target');
      return;
    }

    const uris = await this.getUrisFromTransfer(dataTransfer, token);
    if (!uris?.length) {
      this.context.log.trace('ExplorerTreeDragAndDrop: No URI data');
      return;
    }

    const moveOps = await this.createMoveOperations(uris, source.uri);
    if (
      !moveOps.length ||
      !(await this.promptForConsent(moveOps, source.name)) ||
      !(await this.promptForCollisions(moveOps, source.name))
    ) {
      return;
    }

    const failed = await this.executeMoveOperations(moveOps);
    if (failed.length) {
      vscode.window.showErrorMessage(
        `Failed to move ${failed.length} file(s). Check 'Macros' logs for details.`,
      );
    }
  }

  private async createMoveOperations(
    sourceUris: vscode.Uri[],
    targetParent: vscode.Uri,
  ): Promise<MoveOperation[]> {
    const moveOps = await Promise.all(
      sourceUris.map(async (source) => {
        let sourceName = uriBasename(source);
        if (isUntitled(source) && sourceName === uriBasename(source, true)) {
          const document = await vscode.workspace.openTextDocument(source);
          sourceName += resolveMacroLanguage(
            document.languageId,
            PreferredMacroLanguage,
          ).defaultExtension;
        }

        const targetUri = vscode.Uri.joinPath(targetParent, sourceName);
        return areUriEqual(source, targetUri) ? undefined : { source, target: targetUri };
      }),
    );

    return moveOps.filter(Boolean) as MoveOperation[];
  }

  private async executeMoveOperations(
    moveOps: MoveOperation[],
  ): Promise<{ message: string; source: vscode.Uri }[]> {
    const failed: { message: string; source: vscode.Uri }[] = [];
    for (const { source, target } of moveOps) {
      try {
        if (isUntitled(source)) {
          const editor = await vscode.window.showTextDocument(source);
          await saveTextEditor(editor, target);
        } else {
          await vscode.workspace.fs.rename(source, target, { overwrite: true });
        }
      } catch (error: any) {
        const message = (error && (error.message ?? error)) ?? 'Unknown error';
        this.context.log.error('Failed to move file', source, message);
        failed.push({ message, source });
      }
    }

    return failed;
  }

  private async promptForConsent(moveOps: MoveOperation[], targetName: string): Promise<boolean> {
    if (!this.context.configuration.value('confirmMoves', true)) {
      return true;
    }

    const nonUntitledOps = moveOps.filter(({ source }) => !isUntitled(source));
    if (nonUntitledOps.length === 0) {
      return true;
    }

    const movePrompt =
      nonUntitledOps.length === 1
        ? `Are you sure you want to move '${uriBasename(nonUntitledOps[0].source)}' into '${targetName}'?`
        : `Are you sure you want to move these files into '${targetName}'?`;
    const moveOpt = 'Move';
    const moveDontAskAgainOpt = "Move and don't ask again";

    const selection = await vscode.window.showWarningMessage(
      movePrompt,
      { modal: true },
      moveOpt,
      moveDontAskAgainOpt,
    );
    if (selection === moveDontAskAgainOpt) {
      await this.context.configuration.updateValue(
        'confirmMoves',
        false,
        undefined,
        vscode.ConfigurationTarget.Global,
      );
    }
    return selection === moveOpt || selection === moveDontAskAgainOpt;
  }

  private async promptForCollisions(
    moveOps: MoveOperation[],
    targetName: string,
  ): Promise<boolean> {
    const collisions: string[] = [];
    for (const { target } of moveOps) {
      if (await exists(target, vscode.FileType.File)) {
        collisions.push(uriBasename(target));
      }
    }
    if (collisions.length === 0) {
      return true;
    }

    let collisionPrompt: string;
    let detail = 'This action is irreversible!';
    if (collisions.length === 1) {
      collisionPrompt = `A file with the name '${collisions[0]}' already exists in '${targetName}'. Do you want to replace it?`;
    } else {
      collisionPrompt = `The following ${collisions.length} names exist in '${targetName}'. Do you want to replace them?`;
      detail = collisions.join('\n') + '\n\n' + detail;
    }
    if (
      !(await vscode.window.showWarningMessage(collisionPrompt, { detail, modal: true }, 'Replace'))
    ) {
      return false;
    }

    return true;
  }
}
