import * as vscode from 'vscode';
import {
  normalizePathSeparators,
  resolveTokenizedPath,
  tokenizeUri,
} from '../../common/pathTokenization';
import { resolveAsUri } from '../../common/uri';
import { ConfigurationManager } from './configurationManager';
import { ScopeFieldName, getScopeFieldName } from './configurationScope';
import { ConfigurationSite } from './configurationSite';
import { ConfiguredValue } from './configuredValue';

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

export class UriConfigurationManager extends ConfigurationManager<string[], vscode.Uri> {
  constructor(configurationKey: string, supportedTargets?: readonly vscode.ConfigurationTarget[]) {
    super(configurationKey, UriConfigurationManager.loadConfiguredValues, supportedTargets);
  }

  /**
   * Loads configured URI values, expanding tokens and merging
   * duplicate entries from different configuration scopes.
   */
  private static loadConfiguredValues(
    key: string,
    target?: vscode.ConfigurationTarget,
  ): ConfiguredValue<vscode.Uri>[] {
    const inspected = vscode.workspace.getConfiguration().inspect<string[]>(key);
    if (!inspected) {
      return [];
    }

    const scopeFields: [vscode.ConfigurationTarget, ScopeFieldName][] = (
      target ? [target] : [vscode.ConfigurationTarget.Global, vscode.ConfigurationTarget.Workspace]
    ).map((t) => [t, getScopeFieldName(t)]);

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
            value: resolveAsUri(expandedValue),
          });
        }
      }
    }

    return [...expandedToConfiguredValue.values()];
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

    const configuredValues = [...(this.getConfiguredValuesForTarget(configurationTarget) ?? [])];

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
    const configuredValues = this.getConfiguredValuesForTarget(target) ?? [];
    const source = uri.scheme === 'file' ? normalizePathSeparators(uri.fsPath) : uri.toString();

    const { tokenizedSource } = tokenizeUri(uri);
    const targetValue = tokenizedSource ?? source;

    const updatedValues = configuredValues.filter((value) => {
      const normalized = normalizePathSeparators(value);
      return normalized !== source && normalized !== tokenizedSource;
    });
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
    return Promise.all(this.supportedTargets.map((target) => this.unregister(uri, target)));
  }
}
