import * as vscode from 'vscode';
import {
  normalizePathSeparators,
  resolveTokenizedPath,
  tokenizeUri,
} from '../../common/pathTokenization';
import { ConfigurationManager } from './configurationManager';
import { ConfigurationSite } from './configurationSite';
import { ConfiguredValue } from './configuredValue';

type ScopeFieldName = 'globalValue' | 'workspaceValue' | 'workspaceFolderValue';

export interface RegistrationResult {
  added: boolean;
  target: vscode.ConfigurationTarget;
  value: string;
}

export interface UnregistrationResult {
  removed: boolean;
  configurationTarget: vscode.ConfigurationTarget;
  value: string;
}

export class UriConfigurationManager extends ConfigurationManager<vscode.Uri> {
  constructor(
    configurationKey: string,
    supportedConfigurationTargets?: readonly vscode.ConfigurationTarget[],
  ) {
    super(
      configurationKey,
      UriConfigurationManager.loadConfiguredUriValues,
      supportedConfigurationTargets,
    );
  }

  public async register(
    uri: vscode.Uri,
    target?: vscode.ConfigurationTarget,
  ): Promise<RegistrationResult> {
    const { tokenizedSource, configurationTarget: detectedTarget } = tokenizeUri(uri);

    const configurationTarget = target ?? detectedTarget ?? vscode.ConfigurationTarget.Global;
    this.validateConfigurationTarget(configurationTarget);

    const source = uri.scheme === 'file' ? normalizePathSeparators(uri.fsPath) : uri.toString();
    const targetValue = tokenizedSource ?? source;

    const configuredValues = this.getConfiguredValuesForTarget(configurationTarget);
    if (
      configuredValues.includes(targetValue) ||
      (tokenizedSource && configuredValues.includes(source))
    ) {
      return {
        added: false,
        target: configurationTarget,
        value: targetValue,
      };
    }

    configuredValues.push(targetValue);

    await this.updateConfiguredValues(configuredValues, configurationTarget);

    return {
      added: true,
      target: configurationTarget,
      value: targetValue,
    };
  }

  public async unregister(
    uri: vscode.Uri,
    target: vscode.ConfigurationTarget,
  ): Promise<UnregistrationResult> {
    const configuredValues = this.getConfiguredValuesForTarget(target);
    const source = uri.scheme === 'file' ? normalizePathSeparators(uri.fsPath) : uri.toString();

    const { tokenizedSource } = tokenizeUri(uri);
    const updatedValues = configuredValues.filter(
      (value) => value !== source && value !== tokenizedSource,
    );

    const targetValue = tokenizedSource ?? source;
    if (updatedValues.length === configuredValues.length) {
      return {
        removed: false,
        configurationTarget: target,
        value: targetValue,
      };
    }

    await this.updateConfiguredValues(updatedValues, target);

    return {
      removed: true,
      configurationTarget: target,
      value: targetValue,
    };
  }

  public unregisterAll(uri: vscode.Uri): Promise<UnregistrationResult[]> {
    return Promise.all(
      this.supportedConfigurationTargets.map((target) => this.unregister(uri, target)),
    );
  }

  /**
   * Loads URI-based configuration values from the specified setting.
   *
   * Values are normalized, token-expanded, and de-duplicated after expansion.
   * When multiple configured values resolve to the same URI, their
   * configuration sites are merged into a single {@link ConfiguredValue}.
   *
   * @param key The configuration key containing URI or path values.
   * @param target
   * @returns The resolved URI values together with the configuration sites
   * from which they originated.
   */
  private static loadConfiguredUriValues(
    key: string,
    target?: vscode.ConfigurationTarget,
  ): ConfiguredValue<vscode.Uri>[] {
    const inspected = vscode.workspace.getConfiguration().inspect<string[]>(key);
    if (!inspected) {
      return [];
    }

    const scopeFields: [vscode.ConfigurationTarget, ScopeFieldName][] = (
      target ? [target] : [vscode.ConfigurationTarget.Global, vscode.ConfigurationTarget.Workspace]
    ).map((t) => [t, UriConfigurationManager.getScopeFieldName(t)]);

    const rawValueToScopes = new Map<string, Set<vscode.ConfigurationTarget>>();
    for (const [scope, field] of scopeFields) {
      const values = inspected[field];
      if (!values?.length) {
        continue;
      }

      for (const normalized of values.map(normalizePathSeparators)) {
        const scopes = rawValueToScopes.get(normalized);
        if (scopes) {
          scopes.add(scope);
        } else {
          rawValueToScopes.set(normalized, new Set([scope]));
        }
      }
    }

    // De-duplicate evaluated values
    const expandedToConfiguredValue = new Map<string, ConfiguredValue<vscode.Uri>>();
    for (const [rawValue, scopes] of rawValueToScopes) {
      const sites = [...scopes].map((scope): ConfigurationSite => ({
        target: scope,
        value: rawValue,
      }));
      for (const expandedValue of resolveTokenizedPath(rawValue)) {
        const entry = expandedToConfiguredValue.get(expandedValue);
        if (entry) {
          entry.sites.push(...sites);
        } else {
          expandedToConfiguredValue.set(expandedValue, {
            sites: sites as [ConfigurationSite, ...ConfigurationSite[]],
            value: UriConfigurationManager.resolveAsUri(expandedValue),
          });
        }
      }
    }

    return [...expandedToConfiguredValue.values()];
  }

  /**
   * Converts a string that represents a path or a URI into a {@link vscode.Uri}
   * instance. This in particular handles Windows paths that confuse the
   * {@link vscode.Uri.parse} method.
   */
  private static resolveAsUri(pathOrUri: string): vscode.Uri {
    const candidate = vscode.Uri.parse(pathOrUri);
    return candidate.scheme.length > 1 ? candidate : vscode.Uri.file(pathOrUri);
  }

  private static getScopeFieldName(target: vscode.ConfigurationTarget): ScopeFieldName {
    switch (target) {
      case vscode.ConfigurationTarget.Global:
        return 'globalValue';
      case vscode.ConfigurationTarget.Workspace:
        return 'workspaceValue';
      case vscode.ConfigurationTarget.WorkspaceFolder:
        return 'workspaceFolderValue';
    }
  }
}
