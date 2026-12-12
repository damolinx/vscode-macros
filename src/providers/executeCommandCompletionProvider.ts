import * as vscode from 'vscode';
import { Lazy } from '../common/lazy';
import { Context } from '../context';
import { FeatureMacroDocumentSelector } from '../runtime/macros/macroSelectors';

export const EXECUTE_COMMAND_CHARACTERS: readonly string[] = ['(', '"', "'", '`'];

export function registerExecuteCommandCompletionProvider(context: Context): void {
  const provider = new ExecuteCommandCompletionProvider();
  context.disposables.push(
    provider,
    vscode.languages.registerCompletionItemProvider(
      FeatureMacroDocumentSelector,
      provider,
      ...EXECUTE_COMMAND_CHARACTERS,
    ),
  );
}

interface CommandMetadata {
  command: string;
  extensionName?: string;
  title?: string;
}

/**
 * Provide autocompletion for `executeCommand`.
 */
export class ExecuteCommandCompletionProvider
  implements vscode.Disposable, vscode.CompletionItemProvider
{
  private readonly commandMetadata: Lazy<Promise<readonly CommandMetadata[]>>;
  private readonly disposables: vscode.Disposable[];

  constructor() {
    this.commandMetadata = new Lazy(() => this.loadCommandMetadata());
    this.disposables = [vscode.extensions.onDidChange(() => this.commandMetadata.reset())];
  }

  dispose(): void {
    vscode.Disposable.from(...this.disposables).dispose();
  }

  async provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken,
    _context: vscode.CompletionContext,
  ): Promise<vscode.CompletionItem[] | undefined> {
    const line = document.getText(new vscode.Range(new vscode.Position(0, 0), position));
    const match =
      line.match(
        /\bvscode(?:\s*\.\s*)commands(?:\s*\.\s*)executeCommand\s*\(\s*(?:(?<quote1>["'`])[a-zA-Z0-9._-]*|(?<quote2>["'`])?)$/,
      ) ||
      line.match(
        /\bmacros(?:\s*\.\s*)commands(?:\s*\.\s*)executeCommands\s*\(\s*(?:(?:["'`][a-zA-Z0-9._-]+["'`]|\[[^\]]*\])\s*,\s*)*(?:(?:\[\s*)?(?<quote1>["'`])[a-zA-Z0-9._-]*|(?<quote2>["'`])?)$/,
      );
    if (!match) {
      return;
    }

    const quote = match.groups?.quote1 || match.groups?.quote2;
    const range = quote
      ? document.getWordRangeAtPosition(position, /[a-zA-Z0-9.]+/)
      : new vscode.Range(position, position);

    const commandMetadata = await this.commandMetadata.get();
    return commandMetadata.map(({ command: id, extensionName, title }) => {
      const item = new vscode.CompletionItem(id, vscode.CompletionItemKind.Value);
      item.detail = extensionName ? `${title ?? ''} [${extensionName}]` : title;
      item.range = range;
      if (!quote) {
        item.insertText = `'${id}'`;
      }
      return item;
    });
  }

  private async loadCommandMetadata(): Promise<readonly CommandMetadata[]> {
    const cmd2Metadata = new Map<string, CommandMetadata>();
    for (const { packageJSON } of vscode.extensions.all) {
      const cmds: CommandMetadata[] = packageJSON?.contributes?.commands;
      if (cmds) {
        const extensionName: string | undefined = packageJSON.displayName ?? packageJSON.name;
        cmds.forEach((m) => cmd2Metadata.set(m.command, { ...m, extensionName }));
      }
    }

    const cmdMetadata: CommandMetadata[] = [];
    for (const command of await vscode.commands.getCommands(true)) {
      const metadata = cmd2Metadata.get(command);
      cmdMetadata.push(metadata ?? { command });
    }

    return Object.freeze(cmdMetadata);
  }
}
