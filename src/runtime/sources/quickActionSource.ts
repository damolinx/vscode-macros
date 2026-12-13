import * as vscode from 'vscode';
import { Context } from '../../context';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import { QuickActionConfigurationManager } from '../macros/quickAction/quickActionConfigurationManager';
import { QuickActionMacro } from '../macros/quickAction/quickActionMacro';
import { getQuickActionId, QuickActionId } from '../macros/quickAction/quickActionMacroId';
import { Source } from './source';

export const QUICK_ACTION_CONFIGURATION_KEY = 'macros.quickActions';

export class QuickActionSource extends Source<MacroId, Macro<MacroId>> {
  public readonly configuration: QuickActionConfigurationManager;
  public readonly supportedLanguages: readonly MacroLanguageId[];

  constructor(
    context: Context,
    public readonly configurationTarget: vscode.ConfigurationTarget,
  ) {
    super(
      context,
      vscode.Uri.from({
        scheme: 'macro-quickAction',
        authority: vscode.ConfigurationTarget[configurationTarget],
      }),
    );
    this.configuration = new QuickActionConfigurationManager(QUICK_ACTION_CONFIGURATION_KEY);
    this.supportedLanguages = [];

    this.disposables.push(this.configuration.onDidChangeConfiguredValues(() => this.reset()));
    this.syncSettings();
  }

  public get configurationKey(): string {
    return this.configuration.configurationKey;
  }

  public override createMacroId(uri: vscode.Uri): QuickActionId | undefined {
    return this.owns(uri) ? getQuickActionId(uri) : undefined;
  }

  public override get name(): string {
    const scope =
      this.configurationTarget === vscode.ConfigurationTarget.Global
        ? 'User'
        : vscode.ConfigurationTarget[this.configurationTarget];
    return `Quick Actions (${scope})`;
  }

  public override owns(uri: vscode.Uri): boolean {
    return uri.scheme === this.uri.scheme && uri.authority === this.uri.authority;
  }

  public override ownsDocument(document: vscode.TextDocument): boolean {
    return this.owns(document.uri);
  }

  public override reset(): void {
    super.reset();
    this.syncSettings();
  }

  private syncSettings() {
    this.addMacros(
      ...this.configuration.configuredValues
        .filter((configuredValue) => configuredValue.sites[0].target === this.configurationTarget)
        .flatMap((configuredValue) =>
          Object.entries(configuredValue.value).map(([name, quickAction]) => {
            const uri = this.uri.with({ path: `/${name}` });
            return QuickActionMacro.create(uri, name, quickAction, configuredValue.sites[0].target);
          }),
        ),
    );
  }
}
