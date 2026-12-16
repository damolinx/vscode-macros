import * as vscode from 'vscode';
import { Macro } from '../macro';
import { QuickAction } from './quickActionDefinitions';
import { getQuickActionId, QuickActionId } from './quickActionMacroId';
import { QuickActionSnapshot } from './quickActionSnapshot';

export class QuickActionMacro extends Macro<QuickActionId> {
  declare public readonly languageId: undefined;

  constructor(
    id: QuickActionId,
    uri: vscode.Uri,
    public readonly name: string,
    public readonly quickAction: QuickAction,
    public readonly configurationTarget: vscode.ConfigurationTarget,
  ) {
    super(id, uri);
  }

  public override getSnapshot(): QuickActionSnapshot {
    return new QuickActionSnapshot(this.id, this.uri, this.name, this.quickAction);
  }

  public static create(
    uri: vscode.Uri,
    name: string,
    quickAction: QuickAction,
    configurationTarget: vscode.ConfigurationTarget,
  ): QuickActionMacro {
    return new QuickActionMacro(getQuickActionId(uri), uri, name, quickAction, configurationTarget);
  }
}
