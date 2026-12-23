import * as vscode from 'vscode';
import { formatDisplayUri } from '../common/format';
import { Context } from '../context';
import { Macro } from '../runtime/macros/macro';

export async function runStartupMacros(context: Context): Promise<void> {
  const { startupRegistrations } = context.startupMacros;
  const registrationCount = startupRegistrations.length;
  if (registrationCount === 0) {
    context.log.debug('Startup: No macros to execute');
    return;
  }

  if (!vscode.workspace.isTrusted) {
    context.log.warn(`Startup: Untrusted workspace, ignoring ${registrationCount} registration(s)`);
    return;
  }

  const startupMacros: Macro[] = [];
  for (const { macroId } of startupRegistrations) {
    const macro = await context.sources.getMacroById(macroId);
    if (!macro) {
      context.log.warn('Startup: Could not map startup entry to a macro', macroId);
      continue;
    }

    startupMacros.push(macro);
  }

  if (startupMacros.length === 0) {
    context.log.debug(`Startup: No macros to execute (none out of ${registrationCount} resolved)`);
    return;
  }

  context.log.info(`Startup: Executing ${startupMacros.length} resolved macro(s)`);
  await Promise.allSettled(startupMacros.map((macro) => executeStartupMacro(context, macro)));
}

async function executeStartupMacro(context: Context, macro: Macro): Promise<void> {
  const executor = await context.executions.ensureExecutor(macro);
  return executor.execute({ startup: true }, (error) =>
    context.log.error('Startup: Execution failed', formatDisplayUri(macro.uri), error),
  );
}
