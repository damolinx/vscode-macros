import * as vscode from 'vscode';
import { formatStartTimestampLabel } from '../common/format';
import { createGroupedQuickPickItems } from '../common/ui/groupedQuickPickItems';
import { Context } from '../context';
import { Execution } from '../runtime/execution/execution';
import { getExecutionIdDisplayName, getExecutionIdName } from '../runtime/execution/executionId';
import { showSnapshot } from './showSnapshot';
import { stopExecution } from './stopMacro';

export async function showRunningMacros(context: Context): Promise<void> {
  const {
    executions: { executions },
  } = context;
  if (executions.length === 0) {
    vscode.window.showInformationMessage('No running macros');
    return;
  }

  return new Promise<void>((resolve) => {
    const quickPick = createMacroQuickPick();
    quickPick.onDidAccept(() => {
      quickPick.selectedItems.forEach(({ execution }) => stopExecution(context, execution!));
      quickPick.hide();
      resolve();
    });
    quickPick.onDidHide(() => {
      quickPick.dispose();
      resolve();
    });
    quickPick.show();
  });

  function createMacroQuickPick() {
    const openButton = {
      iconPath: new vscode.ThemeIcon('open-preview'),
      tooltip: 'View running macro',
    };
    const buttons = [openButton];
    const quickPick = vscode.window.createQuickPick<
      vscode.QuickPickItem & { execution?: Execution }
    >();
    quickPick.canSelectMany = true;
    quickPick.items = createGroupedQuickPickItems(executions, {
      groupBy: (execution) => getExecutionIdName(execution.id),
      itemBuilder: (execution) =>
        ({
          buttons,
          description:
            execution.snapshot.version !== undefined
              ? `version: ${execution.snapshot.version}`
              : undefined,
          detail:
            execution.startedOn && `started: ${formatStartTimestampLabel(execution.startedOn)}`,
          label: getExecutionIdDisplayName(execution.id),
          execution,
        }) as vscode.QuickPickItem,
    });
    quickPick.matchOnDetail = true;
    quickPick.placeholder = 'Select macros to stop';
    quickPick.title = 'Stop Running Macros';
    quickPick.onDidTriggerItemButton(async (e) => {
      switch (e.button) {
        case openButton:
          await showSnapshot(context, e.item.execution!);
          break;
      }
    });

    return quickPick;
  }
}
