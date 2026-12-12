import * as vscode from 'vscode';
import { Context } from '../../context';
import { getExecutionId } from '../../runtime/execution/executionId';
import { MacroReplTerminal } from './macroReplTerminal';

const MACROS_DARK = 'resources/images/macros-dark.svg';
const MACROS_LIGHT = 'resources/images/macros-light.svg';

export class MacroReplTerminalManager {
  private readonly darkIconUri: vscode.Uri;
  private readonly lightIconUri: vscode.Uri;

  public constructor(
    private readonly context: Context,
    private replIndex = 1,
  ) {
    this.darkIconUri = vscode.Uri.file(this.context.extensionContext.asAbsolutePath(MACROS_DARK));
    this.lightIconUri = vscode.Uri.file(this.context.extensionContext.asAbsolutePath(MACROS_LIGHT));
  }

  public createTerminal(): vscode.Terminal {
    const pty = new MacroReplTerminal(this.context, getExecutionId('macro-repl', this.replIndex++));

    const terminal = vscode.window.createTerminal({
      name: 'macro',
      pty,
      iconPath: {
        light: this.lightIconUri,
        dark: this.darkIconUri,
      },
    });

    pty.onDidClose(() => terminal.dispose());
    return terminal;
  }
}
