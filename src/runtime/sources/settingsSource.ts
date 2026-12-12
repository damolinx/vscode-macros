import * as vscode from 'vscode';
import { Context } from '../../context';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import { Source } from './source';

export class SettingsSource extends Source<MacroId, Macro<MacroId>> {
  public readonly supportedLanguages: readonly MacroLanguageId[];

  constructor(
    context: Context,
    public readonly configurationTarget: vscode.ConfigurationTarget,
  ) {
    super(
      context,
      vscode.Uri.from({ scheme: 'settings', authority: configurationTarget.toString() }),
    );
    this.supportedLanguages = [];
  }

  public override get scope(): vscode.TaskScope | vscode.WorkspaceFolder {
    switch (this.configurationTarget) {
      case vscode.ConfigurationTarget.Global:
        return vscode.TaskScope.Global;

      case vscode.ConfigurationTarget.Workspace:
        return vscode.TaskScope.Workspace;

      case vscode.ConfigurationTarget.WorkspaceFolder:
        return vscode.TaskScope.Workspace;
    }
  }

  public override createMacroId(_uri: vscode.Uri): MacroId | undefined {
    return; // TODO
  }

  public override getMacros(): readonly Macro<MacroId>[] {
    return []; // TODO
  }

  public override get name(): string {
    return 'Quick Actions';
  }

  public override owns(_uri: vscode.Uri): boolean {
    return false;
  }

  public override ownsDocument(_document: vscode.TextDocument): boolean {
    return false;
  }
}
