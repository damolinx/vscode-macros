import * as vscode from 'vscode';
import { getIdFromUri, Id } from '../../id';

export type QuickActionMacroId = Id<'macro.quickAction'>;

export function getQuickActionMacroId(uri: vscode.Uri): QuickActionMacroId {
  return getIdFromUri<QuickActionMacroId>(uri);
}
