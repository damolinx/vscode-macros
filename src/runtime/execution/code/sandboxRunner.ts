import * as vm from 'vm';
import { initializeMacrosApi } from '../../../api/macroApiFactory';
import { MacroContext } from '../../../api/macroContext';
import { Execution } from '../execution';
import { Runner } from '../runner';
import { initializeContext, MacroContextParams } from './api/macroContextParams';
import { getExecutionSourceName } from './executionSourceName';

export class SandboxRunner<TExecution extends Execution = Execution> extends Runner<
  TExecution,
  vm.Context
> {
  private sharedMacroContext?: MacroContext;

  protected override async runInContext(execution: TExecution, context: vm.Context): Promise<any> {
    const options: vm.RunningScriptOptions = {
      filename: getExecutionSourceName(execution),
    };
    const { executableCode } = execution.snapshot;

    const runPromise = this.shouldShareExecutionContext(execution)
      ? this.executeInSharedContext(executableCode, context, options)
      : vm.runInNewContext(executableCode, context, options);

    const result = await runPromise;
    return result;
  }

  protected shouldShareExecutionContext(execution: TExecution): boolean {
    return execution.snapshot.options.persistent ?? false;
  }

  protected override shouldWaitForCancellation(execution: TExecution): boolean {
    return execution.snapshot.options.retained ?? false;
  }

  private async executeInSharedContext(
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
    execution: TExecution,
    params: MacroContextParams,
  ): vm.Context {
    let context: MacroContext;
    let name = `context-${params.executionId}`;

    if (this.shouldShareExecutionContext(execution)) {
      name += '(shared)';
      if (this.sharedMacroContext) {
        initializeMacrosApi(this.sharedMacroContext, params);
      } else {
        this.sharedMacroContext = initializeContext({}, params);
      }
      context = this.sharedMacroContext;
    } else {
      this.sharedMacroContext = undefined;
      context = initializeContext({}, params);
    }

    return vm.createContext(context, { name });
  }

  public override get hasPersistentContext(): boolean {
    return !!this.sharedMacroContext;
  }

  public override resetPersistentContext(): void {
    this.sharedMacroContext = undefined;
  }
}
