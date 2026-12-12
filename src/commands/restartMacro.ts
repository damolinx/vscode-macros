import { formatDisplayUri } from '../common/format';
import { resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { runMacro } from './runMacro';

export async function restartMacro(
  context: Context,
  locator: UriLocator,
  options?: { ignoreDiagnosticErrors?: true; startup?: true },
): Promise<void> {
  const uri = resolveUri(locator);
  const macro = await context.sources.getMacroFor(uri);
  if (!macro) {
    context.log.info('Restart: No macro associuated with URL', formatDisplayUri(uri));
    return;
  }

  const executor = context.executions.ensureExecutor(macro);
  if (executor.executionCount) {
    const executionEndHandler = executor.onExecutionEnd(() => {
      executionEndHandler.dispose();
      return runMacro(context, locator, { ...options, ignoreDiagnosticErrors: true });
    });
    executor.cancelAll();
  } else {
    await runMacro(context, locator, options);
  }
}
