import { formatDisplayUri } from '../common/format';
import { resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExecutionId } from '../runtime/execution/executionId';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';

export async function stopMacro(
  { log, sources, executions }: Context,
  executionOrLocator: Execution | ExecutionTreeNode | UriLocator,
): Promise<void> {
  let canceledExecutionIds: ExecutionId[] | undefined;
  let logLocator: string;

  const execution =
    executionOrLocator instanceof ExecutionTreeNode
      ? executionOrLocator.execution
      : executionOrLocator instanceof Execution
        ? executionOrLocator
        : undefined;

  if (execution) {
    execution.cancel();
    canceledExecutionIds = [execution.id];
    logLocator = execution.id;
  } else {
    const resolvedUri = resolveUri(executionOrLocator as UriLocator);
    logLocator = formatDisplayUri(resolvedUri);

    const uri = resolvedUri;
    const macro = await sources.getMacroFor(uri);
    if (macro) {
      const executor = executions.getExecutor(macro.id);
      if (executor) {
        canceledExecutionIds = executor.cancelAll().map(({ id }) => id);
      }
    }
  }

  if (!canceledExecutionIds?.length) {
    log.info('Stop: No executions to cancel', logLocator);
  } else {
    log.info('Stop: Cancellation requested —', ...canceledExecutionIds);
  }
}
