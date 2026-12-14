import { Context } from '../../../context';
import { CodeMacro } from '../../macros/code/codeMacro';
import { CodeMacroOptions } from '../../macros/code/codeMacroOptions';
import { CodeSnapshot } from '../../macros/code/codeSnapshot';
import { Execution } from '../execution';
import { getExecutionIdFromUri } from '../executionId';
import { ExecutionRequest, Executor } from '../executor';
import { SandboxRunner } from './sandboxRunner';

type CodeExecutor = Execution<CodeMacro, CodeSnapshot>;

export class JavaScriptExecutor extends Executor<CodeMacro, CodeMacroOptions, CodeExecutor> {
  constructor(context: Context, macro: CodeMacro) {
    super(context, macro, new SandboxRunner(context));
  }

  protected override async createExecution(
    executionIndex: number,
    request?: ExecutionRequest,
  ): Promise<CodeExecutor> {
    const startup = request?.startup === true;
    const snapshot = await this.macro.getSnapshot();
    const executionId = getExecutionIdFromUri(this.macro.uri, executionIndex, startup);
    const execution = new Execution(this.context, executionId, this.macro, snapshot, startup);
    return execution;
  }

  public get hasPersistentContext(): boolean {
    return this.runner.hasPersistentContext;
  }

  public resetPersistentContext(): void {
    this.context.log.debug('Reset persistent context', this.macro.id);
    this.runner.resetPersistentContext();
  }
}
