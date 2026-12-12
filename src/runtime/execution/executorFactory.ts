import { Context } from '../../context';
import { CodeMacro } from '../macros/code/codeMacro';
import { Macro } from '../macros/macro';
import { JavaScriptExecutor } from './code/javascriptExecutor';
import { TypeScriptExecutor } from './code/typescript/typescriptExecutor';
import { Executor } from './executor';

export class ExecutorFactory {
  public static create(context: Context, macro: Macro): Executor {
    if (!(macro instanceof CodeMacro)) {
      throw new Error(`Unspported macro type ${macro.constructor.name}`);
    }

    switch (macro.languageId) {
      case 'javascript':
        return new JavaScriptExecutor(context, macro);
      case 'typescript':
        return new TypeScriptExecutor(context, macro);
      default:
        throw new Error(`Unsupported macro type: ${macro.uri}`);
    }
  }
}
