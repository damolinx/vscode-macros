import * as vm from 'vm';
import { initializeMacrosApi } from '../../../api/macroApiFactory';
import { MacroContext } from '../../../api/macroContext';
import { Runner } from '../runner';
import { initializeContext, MacroContextParams } from './api/macroContextParams';
import { CodeExecution } from './codeExecution';
import { getExecutionSourceName } from './executionSourceName';

export class SandboxRunner extends Runner<CodeExecution, vm.Context> {
  private sharedMacroContext?: MacroContext;

  protected override async runInContext(
    execution: CodeExecution,
    context: vm.Context,
  ): Promise<any> {
    const options: vm.RunningScriptOptions = {
      filename: getExecutionSourceName(execution),
    };
    const code = execution.snapshot.executableCode;

    const runPromise = execution.snapshot.options.persistent
      ? this.executeInternalPersistent(code, context, options)
      : vm.runInNewContext(code, context, options);

    const result = await runPromise;
    return result;
  }

  protected override shouldWaitForCancellation(execution: CodeExecution): boolean {
    return execution.snapshot.options.retained ?? false;
  }

  private async executeInternalPersistent(
    code: string,
    context: vm.Context,
    options: vm.RunningScriptOptions,
  ): Promise<any> {
    const initialKeys = Object.keys(context).filter((k) => !k.startsWith('__'));
    try {
      const result = await vm.runInContext(code, context, options);
      return result;
    } finally {
      if (this.sharedMacroContext) {
        const currentKeys = Object.keys(context).filter((k) => !k.startsWith('__'));
        for (const key of currentKeys) {
          this.sharedMacroContext[key] = context[key];
        }

        const removedKeys = [...initialKeys].filter((key) => !currentKeys.includes(key));
        for (const key of removedKeys) {
          delete this.sharedMacroContext[key];
        }
      }
    }
  }

  protected override createMacroContext(
    { snapshot }: CodeExecution,
    params: MacroContextParams,
  ): vm.Context {
    let context: MacroContext;
    let name = `context-${params.executionId}`;

    if (snapshot.options.persistent) {
      name += '(shared)';
      if (this.sharedMacroContext) {
        initializeMacrosApi(this.sharedMacroContext, params);
      } else {
        this.sharedMacroContext = initializeContext({}, params);
      }
      context = this.sharedMacroContext;
    } else {
      delete this.sharedMacroContext;
      context = initializeContext({}, params);
    }

    return vm.createContext(context, { name });
  }

  public override resetSharedContext(): void {
    this.sharedMacroContext = undefined;
  }
}
