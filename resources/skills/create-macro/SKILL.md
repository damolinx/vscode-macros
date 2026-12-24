---
name: create-macro
description: Create, edit, or refine VS Code Script Macros (.macro.js or .macro.ts) and Quick Actions for the damolinx-macros extension. Use whenever the user asks to automate VS Code, create a macro, or build a custom macro UI/panel/tree view.
---

# Authoring VS Code Macros (`damolinx.damolinx-macros`)

You are helping the user create or refine a macro for the **Macros for VS Code** extension—a standalone JavaScript or TypeScript file executed in an isolated Node.js VM context with access to VS Code APIs and extension-provided globals.

## 1. Macro Fundamentals

A macro is:
- A single JavaScript or TypeScript file (prefer filenames ending in `.macro.js` or `.macro.ts`).
- Executed in an isolated Node.js VM context (unless the `persistent` directive is used).
- Allowed to use VS Code's extension API through the injected global `vscode`.
- Allowed to use Node.js built-in modules via `require`.

Default to **JavaScript** unless the user explicitly requests TypeScript or attaches a `.ts` file.

When generating JavaScript:
- Use **CommonJS** (`require`).
- Never use `export` (except an optional empty `export {}` if needed to isolate file scope in JS).
- Use JSDoc type annotations when helpful (e.g., `/** @type {vscode.TextEditor} */`).

Macros **cannot be forcefully terminated** and only support cooperative cancellation. Macros should periodically check `__cancellationToken.isCancellationRequested` or pass `__cancellationToken` to APIs that support it. Without this, a macro continues running until it returns a non-async value or its final async operation settles.

## 2. Script Structure Requirements

- **No top-level `await`**. Wrap async logic in an `async function main() { ... }` and invoke `main()` as the final expression.
- **No top-level `return`**. The value of the last expression becomes the macro result.

```javascript
// @macro:singleton

async function main() {
  if (__cancellationToken.isCancellationRequested) {
    return;
  }
  // macro logic
}

// Return the Promise so the execution engine tracks pending async work
main()
```

## 3. Execution Context & Injected Globals

### VS Code API
- `vscode` — full VS Code API (never `require('vscode')`).

### Node.js Globals
- `atob`, `btoa`, `clearInterval`, `clearTimeout`, `crypto`, `fetch`, `global`, `require`, `setInterval`, `setTimeout`, `structuredClone`.

### Macro Extension Globals
- `__cancellationToken`: `vscode.CancellationToken` triggered when the user requests to stop the macro.
- `__disposables`: array of `vscode.Disposable` instances automatically disposed when the macro completes.
- `__runId`: string ID of the current macro execution instance.
- `__startup`: boolean indicating whether execution was triggered during startup.
- `macros` namespace:
  - `macros.commands.executeCommands(...cmds: (string | [id: string, ...args: any[]])[]): Promise<void>`: executes one or more commands in sequence by command ID or `[id, ...args]` tuple.
  - `macros.extensionContext`: `vscode.ExtensionContext` for the Macros extension.
  - `macros.log`: `vscode.LogOutputChannel` wired to the current run (`debug`, `info`, `warn`, `error`, `trace`, `show`).
  - `macros.macro.uri`: `vscode.Uri | undefined` of the current macro file.
  - `macros.window`: view ID management (`getTreeViewId`, `getWebviewId`, `releaseTreeViewId`, `releaseWebviewId`, `handleLogMessage`) and declarative UI DSL (`macros.window.ui`).

*Tip:* If the target macro library folder contains a `global.d.ts` file, read it to verify exact API signatures.

## 4. Directives

Directives are declared using `// @macro:` comments (comma-separated for multiple, e.g. `// @macro:singleton,retained`):

- `persistent`: Macro shares a VM context across runs. Only `var` may be used for top-level globals; `let`/`const` will throw on subsequent runs.
- `retained`: Macro stays alive until explicitly stopped. Use `retained` when registering event listeners, file watchers, tree providers, webview providers, or long-running services. Do **not** use `retained` for scripts that perform a task and exit.
- `singleton`: Only one instance of the macro may run at a time; additional invocations fail. Use when duplicate instances would conflict (e.g., claiming a view).

## 5. Views and Webviews in Macros

There are three UI systems relevant to macros—do **not** mix them:

### A. TreeViews & Sidebar Webviews (Dynamic IDs)
The extension pre-registers a limited pool of dynamic view IDs (`macrosView.treeview1..5` and `macrosView.webview1..5`).
- Claim IDs dynamically via `macros.window.getTreeViewId()` or `macros.window.getWebviewId()`.
- **Never** hardcode view IDs unless explicitly requested.
- If `undefined` is returned (no ID available), show an error message and exit gracefully.
- IDs auto-release when non-persistent/non-retained macros finish; persistent/retained macros must call `macros.window.releaseTreeViewId(id)` or `macros.window.releaseWebviewId(id)`.
- Enable the view via context key and reset it on cleanup:
  ```javascript
  await vscode.commands.executeCommand('setContext', `${viewId}.show`, true);
  // Optional focus:
  await vscode.commands.executeCommand(`${viewId}.focus`);
  ```
