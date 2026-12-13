import * as vscode from 'vscode';
import { createIdFromUri, Id } from '../../id';

export type QuickActionId = Id<'macro.quickAction'>;

export function getQuickActionId(uri: vscode.Uri): QuickActionId {
  return createIdFromUri<QuickActionId>(uri);
}
