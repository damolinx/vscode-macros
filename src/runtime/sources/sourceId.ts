import * as vscode from 'vscode';
import { createIdFromUri, Id } from '../id';

export type SourceId = Id<'source'>;

export function getSourceId(uri: vscode.Uri): SourceId {
  return createIdFromUri<SourceId>(uri);
}
