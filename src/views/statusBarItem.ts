import * as vscode from 'vscode';
import { Context } from '../context';

export class StatusBarItem implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly item: vscode.StatusBarItem;

  constructor(private readonly context: Context) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
    this.item.command = 'macros.run.show';
    this.item.name = 'Running Macros';
    this.item.text = '$(run-all)';

    this.disposables = [
      this.item,
      this.context.executions.onExecutionStart(() => this.refresh()),
      this.context.executions.onExecutionEnd(() => this.refresh()),
    ];

    this.refresh();
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  private refresh(): void {
    const count = this.context.executions.executionCount;
    if (count === 0) {
      this.item.text = '$(run-all)';
      this.item.tooltip = 'No macros running';
      this.item.hide();
      return;
    }

    this.item.text = `$(run-all) ${count.toString()}`;
    this.item.tooltip =
      count === 1
        ? '1 running macro\nClick to view or stop executions'
        : `${count} running macros\nClick to view or stop executions`;
    this.item.show();
  }
}
