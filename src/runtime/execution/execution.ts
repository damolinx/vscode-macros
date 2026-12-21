import * as vscode from 'vscode';
import { MacroSnapshot } from '../macros/macroSnapshot';
import { ExecutionId } from './executionId';

export class Execution<TSnapshot extends MacroSnapshot = MacroSnapshot>
  implements vscode.Disposable
{
  private _startedOn?: number;
  private readonly cts: vscode.CancellationTokenSource;
  public readonly debug?: true;
  public readonly startup?: true;
  public readonly macroDisposables: vscode.Disposable[];

  public constructor(
    public readonly id: ExecutionId,
    public readonly snapshot: TSnapshot,
    { debug, startup }: { debug?: true; startup?: true } = {},
  ) {
    this.cts = new vscode.CancellationTokenSource();
    this.debug = debug;
    this.startup = startup;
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
