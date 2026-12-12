import { Context } from '../../context';
import { MacroContextParams } from './code/api/macroContextParams';
import { Execution } from './execution';

export abstract class Runner<TExecution extends Execution, TContext = unknown> {
  constructor(private readonly context: Context) {}

  protected abstract createMacroContext(
    execution: TExecution,
    params: MacroContextParams,
  ): TContext;

  public async run(execution: TExecution): Promise<any> {
    const contextInitParams = {
      context: this.context,
      disposables: execution.macroDisposables,
      executionId: execution.id,
      startup: execution.startup,
      token: execution.cancellationToken,
      uri: execution.macro.uri,
    } as MacroContextParams;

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

  public abstract resetSharedContext(): void;

  protected shouldWaitForCancellation(_execution: TExecution): boolean {
    return false;
  }
}
