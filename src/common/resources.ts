import * as vscode from 'vscode';
import * as fs from 'fs';

/**
 * Read file from packaged `resources/` files.
 */
export async function readFile(
  context: vscode.ExtensionContext,
  ...pathSegments: string[]
): Promise<string> {
  const uri = vscode.Uri.joinPath(context.extensionUri, 'resources', ...pathSegments);
  const content = await fs.promises.readFile(uri.fsPath, 'utf8');
  return content;
}
