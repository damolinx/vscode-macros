import * as vscode from 'vscode';
import os from 'os';
import * as path from 'path';
import { Recoverable } from 'repl';
import * as vm from 'vm';
import { Context } from '../../context';
import { initializeContext, MacroContextParams } from '../execution/code/api/macroContextParams';
import { ExecutionId } from '../execution/executionId';
import { transpileOrThrow } from '../macros/code/typescript/transpilation';
import { TranspilationError } from '../macros/code/typescript/transpilationError';
import { MacroReplServer, REPLServerWithHistory } from './macroReplServer';

export interface ReplActions {
  loadMacro?: () => Promise<vscode.Uri | undefined>;
  saveHistory?: (content: string, languageId: string) => Promise<any>;
}

export interface ReplOptions {
  actions?: ReplActions;
  history?: {
    shared?: boolean;
    size?: number;
  };
  mode?: 'js' | 'ts';
}

let sharedHistory: string[] | undefined;

export class MacroRepl implements vscode.Disposable {
  private readonly cts: vscode.CancellationTokenSource;
  private readonly disposables: vscode.Disposable[];
  private readonly executionHistory: string[];
  private readonly replServer: MacroReplServer;
  private useTs?: boolean;

  constructor(
    private readonly context: Context,
    public readonly executionId: ExecutionId,
    options?: ReplOptions,
  ) {
    this.cts = new vscode.CancellationTokenSource();
    this.executionHistory = [];

    this.replServer = new MacroReplServer(
      (code, context, _, cb) => this.evaluate(code, context, cb),
      (replServer) => {
        this.initializeContext(replServer.context);
        this.initializeCommands(replServer, options?.actions);
        if (options?.history) {
          this.initializeHistory(replServer, options.history);
        }
      },
    );
    this.setEvalMode(options?.mode, false);

    this.disposables = [
      this.cts,
      this.replServer,
      // TODO: wire viewmanager
      // {
      //   dispose: () => {
      //     this.context.viewManagers.tree.releaseOwnedIds(this.id);
      //     this.context.viewManagers.web.releaseOwnedIds(this.id);
      //   }
      // },
    ];
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get onDidClose(): vscode.Event<void> {
    return this.replServer.onExit;
  }

  public get onDidWrite(): vscode.Event<string> {
    return this.replServer.onOutputData;
  }

  private initializeContext(context: vm.Context): void {
    // Reset to ensure context is equivalent to that of a macro.
    Object.keys(context).forEach((k) => delete context[k]);
    const contextInitParams = {
      context: this.context,
      disposables: this.disposables,
      executionId: this.executionId,
      token: this.cts.token,
    } as MacroContextParams;
    initializeContext(context, contextInitParams);
  }

  private initializeCommands(replServer: REPLServerWithHistory, actions?: ReplActions): void {
    // Override to provide sane help
    const originalBreak = replServer.commands.break;
    replServer.defineCommand('break', {
      help: 'Break from multi-line editing mode',
      action: (text) => originalBreak?.action.call(replServer, text),
    });

    // Override to setup context
    const originalClear = replServer.commands.clear;
    replServer.defineCommand('clear', {
      help: 'Reset macro context',
      action: (text) => {
        originalClear?.action.call(replServer, text);
        this.initializeContext(replServer.context);
      },
    });

    // Language
    replServer.defineCommand('js', {
      help: 'Evaluate input as JavaScript code.',
      action: () => this.setEvalMode('js'),
    });
    replServer.defineCommand('ts', {
      help: 'Evaluate input as TypeScript code.',
      action: () => this.setEvalMode('ts'),
    });

    if (actions) {
      const { loadMacro, saveHistory } = actions;

      if (loadMacro) {
        // Override to connect to `selectMacroFile`
        const originalLoad = replServer.commands.load;
        if (originalLoad) {
          replServer.defineCommand('load', {
            help: 'Load and evaluate a macro file. Accepts a full path as argument, e.g. `.load "/foo"`',
            action: async (path?: string) => {
              const uri = path
                ? vscode.Uri.file(path.replace(/^["']|["']$/g, ''))
                : await loadMacro();
              if (!uri) {
                return;
              }

              const { history } = replServer;
              const beforeLength = history?.length ?? 0;
              originalLoad.action.call(replServer, uri.fsPath);

              // Node.js inserts every line of a loaded file into the interactive
              // history, which makes ↑/↓ navigation unusable for loaded macros.
              // Collapse those entries back into a single `.load` history entry.
              const addedEntries = (history?.length ?? 0) - beforeLength;
              if (addedEntries > 0 && history) {
                history.splice(0, addedEntries);
                if (!path) {
                  history.unshift(`.load "${uri.fsPath}"`);
                }
              }
            },
          });
        }
      }

      if (saveHistory) {
        // Override to save directly to an untitled editor
        replServer.defineCommand('save', {
          help: 'Save session history to a new editor',
          action: async () => {
            const history = this.executionHistory
              .map((value) => value.trim())
              .filter((value) => !/^\.[a-z]/i.test(value));

            if (history.length) {
              await saveHistory(history.join('\n'), this.useTs ? 'typescript' : 'javascript');
            } else {
              replServer.output.write('Nothing to save\n');
            }
            replServer.displayPrompt();
          },
        });
      }
    }
  }

  private initializeHistory(
    replServer: REPLServerWithHistory,
    { shared, size }: { shared?: boolean; size?: number },
  ): void {
    const filePath = shared
      ? vscode.Uri.joinPath(this.context.extensionContext.globalStorageUri, 'repl-history').fsPath
      : path.join(os.tmpdir(), `macro-repl-${this.executionId}.history`);

    replServer.setupHistory({
      filePath,
      size,
      removeHistoryDuplicates: true,
      onHistoryFileLoaded: (err) => {
        if (err) {
          this.context.log.error(`[${this.executionId}] Failed to setup REPL history:`, err);
          return;
        }

        if (shared) {
          sharedHistory ??= replServer.history ?? [];
          replServer.history = sharedHistory;
        }
      },
    });
  }

  public displayText(text: string, options: { displayPrompt: boolean }): void {
    this.replServer.display(text, options);
  }

  public writeInput(text: string): void {
    this.replServer.writeInput(text);
  }

  public setDimensions(columns?: number, rows?: number): void {
    this.replServer.setDimensions(columns, rows);
  }

  private async evaluate(
    code: string,
    context: vm.Context,
    callback: (error: Error | null, result: any) => void,
  ): Promise<void> {
    // Heuristic - matching "try { ... } catch {}" could work.
    const maybePreview = !code.endsWith('\n');
    try {
      const targetCode = this.useTs
        ? transpileOrThrow(code, vscode.Uri.from({ scheme: '', path: this.executionId }))
        : code;
      const result = await vm.runInContext(targetCode, context);
      callback(null, result);
      if (!maybePreview) {
        this.executionHistory.push(code.trim());
      }
    } catch (e: any) {
      let targetError = e;
      if (isRecoverable(e)) {
        targetError = new Recoverable(e);
      } else if (!maybePreview) {
        this.executionHistory.push(`${code.trim()} // Failed${e.message ? `: ${e.message}` : ''}`);
      }
      callback(targetError, null);
    }

    function isRecoverable(e: Error): boolean {
      let recoverable = false;
      if (e.name === 'SyntaxError') {
        // TODO: edge case "e.push({}{})"
        recoverable = /Unexpected end of input|missing.+after argument list/.test(e.message);
      } else if (e.name === 'TranspilationError' && (e as TranspilationError).isRecoverable()) {
        recoverable = true;
      }
      return recoverable;
    }
  }

  private setEvalMode(mode?: 'js' | 'ts', announce = true) {
    let name: string, prompt: string;
    switch (mode) {
      case 'ts':
        name = '\x1b[96mTypeScript\x1b[0m\x1b[90m';
        this.useTs = true;
        prompt = '\x1b[96mts\x1b[0m\x1b[90m » \x1b[0m';
        break;
      default:
        name = '\x1b[93mJavaScript\x1b[0m\x1b[90m';
        this.useTs = false;
        prompt = '\x1b[93mjs\x1b[0m\x1b[90m » \x1b[0m';
        break;
    }

    if (announce) {
      this.replServer.display(`Evaluation Mode: ${name}\n`, { displayPrompt: false });
    }
    this.replServer.setPrompt(prompt);
    this.replServer.displayPrompt();
  }
}
