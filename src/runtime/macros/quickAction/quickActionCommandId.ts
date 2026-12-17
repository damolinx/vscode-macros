import { QuickActionMacro } from './quickActionMacro';

export function getQuickActionCommandId(macro: QuickActionMacro): string | undefined {
  const configuration = macro.quickAction.createCommand;
  if (!configuration) {
    return;
  }

  const id = configuration === true || !configuration.id ? macro.name : configuration.id;
  const segment = id
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!segment) {
    return;
  }

  return `macros.user.${segment}`;
}
