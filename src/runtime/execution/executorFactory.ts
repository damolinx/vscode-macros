import { Context } from '../../context';
import { CodeMacro } from '../macros/code/codeMacro';
import { Macro } from '../macros/macro';
import { QuickActionMacro } from '../macros/quickAction/quickActionMacro';
import { SourceId } from '../sources/sourceId';
import { JavaScriptExecutor } from './code/javascriptExecutor';
import { TypeScriptExecutor } from './code/typescript/typescriptExecutor';
import { Executor } from './executor';
import { QuickActionExecutor } from './quickAction/quickActionExecutor';

export class ExecutorFactory {
  public static create(context: Context, macro: Macro, sourceId: SourceId): Executor {
    if (macro instanceof CodeMacro) {
      switch (macro.languageId) {
        case 'javascript':
          return new JavaScriptExecutor(context, macro.id, sourceId);
        case 'typescript':
          return new TypeScriptExecutor(context, macro.id, sourceId);
        default:
          throw new Error(`Unsupported macro language: ${macro.languageId}`);
      }
    }

    if (macro instanceof QuickActionMacro) {
      return new QuickActionExecutor(context, macro.id, sourceId);
    }

    throw new Error(`Unsupported macro type: ${macro.constructor.name}`);
  }
}
