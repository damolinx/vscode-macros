import { Context } from '../../context';
import { MacroContextParams } from './code/api/macroContextParams';
import { Execution } from './execution';

export abstract class Runner<TExecution extends Execution, TContext = unknown> {
  constructor(private readonly context: Context) {}

  /**
   * Creates the execution context passed to {@link runInContext}.
   */
  protected abstract createMacroContext(
    execution: TExecution,
    params: MacroContextParams,
  ): TContext;

  public async run(execution: TExecution): Promise<unknown> {
    const contextInitParams: MacroContextParams = {
      context: this.context,
      disposables: execution.macroDisposables,
      executionId: execution.id,
      startup: execution.startup,
      token: execution.cancellationToken,
      uri: execution.snapshot.macroUri,
    };

    const context = this.createMacroContext(execution, contextInitParams);
    const runPromise = this.runInContext(execution, context);
    if (this.shouldWaitForCancellation(execution)) {
      await Promise.all([
        runPromise,
        new Promise<never>((resolve) =>
          execution.cancellationToken.onCancellationRequested(resolve),
        ),
      ]);
    }

    const result = await runPromise;
    return result;
  }

  protected abstract runInContext(execution: TExecution, context: TContext): Promise<any>;

  /**
   * Whether a persistenty context exists.
   */
  public abstract get hasPersistentContext(): boolean;

  /**
   * Resets any shared execution state maintained by the runner.
   */
  public abstract resetPersistentContext(): void;

  /**
   * Returns true when the execution should remain active until
   * cancellation is requested, even after {@link runInContext} completes.
   */
  protected abstract shouldWaitForCancellation(execution: TExecution): boolean;
}
