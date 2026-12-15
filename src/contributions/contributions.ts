import { Context } from '../context';
import { UserCommandManager } from './userCommandManager';

export function registerContributions(context: Context): void {
  context.disposables.push(new UserCommandManager(context));
}
