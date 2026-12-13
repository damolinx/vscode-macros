import * as vscode from 'vscode';
import { MacroId } from './macroId';
import { MacroLanguageId } from './macroLanguage';
import { MacroSnapshot } from './macroSnapshot';

export abstract class Macro<TId extends MacroId = MacroId> {
  public constructor(
    public readonly id: TId,
    public readonly uri: vscode.Uri,
    public readonly languageId?: MacroLanguageId,
  ) {}

  public abstract getSnapshot(): Promise<MacroSnapshot<TId>> | MacroSnapshot<TId>;

  public abstract get name(): string;
}
