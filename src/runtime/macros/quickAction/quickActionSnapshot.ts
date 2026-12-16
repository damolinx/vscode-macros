import * as vscode from 'vscode';
import { ExecuteCommand } from '../../../api/executeCommands';
import { ExecutionOptions } from '../../execution/executionOptions';
import { MacroValidationError } from '../../execution/macroValidationError';
import { MacroSnapshot } from '../macroSnapshot';
import { QuickAction } from './quickActionDefinitions';
import { QuickActionId } from './quickActionMacroId';

export class QuickActionSnapshot extends MacroSnapshot<QuickActionId> {
  private _executableCode?: string | Error;
  public readonly content: string;
  public readonly options: ExecutionOptions;

  constructor(
    macroId: QuickActionId,
    macroUri: vscode.Uri,
    macroName: string,
    public readonly quickAction: QuickAction,
  ) {
    super(macroId, macroUri, macroName);
    this.content = '';
    this.options = {};
  }

  /**
   * Gets JavaScript executable representation of {@link quickAction}.
   */
  public get executableCode(): string {
    this._executableCode ??= this.convertToJavaScript();
    if (this._executableCode instanceof Error) {
      throw this._executableCode;
    }

    return this._executableCode;
  }

  private convertToJavaScript(): string | Error {
    if (!this.quickAction.commands?.length) {
      return new MacroValidationError(
        `Quick Action '${this.macroName}' cannot run because it contains no commands.`,
        this.macroId,
      );
    }

    const args = this.quickAction.commands
      ?.map((command) => {
        if (typeof command === 'string') {
          return JSON.stringify(command);
        }

        const { command: id, ...rest } = command;
        const executeCommand: ExecuteCommand = { id, ...rest };
        return JSON.stringify(executeCommand);
      })
      .join(',\n  ');

    return `macros.commands.executeCommands(\n  ${args}\n);`;
  }
}
