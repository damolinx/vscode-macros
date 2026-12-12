import { Context } from '../../../context';
import { CodeMacro } from '../../macros/code/codeMacro';
import { CodeMacroOptions } from '../../macros/code/codeMacroOptions';
import { getExecutionIdFromUri } from '../executionId';
import { ExecutionRequest, Executor } from '../executor';
import { CodeExecution } from './codeExecution';
import { SandboxRunner } from './sandboxRunner';

export class JavaScriptExecutor extends Executor<CodeMacro, CodeMacroOptions, CodeExecution> {
  constructor(context: Context, macro: CodeMacro) {
    super(context, macro, new SandboxRunner(context));
  }

  protected override async createExecution(
    executionIndex: number,
    request: ExecutionRequest,
  ): Promise<CodeExecution> {
    const snapshot = await this.macro.getSnapshot();
    const executionId = getExecutionIdFromUri(this.macro.uri, executionIndex, request.startup);
    const execution = new CodeExecution(
      this.context,
      executionId,
      this.macro,
      snapshot,
      request.startup,
    );
    return execution;
  }

  public resetPersistentContext(): void {
    this.context.log.info('Reset persistent context', this.macro.id);
    this.runner.resetSharedContext();
  }
}
