import * as vscode from 'vscode';
import { Context } from '../context';
import { Macro } from '../runtime/macros/macro';
import { getQuickActionCommandId } from '../runtime/macros/quickAction/quickActionCommandId';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';

export async function copyCommandId({ log }: Context, macro: Macro): Promise<void> {
  if (!(macro instanceof QuickActionMacro)) {
    log.debug(
      `Skipping command-id operation for macro '${macro.name}' (macro type '${macro.constructor.name}' is not supported')`,
    );
    return;
  }

  const commandId = getQuickActionCommandId(macro);
  if (!commandId) {
    log.debug(`Skipping command-id operation for macro '${macro.name}' (no generated command id)`);
    return;
  }

  await vscode.env.clipboard.writeText(commandId);
  log.debug('CopyId: Copied value to clipboard', commandId);
}
