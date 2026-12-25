import { Context } from '../context';
import { UserCommandManager } from './userCommandManager';
import { registerMacroContentTool } from './writeMacroContentTool';

export function registerContributions(context: Context): void {
  registerMacroContentTool(context);
  context.disposables.push(new UserCommandManager(context));
}
