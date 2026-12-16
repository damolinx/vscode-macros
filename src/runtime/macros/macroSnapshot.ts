import * as vscode from 'vscode';
import { ExecutionOptions } from '../execution/executionOptions';
import { MacroId } from './macroId';
import { MacroLanguageId } from './macroLanguage';

export abstract class MacroSnapshot<TMacroId extends MacroId = MacroId> {
  protected constructor(
    public readonly macroId: TMacroId,
    public readonly macroUri: vscode.Uri,
    public readonly macroName: string,
    public readonly macroLanguageId?: MacroLanguageId,
    public readonly version?: number,
  ) {}

  /**
   * Gets executable representation of {@link content}.
   */
  public abstract get executableCode(): string;

  /**
   * Snapshot contents.
   */
  public abstract get content(): string;

  /**
   * Snapshot execution options.
   */
  public abstract get options(): ExecutionOptions;
}
