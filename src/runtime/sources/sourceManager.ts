import * as vscode from 'vscode';
import { Context } from '../../context';
import { UriConfigurationManager } from '../configuration/uriConfigurationManager';
import { Macro } from '../macros/macro';
import { MacroId } from '../macros/macroId';
import { QuickActionSource } from './quickActionSource';
import { Source } from './source';
import { SourceId } from './sourceId';
import { UntitledSource } from './untitledSource';
import { UriSource } from './uriSource';

export interface SourceFilter {
  readonly excludeQuickActions?: boolean;
  readonly excludeUntitled?: boolean;
  readonly onlyCanonical?: boolean;
}

export class SourceRegistration implements vscode.Disposable {
  constructor(
    public readonly source: Source,
    public readonly fromConfiguration: boolean,
    public readonly disposables: vscode.Disposable[],
  ) {}

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.source.dispose();
  }
}

export interface SourceResolution {
  readonly source: Source;
  readonly macro: Macro;
}

export abstract class SourceManager implements vscode.Disposable {
  protected readonly disposables: vscode.Disposable[];
  private readonly onDidChangeSourcesEmitter: vscode.EventEmitter<{
    added?: Source[];
    removed?: Source[];
  } | void>;
  private readonly sourcesById: Map<SourceId, SourceRegistration>;

  protected constructor(
    protected readonly context: Context,
    protected readonly configuration: UriConfigurationManager,
  ) {
    this.sourcesById = new Map();
    this.disposables = [
      this.configuration,
      this.configuration.onDidChangeConfiguredValues(() => this.syncConfiguredSources()),
      (this.onDidChangeSourcesEmitter = new vscode.EventEmitter()),
    ];

    this.syncConfiguredSources();
  }

  public dispose(): void {
    this.detachSources(
      this.sourcesById
        .values()
        .map(({ source }) => source)
        .toArray(),
    );
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get configurationKey(): string {
    return this.configuration.configurationKey;
  }

  public async getMacros(filter?: SourceFilter): Promise<Macro[]> {
    const sources = [...this.iterateSources(filter)];
    const macros = await Promise.all(sources.map((source) => Promise.resolve(source.getMacros())));
    return macros.flat();
  }

  public async getMacrosWithSources(
    filter?: SourceFilter,
  ): Promise<{ macro: Macro; source: Source }[]> {
    const sources = [...this.iterateSources(filter)];

    const results = await Promise.all(
      sources.map(async (source) => {
        const macros = await source.getMacros();
        return macros.map((macro) => ({ macro, source }));
      }),
    );

    return results.flat();
  }

  public async getMacroById<TMacroId extends MacroId>(id: TMacroId): Promise<Macro | undefined> {
    for (const canonical of [true, false]) {
      for (const source of this.iterateSources({ onlyCanonical: canonical })) {
        const macro = await source.getMacroById(id);
        if (macro) {
          return macro;
        }
      }
    }
    return;
  }

  public async getMacroFor(uri: vscode.Uri): Promise<Macro | undefined> {
    const result = await this.resolveFor(uri);
    return result?.macro;
  }

  public getMacroIdFor(uri: vscode.Uri): MacroId | undefined {
    const source = this.getSourceFor(uri);
    return source?.createMacroId(uri);
  }

  public get onDidChangeSources(): vscode.Event<{ added?: Source[]; removed?: Source[] } | void> {
    return this.onDidChangeSourcesEmitter.event;
  }

  private iterateSources(filter?: SourceFilter): Iterable<Source> {
    let sources = this.sourcesById.values().map(({ source }) => source);
    if (filter?.onlyCanonical) {
      sources = sources.filter((source) => source.canonical);
    }
    if (filter?.excludeQuickActions) {
      sources = sources.filter((source) => !(source instanceof QuickActionSource));
    }
    if (filter?.excludeUntitled) {
      sources = sources.filter((source) => !(source instanceof UntitledSource));
    }

    return sources;
  }

  public getSources(filter?: SourceFilter): readonly Source[] {
    return [...this.iterateSources(filter)];
  }

  public getSource(id: SourceId): Source | undefined {
    return this.sourcesById.get(id)?.source;
  }

  public getSourceFor(uri: vscode.Uri): Source | undefined {
    for (const canonical of [true, false]) {
      for (const source of this.iterateSources({ onlyCanonical: canonical })) {
        if (source.owns(uri)) {
          return source;
        }
      }
    }
    return;
  }

  public getSourceForMacroId(id: MacroId): Source | undefined {
    for (const canonical of [true, false]) {
      for (const source of this.iterateSources({ onlyCanonical: canonical })) {
        if (source.getMacroById(id)) {
          return source;
        }
      }
    }
    return;
  }

  public async resolveFor(uri: vscode.Uri): Promise<SourceResolution | undefined> {
    for (const canonical of [true, false]) {
      for (const source of this.iterateSources({ onlyCanonical: canonical })) {
        const macro = await source.getMacroFor(uri);
        if (macro) {
          return { source, macro };
        }
      }
    }

    return;
  }

  public refresh(): void {
    this.syncConfiguredSources(true);
    for (const { source } of this.sourcesById.values()) {
      source.reset();
    }
    this.onDidChangeSourcesEmitter.fire();
  }

  protected attachSources(
    sources: { source: Source; configured: boolean }[],
    suppressEvent?: true,
  ): Source[] {
    const attachedSources: Source[] = [];
    for (const { source, configured } of sources) {
      const registration = this.sourcesById.get(source.id);
      if (registration) {
        continue;
      }

      this.sourcesById.set(
        source.id,
        new SourceRegistration(source, configured, [
          source.onDidAddMacros(() => this.onDidChangeSourcesEmitter.fire()),
          source.onDidChangeMacros(() => this.onDidChangeSourcesEmitter.fire()),
          source.onDidRemoveMacros(() => this.onDidChangeSourcesEmitter.fire()),
        ]),
      );
      attachedSources.push(source);
    }

    if (attachedSources.length && !suppressEvent) {
      this.onDidChangeSourcesEmitter.fire({ added: attachedSources });
    }
    return attachedSources;
  }

  protected detachSources(
    sourceOrSourceIds: (SourceId | Source)[],
    suppressEvent?: true,
  ): Source[] {
    const detachedSources: Source[] = [];
    for (const sourceOrSourceId of sourceOrSourceIds) {
      const id = sourceOrSourceId instanceof Source ? sourceOrSourceId.id : sourceOrSourceId;

      const registration = this.sourcesById.get(id);
      if (!registration) {
        continue;
      }

      registration.dispose();
      this.sourcesById.delete(registration.source.id);
      detachedSources.push(registration.source);
    }

    if (detachedSources.length && !suppressEvent) {
      this.onDidChangeSourcesEmitter.fire({ removed: detachedSources });
    }
    return detachedSources;
  }

  private syncConfiguredSources(suppressEvent?: true): void {
    const removed = this.detachSources(
      this.sourcesById
        .values()
        .filter(({ fromConfiguration: configured }) => configured)
        .map(({ source }) => source)
        .toArray(),
      true,
    );
    const added = this.attachSources(
      this.configuration.configuredValues.map((configuredValue) => ({
        source: new UriSource(this.context, configuredValue),
        configured: true,
      })),
      true,
    );

    if (!suppressEvent && (added.length || removed.length)) {
      this.onDidChangeSourcesEmitter.fire();
    }
  }
}
