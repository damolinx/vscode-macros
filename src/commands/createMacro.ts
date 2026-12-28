import * as vscode from 'vscode';
import { AgentProvider } from '../common/ai/agentProvider';
import { launchAgent, hasAvailableAgents, resolveAgent } from '../common/ai/agents';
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

interface ContentOptions {
  agent?: AgentProvider;
  content?: string;
}

interface CreateMacroOptions extends ContentOptions {
  documentOptions?: vscode.TextDocumentShowOptions;
  languageId?: MacroLanguageId;
}

export async function createMacro(
  context: Context,
  locator?: UriLocator,
  { agent, content, documentOptions, languageId }: CreateMacroOptions = {},
): Promise<vscode.TextDocument | undefined> {
  languageId ??= context.configuration.value('templateDefaultLanguage', PreferredMacroLanguage.id);

  if (content === undefined) {
    const result = await getTemplateContent(context, languageId);
    if (!result) {
      return;
    }
    content = result.content;
    agent = result.agent;
  }

  let uri: vscode.Uri | undefined;
  if (locator !== undefined) {
    const parentUri = resolveUri(locator);
    uri = isUntitled(parentUri) ? undefined : await createUntitledUri(parentUri, languageId);
  }

  let document: vscode.TextDocument;
  if (uri) {
    document = await vscode.workspace.openTextDocument(uri);
    const editor = await vscode.window.showTextDocument(document, documentOptions);
    if (content) {
      await editor.edit((editBuilder) => editBuilder.insert(new vscode.Position(0, 0), content));
    }
  } else {
    document = await vscode.workspace.openTextDocument({ content, language: languageId });
    await vscode.window.showTextDocument(document, documentOptions);
  }

  if (agent) {
    void launchAgent(context, agent, document, { mode: 'create' });
  }
  return document;
}

export async function updateEditor(
  context: Context,
  locator?: UriLocator,
  { agent, content }: ContentOptions = {},
): Promise<void> {
  const editor = await (locator ? showTextDocument(resolveUri(locator)) : activeMacroEditor(false));
  if (!editor || !isMacroLanguage(editor.document.languageId)) {
    return;
  }

  if (content === undefined) {
    const result = await getTemplateContent(context, editor.document.languageId);
    if (!result) {
      return;
    }
    content = result.content;
    agent = result.agent;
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

  if (agent) {
    void launchAgent(context, agent, editor.document, { mode: 'create' });
  }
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
): Promise<{ content: string; agent?: AgentProvider } | undefined> {
  const templates = await loadTemplates(context, languageId);
  const items: (vscode.QuickPickItem & { load?: () => Promise<string>; useAgent?: boolean })[] =
    createGroupedQuickPickItems(templates, {
      groupBy: (template) => template.category ?? '',
      itemBuilder: ({ description, label, load }) => ({
        detail: description,
        label,
        load,
      }),
    });

  if (hasAvailableAgents(context)) {
    items.unshift(
      {
        label: '$(sparkle) Create with Agent …',
        detail: 'Work with a Chat Agent to author your macro',
        alwaysShow: true,
        useAgent: true,
        load: async () => '',
      },
      { label: '', kind: vscode.QuickPickItemKind.Separator },
    );
  }

  const { name } = resolveMacroLanguage(languageId);
  const selectedItem = await vscode.window.showQuickPick(items, {
    matchOnDescription: true,
    matchOnDetail: true,
    placeHolder: `Select a ${name} template`,
  });
  if (!selectedItem?.load) {
    return;
  }

  const agent = selectedItem.useAgent ? await resolveAgent(context) : undefined;
  if (selectedItem.useAgent && !agent) {
    return;
  }

  return {
    content: await selectedItem.load(),
    agent,
  };
}
