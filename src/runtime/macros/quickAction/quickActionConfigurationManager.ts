import * as vscode from 'vscode';
import { ConfigurationManager } from '../../configuration/configurationManager';
import { ConfiguredValue } from '../../configuration/configuredValue';
import { QuickActionDefinitions } from './quickActionDefinitions';

type ScopeFieldName = 'globalValue' | 'workspaceValue' | 'workspaceFolderValue';

export class QuickActionConfigurationManager extends ConfigurationManager<QuickActionDefinitions> {
  constructor(configurationKey: string) {
    super(configurationKey, QuickActionConfigurationManager.loadConfiguredValues);
  }

  private static loadConfiguredValues(
    key: string,
    target?: vscode.ConfigurationTarget,
  ): ConfiguredValue<QuickActionDefinitions>[] {
    const inspected = vscode.workspace.getConfiguration().inspect<QuickActionDefinitions>(key);
    if (!inspected) {
      return [];
    }

    const scopeFields: [vscode.ConfigurationTarget, ScopeFieldName][] = (
      target
        ? [target]
        : [
            vscode.ConfigurationTarget.Global,
            vscode.ConfigurationTarget.Workspace,
            vscode.ConfigurationTarget.WorkspaceFolder,
          ]
    ).map((t) => [t, QuickActionConfigurationManager.getScopeFieldName(t)]);

    const result: ConfiguredValue<QuickActionDefinitions>[] = [];

    for (const [scope, field] of scopeFields) {
      const value = inspected[field];
      if (!value || Object.keys(value).length === 0) {
        continue;
      }

      result.push({
        sites: [
          {
            target: scope,
            value: JSON.stringify(value),
          },
        ],
        value,
      });
    }

    return result;
  }
}
