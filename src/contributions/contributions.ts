import { Context } from '../context';
import { registerMacroContentTool } from './writeMacroContentTool';
import { UserCommandManager } from './userCommandManager';

export function registerContributions(context: Context): void {
  registerMacroContentTool(context);
  context.disposables.push(new UserCommandManager(context));
}
