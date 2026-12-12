import * as vscode from 'vscode';
import { Context } from '../../context';
import { Macro } from '../macros/macro';
import { MacroSnapshot } from '../macros/macroSnapshot';
import { Execution } from './execution';
import { ExecutionId } from './executionId';
import { ExecutionOptions } from './executionOptions';
import { Runner } from './runner';
import { SingletonMacroAlreadyRunningError } from './singletonMacroAlreadyRunningError';

export type ExecutionRequest<TOptions extends ExecutionOptions = ExecutionOptions> = TOptions & {
  startup?: true;
};

export type ExecuteErrorHandler<TExecution extends Execution = Execution> = (
  error: Error,
  info: Pick<TExecution, 'id' | 'startedOn' | 'snapshot'>,
) => Promise<void> | void;

export abstract class Executor<
  TMacro extends Macro = Macro,
  TExecutionOptions extends ExecutionOptions = ExecutionOptions,
  TExecution extends Execution<TMacro, MacroSnapshot<TMacro['id']>> = Execution<
    TMacro,
    MacroSnapshot<TMacro['id']>
  >,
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
    public readonly macro: TMacro,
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
    request?: ExecutionRequest<TExecutionOptions>,
  ): Promise<TExecution> | TExecution;

  public async execute(
    request?: ExecutionRequest<TExecutionOptions>,
    errorHandler?: ExecuteErrorHandler<TExecution>,
  ): Promise<void> {
    const execution = await this.createExecution(++this.executionIndex, request);
    this.registerExecution(execution, request);

    execution.markStarted();
    this.onExecutionStartEmitter.fire(execution);

    try {
      this.context.log.info('Macro started —', execution.id);
      await this.runner.run(execution);
      this.context.log.info('Macro ended —', execution.id);
    } catch (error: any) {
      if (error instanceof vscode.CancellationError) {
        this.context.log.warn('Macro canceled —', execution.id, this.macro.id);
      } else {
        this.context.log.error(
          'Macro failed —',
          execution.id,
          this.macro.id,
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
      this.onExecutionEndEmitter.fire(execution);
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

  protected registerExecution(
    execution: TExecution,
    request?: ExecutionRequest<TExecutionOptions>,
  ): void {
    if (this.executionCount > 0 && (request?.singleton || execution.snapshot.options.singleton)) {
      throw new SingletonMacroAlreadyRunningError(this.macro.id, this.macro.name);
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
