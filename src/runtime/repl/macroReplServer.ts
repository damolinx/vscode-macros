import * as vscode from 'vscode';
import { REPLEval, REPLServer, start as startREPL } from 'repl';
import { PassThrough } from 'stream';
import { inspect } from 'util';
import { cleanError } from '../../common/errors';

export interface REPLServerWithHistory extends REPLServer {
  history?: string[];
}

export class MacroReplServer implements vscode.Disposable {
  private readonly disposables: vscode.Disposable[];
  private readonly input: PassThrough;
  private readonly output: PassThrough & { columns?: number; rows?: number };
  private readonly onExitEmitter: vscode.EventEmitter<void>;
  private readonly onOutputDataEmitter: vscode.EventEmitter<string>;
  private readonly replServer: REPLServerWithHistory;

  constructor(evaluator: REPLEval, initialize?: (replServer: REPLServerWithHistory) => void) {
    this.onExitEmitter = new vscode.EventEmitter();
    this.onOutputDataEmitter = new vscode.EventEmitter();
    this.input = new PassThrough();
    this.output = new PassThrough({ encoding: 'utf-8' });
    this.replServer = startREPL({
      eval: evaluator,
      input: this.input,
      output: this.output,
      preview: true,
      terminal: true,
      useColors: true,
      writer: (obj: any) => MacroReplServer.inspectObj(obj),
    }) as REPLServerWithHistory;
    this.replServer.on('exit', () => this.onExitEmitter.fire());
    this.replServer.output.on('data', (chunk: string) => this.onOutputDataEmitter.fire(chunk));

    this.disposables = [
      this.onExitEmitter,
      this.onOutputDataEmitter,
      { dispose: () => this.input.destroy() },
      { dispose: () => this.output.destroy() },
      { dispose: () => this.replServer.close() },
    ];

    initialize?.(this.replServer);
  }

  public dispose(): void {
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
  }

  public get onExit(): vscode.Event<void> {
    return this.onExitEmitter.event;
  }

  public get onOutputData(): vscode.Event<string> {
    return this.onOutputDataEmitter.event;
  }

  private static inspectObj(obj: any): string {
    const result = Error.isError(obj)
      ? inspect(cleanError(obj, true), { colors: true })
      : inspect(obj, { colors: true, compact: false, depth: 2 });
    return result;
  }

  public displayPrompt(): void {
    this.replServer.displayPrompt();
  }

  public setPrompt(prompt: string): void {
    this.replServer.setPrompt(prompt);
  }

  public display(text: string, options: { displayPrompt: boolean }): void {
    this.onOutputDataEmitter.fire(text);
    if (options.displayPrompt) {
      this.replServer.displayPrompt();
    }
  }

  public write(data: string): void {
    this.replServer.output.write(data);
  }

  public writeInput(text: string): void {
    this.input.write(text);
  }

  public setDimensions(columns?: number, rows?: number): void {
    if (columns !== undefined) {
      this.output.columns = columns;
    }
    if (rows !== undefined) {
      this.output.rows = rows;
    }
  }
}
