import * as vscode from 'vscode';
import { createIdFromUri, Id } from '../../id';

export type CommandMacroId = Id<'macro.command'>;

export function getCommandMacroId(uri: vscode.Uri): CommandMacroId {
  return createIdFromUri<CommandMacroId>(uri);
}
