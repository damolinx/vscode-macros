import * as vscode from 'vscode';
import { formatDisplayUri } from '../common/format';
import { Context } from '../context';
import { Macro } from '../runtime/macros/macro';

export async function runStartupMacros(context: Context): Promise<void> {
  const startupMacros: Macro[] = [];
  const { startupRegistrations } = context.startupMacros;

  if (!vscode.workspace.isTrusted) {
    if (startupRegistrations.length) {
      context.log.warn(
        `Startup: Untrusted workspace, ignoring ${startupRegistrations.length} registration(s)`,
      );
    } else {
      context.log.debug('Startup: Untrusted workspace but no macros to execute');
    }
    return;
  }

  for (const { macroId } of startupRegistrations) {
    const macro = await context.sources.getMacroById(macroId);
    if (!macro) {
      context.log.warn('Startup: Could not map startup entry to a macro', macroId);
      continue;
    }

    startupMacros.push(macro);
  }

  if (startupMacros.length === 0) {
    context.log.debug(
      `Startup: No macros to execute (none resolved out of ${startupRegistrations.length})`,
    );
    return;
  }

  context.log.info(`Startup: Executing ${startupMacros.length} resolved macro(s).`);

  await Promise.allSettled(startupMacros.map((macro) => executeStartupMacro(context, macro)));
}

function executeStartupMacro(context: Context, macro: Macro): Promise<void> {
  const executor = context.executions.ensureExecutor(macro);
  return executor.execute({ startup: true }, (error) =>
    context.log.error('Startup: Execution failed', formatDisplayUri(macro.uri), error),
  );
}
