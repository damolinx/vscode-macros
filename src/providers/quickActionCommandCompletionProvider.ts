import * as vscode from 'vscode';
import { findNodeAtOffset, getNodePath, parseTree } from 'jsonc-parser';
import { Lazy } from '../common/lazy';
import { SettingsDocumentSelector } from '../common/settingsDocument';
import { Context } from '../context';
import { CommandMetadata, loadCommandMetadata } from './commandMetadata';

export function registerQuickActionCommandCompletionProvider(context: Context): void {
  const provider = new QuickActionCommandCompletionProvider();

  context.disposables.push(
    provider,
    vscode.languages.registerCompletionItemProvider(SettingsDocumentSelector, provider, '"'),
  );
}

export class QuickActionCommandCompletionProvider
  implements vscode.Disposable, vscode.CompletionItemProvider
{
  private readonly commandMetadata: Lazy<Promise<readonly CommandMetadata[]>>;
  private readonly disposables: vscode.Disposable[];

  constructor() {
    this.commandMetadata = new Lazy(() => loadCommandMetadata());
    this.disposables = [vscode.extensions.onDidChange(() => this.commandMetadata.reset())];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public async provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): Promise<vscode.CompletionItem[] | undefined> {
    const text = document.getText();
    const root = parseTree(text);
    if (!root) {
      return;
    }

    const offset = document.offsetAt(position);
    const node = findNodeAtOffset(root, Math.max(0, offset - 1), true);
    if (!node) {
      return;
    }

    const raw = text.slice(node.offset, node.offset + node.length);
    const closed = raw.endsWith('"');

    if (
      node.type !== 'string' ||
      offset <= node.offset ||
      offset > node.offset + node.length ||
      (closed && offset === node.offset + node.length)
    ) {
      return;
    }

    const path = getNodePath(node);
    if (
      path[0] !== 'macros.quickActions' ||
      path[2] !== 'commands' ||
      typeof path[3] !== 'number' ||
      !(path.length === 4 || (path.length === 5 && path[4] === 'command'))
    ) {
      return;
    }

    const range =
      document.getWordRangeAtPosition(position, /[a-zA-Z0-9._-]+/) ??
      new vscode.Range(position, position);

    const metadata = await this.commandMetadata.get();
    return metadata.map(({ command, extensionName, title }) => {
      const item = new vscode.CompletionItem(command, vscode.CompletionItemKind.Value);

      item.detail = extensionName ? `${title ?? ''} [${extensionName}]` : title;
      item.range = range;

      return item;
    });
  }
}
