import * as vscode from 'vscode';

export type CommandDefinition =
  | string
  | {
      id: string;
      args?: readonly unknown[];
      delay?: number;
    };

export async function executeCommands(
  cmds: CommandDefinition[],
  token: vscode.CancellationToken,
): Promise<any[]> {
  const results: any[] = [];
  for (const cmd of cmds) {
    if (token.isCancellationRequested) {
      break;
    }

    const { id, args = [], delay = 0 } = typeof cmd === 'string' ? { id: cmd } : cmd;
    const result = await vscode.commands.executeCommand(id, ...args);
    results.push(result);

    if (delay > 0) {
      await wait(delay, token);
    }
  }
  return results;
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
