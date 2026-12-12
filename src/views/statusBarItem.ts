import * as vscode from 'vscode';
import { Context } from '../context';

export class StatusBarItem implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly item: vscode.StatusBarItem;

  constructor(private readonly context: Context) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
    this.item.command = 'macros.run.show';
    this.item.text = '$(run-all)';

    this.disposables = [
      this.item,
      this.context.executions.onExecutionStart(() => this.update()),
      this.context.executions.onExecutionEnd(() => this.update()),
    ];

    this.update();
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  private update(): void {
    const count = this.context.executions.executionCount;
    if (count === 0) {
      this.item.hide();
      return;
    }

    this.item.tooltip = count === 1 ? '1 running macro' : `${count} running macros`;
    this.item.show();
  }
}
