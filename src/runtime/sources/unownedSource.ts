import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';
import { createUriFromId } from '../id';
import { CodeMacro } from '../macros/code/codeMacro';
import { CodeMacroId, getCodeMacroId } from '../macros/code/codeMacroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import { isMacroFile, isMacroLanguage, resolveMacroLanguageFor } from '../macros/macroLanguages';
import { Source } from './source';

export class UnownedSource extends Source<CodeMacroId, CodeMacro> {
  public readonly supportedLanguages: readonly MacroLanguageId[];

  constructor(context: Context) {
    super(context, vscode.Uri.from({ scheme: 'unowned' }));
    this.supportedLanguages = [];
  }

  public override get canonical(): boolean {
    return false;
  }

  public override get name(): string {
    return 'Unowned';
  }

  public override createMacroId(uri: vscode.Uri): CodeMacroId | undefined {
    return this.owns(uri) ? getCodeMacroId(uri) : undefined;
  }

  public override getMacroById(id: CodeMacroId): ProviderValue<CodeMacro> {
    const uri = createUriFromId(id);
    const language = resolveMacroLanguageFor(uri);
    if (!language) {
      return;
    }

    const macro = new CodeMacro(id, uri, language.id);
    this.addMacros(macro);
    return macro;
  }

  public override owns(uri: vscode.Uri): boolean {
    return isMacroFile(uri);
  }

  public override ownsDocument(document: vscode.TextDocument): boolean {
    return isMacroLanguage(document.languageId) && this.owns(document.uri);
  }

  public override reset(): void {
    // No-op
  }
}
