import * as vscode from 'vscode';
import { executeMacro } from '../commands/runMacro';
import { Context } from '../context';
import { QuickActionMacro } from '../runtime/macros/quickAction/quickActionMacro';
import { QuickActionSource } from '../runtime/sources/quickActionSource';
import { SourceId } from '../runtime/sources/sourceId';

export class UserCommandManager implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly registrations: Map<SourceId, Map<string, vscode.Disposable>>;

  constructor(private readonly context: Context) {
    this.registrations = new Map();

    const sources = this.getSources();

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
      .getSources({ onlyCanonical: true, excludeUntitled: true })
      .filter(
        (source): source is QuickActionSource =>
          source instanceof QuickActionSource,
      );
  }

  private async refreshSource(source: QuickActionSource): Promise<void> {
    this.unregisterSource(source);

    for (const macro of await source.getMacros()) {
      this.tryRegister(source, macro);
    }
  }

  private tryRegister(
    source: QuickActionSource,
    macro: QuickActionMacro,
  ): void {
    const commandId = this.getCommandId(macro);
    if (!commandId || this.hasCommand(commandId)) {
      return;
    }

    const registration = vscode.commands.registerCommand(
      commandId,
      () => executeMacro(this.context, macro),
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

  private getCommandId(macro: QuickActionMacro): string | undefined {
    const configuration = macro.quickAction.createCommand;
    if (!configuration) {
      return;
    }

    const id =
      configuration === true
        ? macro.name
        : configuration.id ?? macro.name;

    const segment = this.toCommandSegment(id);
    if (!segment) {
      return;
    }

    return `macros.user.${segment}`;
  }

  private toCommandSegment(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}