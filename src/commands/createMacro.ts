import * as vscode from 'vscode';
import { exists } from '../common/fsEx';
import { createGroupedQuickPickItems } from '../common/ui/groupedQuickPickItems';
import { areUriEqual, isUntitled, resolveUri, UriLocator } from '../common/uri';
import { showTextDocument } from '../common/vscodeEx';
import { Context } from '../context';
import { MacroLanguageId } from '../runtime/macros/macroLanguage';
import {
  isMacroLanguage,
  PreferredMacroLanguage,
  resolveMacroLanguage,
} from '../runtime/macros/macroLanguages';
import { loadTemplates } from '../templates/templates';
import { activeMacroEditor } from './utils';

export async function createMacro(
  context: Context,
  locator?: UriLocator,
  options?: vscode.TextDocumentShowOptions & {
    content?: string;
    languageId?: MacroLanguageId;
  },
): Promise<vscode.TextDocument | undefined> {
  const languageId =
    options?.languageId ??
    vscode.workspace
      .getConfiguration()
      .get('macros.templateDefaultLanguage', PreferredMacroLanguage.id);

  let content = options?.content;
  if (content === undefined) {
    content = await getTemplateContent(context, languageId);
    if (content == undefined) {
      return;
    }
  }

  let uri: vscode.Uri | undefined;
  if (locator !== undefined) {
    const parentUri = resolveUri(locator);
    if (!isUntitled(parentUri)) {
      uri = await createUntitledUri(parentUri, languageId);
    }
  }

  let document: vscode.TextDocument;
  if (uri) {
    document = await vscode.workspace.openTextDocument(uri);
    const editor = await vscode.window.showTextDocument(document, options);
    if (content) {
      await editor.edit((editBuilder) => editBuilder.insert(new vscode.Position(0, 0), content));
    }
  } else {
    document = await vscode.workspace.openTextDocument({ content, language: languageId });
    await vscode.window.showTextDocument(document, options);
  }
  return document;
}

export async function updateEditor(
  context: Context,
  locator?: UriLocator,
  defaultContent?: string,
): Promise<void> {
  const editor = await (locator ? showTextDocument(resolveUri(locator)) : activeMacroEditor(false));
  if (!editor) {
    return;
  }

  let content = defaultContent;
  if (content === undefined) {
    const { languageId } = editor.document;
    if (isMacroLanguage(languageId)) {
      content = await getTemplateContent(context, languageId);
    }
  }
  if (content === undefined) {
    return;
  }

  await editor.edit((editBuilder) =>
    editBuilder.replace(
      new vscode.Range(
        new vscode.Position(0, 0),
        editor.document.lineAt(editor.document.lineCount - 1).range.end,
      ),
      content,
    ),
  );
}

async function createUntitledUri(
  parentUri: vscode.Uri,
  languageId: MacroLanguageId,
  maxAttempts = 1000,
): Promise<vscode.Uri | undefined> {
  const { defaultExtension: extension } = resolveMacroLanguage(languageId);
  for (let i = 1; i <= maxAttempts; i++) {
    const candidate = vscode.Uri.joinPath(parentUri, `Untitled-${i}${extension}`);
    if (!(await exists(candidate, vscode.FileType.File))) {
      const untitledCandidate = candidate.with({ scheme: 'untitled' });
      if (!vscode.workspace.textDocuments.some(({ uri }) => areUriEqual(uri, untitledCandidate))) {
        return untitledCandidate;
      }
    }
  }

  return;
}

async function getTemplateContent(
  context: Context,
  languageId: MacroLanguageId,
): Promise<string | undefined> {
  const templates = await loadTemplates(context, languageId);
  const items = createGroupedQuickPickItems(templates, {
    groupBy: (template) => template.category ?? '',
    itemBuilder: ({ description, label, load }) => ({
      detail: description,
      label,
      load,
    }),
  });

  const { name } = resolveMacroLanguage(languageId);
  const selectedItem = await vscode.window.showQuickPick(items, {
    matchOnDescription: true,
    matchOnDetail: true,
    placeHolder: `Select a ${name} template`,
  });
  if (!selectedItem) {
    return;
  }

  const content = await selectedItem.load();
  return content;
}
