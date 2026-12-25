# Macros for VS Code

Build custom tools, automate workflows, and tailor VS Code to your needs, all without creating a full extension.

  * [**Traditional automation**](#quick-actions): Combine existing VS Code commands into reusable workflows, configured directly in User or Workspace settings.

  * [**Advanced scripting**](#writing-macro-code): Write custom logic, build UIs, and integrate external tools using **JavaScript** or **TypeScript** in a sandboxed environment with access to VS Code extensibility and Node.js APIs—complete with full debugging support (breakpoints, variable inspection, and step-by-step execution).

  * [**AI-assisted authoring**](#ai-assistance): Generate and refine macros using chat agents in VS Code, Cursor, Claude Code, and Codex.

<p align=center>
  <img width="600" alt="VS Code with Macros and Startup Macros tree views, a Macro REPL Terminal and a macro editor open" src="./docs/images/macros.gif" />
</p>

> ⚠️ **Workspace Trust**: For security, macros are disabled in [untrusted workspaces](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust).

## Table of Contents
* [Getting Started](#getting-started)
  * [Script Macros](#script-macros)
  * [Quick Actions](#quick-actions)
  * [Running a Macro](#running-a-macro)
  * [Stopping a Macro](#stopping-a-macro)
  * [Debugging a Macro](#debugging-a-macro)
  * [Keybinding a Macro](#keybinding-a-macro)
* [Macro Libraries](#macro-libraries)
  * [Adding a Library](#adding-a-library)
  * [Removing a Library](#removing-a-library)
* [Startup Macros](#startup-macros)
  * [Running a Macro on Startup](#running-a-macro-on-startup)
  * [Startup Macros View](#startup-macros-view)
* [AI Assistance](#ai-assistance)
  * [Creating a Macro with an Agent](#creating-a-macro-with-an-agent)
  * [Agent Skill & Tool](#agent-skill--tool)
* [User Interface](#user-interface)
  * [Macros View](#macros-view)
  * [Macro REPL](#macro-repl)
  * [Commands](#commands)
  * [IntelliSense](#intellisense)
* [Development](#development-1)
  * [Execution Model](#execution-model)
  * [Available Code References](#available-code-references)
  * [`macros` API](#macros-api)
  * [Predefined Views and View Container](#predefined-views-and-view-container)
  * [`@macro` Options](#macro-options)
  * [Download Definition Files](#download-definition-files)
  * [UI DSL](#ui-dsl)

## Getting Started

This extension supports two types of macros:

* **Script macros** are JavaScript or TypeScript script files that run within a Node.js sandbox with access to VS Code extensibility APIs. This model provides the full flexibility of writing code, along with its associated complexity.

* **Quick Actions** are settings-based macros defined as sequences of VS Code command IDs and their corresponding arguments. This model provides a simpler automation experience, with macros stored directly in User or Workspace settings.

Choose the approach that best fits your scenario, then follow the corresponding section below.

### Script Macros

#### Creating a Macro

* **Option 1**: From the [Command Palette](https://code.visualstudio.com/docs/getstarted/userinterface#_command-palette), use the **Macros: New Macro** command.
  * This option follows the `macros.templateDefaultLanguage` setting (defaults to JavaScript) but you can use  **Macros: New JavaScript Macro** or **Macros: New TypeScript Macro** instead.

* **Option 2**: From the [**Macros**](#macros-view) view, use the **New Macro** action available on every macro folder node.
  * Check [Adding a Library](#adding-a-library) if you have registered any library yet. 

* **Option 3**: Create a new *untitled* document, for example, using the **Create: New File...** or by double-clicking an empty area in the editor bar and set the editor language to JavaScript or TypeScript.
  * Use the **Macros: Fill File with Template** command, or the **Fill with Snippet** CodeLens to insert template content.

Select a target template for initial content, or choose **Create with Agent...** to author the macro with an AI chat agent (see [AI Assistance](#ai-assistance)).

#### Writing Macro Code
Script macros are standalone scripts whose global context is pre‑initialized with the [VS Code API](https://code.visualstudio.com/api/references/vscode-api), basic Node.js globals, and a few macro‑specific APIs (see [Development](#development)):

  * Top‑level `export`, `await`, and `return` statements are generally not allowed.
  
  * The final expression is the macro's result. 
    * This is **fundamental for async** work: return a `Promise` so the execution engine can track there is pending work. This is not enough to terminate a macro, as Node.js sandboxes cannot be forcefully terminated, so respect cancellation requests via the provided [`__cancellationToken`](#special-variables).

**Example**: Async _Hello, World!_ macro
```javascript
// @macro:singleton

async function main() {
  const again = { title: 'Show Again' };
  const stop = { title: 'Stop', isCloseAffordance: true };

  let choice;
  do {
    choice = await vscode.window.showInformationMessage(
      'Hello from your macro!',
      { modal: true },
      again,
      stop
    );

    // Respect cancellation
    if (__cancellationToken.isCancellationRequested) {
      return;
    }

  } while (choice === again);
}

// No await — return the Promise so the macro engine can run it
main()
```

To troubleshoot script macros, use **Macros: Debug Macro** to run them with debugger support. See [Debugging a Macro](#debugging-a-macro) for details.

[↑ Back to top](#table-of-contents)

### Quick Actions

#### Creating a Quick Action

* **Option 1**: From the [**Macros**](#macros-view) view, use the **New Quick Action** action available on every **Quick Actions** node.
  * Quick actions are saved under the `macros.quickActions` setting: **Quick Actions (User)** targets user settings, **Quick Actions (Workspace)** targets workspace settings (this is only available when a workspace is open).
  * Workspace Folder settings are not currently supported for quick actions.

To enable keyboard shortcuts for a Quick Action, add `"createCommand": true` to its definition in settings.json. See [Keybinding a Macro](#keybinding-a-macro) for details.

#### Writing a Quick Action

Quick Actions are defined in the `macros.quickActions` setting as a sequence of VS Code commands. Quick Actions can be defined at the User or Workspace settings scope. 
* Refer to the [Built-In Commands](https://code.visualstudio.com/api/references/commands) documentation for IDs and arguments  of commands shipped in VS Code.
* Use a [Macro REPL](#macro-repl) to find available command IDs using `vscode.commands.getCommands()`, and then test them using `vscode.commands.executeCommand`. 
* Quick Actions execute existing VS Code and extension commands. Many commands support custom arguments, so refer to the command's documentation for supported argument formats and behavior.

In its simplest form, a Quick Action consists of a list of command IDs to execute in order.

**Example**: Save all files and open Terminal

```json
{
  "macros.quickActions": {
    "saveAndOpenTerminal": {
      "description": "Save files and show the terminal",
      "commands": [
        "workbench.action.files.saveAll",
        "workbench.action.terminal.toggleTerminal"
      ]
    }
  }
}
```

Use the object form to provide command arguments and execution options. The following properties are supported:

* `command`: VS Code command ID to execute.
* `args`: Arguments passed to the command.
* `delay`: Delay in milliseconds before the next command executes.
* `repeat`: Number of times the command is executed.

Command IDs and command objects can be freely mixed within the same Quick Action.

**Example**: Using arguments and execution options
```json
{
  "macros.quickActions": {
    "openAndInsertLog": {
      "commands": [
        {
          "command": "workbench.action.quickOpen",
          "delay": 500
        },
        {
          "command": "editor.action.insertSnippet",
          "args": [ { "snippet": "console.log('hello world');" } ],
          "repeat": 3
        },
        "workbench.action.files.saveAll"
      ]
    }
  }
}
```

[↑ Back to top](#table-of-contents)

### Running a Macro

Both Script Macros and Quick Actions can be run using the same commands and user interface.

* **Option 1**: From the [Command Palette](https://code.visualstudio.com/docs/getstarted/userinterface#_command-palette), use the **Macros: Run Active Editor as Macro** or **Macros: Run Macro** commands.

* **Option 2**: From the [Macros view](#macros-view), use the **Run Macro** button on macros.

For script macros specifically, 

* **Option 3**: Editors for `*.macro.{js|ts}` or any script saved in a [macro library](#macro-libraries) show a **Run Active Editor as Macro** button in the editor title bar.

   <p align=center>
      <img width="600" alt="Macro editor showing the Debug Macro button" src="https://github.com/user-attachments/assets/78acb656-8c1c-4939-823f-72fbd84c13ea" />
   </p>
   
[↑ Back to top](#table-of-contents)

### Stopping a Macro

Macros **cannot be forcefully stopped**, instead they should integrate [`__cancellationToken`](https://code.visualstudio.com/api/references/vscode-api#CancellationToken) into their logic, particularly in loops or asynchronous operations, so they exit when cancellation is requested.

* **Option 1**: From the [Macros view](#macros-view), use the **Request to Stop** button on macros or the given run instance.

* **Option 2**: From the [Command Palette](https://code.visualstudio.com/docs/getstarted/userinterface#_command-palette), use the **Macros: Show Running Macros** command.
  * This is also available from the status bar item shown when there are active macros instances.

If a macro does not respond to a cancellation request, it will just continue running. Use the **Developer: Restart Extension Host** command to restart extensions or fully restart your IDE to stop the macro. While not ideal, it provides a way to recover from unresponsive macros. This approach does not implicitly terminate external processes started by the macro, however.

[↑ Back to top](#table-of-contents)

### Debugging a Macro

Use the **Macros: Debug Macro** command to debug JavaScript or TypeScript macros in their current VS Code environment.

If debugging is already enabled for the current VS Code instance, the macro runs immediately. Otherwise, Macros launches a separate VS Code instance, attaches its debugger to the original instance, and prompts you to run the macro when ready.

The macro always executes in the original VS Code instance, preserving its workspace, open editors, and extension state. The dedicated debugger window uses a separate, persistent VS Code profile stored in `${userHome}/.vscode-macros-debugger`. Its settings and sign-in state are preserved across debugging sessions. This folder can be deleted when the debugger is not running to reset the profile.

#### Breakpoints

Set breakpoints in the macro's source file before running it. When a separate debugging instance is launched, the macro file is opened automatically.

TypeScript debugging relies on source maps, which may occasionally cause breakpoint or source-location inconsistencies. When reusing an existing debugger, setting `"resolveSourceMapLocations": null` in the debug configuration may help. Reload the debugger's VS Code window after changing this setting. Alternatively, use a `debugger;` statement to pause execution directly, although this may open the generated JavaScript rather than the original TypeScript source.

#### Logs
The [`macros.log` API](#macros-api) writes messages directly to the **Macros** output channel. Every log entry is prefixed with the run-id specific to the instance of your macro you are logging from.
* Use the [Developer: Set Log Level...](https://code.visualstudio.com/updates/v1_73#_setting-log-level-per-output-channel) command to control the granularity of logs for the **Macros** extension. This is a global setting for the extension and all macro instances.
* Use the **Output: Show Output Channels...** command to bring the **Macros** output channel into view, if needed.

#### REPL
The [Macro REPL](#macro-repl) is a great way to verify your logic step-by-step, or to verify the current context as the extension sees it.

[↑ Back to top](#table-of-contents)

### Keybinding a Macro

Macros can be bound to keyboard shortcuts in two different ways depending on how they are defined.

#### Script Macros

Script macros are bound to the `macros.run` command and require an argument that identifies the macro to run. Because the **Keyboard Shortcuts** editor does not support command arguments, these bindings must be created directly in `keybindings.json`.

1. Use **Preferences: Open Keyboard Shortcuts (JSON)** to open `keybindings.json`.

2. Add a keybinding for the `macros.run` command:
   - Specify the macro path as the argument.
   - `${userHome}` and `${workspaceFolder}` tokens are supported.

**Example**: Script macro keybinding

```json
[
  {
    "key": "Shift+Alt+X",
    "command": "macros.run",
    "args": "${userHome}/macros/references.macro.js",
    "when": "editorTextFocus"
  }
]
```

#### Quick Actions

Quick Actions can optionally be exposed as regular VS Code commands by setting `"createCommand": true`.

```json
{
  "Insert Snippet": {
    "createCommand": true,
    "commands": [
      {
        "command": "editor.action.insertSnippet"
      }
    ]
  }
}
```

Once created, the generated command appears in the **Keyboard Shortcuts** editor and can be assigned a keybinding without editing `keybindings.json`. Generated commands use the `macros.user.` prefix followed by a name derived from the Quick Action name. For example, a Quick Action named `Insert Snippet` generates a command similar to `macros.user.insert-snippet`.

Optionally, a custom command identifier can be specified:

```json
{
  "Insert Snippet": {
    "createCommand": {
      "id": "insertSnippet"
    },
    "commands": [
      {
        "command": "editor.action.insertSnippet"
      }
    ]
  }
}
```

This example generates the command `macros.user.insertSnippet`.

[↑ Back to top](#table-of-contents)

## Macro Libraries

Macro libraries are the primary way to organize and manage Script Macros, with the [Macros view](#macros-view) being the primary UI for them. A *library* is a folder path registered in the `macros.sourceDirectories` setting. Any JavaScript or TypeScript file **directly** under these folders is considered a macro. Subdirectories are not scanned.

The extension adds specific files (e.g. `jsconfig.json`, `global.d.ts`) to library folders to support development. These files are automatically updated when new versions are available. If you want to customize or control when updates happen, disable the `macros.sourceDirectoriesVerification` setting, and use the **Setup Folder for Development** command to run the update on demand.

The virtual **Temporary** library is used to manage all *untitled* documents. Macro documents that have not been saved to the filesystem, and that do not belong to a library, will have some features automatically disabled for them.

[↑ Back to top](#table-of-contents)

### Adding a Library

* **Option 1**: From [Macros view](#macros-view) title bar, use the **Add Folder …** action.

* **Option 2**: From the [Command Palette](https://code.visualstudio.com/docs/getstarted/userinterface#_command-palette), use the **Macros: Add Folder …** command.

* **Option 3**: Edit the `macros.sourceDirectories` setting. You can use the **Macros: Source Directories** entry in the [Settings Editor](https://code.visualstudio.com/docs/configure/settings).

The `macros.sourceDirectories` setting supports tokens like `${workspaceFolder}` or `${userHome}` for dynamic resolution, e.g. `${workspaceFolder}/.macros`. A missing folder will not lead to errors, just to an empty library node.

[↑ Back to top](#table-of-contents)

### Removing a Library

* **Option 1**: From [Macros view](#macros-view), use the **Delete** action in the context menu of a library.
 * This deletes the registration entry from the `macros.sourceDirectories` setting, it does not delete the folder.

* **Option 2**: Edit the `macros.sourceDirectories` setting. You can use the **Macros: Source Directories** entry in the [Settings Editor](https://code.visualstudio.com/docs/configure/settings).

[↑ Back to top](#table-of-contents)

## Startup Macros

Startup macros let you customize your environment immediately when it is launched. Considering that all extensions are restarted whenever you switch workspaces, these macros can be scoped per workspace, giving you tailored setups across different projects. In practice, startup macros behave like lightweight extensions, because they are initialized during the **Macros** extension initialization.

Startup macros are configured through the `macros.startupMacros` setting at the Global, Workspace, or Workspace Folder level. The setting is additive across scopes, but it deduplicates entries, so each startup macro is run only once.

Startup macros are not executed in dedicated debugging instances launched by Macros.

### Running a Macro on Startup

You can configure startup macros in several ways, depending on whether you prefer using settings directly or managing them through the UI:

* **Option 1**: Configure the **Macros: Startup Macros** setting in the [Settings Editor](https://code.visualstudio.com/docs/configure/settings) or `macros.startupMacros` in the `settings.json`.
  * Use the **Macros: Configure Startup Macros** command to jump to this setting quickly.

* **Option 2**: From the [Macros view](#macros-view), select **Set as Startup Macro** or **Remove as Startup Macro** from a macro's context menu.

* **Option 3**: From [Startup Macros view](#startup-macros-view), you can drag macros from the [Macros view](#macros-view) into the right settings scope folder or use the **×** button to remove them.

Startup macro paths may include tokens like `${workspaceFolder}` or `${userHome}` for dynamic path resolution. Any paths that do not resolve to existing files are ignored. For more details, check the **Macros** logs.

### Startup Macros View

The **Startup Macros** [view](https://code.visualstudio.com/docs/getstarted/userinterface#_views) gives you a dedicated place to manage [startup macros](#running-a-macro-on-startup). It exposes all configuration locations where startup macros may be defined, making it easy to understand why a macro is being executed. You can add or remove items directly from each location using context actions or by simply dragging and dropping a macro file into the desired section.

The **Macros: Focus on Startup Macros** command opens the view and brings it into focus.

[↑ Back to top](#table-of-contents)

## AI Assistance

The extension integrates with AI chat agents in **VS Code**, **Cursor**, **Claude Code**, and **Codex** to help you generate and refine macros directly in your editor. At this time, this is limited to [script macros](#script-macros).

### Creating & Editing a Macro with an Agent

You can launch an agent to assist with macro creation from the **New Macro** or **Fill File with Template** commands by selecting the **Create with Agent …** option. For an existing macro, use the **Edit with Agent …** command from the **Macros** view context menu or the Command Palette. In all cases, the agent is launched with macro authoring context so you can complete the prompt with your instructions:

* **VS Code**: Opens Chat in Agent mode with the macro file attached and pre-populates `/create-macro` with the target context, ready for you to describe what you want the macro to do.
* **Cursor**: Opens a new Agent Composer session with the macro editor focused.
* **Claude Code**: Opens the Claude Code sidebar chat with `/create-macro` and the target macro file path pre-filled (requires the **Claude Code** VS Code extension; CLI-only installations are not detected).
* **Codex**: Opens the Codex sidebar panel with the active macro editor ready for context (requires the **Codex** VS Code extension; CLI-only installations are not detected).

If multiple supported chat agents are available, you will be prompted to select one on first use and your choice is saved to the `macros.preferredAgent` setting.

> **Important**: Agent actions (**Create with Agent …** and **Edit with Agent …**) appear automatically when your editor has at least one supported agent chat command available. For **Claude Code** and **Codex**, the corresponding IDE extension must be installed—standalone CLI tools alone are not sufficient.

### Agent Skill & Tool

To ensure AI agents produce valid, runnable macros, the extension bundles a built-in skill and a language model tool:

* **`create-macro` agent skill**: Automatically provides VS Code agents with context to write [script macros](#script-macros), and can also be invoked directly in chat with `/create-macro`. To use the skill with **Claude Code**, **Cursor**, or **Codex** (including standalone CLIs), run **Macros: Export Agent Skill …** to save `create-macro/SKILL.md` to your User, Workspace, or custom skills folder.
* **Write Macro** content tool: Allows VS Code agents to write or replace JavaScript/TypeScript code directly in an open macro editor (including untitled buffers), or create a new untitled macro document if no target URI is specified. You can reference it explicitly in any prompt using `#writeMacro`.

[↑ Back to top](#table-of-contents)

## User Interface

### Macros View

The **Macros** [view](https://code.visualstudio.com/docs/getstarted/userinterface#_views) is your central management hub for macros and [libraries](#macro-libraries).

* **Macro Library Folders**: configure folders, browse their contents, and add, delete, or move macro files around using drag-and-drop.

* **Macros**: edit, run, or debug macros with a single click.

* **Macro Run Instances**: see active runs and stop existing ones from the view.

  * **View Running Version**: When a macro is run, the extension captures a snapshot of its source code. This action uses that snapshot to diff against the code's current version. This is particularly useful during active macro development, when multiple revisions may be running. The version number comes from the corresponding [TextDocument.version](https://code.visualstudio.com/api/references/vscode-api#TextDocument) value.

The **Macros: Focus on Macros View** command opens the view and brings it into focus.

<p align=center>
   <img width="600" alt="Macros View with diff" src="https://github.com/user-attachments/assets/bc684a9a-6641-455a-aba9-e2df2680e076" />
</p>

[↑ Back to top](#table-of-contents)

### Macro REPL

The REPL is one of the more powerful tools offered by the extension. It lets you evaluate JavaScript or TypeScript code interactively, in a context set up just like any macro, without resorting to disconnected experiences like the **Developer Tools** console.

* **Debug**: Easily inspect the current context, evaluate any statement, or `.load` any macro into context.

* **Develop**: Build full logic step by step, then `.save` your history to a macro file.

* **Experiment**: Run any JavaScript or TypeScript snippet and see the result instantly.

You can start a new macros REPL using either of the following:

* **Option 1**: Run the **Macros: Create REPL** command from the [Command Palette](https://code.visualstudio.com/docs/getstarted/userinterface#_command-palette).

* **Option 2**: Click the **Create REPL** button in the [Macros view](#macros-view) title bar.

You can have as many REPL instances as you need, with each one being run in full isolation.

Some useful commands:
* `.ts`, `.js`: Switch between TypeScript and JavaScript modes
* `.load`, `.save`: Load a macro file or save your command history to macro editor
* `.help`: View all available REPL commands

**Example**: REPL instance demonstrating object inspection and result preview
<p align=center>
  <img width="700" alt="Macro REPL demo" src="https://github.com/user-attachments/assets/29502571-a18a-41f2-a2b7-7e50f9c7496d" />
</p>

[↑ Back to top](#table-of-contents)

### Commands

#### AI

| Command | Description |
|--------|-------------|
| **Edit with Agent …** | Open a chat agent with the selected or active macro file attached to refine its code. |
| **Export Agent Skill …** | Export the bundled `create-macro` agent skill (`SKILL.md`) to a folder. |

#### Debugging

| Command | Description |
|--------|-------------|
| **Debug Active File as Macro** | Debug the current editor as a macro in its existing VS Code environment (the document is saved before running). |
| **Debug Macro** | Select a macro to debug in its existing VS Code environment. |

#### Development

| Command | Description |
|--------|-------------|
| **Create REPL** | Create a REPL terminal to evaluate JavaScript or TypeScript code in the same context used by running macros. |
| **Setup Folder for Development** | Add or update optional files that improve IntelliSense for macro files. This runs automatically when saving a `.macro.js` or `.macro.ts` file if `macros.sourceDirectoriesVerification` is enabled. |

#### Manage Macros

| Command | Description |
|--------|-------------|
| **Fill File with Template** | Initialize an existing file with example macro content. |
| **Open Macro …** | Open a macro file by selecting from a dropdown. |
| **New Macro** | Create a new file pre-filled with example macro content. |
| **Show Running Macros** | View and manage currently running macros. |

#### Run Macros

| Command | Description |
|--------|-------------|
| **Run Active File as Macro** | Run the current editor as a macro (the document will be saved before running). |
| **Rerun Last Macro** | Execute the most recently run macro. |
| **Run Macro** | Select a macro to run. Provides access to macros in configured `macros.sourceDirectories`. |

[↑ Back to top](#table-of-contents)

### IntelliSense

JavaScript and TypeScript macro files get [IntelliSense](https://code.visualstudio.com/docs/editing/intellisense) support, if they have been saved to a [macro library](#macro-libraries). The feature requires the library to be fully set up for development which means a `global.d.ts` and `jsconfig.json` have been added to it. The extension verifies these files the first time a file from a library is opened in a session and updates them whenever newer versions are available. This update-logic means it is currently not recommended to customize them.

> ⚠️ Untitled documents will not show proper IntelliSense until saved to disk, because a `global.d.ts` file is needed to describe the global context. This is visible in TypeScript editors, which will incorrectly report several missing references.

The extension provides custom autocompletion for VS Code command IDs in `vscode.commands.executeCommand`, `macros.commands.executeCommands`, and Quick Action definitions in `settings.json`, as well as for `@macros` [options](#macro-options).

[↑ Back to top](#table-of-contents)

# Development

## Execution Model

Macros run inside isolated Node.js [VM contexts](https://nodejs.org/api/vm.html#class-vmscript). Each running macro receives its own execution environment and data context.

Macros are designed to be lightweight and script-oriented. However, a limitation of the Node.js VM API is that executing code cannot be forcefully terminated. As a result, macros must cooperate with cancellation requests and exit gracefully when asked to stop.

Long-running macros should therefore:

* Prefer asynchronous operations over CPU-bound loops.
* Monitor `__cancellationToken` and stop work when cancellation is requested.
* Avoid blocking the event loop for extended periods.

[Macro lifecycle options](#macro-options) such as `@macro:persistent`, `@macro:retained`, and `@macro:singleton` build on this execution model.

[↑ Back to top](#table-of-contents)

## Available Code References

The following references are available from the global context of your macro:
* `vscode`: symbol that provides access to the [VS Code APIs](https://code.visualstudio.com/api/references/vscode-api).
* `macros`: symbol that provides access to this extension's API (see [Macros API](#macros-api)).
* `require`: method that allows loading [Node.js libraries](https://nodejs.org/api/all.html). Version is same as your installed IDE (see `About` option).
* Other: `atob`, `btoa`, `clearInterval`, `clearTimeout`, `crypto`, `fetch`, `global`, `setInterval`, `setTimeout`, `structuredClone`.

[↑ Back to top](#table-of-contents)

## `macros` API

* `extensionContext`: Provides access to the [extension context](https://code.visualstudio.com/api/references/vscode-api#ExtensionContext) instance.

* `log`: Provides access to the **Macros** log output channel, allowing macros to write log entries as needed.

* `macro`: Current macro.
  * `uri`: URI of the current macro instance. It can be `undefined` if running from an in-memory buffer.

* `commands`: Namespace providing command APIs.

  * `executeCommands(...cmds: (string | [id: string, ...args: any[]])[]): Promise<void>`:  Executes one or more commands in sequence, defined as the command ID or a command ID and args tuple. Returns a promise that is resolved after all commands have completed.

* `window`: Namespace providing window and UI APIs.

  * `getTreeViewId(id: string): string | undefined`: Claims an available tree view ID for the given macro run. Returns `undefined` if none are available.

  * `getWebviewId(id: string): string | undefined`: Claims an available webview ID for the given macro run. Returns `undefined` if none are available.

  * `handleLogMessage(message): void`: Helper to process a `macro:log` message sent from the WebView when using the [UI DSL](#ui-dsl). It translates the message into the expected `macros.log.*` call.

  * `releaseTreeViewId(id: string): boolean`: Releases a previously claimed tree view ID. Returns `true` if successful.

  * `releaseWebviewId(id: string): boolean`: Releases a previously claimed webview ID. Returns `true` if successful.

* `window.ui`: defines an **experimental** DSL to define Webviews. Refer to [UI DSL](#ui-dsl) documentation below.

[↑ Back to top](#table-of-contents)

### Special Variables

  These tokens do not form part of contexts shared when `@macro:persistent` is used as they are different from session to session.
  * `__cancellationToken`: a [CancellationToken](https://code.visualstudio.com/api/references/vscode-api#CancellationToken) used by the extension to notify about a stop request. See [Stopping a Macro](#stopping-a-macro).
  * `__disposables`: an array for adding [Disposable](https://code.visualstudio.com/api/references/vscode-api#Disposable) instances, which will be automatically disposed of when the macro completes.
  * `__runId`: Id of the current macro execution session.
  * `__startup`: Whether macro execution session was triggered during startup.

[↑ Back to top](#table-of-contents)

## Predefined Views and View Container

Views such as sidebars and panels cannot be created dynamically; they must be declared in the extension's `package.json` manifest. To work around this limitation, the extension predefines a **Macros** view container (`macrosViews`) that includes a fixed set of generic `treeview` and `webview` views.

**Example**: Macro-backed tree view
<p align=center>
   <img width="600" alt="TreeView example" src="https://github.com/user-attachments/assets/b69089a7-3de1-442f-be7b-eff7bbb547a1" />
</p>

[↑ Back to top](#table-of-contents)

### Available View IDs

The following views are statically registered and available for use:

* `macrosView.treeview1` through `macrosView.treeview5` for tree views
* `macrosView.webview1` through `macrosView.webview5` for webviews

Avoid hardcoding view IDs unless necessary, there is no enforcement mechanism, so conflicts between macros may occur. Additionally, the predefined ID pool may expand in the future, meaning macros with hardcoded values could end up competing for a limited subset.

[↑ Back to top](#table-of-contents)

### Dynamic View ID Claiming

While macros can hardcode and use these IDs directly, this approach becomes fragile as macro libraries grow and multiple macros may attempt to use the same view, causing conflicts.

To avoid this, macros can dynamically claim an available view ID using the following APIs:

  ```typescript
  macros.window.getTreeViewId(): string | undefined
  macros.window.getWebviewId(): string | undefined
  ```

If no view ID is available, these methods return `undefined` so make sure to account for such case.

Once a macro is finished using a view, it can release the ID explicitly using the following APIs:

  ```typescript
  macros.window.releaseTreeViewId(id: string): boolean
  macros.window.releaseWebviewId(id: string): boolean
  ```

Claimed IDs are automatically released when the macro completes **only** for non‑persistent and non‑retained macros. Persistent or retained macros must explicitly call the appropriate `releaseTreeViewId` or `releaseWebviewId` method.

[↑ Back to top](#table-of-contents)

### Enabling Views

Views are disabled by default. After claiming an ID, you must enable the corresponding view using a context key (notice the ID is suffixed with `.show`):

  **Example**: Showing a view
  ```javascript
  const viewId = macros.window.getTreeViewId();
  ...
  vscode.commands.executeCommand('setContext', `${viewId}.show`, true);
  ```

Be sure to reset the context when the macro finishes, there is no automatic tracking and any leftover context values will be effective until the IDE is restarted.

  **Example**: Hiding a view
  ```javascript
  const viewId = macros.window.getWebviewId();
  ...
  vscode.commands.executeCommand('setContext', `${viewId}.show`, false);
  ```

[↑ Back to top](#table-of-contents)

## `@macro` Options

A `@macro` option defines runtime behaviors for your macro. It is added to macro file as a comment using this `//@macro:option[,option…]` syntax.

The following options are available:
* `persistent`: All invocations of the macro use the same [execution context](https://nodejs.org/api/vm.html#scriptrunincontextcontextifiedobject-options) so global variables persist across runs. Use the **Reset Context** CodeLens to reinitialize context.
* `retained`: An instance of the macro will remain active until explicitly stopped, e.g., using the **Macros: Show Running Macros** command. This removes the need to await `__cancellationToken.onCancellationRequested` (or similar signal) to keep the macro's services and listeners running.
* `singleton`: Only one instance of the macro may run at a time; additional invocations fail.

**Example**: Using the `singleton` option
```javascript
// @macro:singleton
vscode.window.showInformationMessage('There can only be one!');
```

[↑ Back to top](#table-of-contents)

## Download Definition Files

Any URL-like string in a macro file pointing to a `.d.ts` file will automatically receive a code action, **Download .d.ts**, enabling you to download the file directly to the macro's parent folder. This simplifies adding type definitions to support [IntelliSense](#intellisense) in your macros.

GitHub URLs containing matching `*/blob/*` are automatically converted to their `*/raw/*` equivalent. For example: `https://github.com/Microsoft/vscode/blob/main/extensions/git/src/api/git.d.ts` is automatically handled as `https://github.com/Microsoft/vscode/raw/refs/heads/main/extensions/git/src/api/git.d.ts`. Files are downloaded using a standard HTTP GET request.

[↑ Back to top](#table-of-contents)

## UI DSL

> ⚠️ Experimental
> This UI DSL is under active development. Breaking changes may occur.

The UI DSL provides a declarative way to build UI for VS Code webviews. Instead of writing HTML directly, you compose a tree using `macros.window.ui.*` factories. The framework generates custom HTML nodes for which JavaScript components are added to the generated HTML, expanding them into themed and functional components.

The use case for the DSL is the same as for the macros: quickly generate a tool with minimal effort. Some flexibility is sacrificed in favor of simplicity.

**Example**: Search-like sidebar

<p align=center>
<img width="307" height="169" alt="image" src="https://github.com/user-attachments/assets/b33974d2-79b0-4a3a-946f-f40d7cc6aa8c" />
</p>

```javascript
// All console.log land in the `Developer Tools` console.
// Explore `macro.log` object to send them back as a message.
function createHtml() {
  const { ui } = macros.window;
  const root = ui
    .root(
      { progress: true },
      ui.container(
        { mode: 'fixed' },
        ui.input(
          { id: 'search', placeholder: 'Search' },
          ui.onHandle('input', function({ value }) {
            console.log('Input changed:', value);
          }),
        ),
        ui.button(
          { id: 'searchButton', label: 'Search' },
          ui.onHandle('click', function() {
            console.log('Search clicked');
            macro.progress.show();
          }),
        ),
      ),
      ui.tree({
          id: 'exampleTree',
          remove: true,
          initialItems: [
            {
              id: 'root',
              label: 'Root',
              children: [{ id: 'child1', label: 'Child 1' }],
            },
          ],
        },
        ui.onHandle('activate', function({ node }) {
          console.log('Node activated:', node);
        }),
      ),
    );

  const html = root.toHtml();
  // Logging the generated HTML for reference
  macros.log.debug(html);
  macros.log.show();
  return html;
}
```
[↑ Back to top](#table-of-contents)

### Node Types

- `macros.window.ui.button([options,] ...children)`: creates a clickable button

  Options:
  - `class?: string`: set CSS class.
    - 'fill': makes the button expand horizontally (up to a bounded max width) and centered
  - `id?: string`
  - `label?: string`
  - `tabIndex?: number`
  - `toggle?: boolean`: When `true`, button is a toggle-button

  Events:
  - `click`: button has been clicked.
    - For a `toggle: true` button, event carries a `toggled` property

- `macros.window.ui.container([options,] ...children)`: creates a layout grouping, so you can fix a set of controls at the webview and have a scrollable section at the bottom

  Options:
    - `class?: string`: set CSS class
    - `id?: string`
    - `mode: "fixed" | "scrollable"`

- `macros.window.ui.input([options,] ...children)`: creates an input field with optional inline buttons and event bindings

  Options:
  - `class?: string`: set CSS class
  - `id?: string`
  - `placeholder?: string`
  - `tabIndex?: number`
  - `type?: "text" | "password" | "number" | "email"`
  - `value?: string`: initial text content

  Events:
  - `input`: input contents have changed.
    - Event carries a `value` property with new content

- `macros.window.ui.link(options)`: creates a clickable text link

  Options:
  - `href: string | vscode.Uri`
  - `label?: string` — Text shown for the link. If omitted, the `href` is used
  - `tabIndex?: number`

  Events:
    None, as link is handled by VS Code.

- `macros.window.ui.root([options,] ...children)`: creates the top-level container. Calling `.toHtml()` on the root returns the final HTML string.

  Options:
    - `errorRelay?: false`: enables the relay of errors written using the `macro.error(err)` method from the WebView to the macro running in the extension host using a `macro:error`-type message. This is **enabled** by default.
      - This is wired to automatically capture uncaught exceptions (`window.onerror`) and unhandled promise rejections (`window.onunhandledrejection`).
    - `logRelay?: true`: enables the relay of logs written using the `macro.log.{debug|error|info|trace|warn}(message, data)` methods from the WebView to the macro running in the extension host using a `macro:log`-type message. This is **disabled** by default.
    - `progress?: true`: adds an indeterminate progress bar to the UI (hidden by default). This gives your WebView's scripts access to:
      - `macro.progress.show()`:  shows the progress bar
      - `macro.progress.hide()`: hides the progress bar

- `macros.window.ui.text(string)`: creates a text node for inline content

- `macros.window.ui.textarea([options,] ...children)`: creates a multi‑line textarea. Inlay buttons are not currently supported

  Options:
  - `class?: string`: set CSS class
  - `id?: string`
  - `maxRows?: number`: maximum number of visible rows (`undefined` means not limited). When `readonly`, this is ignored
  - `minRows?: number`: minimum number of visible rows (default: 1). When `readonly`, this is the fixed height
  - `placeholder?: string`
  - `readonly?: true`: control is readonly, `minRows` fixed‑height. Disables auto-sizing and input events
  - `tabIndex?: number`
  - `value?: string`: initial text content

    Events:
  - `input`: input contents have changed.
    - Event carries a `value` property with new content

- `macros.window.ui.tree([options,] ...eventNodes)`: creates a hierarchical tree view

  Options:
  - `class?: string`: set CSS class
  - `id?: string`
  - `remove?: true`: add a remove-node button
  - `initialItems?: TreeNode[]`: initial nodes (prefer to add them dynamically)

  Events: all events carry a `node` property with the relevant node.
  - `activate`: node has been activated, i.e. selection via Enter or mouse click, instead of just navigated to
  - `remove`: node has been removed
  - `select`: node has been selected

  `TreeNode`:
  - `label: string`: required display name
  - `action?: { handlerName: string }`
  - `children?: TreeNode[]`: whether the node has or can have children. Use `[]` to ensure node renders as parent
  - `description?: string`: inline description
  - `expanded?: true`: node starts in expanded state, if it is a parent
  - `id?: string`: node id
  - `activatable?: false`: when set to `false`, this node will not fire an activation event when selected.
  - `removable?: false`: when set to `false`, this node will not show a remove button even if the tree options include `remove: true`
  - `selectable?: false`: when set to `false`, this node cannot be selected or activated, and is skipped by keyboard navigation

  `Tree`: the following API is available from the tree element in the Webview side:
    - `addNodes(id: string, nodes: TreeNode[]): boolean`: Add nodes under `id` node
    - `expandNode(id: string, select = false): boolean`: Expand the node and all its ancestors
    - `findNode(id: string): TreeNode | null`: Search for a node by `id`
    - `findParent(nodeOrId: TreeNode | string): TreeNode | null`: Return the parent of a node, given either the node instance or its `id`
    - `removeNodes(ids: string[]): TreeNode[]`: Remove nodes by `id`
    - `selectNode(nodeOrId: TreeNode | string, activate = false): boolean`: Select a node
    - `setNodes(id: string, nodes: TreeNode[]): boolean`: Replace `id`'s `children` nodes
    - `setRootNodes(nodes: TreeNode[]): void`: Set tree's root nodes
    - `updateNode(id: string, patch: object): boolean`: Shallow‑merge `patch` into the `id` node

[↑ Back to top](#table-of-contents)

### Event Binding

- `macros.window.ui.on(eventName, handlerName)`: binds an event to a named handler
- `macros.window.ui.handler(handlerName, code)`: registers a named handler referenced by `macros.window.ui.on`
- `macros.window.ui.onHandle(eventName, code)`: attaches an inline handler function

Handler code runs inside the WebView's context. See [Scripts: Execution Context](#execution-context) for details.

[↑ Back to top](#table-of-contents)

### Scripts
- `macros.window.ui.script(code)`: injects raw JavaScript into the final HTML.

#### Execution Context
Scripts run inside the WebView's JavaScript context, not the extension host.
Your macro must enable script execution in the WebView by using `enableScripts: true` (templates do this by default). Refer to the [Scripts and message passing](https://code.visualstudio.com/api/extension-guides/webview#scripts-and-message-passing) documentation for details.

The UI DSL initializes the VSCode API by default to support message passing using `const vscode = acquireVsCodeApi();`. Additionally, the [`macro`](#macro-api) const gives you access to macro-specific WebView-side APIs.

#### `macro` API

A `macros.window.ui`-created Webview, receives the following custom APIs:

- `macro.error(error)`: posts a `macro:error` message back to your macro. 
  - All errors are written to `console` and are visible from the **Developer Tools** window.
  - This API is always available, and it is recommended to use over `console.error` as `macros.window.ui.errorRelay` can be used to easily relay error messages when needed.
  - The message sent contains the following properties:
      - `message`: error message
      - `stack`: error stack

- `macro.log.[debug|error|info|trace|warn](message)`: posts a `macro:log` message back to your macro, which can then easily be logged to the **Macros** [log](#logs) using the `macros.window.handleLogMessage(message)` utility.
  - All logs are written to `console` and visible from the **Developer Tools** window.
  - This API is always available, and it is recommended to use over `console.[error|info|trace|warn]` as `macros.window.ui.logRelay` can be used to easily relay log messages when needed.
  - The message contains following properties:
    - `level`: log level
    - `message`: log message
    - `data`: additional data

- `macro.progress`: available when the root document is created with `root({ progress: true }, [...])`.
  - `macro.progress.show()`: shows an indeterminate progress bar 
  - `macro.progress.hide()`: hides the progress bar

#### Debugging Webview scripts
VS Code's execution model for a Webview means you must use the **Developer Tools** to debug its scripts. Enable them via the `Developer: Toggle Developer Tools` command to inspect errors and view any `console.log` output.

UI DSL webviews automatically catch script errors and send them as a `macro:error` message, which your macro can surface (e.g., via a dialog or log entry). You can also enable `logRelay` so `macro.log.*` calls emit a
`macro:log` message that your macro can record or display as needed.

[↑ Back to top](#table-of-contents)
