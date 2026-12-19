import * as vscode from 'vscode';

export interface CommandMetadata {
  command: string;
  extensionName?: string;
  title?: string;
}

export async function loadCommandMetadata(): Promise<readonly CommandMetadata[]> {
  const cmd2Metadata = new Map<string, CommandMetadata>();

  for (const { packageJSON } of vscode.extensions.all) {
    const commands: CommandMetadata[] = packageJSON?.contributes?.commands;

    if (commands) {
      const extensionName: string | undefined = packageJSON.displayName ?? packageJSON.name;

      for (const metadata of commands) {
        cmd2Metadata.set(metadata.command, {
          ...metadata,
          extensionName,
        });
      }
    }
  }

  const result: CommandMetadata[] = [];

  for (const command of await vscode.commands.getCommands(true)) {
    result.push(cmd2Metadata.get(command) ?? { command });
  }

  return Object.freeze(result);
}
