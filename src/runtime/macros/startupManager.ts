import * as vscode from 'vscode';
import { formatDisplayUri } from '../../common/format';
import { resolveUri } from '../../common/uri';
import { Context } from '../../context';
import { ConfiguredValue } from '../configuration/configuredValue';
import {
  RegistrationResult,
  UnregistrationResult,
  UriConfigurationManager,
} from '../configuration/uriConfigurationManager';
import { createUriFromId } from '../id';
import { MacroId } from './macroId';

export const StartupSupportedTargets = [
  vscode.ConfigurationTarget.Global,
  vscode.ConfigurationTarget.Workspace,
] as const;

export interface StartupRegistration {
  macroId: MacroId;
  configuredValue: ConfiguredValue<vscode.Uri>;
}

export class StartupManager implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly onDidChangeStartupRegistrationsEmitter: vscode.EventEmitter<void>;
  private readonly startupConfigurations: UriConfigurationManager;
  private readonly registrationsByMacroId: Map<MacroId, StartupRegistration>;

  constructor(private readonly context: Context) {
    this.registrationsByMacroId = new Map();
    this.startupConfigurations = new UriConfigurationManager(
      'macros.startupMacros',
      StartupSupportedTargets,
    );
    this.disposables = [
      (this.onDidChangeStartupRegistrationsEmitter = new vscode.EventEmitter()),
      this.startupConfigurations.onDidChangeConfiguredValues(() =>
        this.reloadConfiguredRegistrations(),
      ),
    ];
    this.reloadConfiguredRegistrations();
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get configurationKey(): string {
    return this.startupConfigurations.configurationKey;
  }

  public get supportedConfigurationTargets(): readonly vscode.ConfigurationTarget[] {
    return this.startupConfigurations.supportedConfigurationTargets;
  }

  public get startupRegistrations(): readonly StartupRegistration[] {
    return [...this.registrationsByMacroId.values()];
  }

  public get onDidChangeStartupRegistrations(): vscode.Event<void> {
    return this.onDidChangeStartupRegistrationsEmitter.event;
  }

  public isRegistered(macroId: MacroId): boolean {
    return this.registrationsByMacroId.has(macroId);
  }

  public register(
    target?: vscode.ConfigurationTarget,
    ...macroIds: MacroId[]
  ): Promise<RegistrationResult[]> {
    // TODO: this will fire N configurationchanged events which is not ideal
    return Promise.all(
      macroIds.map((id) => this.startupConfigurations.register(createUriFromId(id), target)),
    );
  }

  public async unregister(
    target?: vscode.ConfigurationTarget,
    ...macroIds: MacroId[]
  ): Promise<UnregistrationResult[]> {
    // TODO: this will fire N configurationchanged events which is not ideal
    if (target !== undefined) {
      return Promise.all(
        macroIds.map((id) => this.startupConfigurations.unregister(createUriFromId(id), target)),
      );
    }
    const results = await Promise.all(
      macroIds.map((id) => this.startupConfigurations.unregisterAll(createUriFromId(id))),
    );
    return results.flat();
  }

  public refresh(): void {
    this.reloadConfiguredRegistrations();
  }

  private reloadConfiguredRegistrations(): void {
    this.registrationsByMacroId.clear();

    for (const configuredValue of this.startupConfigurations.configuredValues) {
      const uri = resolveUri(configuredValue.value);
      const macroId = this.context.sources.getMacroIdFor(uri);
      if (!macroId) {
        this.context.log.warn(
          'Ignoring unsupported startup macro registration',
          formatDisplayUri(uri),
        );
        continue;
      }

      this.registrationsByMacroId.set(macroId, { macroId, configuredValue });
    }

    this.onDidChangeStartupRegistrationsEmitter.fire();
  }
}
