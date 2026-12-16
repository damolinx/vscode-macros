import * as vscode from 'vscode';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { MacroSnapshot } from '../macros/macroSnapshot';
import { ExecutionId } from './executionId';

export class Execution<
  TMacroId extends MacroId = MacroId,
  TSnapshot extends MacroSnapshot<TMacroId> = MacroSnapshot<TMacroId>,
>
  implements vscode.Disposable
{
  private _startedOn?: number;
  private readonly cts: vscode.CancellationTokenSource;
  public readonly macroDisposables: vscode.Disposable[];

  public constructor(
    public readonly id: ExecutionId,
    public readonly macro: Macro<TMacroId>,
    public readonly snapshot: TSnapshot,
    public readonly startup: boolean,
  ) {
    this.cts = new vscode.CancellationTokenSource();
    this.macroDisposables = [];
  }

  public dispose(): void {
    for (const disposable of this.macroDisposables) {
      disposable.dispose();
    }
    this.cts.dispose();
  }

  public cancel(): void {
    this.cts.cancel();
  }

  public get cancellationToken(): vscode.CancellationToken {
    return this.cts.token;
  }

  public markStarted(): void {
    this._startedOn ??= Date.now();
  }

  public get startedOn(): number | undefined {
    return this._startedOn;
  }
}
