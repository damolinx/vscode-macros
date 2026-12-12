import { CodeMacro } from '../../macros/code/codeMacro';
import { CodeSnapshot } from '../../macros/code/codeSnapshot';
import { Execution } from '../execution';

export class CodeExecution extends Execution<CodeMacro, CodeSnapshot> {}
