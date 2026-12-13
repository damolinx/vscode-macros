import { Context } from '../../../context';
import { QuickActionMacro } from '../../macros/quickAction/quickActionMacro';
import { SandboxRunner } from '../code/sandboxRunner';
import { Execution } from '../execution';
import { getExecutionIdFromUri } from '../executionId';
import { ExecutionOptions } from '../executionOptions';
import { ExecutionRequest, Executor } from '../executor';

export class QuickActionExecutor extends Executor<QuickActionMacro> {
  constructor(context: Context, macro: QuickActionMacro) {
    super(context, macro, new SandboxRunner(context));
  }

  protected override async createExecution(
    executionIndex: number,
    request?: ExecutionRequest<ExecutionOptions> | undefined,
  ): Promise<Execution<QuickActionMacro>> {
    const startup = request?.startup === true;
    const snapshot = this.macro.getSnapshot();
    const executionId = getExecutionIdFromUri(this.macro.uri, executionIndex, startup);
    const execution = new Execution(this.context, executionId, this.macro, snapshot, startup);
    return execution;
  }
}
