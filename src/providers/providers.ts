import { Context } from '../context';
import { registerDTSCodeActionProvider } from './dtsCodeActionProvider';
import { registerExecuteCommandCompletionProvider } from './executeCommandCompletionProvider';
import { registerFillCodeLensProvider } from './fillCodeLensProvider';
import { registerMacroCodeLensProvider } from './macroCodeLensProvider';
import { registerMacroOptionsCompletionProvider } from './macroOptionsCompletionProvider';
import { registerMacroSnapshotContentProvider } from './macroSnapshotContentProvider';
import { registerQuickActionCommandCompletionProvider } from './quickActionCommandCompletionProvider';

export function registerProviders(context: Context): void {
  registerDTSCodeActionProvider(context);
  registerExecuteCommandCompletionProvider(context);
  registerFillCodeLensProvider(context);
  registerMacroCodeLensProvider(context);
  registerMacroOptionsCompletionProvider(context);
  registerMacroSnapshotContentProvider(context);
  registerQuickActionCommandCompletionProvider(context);
}
