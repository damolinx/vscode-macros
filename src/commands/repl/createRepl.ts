import * as vscode from 'vscode';
import { Context } from '../../context';

export async function createRepl(
  context: Context,
  preserveFocus?: boolean,
): Promise<vscode.Terminal> {
  const terminal = context.replTerminals.createTerminal();
  terminal.show(preserveFocus);
  return terminal;
}
