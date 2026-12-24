import * as vscode from 'vscode';
import { EXTENSION_PREFIX } from './constants';

export class Configuration {
  private configuration(scope?: vscode.ConfigurationScope): vscode.WorkspaceConfiguration {
    return vscode.workspace.getConfiguration(EXTENSION_PREFIX, scope);
  }

  /**
   * Get a configuration value.
   *
   * When a {@param scope} is provided, the value is resolved for that scope.
   * Otherwise, VS Code's normal configuration precedence rules apply.
   *
   * When the setting is not defined, {@param defaultValue} is returned.
   */
  public value<T>(section: string, defaultValue: T, scope?: vscode.ConfigurationScope): T;
  public value<T>(
    section: string,
    defaultValue?: T,
    scope?: vscode.ConfigurationScope,
  ): T | undefined {
    return this.configuration(scope).get(section, defaultValue);
  }

  /**
   * Update a configuration value.
   *
   * When a {@param scope} is provided, the update is applied to that scope.
   * Otherwise, the update is applied according to the supplied
   * {@param configurationTarget}.
   *
   * @param configurationTarget The {@link ConfigurationTarget configuration target} or a boolean value.
   *	- If `true` updates {@link ConfigurationTarget.Global Global settings}.
   *	- If `false` updates {@link ConfigurationTarget.Workspace Workspace settings}.
   *	- If `undefined` or `null` updates to {@link ConfigurationTarget.WorkspaceFolder Workspace folder settings}
   *    if configuration is resource specific, otherwise to {@link ConfigurationTarget.Workspace Workspace settings}.
   */
  public updateValue<T>(
    section: string,
    value: T,
    scope?: vscode.ConfigurationScope,
    configurationTarget?: vscode.ConfigurationTarget | boolean | null,
  ): Thenable<void> {
    return this.configuration(scope).update(section, value, configurationTarget);
  }
}
