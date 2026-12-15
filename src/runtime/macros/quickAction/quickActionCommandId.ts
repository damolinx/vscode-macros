import { QuickActionMacro } from './quickActionMacro';

export function getQuickActionCommandId(macro: QuickActionMacro): string | undefined {
  const configuration = macro.quickAction.createCommand;
  if (!configuration) {
    return;
  }

  const id = configuration === true ? macro.name : (configuration.id ?? macro.name);

  const segment = id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!segment) {
    return;
  }

  return `macros.user.${segment}`;
}
