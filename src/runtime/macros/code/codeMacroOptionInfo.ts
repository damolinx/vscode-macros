import { CodeMacroOptionType } from './codeMacroOptions';

export interface CodeMacroOptionInfo {
  readonly detail: string;
  readonly documentation: string;
}

export const CodeMacroOptionInfo: Record<CodeMacroOptionType, CodeMacroOptionInfo> = {
  persistent: {
    detail: 'Share context across all instances',
    documentation:
      'All instances of this macro share the same execution context, allowing you to cache state or accumulate data over multiple runs.',
  },

  retained: {
    detail: 'Prevent auto-termination',
    documentation:
      'Prevents the macro from auto-terminating at the end of the script. Use for long-lived services/providers without wrapping in a Promise.',
  },

  singleton: {
    detail: 'Only one instance at a time',
    documentation:
      'Ensures only one instance of this macro runs concurrently. Additional invocations are rejected until it completes.',
  },
};
