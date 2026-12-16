import { Context } from '../../../context';
import { CodeMacro } from '../../macros/code/codeMacro';
import { CodeMacroId } from '../../macros/code/codeMacroId';
import { CodeSnapshot } from '../../macros/code/codeSnapshot';
import { SourceId } from '../../sources/sourceId';
import { Execution } from '../execution';
import { getExecutionIdFromUri } from '../executionId';
import { ExecutionRequest, Executor } from '../executor';
import { SandboxRunner } from './sandboxRunner';

export class JavaScriptExecutor extends Executor<CodeMacroId> {
  constructor(context: Context, macroId: CodeMacroId, sourceId: SourceId) {
    super(context, macroId, sourceId, new SandboxRunner(context));
  }

  protected override async createExecution(
    executionIndex: number,
    request?: ExecutionRequest,
  ): Promise<Execution<CodeSnapshot>> {
    const macro = await this.context.sources.getMacroById(this.macroId);
    if (!macro) {
      throw new Error(`Macro '${this.macroId}' no longer exists.`);
    }
    if (!(macro instanceof CodeMacro)) {
      throw new Error(`Expected CodeMacro but got ${macro.constructor.name}.`);
    }

    const startup = request?.startup === true;
    const snapshot = await macro.getSnapshot();
    const executionId = getExecutionIdFromUri(snapshot.macroUri, executionIndex, startup);
    const execution = new Execution(executionId, snapshot, startup);
    return execution;
  }

  public get hasPersistentContext(): boolean {
    return this.runner.hasPersistentContext;
  }

  public resetPersistentContext(): void {
    this.context.log.debug('Reset persistent context', this.macroId);
    this.runner.resetPersistentContext();
  }
}
