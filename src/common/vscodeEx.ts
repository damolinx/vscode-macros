import * as vscode from 'vscode';
import { areUriEqual } from './uri';

export async function createTextDocument(
  options?: vscode.TextDocumentShowOptions & {
    content?: string;
    languageId?: string;
    uri?: vscode.Uri;
  },
): Promise<vscode.TextDocument> {
  let document: vscode.TextDocument;

  const { uri, content, languageId, ...showOptions } = options ?? {};
  if (uri) {
    document = await vscode.workspace.openTextDocument(uri);

    const editor = await showTextDocument(document.uri, showOptions);
    if (content !== undefined) {
      await editor.edit((builder) => builder.insert(new vscode.Position(0, 0), content));
    }
  } else {
    document = await vscode.workspace.openTextDocument({
      content,
      language: languageId,
    });

    await showTextDocument(document.uri, showOptions);
  }

  return document;
}

export async function revealUriInOS(uri: vscode.Uri) {
  const cmd = vscode.env.remoteName === 'wsl' ? 'remote-wsl.revealInExplorer' : 'revealFileInOS';
  await vscode.commands.executeCommand(cmd, uri);
}

// Saving an editor with an untitled document will return a new editor, which
// is confusing. This method will return the proper editor after saving.
export async function saveTextEditor(
  editor: vscode.TextEditor,
  optionsOrUri?: vscode.SaveDialogOptions | vscode.Uri,
): Promise<vscode.TextEditor | undefined> {
  let savedEditor: vscode.TextEditor | undefined;
  if (editor.document.isUntitled) {
    const targetUri =
      optionsOrUri instanceof vscode.Uri
        ? optionsOrUri
        : await vscode.window.showSaveDialog(optionsOrUri);
    if (targetUri) {
      await vscode.workspace.fs.writeFile(targetUri, Buffer.from(editor.document.getText()));
      await vscode.commands.executeCommand('workbench.action.revertAndCloseActiveEditor');
      savedEditor = await showTextDocument(targetUri);
    }
  } else {
    await editor.document.save();
    savedEditor = editor;
  }

  return savedEditor;
}

// Opens `uri` in an editor but prevents opening multiple editors.
export async function showTextDocument(
  uri: vscode.Uri,
  options?: vscode.TextDocumentShowOptions,
): Promise<vscode.TextEditor> {
  const alreadyOpenEditor = vscode.window.visibleTextEditors.find((editor) =>
    areUriEqual(editor.document, uri),
  );

  const editor = await vscode.window.showTextDocument(uri, {
    preview: false,
    viewColumn: alreadyOpenEditor?.viewColumn,
    ...options,
  });

  return editor;
}
