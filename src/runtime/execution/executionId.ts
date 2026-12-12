import * as vscode from 'vscode';
import { Id } from '../id';

export type ExecutionId = Id<'ExecutionId'>;

export function getExecutionIdFromUri(
  uri: vscode.Uri,
  index: number,
  startup = false,
): ExecutionId {
  return getExecutionId(uri.path.split('/').slice(-2).join('/'), index, startup);
}

export function getExecutionId(name: string, index: number | string, startup = false): ExecutionId {
  const token = startup
    ? index !== 1
      ? `startup(${index})`
      : 'startup'
    : typeof index === 'string'
      ? index
      : index.toString().padStart(3, '0');

  return `${name}@${token}` as ExecutionId;
}

export function getExecutionIdDisplayName(id: ExecutionId): string {
  return id.substring(id.lastIndexOf('@'));
}

export function getExecutionIdName(id: ExecutionId): string {
  return id.substring(0, id.lastIndexOf('@'));
}

export function getExecutionIdToken(id: ExecutionId): string {
  return id.substring(id.lastIndexOf('@') + 1);
}
