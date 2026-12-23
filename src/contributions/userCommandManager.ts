import * as vscode from 'vscode';
import { executeMacro } from '../commands/runMacro';
import { Context } from '../context';
import { getQuickActionCommandId } from '../runtime/macros/quickAction/quickActionCommandId';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';
import { QuickActionSource } from '../runtime/sources/quickActionSource';
import { SourceId } from '../runtime/sources/sourceId';

export class UserCommandManager implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly registrations: Map<SourceId, Map<string, vscode.Disposable>>;

  constructor(private readonly context: Context) {
    this.registrations = new Map();

    const sources = this.getSources();

    // TODO: Handle QuickActionSource additions/removals.
    this.disposables = [
      ...sources.flatMap((source) => [
        source.onDidAddMacros(() => void this.refreshSource(source)),
        source.onDidChangeMacros(() => void this.refreshSource(source)),
        source.onDidRemoveMacros(() => void this.refreshSource(source)),
      ]),
    ];

    for (const source of sources) {
      void this.refreshSource(source);
    }
  }

  public dispose(): void {
    this.unregisterAll();

    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  private getSources(): readonly QuickActionSource[] {
    return this.context.sources
      .getSources({ excludeNonCanonical: true, excludeUntitled: true })
      .filter((source): source is QuickActionSource => source instanceof QuickActionSource);
  }

  private async refreshSource(source: QuickActionSource): Promise<void> {
    this.unregisterSource(source);

    for (const macro of await source.getMacros()) {
      this.tryRegister(source, macro);
    }
  }

  private tryRegister(source: QuickActionSource, macro: QuickActionMacro): void {
    const commandId = getQuickActionCommandId(macro);
    if (!commandId) {
      return;
    }

    if (this.hasCommand(commandId)) {
      this.context.log.warn(
        `Skipping command registration for Quick Action '${macro.name}' (duplicate id: ${commandId})`,
      );
      return;
    }

    const registration = vscode.commands.registerCommand(commandId, () =>
      executeMacro(this.context, macro),
    );

    let sourceRegistrations = this.registrations.get(source.id);

    if (!sourceRegistrations) {
      sourceRegistrations = new Map();
      this.registrations.set(source.id, sourceRegistrations);
    }

    sourceRegistrations.set(commandId, registration);
  }

  private hasCommand(commandId: string): boolean {
    for (const registrations of this.registrations.values()) {
      if (registrations.has(commandId)) {
        return true;
      }
    }

    return false;
  }

  private unregisterSource(source: QuickActionSource): void {
    const registrations = this.registrations.get(source.id);

    if (!registrations) {
      return;
    }

    for (const registration of registrations.values()) {
      registration.dispose();
    }

    this.registrations.delete(source.id);
  }

  private unregisterAll(): void {
    for (const registrations of this.registrations.values()) {
      for (const registration of registrations.values()) {
        registration.dispose();
      }
    }

    this.registrations.clear();
  }
}
