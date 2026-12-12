import * as vscode from 'vscode';
import { isParent, uriBasename } from '../../common/uri';
import { Context } from '../../context';
import { ConfiguredValue } from '../configuration/configuredValue';
import { CodeMacro } from '../macros/code/codeMacro';
import { CodeMacroId, getCodeMacroId } from '../macros/code/codeMacroId';
import { MacroLanguageId } from '../macros/macroLanguage';
import {
  AllMacroLanguages,
  getMacroExtensions,
  isMacroLanguage,
  resolveMacroLanguageFor,
} from '../macros/macroLanguages';
import { Source } from './source';

export class UriSource extends Source<CodeMacroId, CodeMacro> {
  private initialized: boolean;
  public readonly name: string;
  public readonly supportedLanguages: readonly MacroLanguageId[];
  private readonly watcher?: vscode.FileSystemWatcher;

  constructor(
    context: Context,
    public readonly configuredValue: ConfiguredValue<vscode.Uri>,
  ) {
    super(context, configuredValue.value);
    this.initialized = false;
    this.name = uriBasename(this.uri);
    this.supportedLanguages = AllMacroLanguages.map(({ id }) => id);

    if (this.uri.scheme === 'file') {
      const watcher = vscode.workspace.createFileSystemWatcher(
        new vscode.RelativePattern(this.uri, `*.{${getMacroExtensions(false).join(',')}}`),
      );
      this.watcher = watcher;
      this.watcher.onDidCreate((uri) =>
        this.addMacros(new CodeMacro(resolveMacroLanguageFor(uri)!.id, uri)),
      );
      this.watcher.onDidChange((uri) => this.reportChangedMacros(getCodeMacroId(uri)));
      this.watcher.onDidDelete((uri) => this.removeMacros(getCodeMacroId(uri)));
      this.disposables.push({ dispose: () => watcher.dispose() });
    }
  }

  public override get scope(): vscode.TaskScope | vscode.WorkspaceFolder {
    return vscode.workspace.getWorkspaceFolder(this.uri) ?? super.scope;
  }

  public override createMacroId(uri: vscode.Uri): CodeMacroId | undefined {
    return this.owns(uri) ? getCodeMacroId(uri) : undefined;
  }

  public override owns(uri: vscode.Uri): boolean {
    return isParent(this.uri, uri, { mustBeImmediate: true });
  }

  public override ownsDocument(document: vscode.TextDocument): boolean {
    return isMacroLanguage(document.languageId) && this.owns(document.uri);
  }

  public override async getMacros(): Promise<readonly CodeMacro[]> {
    await this.ensureInitialized();
    return super.getMacros();
  }

  public override async getMacroById(id: CodeMacroId): Promise<CodeMacro | undefined> {
    await this.ensureInitialized();
    return super.getMacroById(id);
  }

  public override reset(): void {
    super.reset();
    this.initialized = false;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const entries = await vscode.workspace.fs.readDirectory(this.uri).then(undefined, (error) => {
      this.context.log.warn(`Failed to load '${this.name}' — `, error);
      return [];
    });

    const macros: CodeMacro[] = [];
    for (const [name, type] of entries) {
      const fileInfo = type & vscode.FileType.File && resolveMacroLanguageFor(name);
      if (!fileInfo) {
        continue;
      }
      macros.push(new CodeMacro(fileInfo.id, vscode.Uri.joinPath(this.uri, name)));
    }

    this.addMacros(...macros);
    this.initialized = true;
  }
}
