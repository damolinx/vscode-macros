import * as vscode from 'vscode';
import { Context } from '../../context';
import { CodeMacro } from '../macros/code/codeMacro';
import { CodeMacroId, getCodeMacroId } from '../macros/code/codeMacroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import { AllMacroLanguages, isMacroLanguage } from '../macros/macroLanguages';
import { Source } from './source';

export class UntitledSource extends Source<CodeMacroId, CodeMacro> {
  public readonly supportedLanguages: readonly MacroLanguageId[];

  constructor(context: Context) {
    super(context, vscode.Uri.from({ scheme: 'untitled' }));
    this.supportedLanguages = AllMacroLanguages.map(({ id }) => id);

    this.disposables.push(
      vscode.workspace.onDidOpenTextDocument((document) => {
        if (this.ownsDocument(document)) {
          this.addMacros(CodeMacro.create(document.uri, document.languageId as MacroLanguageId));
        }
      }),
      vscode.workspace.onDidChangeTextDocument(({ document }) => {
        if (this.ownsDocument(document)) {
          this.reportChangedMacros(getCodeMacroId(document.uri));
        }
      }),
      vscode.workspace.onDidCloseTextDocument((document) => {
        if (this.ownsDocument(document)) {
          const macroId = getCodeMacroId(document.uri);
          const executor = this.context.executions.getExecutor(macroId);
          if (executor?.executionCount) {
            const disposable = executor.onExecutionEnd(() => {
              if (executor.executionCount === 0) {
                this.removeMacros(macroId);
                disposable.dispose();
              }
            });
          } else {
            this.removeMacros(macroId);
          }
        }
      }),
    );
    this.syncUntitledEditors();
  }

  public override createMacroId(uri: vscode.Uri): CodeMacroId | undefined {
    return this.owns(uri) ? getCodeMacroId(uri) : undefined;
  }

  public override get name(): string {
    return 'Untitled';
  }

  public override owns(uri: vscode.Uri): boolean {
    return uri.scheme === this.uri.scheme;
  }

  public override ownsDocument({ languageId, uri }: vscode.TextDocument): boolean {
    return isMacroLanguage(languageId) && uri.scheme === this.uri.scheme;
  }

  public override reset(): void {
    super.reset();
    this.syncUntitledEditors();
  }

  private syncUntitledEditors() {
    this.addMacros(
      ...vscode.workspace.textDocuments
        .filter((document) => this.ownsDocument(document))
        .map(({ uri, languageId }) => CodeMacro.create(uri, languageId as MacroLanguageId)),
    );
  }
}
