import * as vscode from 'vscode';
import { loadRenderers } from './api/window/renderers';
import { registerCommands } from './commands/commands';
import { Context } from './context';
import { registerContextValueHandlers } from './contextValues';
import { registerContributions } from './contributions/contributions';
import { registerProviders } from './providers/providers';
import { runStartupMacros } from './startup/startupMacros';
import { registerViews } from './views/views';

export async function activate(extensionContext: vscode.ExtensionContext): Promise<void> {
  const context = new Context(extensionContext);
  context.log.info('Activating extension', extensionContext.extension.packageJSON.version);

  registerCommands(context);
  registerContextValueHandlers(context);
  registerContributions(context);
  registerProviders(context);
  registerViews(context);

  await loadRenderers(context);

  // DO NOT await, macros might be long running or blocking
  runStartupMacros(context);
}
