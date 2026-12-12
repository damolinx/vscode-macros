import { ExecutionOptions } from '../../execution/executionOptions';

export const MacroOptionTypes = ['persistent', 'retained', 'singleton'] as const;

export type MacroOptionType = (typeof MacroOptionTypes)[number];

export type CodeMacroOptions = ExecutionOptions & Partial<Record<MacroOptionType, true>>;

export function isMacroOptionType(value: string): value is MacroOptionType {
  return (MacroOptionTypes as readonly string[]).includes(value);
}

export function parseCodeMacroOptions(code: string): CodeMacroOptions {
  const options: CodeMacroOptions = {};
  for (const match of code.matchAll(/\/\/\s*@macro:\s*(.+)$/gm)) {
    const optionsText = match[1];
    for (const option of optionsText.split(/\s*,\s*/)) {
      if (isMacroOptionType(option)) {
        options[option] = true;
      }
    }
  }

  return options;
}
