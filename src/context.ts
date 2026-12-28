import * as vscode from 'vscode';
import * as fs from 'fs';
import { Configuration } from './configuration';
import { ExecutionManager } from './runtime/execution/executionManager';
import { MacroId } from './runtime/macros/macroId';
import { StartupManager } from './runtime/macros/startupManager';
import { MacroSourceManager } from './runtime/sources/macroSourceManager';
import { MacroReplTerminalManager } from './views/repl/macroReplTerminalFactory';

export class Context {
  public readonly appId: 'vscode' | 'cursor';
  public readonly configuration: Configuration;
  public readonly executions: ExecutionManager;
  public readonly isRemote: boolean;
  public readonly log: vscode.LogOutputChannel;
  public mruMacro?: { id: MacroId; uri: vscode.Uri };
  public readonly replTerminals: MacroReplTerminalManager;
  public readonly sources: MacroSourceManager;
  public readonly startupMacros: StartupManager;

  constructor(public readonly extensionContext: vscode.ExtensionContext) {
    this.appId = vscode.env.appName === 'Cursor' ? 'cursor' : 'vscode';
    this.isRemote = Boolean(vscode.env.remoteName);
    this.configuration = new Configuration();

    this.log = vscode.window.createOutputChannel('Macros', { log: true });
    this.executions = new ExecutionManager(this);
    this.sources = new MacroSourceManager(this);
    this.replTerminals = new MacroReplTerminalManager(this);
    this.startupMacros = new StartupManager(this);

    this.disposables.push(this.log, this.executions, this.sources, this.startupMacros);
  }

  public get disposables(): vscode.Disposable[] {
    return this.extensionContext.subscriptions;
  }

  /**
   * Read file from packaged `resources/` files.
   */
  public async readResource(...pathSegments: string[]): Promise<string> {
    const uri = vscode.Uri.joinPath(
      this.extensionContext.extensionUri,
      'resources',
      ...pathSegments,
    );
    const content = await fs.promises.readFile(uri.fsPath, 'utf8');
    return content;
  }
}
