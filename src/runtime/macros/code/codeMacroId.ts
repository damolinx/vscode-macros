import * as vscode from 'vscode';
import { getIdFromUri, Id } from '../../id';

export type CodeMacroId = Id<'macro.code'>;

export function getCodeMacroId(uri: vscode.Uri): CodeMacroId {
  return getIdFromUri<CodeMacroId>(uri);
}
