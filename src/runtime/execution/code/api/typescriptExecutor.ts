import { Context } from '../../../../context';
import { CodeMacro } from '../../../macros/code/codeMacro';
import { JavaScriptExecutor } from '../javascriptExecutor';
import { ensureSourceMapSupport } from '../typescript/sourceMap';

export class TypeScriptExecutor extends JavaScriptExecutor {
  constructor(context: Context, macro: CodeMacro) {
    super(context, macro);
    ensureSourceMapSupport(this.context);
  }
}
