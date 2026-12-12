import * as vscode from 'vscode';
import { Lazy } from '../../../common/lazy';
import { MacroSnapshot } from '../macroSnapshot';
import { CodeMacroId, getCodeMacroId } from './codeMacroId';
import { CodeMacroOptions, parseCodeMacroOptions } from './codeMacroOptions';
import { transpileOrThrow } from './typescript/transpilation';

export class CodeSnapshot extends MacroSnapshot<CodeMacroId> {
  public readonly content: string;
  private readonly executableCodeCache: Lazy<string | Error>;
  public readonly languageId: string;
  private readonly optionsCache: Lazy<CodeMacroOptions>;

  constructor(document: vscode.TextDocument, macroId = getCodeMacroId(document.uri)) {
    super(macroId, document.uri, document.version);
    this.content = document.getText();
    this.languageId = document.languageId;

    this.executableCodeCache = new Lazy(() => {
      if (this.languageId !== 'typescript') {
        return this.content.trimEnd();
      }
      try {
        return transpileOrThrow(this.content, this.uri);
      } catch (error) {
        return error instanceof Error ? error : new Error(String(error));
      }
    });
    this.optionsCache = new Lazy(() => parseCodeMacroOptions(this.content));
  }

  /**
   * Gets executable representation of {@link content}.
   * - For JavaScript, this is the code itself, end-trimmed.
   * - For TypeScript, this is the transpiled version. Transpilation result is
   *   cached, and a failed result will end on error every time.
   */
  public get executableCode(): string {
    const value = this.executableCodeCache.get();
    if (value instanceof Error) {
      throw value;
    }
    return value;
  }

  /**
   * Options parsed from {@link content}.
   */
  public override get options(): CodeMacroOptions {
    return this.optionsCache.get();
  }
}
