import { Context } from '../../../context';
import { QuickActionMacro } from '../../macros/quickAction/quickActionMacro';
import { QuickActionMacroId } from '../../macros/quickAction/quickActionMacroId';
import { QuickActionSnapshot } from '../../macros/quickAction/quickActionSnapshot';
import { SourceId } from '../../sources/sourceId';
import { SandboxRunner } from '../code/sandboxRunner';
import { Execution } from '../execution';
import { getExecutionIdFromUri } from '../executionId';
import { ExecutionOptions } from '../executionOptions';
import { ExecutionRequest, Executor } from '../executor';

export class QuickActionExecutor extends Executor<QuickActionMacroId> {
  constructor(context: Context, macroId: QuickActionMacroId, sourceId: SourceId) {
    super(context, macroId, sourceId, new SandboxRunner(context));
  }

  protected override async createExecution(
    executionIndex: number,
    request?: ExecutionRequest<ExecutionOptions> | undefined,
  ): Promise<Execution<QuickActionSnapshot>> {
    const macro = await this.context.sources.getMacroById(this.macroId);
    if (!macro) {
      throw new Error(`Macro '${this.macroId}' no longer exists.`);
    }
    if (!(macro instanceof QuickActionMacro)) {
      throw new Error(`Expected QuickActionMacro but got ${macro.constructor.name}.`);
    }

    const startup = request?.startup === true;
    const snapshot = macro.getSnapshot();
    const executionId = getExecutionIdFromUri(macro.uri, executionIndex, startup);
    const execution = new Execution(executionId, snapshot, startup);
    return execution;
  }
}
