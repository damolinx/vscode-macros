import * as vscode from 'vscode';
import * as path from 'path';
import { posix } from 'path/posix';

export type PathLike = string | vscode.Uri;
export type UriLocator = vscode.Uri | { uri: vscode.Uri };

/**
 * Checks if two URIs should be considered equal.
 */
export function areUriEqual(locatorA: UriLocator, locatorB: UriLocator): boolean {
  const a = resolveUri(locatorA);
  const b = resolveUri(locatorB);
  return (
    a.scheme === b.scheme &&
    a.authority === b.authority &&
    normalizePathForComparison(a) === normalizePathForComparison(b)
  );
}

/**
 * Check if {@param uri} supports file system operations.
 */
export function isFileSystemBacked(uri: vscode.Uri): boolean {
  return isFileUri(uri) || (process.platform === 'win32' && uri.scheme === 'vscode-remote');
}

/**
 * Check if {@param uri} uses the `file` URI scheme.
 */
export function isFileUri(uri: vscode.Uri): boolean {
  return uri.scheme === 'file';
}

/**
 * Check if {@link parent} is a parent of {@link candidate}.
 */
export function isParent(
  parent: vscode.Uri,
  candidate: vscode.Uri,
  options?: { mustBeImmediate?: true },
): boolean {
  if (parent.scheme !== candidate.scheme || parent.authority !== candidate.authority) {
    return false;
  }

  let normalizedParent: string;
  let normalizedCandidateParent: string;
  let sep: string;

  if (isFileUri(parent)) {
    normalizedParent = normalizePathForComparison(parent);
    normalizedCandidateParent = normalizePathForComparison(vscode.Uri.joinPath(candidate, '..'));
    sep = path.sep;
  } else {
    normalizedParent = parent.path;
    normalizedCandidateParent = posix.dirname(candidate.path);
    sep = posix.sep;
  }

  return (
    normalizedParent === normalizedCandidateParent ||
    (!options?.mustBeImmediate && normalizedCandidateParent.startsWith(normalizedParent + sep))
  );
}

/**
 * Check if {@link locator} describes an `untitled:` document.
 */
export function isUntitled(locator: UriLocator): boolean {
  return resolveUri(locator).scheme === 'untitled';
}

// DO NOT export
function normalizePathForComparison(uri: vscode.Uri): string {
  return isFileUri(uri) && process.platform === 'win32' ? uri.fsPath.toLowerCase() : uri.fsPath;
}

/**
 * Match VS Code behavior of upcasing drive letter.
 */
export function normalizeFsPath({ fsPath }: vscode.Uri): string {
  return process.platform === 'win32' && fsPath.length > 1
    ? fsPath[0].toUpperCase() + fsPath.slice(1)
    : fsPath;
}

/**
 * Get parent URI.
 */
export function parentUri(locator: UriLocator): vscode.Uri {
  const uri = resolveUri(locator);
  return vscode.Uri.joinPath(uri, '..');
}

/**
 * Converts a string that represents a path or a URI into a {@link vscode.Uri}
 * instance. This in particular handles Windows paths that confuse the
 * {@link vscode.Uri.parse} method.
 */
export function resolveAsUri(pathOrUri: string): vscode.Uri {
  const candidate = vscode.Uri.parse(pathOrUri);
  return candidate.scheme.length > 1 ? candidate : vscode.Uri.file(pathOrUri);
}

/**
 * Resolve {@link locator} into a {@link vscode.Uri} instance.
 */
export function resolveUri(locator: UriLocator): vscode.Uri {
  return locator instanceof vscode.Uri ? locator : locator.uri;
}

/**
 * Return the last portion of a path. Similar to the Unix basename command.
 */
export function uriBasename(pathOrUri: PathLike, removeExt?: true | string): string {
  return pathOrUri instanceof vscode.Uri
    ? posix.basename(
        pathOrUri.path,
        removeExt && (typeof removeExt === 'string' ? removeExt : path.extname(pathOrUri.path)),
      )
    : path.basename(
        pathOrUri,
        removeExt && (typeof removeExt === 'string' ? removeExt : path.extname(pathOrUri)),
      );
}
