import * as vscode from 'vscode';
import { registerCommands } from './commands/commands';
import { Context } from './context';
import { registerContextValueHandlers } from './contextValues';
import { registerProviders } from './providers/providers';
import { registerViews } from './views/views';

export async function activate(extensionContext: vscode.ExtensionContext): Promise<void> {
  const context = new Context(extensionContext);
  context.log.info('Activating extension', extensionContext.extension.packageJSON.version);

  registerCommands(context);
  registerContextValueHandlers(context);
  registerProviders(context);
  registerViews(context);
}
