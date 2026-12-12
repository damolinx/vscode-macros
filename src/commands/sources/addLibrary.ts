// import * as vscode from 'vscode';
// import { Context } from '../../context';
// import { resolveUri, UriLocator } from '../../common/uri';
// import { formatDisplayUri } from '../../common/format';
// import { setupSourceDirectory } from './setupSourceDirectory';

// export async function addSource(context: Context, locator?: UriLocator): Promise<void> {
//   const uri = locator ? resolveUri(locator) : await pickFolder();
//   if (!uri) {
//     return;
//   }

//   const [addResult, _setupResult] = await Promise.allSettled([
//     context.sources.addLibrary(uri),
//     setupSourceDirectory(context, uri, true),
//   ]);

//   if (addResult.status === 'fulfilled') {
//     const { added, target } = addResult.value;
//     context.log.info(
//       added ? 'Added folder' : 'Folder already registered',
//       vscode.ConfigurationTarget[target],
//       formatDisplayUri(uri),
//     );
//   } else {
//     context.log.error('Failed to add folder', formatDisplayUri(uri), addResult.reason);
//     vscode.window.showErrorMessage(`Failed to add folder. ${addResult.reason}`);
//   }
// }

// async function pickFolder(): Promise<vscode.Uri | undefined> {
//   const selection = await vscode.window.showOpenDialog({
//     canSelectFolders: true,
//     canSelectFiles: false,
//     openLabel: 'Select Folder',
//   });
//   return selection?.at(0);
// }
