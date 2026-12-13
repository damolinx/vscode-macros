import * as vscode from 'vscode';
import { ExecutionOptions } from '../execution/executionOptions';
import { MacroId } from './macroId';

export abstract class MacroSnapshot<TMacroId extends MacroId> {
  protected constructor(
    public readonly macroId: TMacroId,
    public readonly uri: vscode.Uri,
    public readonly version?: number,
  ) {}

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
