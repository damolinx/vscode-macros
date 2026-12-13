import { Context } from '../../context';
import { CodeMacro } from '../macros/code/codeMacro';
import { Macro } from '../macros/macro';
import { QuickActionMacro } from '../macros/quickAction/quickActionMacro';
import { JavaScriptExecutor } from './code/javascriptExecutor';
import { TypeScriptExecutor } from './code/typescript/typescriptExecutor';
import { Executor } from './executor';
import { QuickActionExecutor } from './quickAction/quickActionExecutor';

export class ExecutorFactory {
  public static create(context: Context, macro: Macro): Executor {
    if (macro instanceof CodeMacro) {
      switch (macro.languageId) {
        case 'javascript':
          return new JavaScriptExecutor(context, macro);
        case 'typescript':
          return new TypeScriptExecutor(context, macro);
        default:
          throw new Error(`Unsupported macro language: ${macro.languageId}`);
      }
    }

    if (macro instanceof QuickActionMacro) {
      return new QuickActionExecutor(context, macro);
    }

    throw new Error(`Unsupported macro type: ${macro.constructor.name}`);
  }
}
