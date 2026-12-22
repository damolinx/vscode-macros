import * as vscode from 'vscode';
import { get } from 'https';
import { formatDisplayUri } from '../common/format';
import { exists } from '../common/fsEx';
import { MacroFilter } from '../common/ui/macroOpenDialog';
import { isUntitled, parentUri, resolveUri, uriBasename, UriLocator } from '../common/uri';
import { revealUriInOS, saveTextEditor } from '../common/vscodeEx';
import { Context } from '../context';
import { FeatureMacroDocumentSelector } from '../runtime/macros/macroSelectors';

const DOWNLOAD_ASSET_CMD_ID = '_macros.downloadAsset';

export function registerDTSCodeActionProvider(context: Context): void {
  context.disposables.push(
    vscode.commands.registerCommand(
      DOWNLOAD_ASSET_CMD_ID,
      (assetUri: vscode.Uri, locator: UriLocator) => downloadAsset(context, assetUri, locator),
    ),
  );

  context.disposables.push(
    vscode.languages.registerCodeActionsProvider(
      FeatureMacroDocumentSelector,
      new DTSCodeActionProvider(),
    ),
  );
}

/**
 * Provides a code action to download .d.ts files locally.
 */
export class DTSCodeActionProvider implements vscode.CodeActionProvider {
  provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range,
    _context: vscode.CodeActionContext,
  ): vscode.CodeAction[] {
    const urlRange = document.getWordRangeAtPosition(range.start, /https?:\/\/[^\s]+\.d\.ts$/g);
    if (!urlRange) {
      return [];
    }

    const url = document.getText(urlRange);
    const downloadAction = new vscode.CodeAction('Download .d.ts file');
    downloadAction.command = {
      title: downloadAction.title,
      command: DOWNLOAD_ASSET_CMD_ID,
      arguments: [vscode.Uri.parse(url), document.uri],
    };
    return [downloadAction];
  }
}

const NO_OPTION: vscode.MessageItem = { title: 'No', isCloseAffordance: true };
const YES_OPTION: vscode.MessageItem = { title: 'Yes' };

export async function downloadAsset(
  context: Context,
  assetUri: vscode.Uri,
  locator: UriLocator,
): Promise<vscode.Uri | undefined> {
  const targetDownloadDir = await getDownloadLocation(resolveUri(locator));
  if (!targetDownloadDir) {
    return;
  }

  const targetDownloadUri = vscode.Uri.joinPath(targetDownloadDir, uriBasename(assetUri));
  if (
    (await exists(targetDownloadUri, vscode.FileType.File)) &&
    (await vscode.window.showWarningMessage(
      'Do you want to override existing file?',
      {
        modal: true,
        detail: formatDisplayUri(targetDownloadUri),
      },
      YES_OPTION,
      NO_OPTION,
    )) !== YES_OPTION
  ) {
    return;
  }

  const targetAssetUri = convertGitHubUrlToDownload(assetUri);
  const content = await new Promise<Buffer | undefined>((resolve, reject) => {
    get(targetAssetUri.toString(), (res) => {
      const data: Buffer[] = [];
      if (res.statusCode === 200) {
        res.on('data', (chunk) => data.push(chunk)).on('end', () => resolve(Buffer.concat(data)));
      } else {
        const msg = `Failed to download asset - HTTP ${res.statusCode} ${res.statusMessage}`;
        context.log.error(msg, '-', targetAssetUri.toString(true));
        reject(new Error(msg));
      }
    }).on('error', (err) => {
      context.log.error(err);
      reject(err);
    });
  });
  if (!content) {
    vscode.window.showErrorMessage(`Failed to download asset: ${targetAssetUri.toString(true)}`);
    return;
  }

  const formattedUri = formatDisplayUri(targetDownloadUri);
  await vscode.workspace.fs.writeFile(targetDownloadUri, content);
  context.log.info('DownloadAsset:', assetUri, '->', formattedUri);
  void vscode.window
    .showInformationMessage(`Downloaded: ${formattedUri}`, 'Reveal')
    .then((option) => {
      if (option === 'Reveal') {
        context.log.info('DownloadAsset: Reveal path', formattedUri);
        void revealUriInOS(targetDownloadUri);
      }
    });
  return targetDownloadUri;
}

function convertGitHubUrlToDownload(uri: vscode.Uri): vscode.Uri {
  let updatedUri = uri;
  if (uri.authority === 'github.com') {
    updatedUri = uri.with({
      authority: 'raw.githubusercontent.com',
      path: uri.path.replace('/blob/', '/'),
    });
  }
  return updatedUri;
}

async function getDownloadLocation(macroUri: vscode.Uri): Promise<vscode.Uri | undefined> {
  let targetUri: vscode.Uri | undefined = macroUri;
  if (isUntitled(macroUri)) {
    const result = await vscode.window.showInformationMessage(
      'Would you like to save your macro?',
      {
        modal: true,
        detail:
          'Downloaded files are saved next to the macro file. Save this untitled macro to choose a location.',
      },
      YES_OPTION,
      NO_OPTION,
    );

    if (result?.title === 'Yes') {
      const editor = await saveTextEditor(vscode.window.activeTextEditor!, {
        filters: MacroFilter,
      });
      targetUri = editor?.document.uri;
    } else {
      targetUri = undefined;
    }
  }

  return targetUri && parentUri(targetUri);
}
