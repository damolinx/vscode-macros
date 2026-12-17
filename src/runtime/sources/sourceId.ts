import * as vscode from 'vscode';
import { getIdFromUri, Id } from '../id';

export type SourceId = Id<'source'>;

export function getSourceId(uri: vscode.Uri): SourceId {
  return getIdFromUri<SourceId>(uri);
}
