// import * as vscode from 'vscode';
// import { Context } from '../../context';
// import { parentUri, resolveUri, UriLocator } from '../../common/uri';
// import { selectSourceDirectory } from '../../common/ui/selectMacroFile';
// import { readFile } from '../../common/resources';
// import { LazyDisposable } from '../../common/lazy';
// import { isFeatureMacroFile } from '../../runtime/macros/macroLanguages';

// export const AUTO_VERIFY_SETTING = 'macros.sourceDirectoriesVerification';
// export const GLOBALS_RESOURCE = 'api/global.d.ts';
// export const JSCONFIG_RESOURCE = 'api/jsconfig.json';

// export function registerSourceDirectoryVerifier(context: Context): void {
//   const verifiedPaths = new Set<string>();
//   const onDidChangeActiveTextEditorDisposable = new LazyDisposable(() =>
//     vscode.window.onDidChangeActiveTextEditor(async (editor) => {
//       const uri = editor?.document.uri;
//       if (
//         uri?.scheme !== 'file' ||
//         verifiedPaths.has(uri.toString()) ||
//         !isFeatureMacroFile(uri) ||
//         !context.sources.resolveFor(uri)
//       ) {
//         return;
//       }
//       verifiedPaths.add(uri.fsPath);

//       const parent = parentUri(uri);
//       if (verifiedPaths.has(parent.fsPath)) {
//         return;
//       }
//       verifiedPaths.add(parent.fsPath);

//       await setupSourceDirectory(context, parent, true);
//     }),
//   );

//   context.disposables.push(
//     onDidChangeActiveTextEditorDisposable,
//     vscode.workspace.onDidChangeConfiguration((e) => {
//       if (e.affectsConfiguration(AUTO_VERIFY_SETTING)) {
//         if (isSettingEnabled()) {
//           onDidChangeActiveTextEditorDisposable.initialize();
//         } else {
//           onDidChangeActiveTextEditorDisposable.reset();
//           verifiedPaths.clear();
//         }
//       }
//     }),
//   );

//   if (isSettingEnabled()) {
//     onDidChangeActiveTextEditorDisposable.initialize();
//   }

//   function isSettingEnabled(): boolean {
//     return vscode.workspace.getConfiguration().get(AUTO_VERIFY_SETTING, true);
//   }
// }

// export async function setupSourceDirectory(
//   context: Context,
//   locator?: UriLocator,
//   suppressNotifications?: true,
// ): Promise<void> {
//   const uri = locator ? resolveUri(locator) : await selectSourceDirectory(context.sources);
//   if (!uri) {
//     return;
//   }

//   context.log.debug('Verifying development files', vscode.workspace.asRelativePath(uri));
//   const encoder = new TextEncoder();
//   const edit = new vscode.WorkspaceEdit();
//   const updatingFiles = (
//     await Promise.all([
//       update(uri, GLOBALS_RESOURCE, 'global.d.ts'),
//       update(uri, JSCONFIG_RESOURCE, 'jsconfig.json'),
//     ])
//   ).some((result) => result);

//   if (!updatingFiles) {
//     context.log.info('All development files are up-to-date');
//     if (!suppressNotifications) {
//       vscode.window.showInformationMessage('All files are up-to-date.');
//     }
//     return;
//   }

//   const result = await vscode.workspace.applyEdit(edit);
//   if (!suppressNotifications) {
//     if (result) {
//       context.log.info('Updated development files to the latest version —', uri.fsPath);
//       vscode.window.showInformationMessage('Updated files to the latest version.');
//     } else {
//       context.log.error('Failed to update development files —', uri.fsPath);
//       vscode.window.showErrorMessage(`Could not update ${uri.fsPath}`);
//     }
//   }

//   async function update(uri: vscode.Uri, source: string, target: string): Promise<boolean> {
//     const [currentContents, newContents] = await Promise.all([
//       vscode.workspace.openTextDocument(vscode.Uri.joinPath(uri, target)).then(
//         (d) => d.getText(),
//         () => '',
//       ),
//       readFile(context.extensionContext, source),
//     ]);
//     if (currentContents === newContents) {
//       return false;
//     }

//     const updatedUri = vscode.Uri.joinPath(uri, target);
//     edit.createFile(updatedUri, {
//       overwrite: true,
//       contents: encoder.encode(newContents),
//     });

//     context.log.debug('  Updating', vscode.workspace.asRelativePath(updatedUri));
//     return true;
//   }
// }
