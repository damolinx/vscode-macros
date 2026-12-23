import * as vscode from 'vscode';
import { Context } from '../../context';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { SourceId } from '../sources/sourceId';
import { Execution } from './execution';
import { ExecutionId } from './executionId';
import { Executor } from './executor';
import { ExecutorFactory } from './executorFactory';
import { ViewManager } from './views/viewManager';

interface ExecutorRegistration {
  executor: Executor;
  disposables: vscode.Disposable[];
}

export class ExecutionManager implements vscode.Disposable {
  private readonly executorsById: Map<MacroId, ExecutorRegistration>;
  private readonly disposables: vscode.Disposable[];
  private readonly onExecutionEndEmitter: vscode.EventEmitter<Execution>;
  private readonly onExecutionStartEmitter: vscode.EventEmitter<Execution>;
  public readonly views: Readonly<{ tree: ViewManager; web: ViewManager }>;

  constructor(private readonly context: Context) {
    this.executorsById = new Map();
    this.views = {
      tree: new ViewManager('macrosView.treeview', 5),
      web: new ViewManager('macrosView.webview', 5),
    };

    this.disposables = [
      (this.onExecutionEndEmitter = new vscode.EventEmitter()),
      (this.onExecutionStartEmitter = new vscode.EventEmitter()),
    ];
  }

  public dispose(): void {
    for (const registration of [...this.executorsById.values()]) {
      this.unregisterExecutor(registration);
    }

    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get executionCount(): number {
    let count = 0;
    for (const { executor } of this.executorsById.values()) {
      count += executor.executionCount;
    }
    return count;
  }

  public get executions(): readonly Execution[] {
    const executions: Execution[] = [];
    for (const { executor } of this.executorsById.values()) {
      executions.push(...executor.executions);
    }
    return executions;
  }

  public getExecution(id: ExecutionId): Execution | undefined {
    for (const { executor } of this.executorsById.values()) {
      const execution = executor.getExecution(id);
      if (execution) {
        return execution;
      }
    }
    return;
  }

  public getExecutions(id: MacroId): readonly Execution[] | undefined {
    return this.getExecutor(id)?.executions;
  }

  public getExecutionCount(id: MacroId): number {
    return this.getExecutor(id)?.executionCount ?? 0;
  }

  public getExecutor(id: MacroId): Executor | undefined {
    return this.executorsById.get(id)?.executor;
  }

  public hasRunningExecutionsForSource(id: SourceId): boolean {
    for (const { executor } of this.executorsById.values()) {
      if (executor.sourceId === id) {
        return executor.executionCount > 0;
      }
    }
    return false;
  }

  public async ensureExecutor(macro: Macro): Promise<Executor> {
    let registration = this.executorsById.get(macro.id);
    if (!registration) {
      const source = await this.context.sources.getSourceForMacroId(macro.id);
      if (!source) {
        throw new Error(`Could not resolve source for macro '${macro.id}'.`);
      }

      const executor = ExecutorFactory.create(this.context, macro, source.id);
      registration = {
        executor,
        disposables: [
          executor.onExecutionStart((execution) => this.onExecutionStartEmitter.fire(execution)),
          executor.onExecutionEnd((execution) => {
            this.views.tree.releaseOwnedIds(execution.id);
            this.views.web.releaseOwnedIds(execution.id);
            this.onExecutionEndEmitter.fire(execution);
          }),
        ],
      };
      this.executorsById.set(macro.id, registration);
    }
    return registration.executor;
  }

  public get onExecutionEnd(): vscode.Event<Execution> {
    return this.onExecutionEndEmitter.event;
  }

  public get onExecutionStart(): vscode.Event<Execution> {
    return this.onExecutionStartEmitter.event;
  }

  public unregister(id: MacroId): boolean {
    const registration = this.executorsById.get(id);
    if (registration) {
      this.unregisterExecutor(registration);
      return true;
    }
    return false;
  }

  private unregisterExecutor({ executor, disposables }: ExecutorRegistration): void {
    for (const disposable of disposables) {
      disposable.dispose();
    }
    executor.dispose();
    this.executorsById.delete(executor.macroId);
  }
}
