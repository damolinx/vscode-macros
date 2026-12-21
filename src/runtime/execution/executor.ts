import * as vscode from 'vscode';
import { Context } from '../../context';
import { MacroId } from '../macros/macroId';
import { SourceId } from '../sources/sourceId';
import { Execution } from './execution';
import { ExecutionId } from './executionId';
import { ExecutionOptions } from './executionOptions';
import { Runner } from './runner';
import { SingletonMacroAlreadyRunningError } from './singletonMacroAlreadyRunningError';

export interface ExecutionRequest<TOptions extends ExecutionOptions = ExecutionOptions> {
  debug?: true;
  options?: TOptions;
  startup?: true;
}

export type ExecuteErrorHandler<TExecution extends Execution = Execution> = (
  error: Error,
  info: Pick<TExecution, 'id' | 'startedOn' | 'snapshot'>,
) => Promise<void> | void;

export abstract class Executor<
  TMacroId extends MacroId = MacroId,
  TExecution extends Execution = Execution,
>
  implements vscode.Disposable
{
  public readonly disposables: vscode.Disposable[];
  private executionIndex: number;
  private readonly executionsById: Map<ExecutionId, TExecution>;
  private readonly onExecutionEndEmitter: vscode.EventEmitter<TExecution>;
  private readonly onExecutionStartEmitter: vscode.EventEmitter<TExecution>;

  protected constructor(
    protected readonly context: Context,
    public readonly macroId: TMacroId,
    public readonly sourceId: SourceId,
    protected readonly runner: Runner<TExecution>,
  ) {
    this.executionIndex = 0;
    this.executionsById = new Map();
    this.disposables = [
      (this.onExecutionEndEmitter = new vscode.EventEmitter()),
      (this.onExecutionStartEmitter = new vscode.EventEmitter()),
    ];
  }

  public dispose(): void {
    for (const execution of [...this.executionsById.values()]) {
      this.unregisterExecution(execution);
    }

    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public cancelAll(): readonly TExecution[] {
    const executions = this.executions;
    executions.forEach((execution) => execution.cancel());
    return executions;
  }

  protected abstract createExecution(
    executionIndex: number,
    request?: ExecutionRequest,
  ): Promise<TExecution> | TExecution;

  public async execute(
    request?: ExecutionRequest,
    errorHandler?: ExecuteErrorHandler<TExecution>,
  ): Promise<void> {
    const execution = await this.createExecution(++this.executionIndex, request);
    this.registerExecution(execution, request?.options);
    execution.markStarted();
    try {
      this.onExecutionStartEmitter.fire(execution);
      this.context.log.info('Macro started —', execution.id);
      await this.runner.run(execution);
      this.context.log.info('Macro ended —', execution.id);
    } catch (error: any) {
      if (error instanceof vscode.CancellationError) {
        this.context.log.warn('Macro canceled —', execution.id, this.macroId);
      } else {
        this.context.log.error(
          'Macro failed —',
          execution.id,
          this.macroId,
          '\n',
          (error && (error.stack ?? error.message ?? error)) ?? 'Unknown error',
        );

        if (!errorHandler) {
          throw error;
        }

        await errorHandler(error, {
          id: execution.id,
          startedOn: execution.startedOn,
          snapshot: execution.snapshot,
        });
      }
    } finally {
      this.unregisterExecution(execution);
      if (execution.startedOn !== undefined) {
        this.onExecutionEndEmitter.fire(execution);
      }
    }
  }

  public get executionCount(): number {
    return this.executionsById.size;
  }

  public get executions(): readonly TExecution[] {
    return [...this.executionsById.values()];
  }

  public getExecution(id: ExecutionId): TExecution | undefined {
    return this.executionsById.get(id);
  }

  public get onExecutionEnd(): vscode.Event<TExecution> {
    return this.onExecutionEndEmitter.event;
  }

  public get onExecutionStart(): vscode.Event<TExecution> {
    return this.onExecutionStartEmitter.event;
  }

  protected registerExecution(execution: TExecution, options?: ExecutionOptions): void {
    if (this.executionCount > 0 && (options?.singleton || execution.snapshot.options.singleton)) {
      throw new SingletonMacroAlreadyRunningError(
        execution.snapshot.macroId,
        execution.snapshot.macroName,
      );
    }

    if (this.executionsById.has(execution.id)) {
      throw new Error(`Duplicate execution id: ${execution.id}`);
    }

    this.executionsById.set(execution.id, execution);
  }

  protected unregisterExecution(execution: TExecution): void {
    this.executionsById.delete(execution.id);
    execution.dispose();
  }
}
