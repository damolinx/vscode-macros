import * as vscode from 'vscode';
import { Context } from '../../context';
import { QUICK_ACTION_CONFIGURATION_KEY } from '../../runtime/sources/quickActionSource';
import { openSettings } from '../openSettings';

export async function openQuickActionSettings(
  _context: Context,
  target?: vscode.ConfigurationTarget,
): Promise<void> {
  await openSettings(QUICK_ACTION_CONFIGURATION_KEY, target);
}
