import * as vscode from 'vscode';
import { spawn } from 'node:child_process';
import * as inspector from 'node:inspector';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { showMacroUriQuickPick } from '../common/ui/macroQuickPick';
import { isFileUri, resolveUri, UriLocator } from '../common/uri';
import { Context } from '../context';
import { runMacro, RunMacroOptions } from './runMacro';
import { activeMacroEditor } from './utils';

export const MACROS_DEBUG_ATTACH = 'MACROS_DEBUG_ATTACH';

interface DebugAttachRequest {
  macro: string;
  port: number;
}

export type DebugMacroOptions = Omit<RunMacroOptions, 'debug'>;

export async function initializeDebugAttach(context: Context): Promise<boolean> {
  const value = process.env[MACROS_DEBUG_ATTACH];
  if (!value) {
    return false;
  }

  delete process.env[MACROS_DEBUG_ATTACH];

  const { macro, port } = JSON.parse(value) as DebugAttachRequest;
  context.log.info('Debug: Attaching to macro:', macro);

  const uri = vscode.Uri.file(macro);
  await vscode.window.showTextDocument(uri);

  const hasBreakpoints = vscode.debug.breakpoints
    .filter((bp) => bp instanceof vscode.SourceBreakpoint)
    .some((bp) => bp.location.uri.toString() === uri.toString());
  if (!hasBreakpoints) {
    vscode.debug.addBreakpoints([
      new vscode.SourceBreakpoint(new vscode.Location(uri, new vscode.Position(0, 0))),
    ]);
  }

  const configuration: vscode.DebugConfiguration = {
    name: 'Debug Macro',
    type: 'node',
    request: 'attach',
    address: '127.0.0.1',
    port,
    sourceMaps: true,
    resolveSourceMapLocations: null,
  };

  const started = await vscode.debug.startDebugging(undefined, configuration);
  context.log.info('Debug: Attach session started:', started);

  return started;
}

export async function debugActiveEditor(
  context: Context,
  options?: DebugMacroOptions,
): Promise<boolean | undefined> {
  const editor = await activeMacroEditor(true);
  if (!editor) {
    return;
  }

  return debugMacro(context, editor.document.uri, options);
}

export async function debugMacro(
  context: Context,
  locator?: UriLocator,
  options?: DebugMacroOptions,
): Promise<boolean> {
  const uri = locator
    ? resolveUri(locator)
    : await showMacroUriQuickPick(context, {
        activeId: context.mruMacro?.id,
        placeHolder: 'Select a macro to debug',
        sourceFilter: {
          excludeQuickActions: true,
        },
      });
  if (!uri) {
    return false;
  }

  if (!isFileUri(uri)) {
    void vscode.window.showErrorMessage('Only local macros can be debugged.');
    return false;
  }

  let inspectorInfo: ReturnType<typeof ensureInspector>;
  try {
    inspectorInfo = ensureInspector(context);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    void vscode.window.showErrorMessage(`Unable to initialize Node.js inspector: ${message}`);
    return false;
  }

  const { inspectorUrl, ownsInspector } = inspectorInfo;
  if (!inspectorUrl) {
    void vscode.window.showErrorMessage('Unable to set Node.js up for debugging.');
    return false;
  }

  try {
    if (ownsInspector) {
      if (!(await prepareDebugInstance(context, uri.fsPath, inspectorUrl))) {
        return false;
      }
    } else {
      void vscode.window.setStatusBarMessage(
        '$(debug) Debugging available. Open the macro and set breakpoints in your debugger.',
        7000,
      );
    }

    await runMacro(context, uri, { ...options, debug: true });
    return true;
  } finally {
    if (ownsInspector) {
      inspector.close();
    }
  }
}

async function prepareDebugInstance(
  context: Context,
  macro: string,
  inspectorUrl: string,
): Promise<boolean> {
  try {
    await launchDebugInstance(context, {
      macro,
      port: Number(new URL(inspectorUrl).port),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    void vscode.window.showErrorMessage(`Unable to launch debugger: ${message}`);
    return false;
  }

  const choice = await vscode.window.showInformationMessage(
    'Debugger launched. Run the macro when ready?',
    'Run Macro',
    'Cancel',
  );

  return choice === 'Run Macro';
}

function ensureInspector({ log }: Context): {
  inspectorUrl: string | undefined;
  ownsInspector: boolean;
} {
  const existingUrl = inspector.url();
  if (existingUrl) {
    log.debug('Debug: Reusing Node.js inspector:', existingUrl);
    return { inspectorUrl: existingUrl, ownsInspector: false };
  }

  inspector.open(0, '127.0.0.1');

  const inspectorUrl = inspector.url();
  log.debug('Debug: Opened Node.js inspector:', inspectorUrl);

  return { inspectorUrl, ownsInspector: true };
}

function launchDebugInstance(context: Context, request: DebugAttachRequest): Promise<void> {
  const userDataDir = join(homedir(), '.vscode-macros-debugger');
  context.log.info('Debug: Using debugger profile:', userDataDir);

  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  env[MACROS_DEBUG_ATTACH] = JSON.stringify(request);

  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['--new-window', '--user-data-dir', userDataDir], {
      detached: true,
      stdio: 'ignore',
      env,
    });

    child.once('error', reject);
    child.once('spawn', () => {
      context.log.debug('Debug: Spawned debugger process:', child.pid);
      child.unref();
      resolve();
    });
  });
}
