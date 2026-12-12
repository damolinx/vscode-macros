import * as vscode from 'vscode';
import { uriBasename } from '../../../common/uri';
import { Macro } from '../macro';
import { MacroLanguageId } from '../macroLanguage';
import { resolveMacroFile } from '../macroLanguages';
import { getCodeMacroId, CodeMacroId } from './codeMacroId';
import { CodeSnapshot } from './codeSnapshot';

export class CodeMacro extends Macro<CodeMacroId> {
  private _name?: string;
  private _snapshot?: CodeSnapshot;

  constructor(
    public readonly languageId: MacroLanguageId,
    uri: vscode.Uri,
    id = getCodeMacroId(uri),
  ) {
    super(id, uri);
  }

  public get name(): string {
    this._name ??= uriBasename(this.uri, resolveMacroFile(this.uri)?.extension ?? true);
    return this._name;
  }

  public async getSnapshot(): Promise<CodeSnapshot> {
    const document = await vscode.workspace.openTextDocument(this.uri);
    if (this._snapshot?.version !== document.version) {
      this._snapshot = new CodeSnapshot(document, this.id);
    }
    return this._snapshot;
  }
}
