import * as vscode from 'vscode';

export interface ExecuteCommand {
  readonly id: string;
  readonly args?: readonly unknown[];
  readonly delay?: number;
  readonly repeat?: number;
}

export async function executeCommands(
  cmdOrIds: (string | ExecuteCommand)[],
  token: vscode.CancellationToken,
): Promise<unknown[]> {
  if (token.isCancellationRequested) {
    return [];
  }

  const results: unknown[] = [];

  for (const cmdOrId of cmdOrIds) {
    const cmd = typeof cmdOrId === 'string' ? { id: cmdOrId } : cmdOrId;
    results.push(await executeCommand(cmd, token));

    if (token.isCancellationRequested) {
      break;
    }
  }

  return results;
}

async function executeCommand(
  { id, args = [], delay = 0, repeat = 1 }: ExecuteCommand,
  token: vscode.CancellationToken,
): Promise<unknown> {
  const results = [];

  for (let i = 0; i < repeat; i++) {
    results.push(await vscode.commands.executeCommand(id, ...args));

    if (delay > 0) {
      await wait(delay, token);
    }

    if (token.isCancellationRequested) {
      break;
    }
  }

  return repeat <= 1 ? results[0] : results;
}

function wait(ms: number, token: vscode.CancellationToken): Promise<void> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      disposable.dispose();
      resolve();
    }, ms);

    const disposable = token.onCancellationRequested(() => {
      clearTimeout(timeout);
      disposable.dispose();
      resolve();
    });
  });
}
