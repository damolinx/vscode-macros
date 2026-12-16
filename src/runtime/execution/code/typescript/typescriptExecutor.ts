import { Context } from '../../../../context';
import { CodeMacroId } from '../../../macros/code/codeMacroId';
import { SourceId } from '../../../sources/sourceId';
import { JavaScriptExecutor } from '../javascriptExecutor';
import { ensureSourceMapSupport } from './sourceMap';

export class TypeScriptExecutor extends JavaScriptExecutor {
  constructor(context: Context, macroId: CodeMacroId, sourceId: SourceId) {
    super(context, macroId, sourceId);
    ensureSourceMapSupport(this.context);
  }
}
