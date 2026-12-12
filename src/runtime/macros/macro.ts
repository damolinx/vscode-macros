import * as vscode from 'vscode';
import { MacroId } from './macroId';
import { MacroLanguageId } from './macroLanguage';

export abstract class Macro<TId extends MacroId = MacroId> {
  protected constructor(
    public readonly id: TId,
    public readonly uri: vscode.Uri,
  ) {}

  public abstract get languageId(): MacroLanguageId;

  public abstract get name(): string;
}
