import * as vscode from 'vscode';
import * as path from 'path';
import { posix } from 'path/posix';

export type PathLike = string | vscode.Uri;
export type UriLocator = vscode.Uri | { uri: vscode.Uri };

/**
 * Checks if two URIs should be considered equal.
 */
export function areUriEqual(a: UriLocator, b: UriLocator): boolean {
  const aUri = resolveUri(a);
  const bUri = resolveUri(b);
  return (
    aUri.scheme === bUri.scheme &&
    aUri.authority === bUri.authority &&
    (isFileUri(aUri)
      ? getComparableFsPath(aUri) === getComparableFsPath(bUri)
      : aUri.path === bUri.path)
  );
}

// Internal helper that normalizes fsPath values for equality checks.
function getComparableFsPath(uri: vscode.Uri): string {
  return isFileUri(uri) && process.platform === 'win32' ? uri.fsPath.toLowerCase() : uri.fsPath;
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
 * Check if {@link parentUri} is a parent of {@link uri}.
 */
export function isParent(
  parentUri: vscode.Uri,
  uri: vscode.Uri,
  options?: { mustBeImmediate?: true },
): boolean {
  if (parentUri.scheme !== uri.scheme || parentUri.authority !== uri.authority) {
    return false;
  }

  let normalizedParent: string;
  let normalizedCandidateParent: string;
  let sep: string;

  if (isFileUri(parentUri)) {
    normalizedParent = getComparableFsPath(parentUri);
    normalizedCandidateParent = getComparableFsPath(vscode.Uri.joinPath(uri, '..'));
    sep = path.sep;
  } else {
    normalizedParent = parentUri.path;
    normalizedCandidateParent = posix.dirname(uri.path);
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

/**
 * Match VS Code's fsPath formatting behavior by normalizing the drive letter
 * casing on Windows.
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
export function resolveAsUri(pathOrUriStr: string): vscode.Uri {
  const uri = vscode.Uri.parse(pathOrUriStr);
  return uri.scheme.length > 1 ? uri : vscode.Uri.file(pathOrUriStr);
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
