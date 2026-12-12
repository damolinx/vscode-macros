import * as vscode from 'vscode';
import { normalizePathSeparators, resolveTokenizedPath } from '../../common/pathTokenization';
import { ConfigurationSite } from './configurationSite';
import { ConfiguredValue } from './configuredValue';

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
export function loadConfiguredUriValues(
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

/**
 * Converts a string that represents a path or a URI into a {@link vscode.Uri}
 * instance. This in particular handles Windows paths that confuse the
 * {@link vscode.Uri.parse} method.
 */
export function resolveAsUri(pathOrUri: string): vscode.Uri {
  const candidate = vscode.Uri.parse(pathOrUri);
  return candidate.scheme.length > 1 ? candidate : vscode.Uri.file(pathOrUri);
}

type ScopeFieldName = 'globalValue' | 'workspaceValue' | 'workspaceFolderValue';
function getScopeFieldName(target: vscode.ConfigurationTarget): ScopeFieldName {
  switch (target) {
    case vscode.ConfigurationTarget.Global:
      return 'globalValue';
    case vscode.ConfigurationTarget.Workspace:
      return 'workspaceValue';
    case vscode.ConfigurationTarget.WorkspaceFolder:
      return 'workspaceFolderValue';
  }
}
