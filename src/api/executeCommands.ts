import * as vscode from 'vscode';

export async function executeCommands(
  cmds: (string | [id: string, ...args: any[]])[],
  token: vscode.CancellationToken,
): Promise<any[]> {
  const results: any[] = [];
  for (const cmd of cmds) {
    if (token.isCancellationRequested) {
      break;
    }

    const [id, ...args] = Array.isArray(cmd) ? cmd : [cmd];
    const result = await vscode.commands.executeCommand(id, ...args);
    results.push(result);
  }
  return results;
}
