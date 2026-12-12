import * as vscode from 'vscode';
import { Context } from '../../context';
import { isMacroFile } from '../../runtime/macros/macroLanguages';
import { TreeNode } from './treeNode';

export const FILELIST_MIMETYPE = 'text/uri-list';
export const FILELIST_SEP = '\r\n';

export abstract class TreeDragAndDropController<
  TNode extends TreeNode,
> implements vscode.TreeDragAndDropController<TNode> {
  protected constructor(
    protected readonly context: Context,

    public readonly treeMimeType: string,
    public readonly dragMimeTypes = [FILELIST_MIMETYPE] as readonly string[],
    public readonly dropMimeTypes = [FILELIST_MIMETYPE] as readonly string[],
  ) {}

  public abstract handleDrop(
    target: TNode | undefined,
    dataTransfer: vscode.DataTransfer,
    token: vscode.CancellationToken,
  ): Promise<void> | void;

  public handleDrag(
    source: TNode[],
    dataTransfer: vscode.DataTransfer,
    _token: vscode.CancellationToken,
  ): void {
    const uris = source
      .filter((node): node is TNode & { uri: vscode.Uri } => 'uri' in node)
      .map((node) => node.uri?.toString(true));
    if (uris.length === 0) {
      return;
    }

    if (this.dragMimeTypes.includes(FILELIST_MIMETYPE)) {
      const uriTransferItem = new vscode.DataTransferItem(uris.join(FILELIST_SEP));
      dataTransfer.set(FILELIST_MIMETYPE, uriTransferItem);
    }
  }

  protected async getUrisFromTransfer(
    dataTransfer: vscode.DataTransfer,
    _token: vscode.CancellationToken,
  ): Promise<vscode.Uri[] | undefined> {
    const uriListItem = dataTransfer.get(FILELIST_MIMETYPE);
    if (!uriListItem) {
      return;
    }

    const uriListString = await uriListItem.asString();
    if (!uriListString) {
      return;
    }

    const uris = uriListString
      .split(FILELIST_SEP)
      .filter(isMacroFile)
      .map((value) => vscode.Uri.parse(value, true));
    return uris;
  }
}
