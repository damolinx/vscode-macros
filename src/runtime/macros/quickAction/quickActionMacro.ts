import * as vscode from 'vscode';
import { Macro } from '../macro';
import { QuickActionDefinition } from './quickActionDefinitions';
import { getQuickActionMacroId, QuickActionMacroId } from './quickActionMacroId';
import { QuickActionSnapshot } from './quickActionSnapshot';

export class QuickActionMacro extends Macro<QuickActionMacroId> {
  declare public readonly languageId: undefined;

  constructor(
    id: QuickActionMacroId,
    uri: vscode.Uri,
    name: string,
    public readonly quickAction: QuickActionDefinition,
    public readonly configurationTarget: vscode.ConfigurationTarget,
  ) {
    super(id, uri, name);
  }

  public override getSnapshot(): QuickActionSnapshot {
    return new QuickActionSnapshot(this.id, this.uri, this.name, this.quickAction);
  }

  public static create(
    uri: vscode.Uri,
    name: string,
    quickAction: QuickActionDefinition,
    configurationTarget: vscode.ConfigurationTarget,
  ): QuickActionMacro {
    return new QuickActionMacro(
      getQuickActionMacroId(uri),
      uri,
      name,
      quickAction,
      configurationTarget,
    );
  }
}