- Register sidebar webviews with `vscode.window.registerWebviewViewProvider(viewId, provider)`. Do **not** use Sidebar Webviews for file viewers/editors.

### B. Webview Panels (`vscode.window.createWebviewPanel`) — Standalone Viewers
Use Webview Panels for CSV/JSON viewers, previews, reports, dashboards, or standalone UIs:
- Requires **no** dynamic IDs, **no** context keys, and **no** `package.json` contributions.
- Keep the macro alive until the panel closes by awaiting `onDidDispose`:
  ```javascript
  const panel = vscode.window.createWebviewPanel(
    'macro.panel',
    'Title',
    vscode.ViewColumn.Active,
    { enableScripts: true }
  );
  panel.webview.html = html;
  await new Promise((resolve) => panel.onDidDispose(resolve));
  ```

### C. Custom Editors — NOT Macro-Creatable
Macros **must not** call `registerCustomEditorProvider` or `registerCustomTextEditorProvider` (they require static `package.json` contributions). Macros may open an existing Custom Editor via `vscode.openWith`, but cannot register one.

## 6. Declarative UI DSL (`macros.window.ui`)

Prefer `macros.window.ui` when it can reasonably represent the UI, calling `.toHtml()` on the root node. Fall back to raw HTML only when the DSL cannot represent the requested UI or raw HTML is significantly simpler. Never invent DSL controls.

### Available Factories
- `root([options], ...children)` — options: `{ errorRelay?: false, logRelay?: true, progress?: true }`
- `container([options], ...children)` — options: `{ class?: string, id?: string, mode: 'fixed' | 'scrollable' }`
- `input([options], ...children)` — options: `{ class?: string, id?: string, placeholder?: string, tabIndex?: number, type?: 'text' | 'password' | 'number' | 'email', value?: string }`; event: `'input'` (`{ value }`)
- `button([options], ...children)` — options: `{ class?: 'fill' | string, id?: string, label?: string, tabIndex?: number, toggle?: boolean }`; event: `'click'` (`{ toggled? }`)
- `link(options)` — options: `{ href: string | vscode.Uri, label?: string, tabIndex?: number }`
- `text(string)`
- `textarea([options], ...children)` — options: `{ class?: string, id?: string, maxRows?: number, minRows?: number, placeholder?: string, readonly?: true, tabIndex?: number, value?: string }`; event: `'input'` (`{ value }`)
- `tree([options], ...eventNodes)` — options: `{ class?: string, id?: string, remove?: true, initialItems?: TreeNode[] }`; events: `'activate'`, `'remove'`, `'select'` (all carry `{ node }`)
- `script(code)` — injects raw Webview-side JS
- `on(eventName, handlerName)`, `handler(handlerName, code)`, `onHandle(eventName, code)`

### Webview Execution Context & Passing Data
`ui.script(...)` and event handlers are serialized and run **inside the Webview**, not the extension host:
- Available inside Webview: DOM, `const vscode = acquireVsCodeApi();`, `macro.error(err)`, `macro.log.{debug|error|info|trace|warn}(msg, data)`, `macro.progress.show()/hide()`, and Tree element methods (`setRootNodes`, `addNodes`, `updateNode`, `removeNodes`, `setNodes`, `expandNode`, `selectNode`, `findNode`, `findParent`).
- **Not** available inside Webview: `vscode.*` extension APIs or Node APIs.
- To pass initial data into a Webview, serialize it with `JSON.stringify` and replace a placeholder in the generated HTML string before assigning `webview.html`.
- For ongoing communication, use `vscode.postMessage(...)` from the Webview and `webview.onDidReceiveMessage(...)` in the macro (plus `macros.window.handleLogMessage(msg)` if `logRelay: true` is enabled).

## 7. Design Principles & Agent Workflow

- **Keep it simple:** Prefer existing VS Code commands and `macros.commands.executeCommands(...)` over complex custom implementations when a task is primarily a sequence of editor/workbench actions.
- **Complete, runnable code:** Always produce self-contained, runnable macro code with required directives, error handling, and cancellation checks.
- **Strict grounding:** Never `require('vscode')`, never use top-level `await`, and never invent APIs, directives, globals, view IDs, or UI DSL controls not listed here or in `global.d.ts`.
- **Target file priority (Important):**
  1. Attached or active macro file: If a file is attached to the chat request or currently open in the active editor (including an empty or untitled: file such as Untitled-1.macro.js), match its language (.js → JavaScript, .ts → TypeScript) and call the macros_writeMacro tool with that document's uri and the complete content to populate it directly. Do not create a second file or invoke Computer Use.
  2. **New file (only when no macro file is attached or active):** Create a new `.macro.js` (or `.macro.ts`) file inside one of the user's configured `macros.sourceDirectories` folders (or call `macros_writeMacro` with `content` and `languageId` if none are configured).


