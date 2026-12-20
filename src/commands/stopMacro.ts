import { formatDisplayUri } from '../common/format';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { ExecutionTreeNode } from '../views/explorer/nodes/executionTreeNode';
import { ExplorerTreeNode } from '../views/explorer/nodes/explorerTreeNode';
import { MacroTreeNode } from '../views/explorer/nodes/macroTreeNode';
import { StartupMacroTreeNode } from '../views/startup/nodes/startupMacroTreeNode';
import { StartupTreeNode } from '../views/startup/nodes/startupTreeNode';
import { showRunningMacros } from './showRunningMacros';

export async function stopMacro(
  context: Context,
  node?: StartupTreeNode | ExplorerTreeNode,
): Promise<void> {
  const executionOrUri =
    node instanceof StartupMacroTreeNode || node instanceof MacroTreeNode
      ? node.uri
      : node instanceof ExecutionTreeNode
        ? node.execution
        : undefined;
  if (!executionOrUri) {
    context.log.info('Stop: No execution selected');
    return showRunningMacros(context);
  }

  if (executionOrUri instanceof Execution) {
    return stopExecution(context, executionOrUri);
  }

  const logLocator = formatDisplayUri(executionOrUri);
  const macro = await context.sources.getMacroFor(executionOrUri);
  if (!macro) {
    context.log.info('Stop: No executions associated with macro ', logLocator);
    return;
  }

  const executor = context.executions.getExecutor(macro.id);
  if (!executor?.executionCount) {
    context.log.info('Stop: No executions associated with macro ', logLocator);
    return;
  }

  const canceledExecutionIds = executor.cancelAll().map(({ id }) => id);
  context.log.info('Stop: Cancellation requested', ...canceledExecutionIds);
}

export function stopExecution({ log }: Context, execution: Execution): void {
  execution.cancel();
  log.info('Stop: Cancellation requested', execution.id);
}
