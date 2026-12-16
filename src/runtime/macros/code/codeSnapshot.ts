import * as vscode from 'vscode';
import { Lazy } from '../../../common/lazy';
import { MacroLanguageId } from '../macroLanguage';
import { MacroSnapshot } from '../macroSnapshot';
import { CodeMacroId } from './codeMacroId';
import { CodeMacroOptions, parseCodeMacroOptions } from './codeMacroOptions';
import { transpileOrThrow } from './typescript/transpilation';

export class CodeSnapshot extends MacroSnapshot<CodeMacroId> {
  public readonly content: string;
  private readonly executableCodeCache: Lazy<string | Error>;
  private readonly optionsCache: Lazy<CodeMacroOptions>;

  declare public readonly macroLanguageId: MacroLanguageId;

  constructor(
    document: vscode.TextDocument,
    macroName: string,
    macroId: CodeMacroId,
    macroLanguageId: MacroLanguageId,
  ) {
    super(macroId, document.uri, macroName, macroLanguageId, document.version);
    this.content = document.getText();
    this.executableCodeCache = new Lazy(() => {
      if (this.macroLanguageId !== 'typescript') {
        return this.content.trimEnd();
      }
      try {
        return transpileOrThrow(this.content, this.macroUri);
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
