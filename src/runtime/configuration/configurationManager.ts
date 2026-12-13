import * as vscode from 'vscode';
import { Lazy } from '../../common/lazy';
import { ConfiguredValue } from './configuredValue';

export type ScopeFieldName = 'globalValue' | 'workspaceValue' | 'workspaceFolderValue';

export const SupportedTargets = [
  vscode.ConfigurationTarget.Global,
  vscode.ConfigurationTarget.Workspace,
  vscode.ConfigurationTarget.WorkspaceFolder,
] as const;

export class ConfigurationManager<TStored, TValue = TStored> implements vscode.Disposable {
  private readonly configuredValuesCache: Lazy<readonly ConfiguredValue<TValue>[]>;
  private readonly disposables: vscode.Disposable[];
  private readonly onDidChangeConfiguredValuesEmitter: vscode.EventEmitter<void>;

  constructor(
    public readonly configurationKey: string,
    protected readonly loadConfiguredValues: (
      configurationKey: string,
      configurationTarget?: vscode.ConfigurationTarget,
    ) => readonly ConfiguredValue<TValue>[],
    public readonly supportedConfigurationTargets: readonly vscode.ConfigurationTarget[] = SupportedTargets,
  ) {
    this.configuredValuesCache = new Lazy(() => this.loadConfiguredValues(this.configurationKey));
    this.disposables = [
      (this.onDidChangeConfiguredValuesEmitter = new vscode.EventEmitter()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration(this.configurationKey)) {
          this.configuredValuesCache.reset();
          this.onDidChangeConfiguredValuesEmitter.fire();
        }
      }),
    ];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get configuredValues(): readonly ConfiguredValue<TValue>[] {
    return this.configuredValuesCache.get();
  }

  public get onDidChangeConfiguredValues(): vscode.Event<void> {
    return this.onDidChangeConfiguredValuesEmitter.event;
  }

  protected validateConfigurationTarget(target: vscode.ConfigurationTarget): void {
    if (!this.supportedConfigurationTargets.includes(target)) {
      throw new Error(
        `Configuration target '${target}' is not supported by '${this.configurationKey}'.`,
      );
    }
  }

  protected getConfiguredValuesForTarget(target: vscode.ConfigurationTarget): TStored | undefined {
    this.validateConfigurationTarget(target);

    const inspected = vscode.workspace.getConfiguration().inspect<TStored>(this.configurationKey);

    if (!inspected) {
      return;
    }

    switch (target) {
      case vscode.ConfigurationTarget.Global:
        return inspected.globalValue;

      case vscode.ConfigurationTarget.Workspace:
        return inspected.workspaceValue;

      case vscode.ConfigurationTarget.WorkspaceFolder:
        return inspected.workspaceFolderValue;

      default:
        throw new Error(`Unhandled configuration target '${target}'.`);
    }
  }

  protected updateConfiguredValues(
    values: TStored,
    target: vscode.ConfigurationTarget,
  ): Thenable<void> {
    return vscode.workspace.getConfiguration().update(this.configurationKey, values, target);
  }

  protected static getScopeFieldName(target: vscode.ConfigurationTarget): ScopeFieldName {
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
