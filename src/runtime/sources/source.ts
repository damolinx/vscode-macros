import * as vscode from 'vscode';
import { ProviderValue } from '../../common/providerValue';
import { Context } from '../../context';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import { getSourceId, SourceId } from './sourceId';

export abstract class Source<
  TMacroId extends MacroId = MacroId,
  TMacro extends Macro<TMacroId> = Macro<TMacroId>,
>
  implements vscode.Disposable
{
  protected readonly disposables: vscode.Disposable[];
  private readonly macrosById: Map<TMacroId, TMacro>;
  private readonly onDidAddMacrosEmitter: vscode.EventEmitter<TMacro[]>;
  private readonly onDidChangeMacrosEmitter: vscode.EventEmitter<TMacro[]>;
  private readonly onDidRemoveMacrosEmitter: vscode.EventEmitter<TMacro[]>;

  protected constructor(
    protected readonly context: Context,
    public readonly uri: vscode.Uri,
    public readonly id: SourceId = getSourceId(uri),
  ) {
    this.macrosById = new Map();
    this.disposables = [
      (this.onDidAddMacrosEmitter = new vscode.EventEmitter()),
      (this.onDidChangeMacrosEmitter = new vscode.EventEmitter()),
      (this.onDidRemoveMacrosEmitter = new vscode.EventEmitter()),
    ];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public abstract createMacroId(uri: vscode.Uri): TMacroId | undefined;

  public abstract get supportedLanguages(): readonly MacroLanguageId[];

  public get canonical(): boolean {
    return true;
  }

  public getMacros(): Promise<readonly TMacro[]> | readonly TMacro[] {
    return [...this.macrosById.values()];
  }

  public getMacroById(id: TMacroId): ProviderValue<TMacro> {
    return this.macrosById.get(id);
  }

  public getMacroFor(uri: vscode.Uri): ProviderValue<TMacro> {
    const macroId = this.createMacroId(uri);
    if (!macroId) {
      return;
    }

    const macro = this.getMacroById(macroId);
    return macro;
  }

  public abstract get name(): string;

  public get scope(): vscode.TaskScope | vscode.WorkspaceFolder {
    return vscode.TaskScope.Global;
  }

  public get onDidAddMacros(): vscode.Event<TMacro[]> {
    return this.onDidAddMacrosEmitter.event;
  }

  public get onDidChangeMacros(): vscode.Event<TMacro[]> {
    return this.onDidChangeMacrosEmitter.event;
  }

  public get onDidRemoveMacros(): vscode.Event<TMacro[]> {
    return this.onDidRemoveMacrosEmitter.event;
  }

  public abstract owns(uri: vscode.Uri): boolean;

  public ownsDocument(document: vscode.TextDocument): boolean {
    return this.owns(document.uri);
  }

  protected addMacros(...macros: TMacro[]): void {
    const added: TMacro[] = [];
    macros.forEach((macro) => {
      if (!this.macrosById.has(macro.id)) {
        this.macrosById.set(macro.id, macro);
        added.push(macro);
      }
    });
    if (added.length) {
      this.onDidAddMacrosEmitter.fire(added);
    }
  }

  protected removeMacros(...macrosOrIds: (TMacro | TMacroId)[]): void {
    const removed: TMacro[] = [];
    macrosOrIds.forEach((itemOrId) => {
      const item = typeof itemOrId === 'string' ? this.macrosById.get(itemOrId) : itemOrId;
      if (item && this.macrosById.delete(item.id)) {
        removed.push(item);
      }
    });
    if (removed.length) {
      this.onDidRemoveMacrosEmitter.fire(removed);
    }
  }

  protected reportChangedMacros(...macrosOrIds: (TMacro | TMacroId)[]): void {
    const changed: TMacro[] = [];
    macrosOrIds.forEach((itemOrId) => {
      const item = typeof itemOrId === 'string' ? this.macrosById.get(itemOrId) : itemOrId;
      if (item) {
        changed.push(item);
      }
    });
    if (changed.length) {
      this.onDidChangeMacrosEmitter.fire(changed);
    }
  }

  public reset(): void {
    if (this.macrosById.size) {
      this.removeMacros(...this.macrosById.keys());
    }
  }
}
