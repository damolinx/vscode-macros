import * as vscode from 'vscode';
import { MACROS_DEBUG_ATTACH } from './commands/debugMacro';
import { hasAvailableAgents } from './common/ai/agents';
import { areUriEqual } from './common/uri';
import { Context } from './context';
import { resolveMacroFile } from './runtime/macros/macroLanguages';

export function registerContextValueHandlers(context: Context): void {
  void registerAgent(context);
  void registerInDebugMode(context);
  void registerMruSet(context);
  void registerSupported(context);
}

async function registerAgent(context: Context): Promise<void> {
  const contextKey = 'macros:hasAvailableAgents';
  const hasAgents = hasAvailableAgents(context);
  if (hasAgents) {
    await setContextValue(contextKey, hasAgents);
  }
}

async function registerInDebugMode(context: Context): Promise<void> {
  const contextKey = 'macros:inDebugMode';
  const inDebugMode = process.env[MACROS_DEBUG_ATTACH]?.trim();
  if (inDebugMode) {
    context.log.info('Running in Debug Mode');
    await setContextValue(contextKey, inDebugMode);
  }
}

function registerMruSet(context: Context): void {
  const contextKey = 'macros:mruSet';

  context.disposables.push(
    context.executions.onExecutionStart(async ({ snapshot: { macroId, macroUri } }) => {
      context.mruMacro = { id: macroId, uri: macroUri };
      await setContextValue(contextKey, true);
    }),
  );
}

async function registerSupported(context: Context): Promise<void> {
  const supportedExtKey = 'macros:supportedFeatureExt';
  const supportedLangKey = 'macros:supportedEditorLangId';

  const editor = vscode.window.activeTextEditor;
  setSupportedFromEditor(editor);

  context.disposables.push(
    // This is needed to support changing Language on current editor
    vscode.workspace.onDidOpenTextDocument(({ uri }) => {
      const editor = vscode.window.activeTextEditor;
      if (editor && areUriEqual(uri, editor.document.uri)) {
        setSupportedFromEditor(editor);
      }
    }),
    vscode.window.onDidChangeActiveTextEditor((editor) => setSupportedFromEditor(editor)),
  );

  async function setSupportedFromEditor(editor?: vscode.TextEditor): Promise<void> {
    const fileInfo = editor && resolveMacroFile(editor.document.uri);
    const supportedLangId = !!fileInfo;
    const supportedFeatureExt =
      supportedLangId &&
      (fileInfo.featureMacro ||
        !!context.sources.getSourceFor(editor.document.uri, { excludeNonCanonical: true }));

    await Promise.all([
      setContextValue(supportedExtKey, supportedFeatureExt),
      setContextValue(supportedLangKey, supportedLangId),
    ]);
  }
}

export async function setContextValue<T>(contextKey: string, arg: T): Promise<void> {
  await vscode.commands.executeCommand('setContext', contextKey, arg);
}
