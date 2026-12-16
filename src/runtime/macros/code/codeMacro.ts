import * as vscode from 'vscode';
import { uriBasename } from '../../../common/uri';
import { Macro } from '../macro';
import { MacroLanguageId } from '../macroLanguage';
import { resolveMacroFileExtension } from '../macroLanguages';
import { getCodeMacroId, CodeMacroId } from './codeMacroId';
import { CodeSnapshot } from './codeSnapshot';

export class CodeMacro extends Macro<CodeMacroId> {
  private _name?: string;
  private snapshot?: CodeSnapshot;

  declare public readonly languageId: MacroLanguageId;

  public override get name(): string {
    this._name ??= uriBasename(this.uri, resolveMacroFileExtension(this.uri) ?? true);
    return this._name;
  }

  public override async getSnapshot(): Promise<CodeSnapshot> {
    const document = await vscode.workspace.openTextDocument(this.uri);
    if (this.snapshot?.version !== document.version) {
      this.snapshot = new CodeSnapshot(document, this.name, this.id, this.languageId);
    }
    return this.snapshot;
  }

  public static create(uri: vscode.Uri, languageId: MacroLanguageId): CodeMacro {
    return new CodeMacro(getCodeMacroId(uri), uri, languageId);
  }
}
