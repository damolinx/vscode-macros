import { ExecutionOptions } from '../../execution/executionOptions';

export const CodeMacroOptionTypes = [
  'persistent',
  'retained',
  'singleton',
] as const satisfies readonly (keyof ExecutionOptions)[];

export type CodeMacroOptionType = (typeof CodeMacroOptionTypes)[number];

export type CodeMacroOptions = ExecutionOptions;

export function parseCodeMacroOptions(code: string): CodeMacroOptions {
  const options: CodeMacroOptions = {};

  for (const match of code.matchAll(/\/\/\s*@macro:\s*(.+)$/gm)) {
    const optionsText = match[1];

    for (const option of optionsText.split(/\s*,\s*/)) {
      switch (option) {
        case 'persistent':
          options.persistent = true;
          break;

        case 'retained':
          options.retained = true;
          break;

        case 'singleton':
          options.singleton = true;
          break;
      }
    }
  }

  return options;
}
