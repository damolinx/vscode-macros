import * as vscode from 'vscode';
import { createMacro, updateEditor } from '../commands/createMacro';
import { Context } from '../context';
import { formatDisplayUri } from '../common/format';
import { MacroLanguageId } from '../runtime/macros/macroLanguage';

export const CREATE_MACRO_TOOL_ID = 'macros_writeMacro';

export function registerMacroContentTool(context: Context): void {
  const tool = new CreateMacroContentTool(context);
  context.extensionContext.subscriptions.push(
    vscode.lm.registerTool(CREATE_MACRO_TOOL_ID, tool),
  );
}

export interface CreateMacroContentArgs {
  content: string;
  languageId?: MacroLanguageId;
  uri?: string;
}

export class CreateMacroContentTool implements vscode.LanguageModelTool<CreateMacroContentArgs> {
  constructor(private readonly context: Context) {}

  public async invoke(
    options: vscode.LanguageModelToolInvocationOptions<CreateMacroContentArgs>,
    _token: vscode.CancellationToken,
  ): Promise<vscode.LanguageModelToolResult> {
    const { content, languageId, uri } = options.input;

    if (uri) {
      const targetUri = vscode.Uri.parse(uri);
      await updateEditor(this.context, targetUri, { content });
      return new vscode.LanguageModelToolResult([
        new vscode.LanguageModelTextPart(`Updated macro at ${formatDisplayUri(targetUri)}`),
      ]);
    }

    const doc = await createMacro(this.context, undefined, { content, languageId });
    return new vscode.LanguageModelToolResult([
      new vscode.LanguageModelTextPart(
        doc ? `Created macro at ${formatDisplayUri(doc.uri)}` : 'Failed to create macro',
      ),
    ]);
  }
}
