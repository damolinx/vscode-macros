import * as vscode from 'vscode';
import { Configuration } from './configuration';
import { ExecutionManager } from './runtime/execution/executionManager';
import { MacroId } from './runtime/macros/macroId';
import { StartupManager } from './runtime/macros/startupManager';
import { MacroSourceManager } from './runtime/sources/macroSourceManager';
import { MacroReplTerminalManager } from './views/repl/macroReplTerminalFactory';

export class Context {
  public readonly configuration: Configuration;
  public readonly executions: ExecutionManager;
  public readonly log: vscode.LogOutputChannel;
  public mruMacro?: { id: MacroId; uri: vscode.Uri };
  public readonly replTerminals: MacroReplTerminalManager;
  public readonly sources: MacroSourceManager;
  public readonly startupMacros: StartupManager;

  constructor(public readonly extensionContext: vscode.ExtensionContext) {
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

  public get isRemote(): boolean {
    return Boolean(vscode.env.remoteName);
  }
}
