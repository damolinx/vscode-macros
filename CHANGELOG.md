# Changelog

## 0.8.5
- Expand the **Create with Agent …** option:
	- Add support for Claude Code and Codex, including automatic multi-agent detection and a `macros.preferredAgent` setting.
	- Enable usage from **New Quick Action** and bundle the `create-quick-action` agent skill.
- Add **Macros: Edit with Agent …** command to refine existing script macros and Quick Actions.
- Add **Macros: Export Agent Skills …** command to install the `create-macro` and `create-quick-action` skills for Claude Code, Cursor, Codex, or a custom directory.
- Add **Fix with Agent** action to macro error notifications and remove **Retry** action.

## 0.8.4
- Add support to author and update script macros using chat agents:
  - Add **Create with Agent...** option to macro template selection dialogs.
  - Bundle the `create-macro` agent skill (`/create-macro`) with full context on macro APIs, execution rules, and UI DSL.
  - Register the **Write Macro Content** (`#writeMacro`) language model tool to create or update macro files directly from agent chats.
- Add Quick Action support to macro selection dialogs.
- Add **Debug** action to error notifications.
- Improve macro file isolation to prevent duplicate declarations in TypeScript.
- Fix: Actions intended only for `.macro.` files incorrectly appear on all supported-language files.
- Fix: Automatic verification of macro development files was not registered during extension activation.

## 0.8.3
- Rework macro debugging to debug the current VS Code instance from a separate debugger window.
- Add command ID autocompletion when editing Quick Actions in settings files.
- Improve tree command selection and fallback handling.
- Deprecate `macros.commands.executeCommands` in favor of Quick Actions and remove its starter template.

## 0.8.2
- Quick Actions updates:
  - Support keyboard shortcuts via generated VS Code commands using `createCommand`.
  - Support simplified command definitions when no arguments are required.
  - Support delays between commands (`delay`).
  - Support repeated command execution (`repeat`).
  - Improve error handling for invalid Quick Actions and failed commands.
  - Fix: Quick Actions not refreshing after configuration changes.

## 0.8.1
- Fix: Extension could fail to load after installation due to a packaging issue.

## 0.8.0
- Introduce **Quick Actions**, reusable automations defined in User or Workspace settings that execute sequences of VS Code commands without requiring JavaScript or TypeScript code.
- Major internal architecture cleanup and modernization focused on improving maintainability, consistency, and future extensibility.
  - Startup macros, execution snapshots, source management, and explorer infrastructure were refactored and consolidated.
  - Several internal view IDs, command IDs, and extension APIs were renamed, moved, or removed as part of the cleanup.
  - Added the `macros.confirmMoves` setting to disable move confirmations.
  - Renamed the **Macro Explorer** view to **Macros**.
- Remove the **@macros** chat participant following VS Code's deprecation of the chat-participant API.
  - Remove the **Create Macro Prompt File** and **Create Cursor Rules** commands.

## 0.7.17
- Improve handling of history in **Macro REPL**.
- Fix: Stop forcing the **Macro Explorer** into view as a side effect of tree expansion.

## 0.7.16
- Macro REPL persists command history between VS Code sessions and shares it across all REPL instances.

## 0.7.15
- Improve AI macro-generation prompt.
- Startup nodes include **Reveal in [Explorer|Finder|Files]** in their context menu.
- Fix: Paste/Rename files not enabling when expected in the **Macro Explorer**.
- Fix: DnD files onto **Startup Macros** does not work. 

## 0.7.14
- Upgrade minimum VS Code version to 1.125.

## 0.7.13
- UI DSL:
  - `macros.window.ui.tree`:
    - Nodes gain `activatable` option to disable activation events on selection.
  - Error and Log relays always write to `console` to help with debugging.
- Fix: **Restart Macro** stops but does not start macro.
- Fix: **Debug Active Editor as Macro** command enablement is incorrect.

## 0.7.12
- Externalize `typescript` dependency to reduce `extension.js` from 1.1MB to 133KB.
- Fix: TypeScript code unexpectedly returns `use strict` instead of `undefined` after move to TypeScript 6.

## 0.7.11
- Update **Cancellation** template and related documentation.
- Upgrade to TypeScript 6.

## 0.7.10
- Add **Create Macro Prompt File** command to export a macro prompt file for Claude and other AI assistants.

## 0.7.9
- **Macro Explorer** reveals the active item when the editor changes, respects `explorer.autoReveal`.
- New AI prompts:
  - Prompts rewritten and verified using Copilot so @macros agent behaves more accurately.
  - Updated to the latest UI DSL API.
  - Extracted into standalone resources to simplify local overrides and future expansion.
  - **Create Cursor Rules** command does not require a workspace to be enabled.
- Templates:
  - New **Find References** template demonstrates a full-featured UI DSL sidebar.
  - New **CSV Viewer** template, demonstrating partial UI-DSL usage with an unsupported control rendered via DOM, fully generated using the updated AI prompt to validate correctness.
  - Unify `Error Relay` and `Log Relay` templates.
- UI DSL:
  - Every element has a `class` option for CSS.
  - `macros.window.ui.tree`:
    - Nodes gain `selectable` option to disallow selection.

## 0.7.8
- Fix: **Refresh Macro Explorer** reloads libraries from source rather than simply refreshing the treeview to address issues around unreliable FS watches in some scenarios.
- Fix: **Delete** a macro fails on remote with error mentioning `useTrash` is not supported.
- UI DSL:
  - `macros.window.ui.tree`:
    - Update rendering and CSS.

## 0.7.7
- UI DSL:
  - `macros.window.ui.tree`:
    - Improve API docs.
    - New `setRootNodes` so no initial-nodes are needed.
    - Rename `setChildren` to `setNodes`.
    - Nodes gain `removable` option to allow disabling the remove-node button.
    - Fix: text on hovered rows move in MacOS whenever remove-button is enabled.

## 0.7.6
- UI DSL:
  - `macros.window.ui.tree`:
    - Nodes gain `description`.
    - Events carry a target `node` vs `item`.
    - Improve component API.

## 0.7.5
- UI DSL:
  - `macros.window.ui.tree`:
    - Generate an `id` for nodes that did not define one.
    - Nodes with `children:[]` render as expandable nodes preserving visual consistency.
    - Nodes can use `expanded: true` to expand by default.
    - Fix: Clicking a node to regain focus does not trigger expansion.
  - Improved code‑body handling: static functions (`function () {...}`) are required for all executable code blocks. Arrow functions would incorrectly capture local context, which cannot be serialized into the Webview environment. As a compromise, arrow functions are now naively rewritten into static functions so they still execute in the Webview and surface any incorrect assumptions.
  - Fix: Functions were evaluated in the extension host to obtain a string representation, with incorrect results.
  - Fix: `macros.window.handleLogMessage` logs unnecessary `null` value.

## 0.7.4
- UI DSL:
 - Add `macros.window.ui.link` control.
 - `macros.window.ui.button` gains `fill` layout class.
 - `macros.window.ui.textarea` supports `readonly: true`.
  - Fix: `macros.window.ui.TextareaOptions` declares `maxRow` and `minRow` instead of `maxRows` and `minRows` in `globals.d.ts`.
- **Macro Explorer** view persists expansion state across sessions.
- Fix: **Download .d.ts file** action handles HTTP errors avoiding saving them as file content.
- Fix: **Reveal** commands missing on the context menu of Startup macros.

## 0.7.3
- **Download .d.ts file** action gains **Reveal** button and better URI formatting.
- UI DSL:
 - Add `macros.window.ui.textarea` control.
 - Add `macros.window.handleLogMessage` extension-host side helper to write logs.

## 0.7.2
- UI DSL:
  - Add `macro.log.[debug|error|info|trace|warn]` API.
   - To enable this, `root`'s `RootOptions` gains a `logRelay` option.
   - Add new template.
  - Fix: Missing `macros.ui.RootOptions` in `globals.d.ts`.

## 0.7.1
- UI DSL:
  - `window.macro` and `window.vscode` are simplified to `macro` and `vscode`.
  - Fix: Templates and docs incorrectly reference `enableRemove` instead of `remove` (late API change).

## 0.7.0
- New UI DSL for building webviews with clear, typed primitives:
  - Supported components include button, event handler, input, layout container, tree.
  - DSL is experimental and therefore **unstable**.
- Reduce bundled TypeScript dependency from ~24 MB to ~8 MB by excluding tsserver and other non‑runtime assets.
- Fix: A macro with error diagnostics cause a run-confirmation on all macros.

## 0.6.7
- **Delete** action for a library now offers an option to delete the associated folder from the file-system, in addition to the options to remove registration.
- Running singleton macros switch to **Restart** from **Run**, since the latter would be a no-op.
- Fix: Sidebar Webview template should not dispose macro instance when the view is disposed to support moving view around.

## 0.6.6
- `macros.executeCommands` returns array with results for every command.

## 0.6.5
- Re‑publish 0.6.4 with updated NPM dependencies after a VS Code Marketplace-side publishing failure (the service offers no retry).

## 0.6.4
- Upgrade minimum VS Code version to 1.105 (Cursor upgraded extensibility compat. back in November 2025).

## 0.6.3
- CommandId completion provider improvements:
  - Autocomplete entries include the source extension and command title when available.
  - Supports `macros.commands.executeCommands` for all arguments, in both tuple and string formats.
  - Supports multiline definitions for `vscode.commands.executeCommand` and `macros.commands.executeCommands`; full namespace is now required.
- Improve **Rename…** action name validation.
- Fix: **Rename…** action was incorrectly accessible on library nodes via keybinding.
- Fix: Stack traces from `vscode-macros`‑named libraries were processed as internal frames.
- Fix: **Remove as Startup Macro** inline action in the **Startup Macros** view no longer removes registrations from all configuration scopes; it now affects only the target configuration scope.

## 0.6.2
- New `macros.commands.executeCommands` API to execute commands by ID.
  - Update **Command Sequence** template to use it.

## 0.6.1
- Update the macro‑template dropdown to better match the layout of VS Code's built‑in Snippets dropdown.
- Rename **Add Library Folder…** to **Add Folder…**.
- Rename **Setup Source Directory for Development** to **Setup Folder for Development**.
- **Reveal** commands now detect missing paths and show a warning instead of failing silently.
- **Refresh Macro Explorer** now reliably updates the tree when library folders are created or deleted in the file system.
- **Startup Macros** view:
  - Add **Add Macro…** as both, an inline and context menu action, on configuration folders for selecting an existing macro to add.
  - **Configure Startup Macros** is no longer shown as an inline action.
  - **Remove as Startup Macro** inline action is always on the far right.
- Singleton macros now show a status bar warning instead of throwing an error when already running, improving UX.
- Update templates.
- Fix: Keybinding via `macro.run` not working.
- Fix: Claimed Tree/WebView IDs are now auto‑released on macro completion. This is limited to non‑persistent and non‑retained macros.

## 0.6.0
- New **Startup Macros** view replaces the **Startup** node in the **Macro Explorer** view.
- New **Command Sequence** template demonstrates a "classic editor macro" pattern.
- New **Macros: Create Cursor Rules** command, available in Cursor workspaces.
- New APIs for macros:
   - `structuredClone` available as a global.
   - `macros.extensionContext` provides access to the extension context.
- Fix: `macros.log` is missing type information from `global.d.ts`.

## 0.5.23
- **Macro Explorer** view:
  - Startup nodes include a new context menu action, **Reveal Macro in Macro Explorer**, and inline the existing **Remove as Startup Macro** action.
  - Improve tooltips for greater consistency and more useful information.
  - Add icons to all nodes to prevent layout shifting.
- **Macros: Run Macro** dropdown shows proper labels for `untitled` documents and excludes entries from the **Startup** virtual library.
- Deleting a macro configured for startup automatically removes its corresponding settings entry.
- Better TypeScript transpilation error reporting.

## 0.5.22
- **Macro Explorer** view:
  - Closing an untitled editor with pending runs keeps its node under the **Temporary** library for management.
  - Update tooltips to align with VS Code's handling of Windows paths.
  - Untitled macros get an icon matching their current target language.
  - Block drag‑and‑drop of `untitled:` macros onto the **Startup** node.
- Fix: Creating `(empty)` template ends on error.

## 0.5.21
- Rename **Apply Template** CodeLens to **Fill with Snippet**.
- Refactor macro execution APIs.
- Update stacktrace parsing for TypeScript.

## 0.5.20
- **Macro Explorer** view:
  - Add **Startup** library node to manage startup macros.
  - Rename **Unset as Startup Macro** to **Remove as Startup Macro**.
- Improve **Show Running Macros** dropdown:
  - Support multi-selection.
  - Remove **Request to Stop** button as selected instances already receive the request.
  - Ability to remove macros as startup macros from dropdown.
  - Fix: dropdown is not being dismissed when accepting selection.
- **Download .d.ts file** action shows a notification on completion.
- Fix: `file` URI comparisons could fail on Windows due to inconsistent drive letter casing in VS Code's API.

## 0.5.19
- Add **Macros: Configure Startup Macros** command.
- **Macro Explorer** view:
  - Update **Temporary** library icon.
  - Improve naming logic for copy/paste conflicts.
- `untitled:` documents no longer prompt for run confirmation on TS 2034 or TS 2037 errors.
- Update README.

## 0.5.18
- **@macros** chat agent supports creating macros without automatically executing them.

## 0.5.17
- Improve location detection in stack traces for **Go to Error Location**.

## 0.5.16
- Rewrite of README.
- **Macro Explorer** view:
  - Macro nodes support **Copy** action.
  - Macro Library nodes support **Paste** action.
  - Drag-and-drop new supported scenarios:
    - Dropping a macro onto another macro is supported as a drop on its parent library.
    - Dragging an `untitled` macro out of the **Temporary** library is supported as a save operation.
- Macro REPL:
  - Improve handling of recoverable errors in REPL.
  - Reenable result preview (unexpectedly disabled by Node.js when `eval` for TypeScript was added).
- Add **Apply Template** CodeLens on `*.macro.*` and relevant untitled empty editors.

## 0.5.15
- **@macros** chat agent can run the code it generates when asked to.
- Add **Template Default Language** setting to determine whether to create JavaScript or TypeScript macros by default.
- TypeScript:
  - Improvements to code transpilation, e.g. reduced code size by removing comments.
  - Fix: Stack traces for transpiled code show a non-existent JS file location instead of the TS file (i.e. sourcemap not used).
- Run ID updates:
  - Prefix with library name to prevent collisions across libraries.
  - **Macro Explorer** shows only run index as macro and library info can be inferred from tree (IDs are for user reference only).
- **Show Running Macros** stops selected macro (vs doing nothing). Stop button is still present.
- Fix: README incorrectly documented that view ID management APIs require a "run Id" argument.

## 0.5.14
- Introduce new APIs to manage view IDs: `macros.window.getTreeViewId`, `macros.window.getWebviewId`, `macros.window.releaseTreeViewId`, `macros.window.releaseWebviewId`.
- Increase number of tree views and webviews to 5 each.

## 0.5.13
- Maintenance release.

## 0.5.12
- **Run** and **Debug** buttons show for all `.macro.` files, or any file under a known source directory.
- File extensions not displayed in **Macro Explorer** view to simplify it.
- Improve error UX:
  - **Retry** no longer asks for confirmation when error diagnostics are present.
  - Full error traces logged to the **Macros** output channel.
  - Simplified **Details** dialog.

## 0.5.11
- **Macro Explorer** view:
  - Add **Unset as Startup Macro** action on macro nodes.
- Prompt for confirmation before running macros that contain errors.
- Fix: **Run Active File as a Macro** tracking of active text document missed edge case.

## 0.5.10
- Improve tracking of `untitled` documents when changing language:
  - **Temporary** library (de)lists document based on its current language.
  - **Run Active File as a Macro** command and UI button appear or disappear appropriately.

## 0.5.9
- **Macro Explorer** view:
  - Add **Set as Startup Macro** action on macro nodes.
- Fix: Startup macros can block extension activation.

## 0.5.8
- Support sourcemaps in transpiled TypeScript code for better error reporting.
- Further clean-up error stack traces.
- Add **Create REPL** back in the **Macro Explorer** titlebar.

## 0.5.7
- Add **CodeLens** template.
- Improve error location parsing.

## 0.5.6
- Add **Delete** action to macro library nodes to unregister them.
- Fix: Path tokenization for deep folders in `${userHome}` now works correctly.

## 0.5.5
- Improve macro and library creation:
  - Add **(empty)** template for quick macro setup.
  - Replace **Configure Source Directories** button with **Add Library Folder…**:
    - Automatically tokenizes paths when possible.
    - Choose User or Workspace settings based on library location.
    - Set up development files in newly added folders.

## 0.5.4
- Improve handling of **Source Directories**:
  - Workspace setting now appends to, rather than overrides, the User setting.
  - Resolved paths are now fully normalized to prevent duplicate entries.
- **Macro Explorer** view:
  - Update add icon, and title actions.
  - Improve keyboard bindings.
  - Library tooltips now display Source metadata, showing path configuration provenance.
- **Startup Macros** setting should allow `.ts` file for consistency.
- Update `@macros` agent to support TypeScript macros.

## 0.5.3
- Fix: Missed `replace` to `replaceAll` conversation when removing regex.

## 0.5.2
- Tokenized library paths are now cross-platform, e.g. `${userHome}/macros` resolves correctly on both Windows and Linux when using WSL.
- **Macro Explorer** view:
  - Add **Refresh Macro Explorer** action to work around edge cases with filesystem events.
  - Macro nodes support **Rename…** action.
  - Keybindings for **Rename…** and **Delete**.
  - Run nodes support **View** action.
- REPL:
  - New terminal icon.
  - New evaluation logic matches macro "top-level" evaluation:
    - Promises are evaluated directly; top-level `await` is redundant and unsupported.
    - Fix: Avoids cases leading to  REPL freezing.
  - `.ts` / `.js` enable TypeScript / JavaScript evaluation:
    - `.tsv` is deprecated.
  - Improved error reporting and handling.

## 0.5.1
- **Macro Explorer** view:
  - New sidebar view icon.
  - Resource nodes support **Copy Path** and **Copy Name** actions.
  - Run nodes:
    - Show started and document version information.
    - Support **View Running Version** action to open/compare running code with current one.
- Fix: Stackframe clean-up not working as expected.
- Fix: `.ts` / `.tsv` do not interact correctly with command history.

## 0.5.0
- New extension icon.
- Support **TypeScript** macros:
  - Support `typescript` documents and `.macro.ts` and `.ts` files.
  - Add REPL support via `.ts` and `.tsv` commands.
  - Leverage the `transpileModule` API for fast transpilation (MVP).
  - Provide TypeScript-specific templates when using **Macros: Fill File with Template** on `typescript` documents.
- **Macro Explorer** view:
  - Icon theming consistent with `vs-seti`.
  - Improve descriptions for libraries located in the user directory in Windows.
- **Source Directories Verification** setting:
  - Changes apply immediately, no restart needed.
  - Verification now occurs once per file or library on editor change (previously triggered on every `TextDocument` save, which was unnecessarily noisy).
  - Accessible via context menus for libraries.
- Error reporting omits internal stack frames and noisy messages for cleaner diagnostics.
- Debugging UX improvements:
  - Available only for macros saved to disk (`file` scheme).
  - Disabled when the current VS Code instance is being debugged to prevent recursive debugging confusion.
- Fix: Prevent orphaned macro runs when the backing untitled editor is closed.

## 0.4.5
- REPL:
  - Rename **New REPL Terminal** command to **New REPL**.
  - Help header.
  - `.save` includes a time hint.
  - Fix: `.save` opens up the template selector instead of an editor with the command history.
  - Fix: leading spaces leads to internal commands being saved.

## 0.4.4
- Improve `@macros` chat agent accuracy when supporting macros.
  - `/create` tool is a shortcut for template-based creation.
- **Macro Explorer** view:
  - Add **New REPL Terminal** command.
  - Update handling change events.
- Use natural sorting in UI lists.

## 0.4.3
- **Macro Explorer** view:
  - Library nodes use `~/` on descriptions for simplicity in non-Windows platforms.
  - Fix: Drag-and-drop broken on 0.4.2 with introduction of the **Temporary** node.
  - Fix: **Delete** fails under WSL, and other remote scenarios.
  - Fix: **Reveal in File Explorer** does not work under WSL.
- Update `Git` template.
- Fix: **Download .d.ts file** is not a QuickFix.

## 0.4.2
- **Macro Explorer** view:
  - **Temporary** virtual library tracks untitled macros created with **New Macro** command.
  - Fix: Untitled files are removed when a run stops, even if the editor is still open.
- More interesting `Cancellation` template.

## 0.4.1
- **Macro Explorer** view:
  - Add **Temporary** node to complete macro-management.
  - Display parent path as description for library nodes to disambiguate duplicate names.
  - Hide **Reveal …** commands in Remote scenarios.
- Fix: `Cancellation` template incorrect use of `withProgress` API.

## 0.4.0
- Add **Macro Explorer** view.

## 0.3.5
- Automatically set up target directory when saving a `.macro.js` file, provided that `macros.sourceDirectories.verify` is enabled.
- Security: Startup macros are disabled in untrusted workspaces.
- Fix: **Macros: Open**'s **Open …** dropdown-entry does not open selected file.

## 0.3.4
- Upgrade minimum VS Code version to 1.99.
- `@macro` supports multiple comma-separated options.
- Add new `retained` macro option.
- Update `macros` agent prompt to improve code generation quality.
- Fix: TreeView example does not load in case-sensitive file-systems.

## 0.3.3
- Upgrade minimum VS Code version to 1.96.
- Add startup macros.
- Add **Macros** output channel.
  - Introduce `macros.log` accessor for macro-specific logging.
- Fix: `sourceDirectories` ignores non-tokenized paths.

## 0.3.2
- Fix: Trailing `/` affecting `vscode-remote` execution.
- Fix: Missing source directories lead to error.

## 0.3.1
- Support multi-root workspaces.
- Simplify **Run Macro…** behavior when no libraries have been configured.
- **Run Macro…** and **Debug Macro…** actions available from context menu on `.macro.js` files.

## 0.3.0
- General logic review and code clean-up.
  - Better tracking of macro documents.
  - Download `.d.ts` supports any FS.
- New **Fill File with Template** command replaces **Initialize** CodeLens.
- Update templates.

## 0.2.6
- Update templates and documentation.

## 0.2.5
- Fix: Duplicate capture group name.

## 0.2.4
- `@macros` chat agent uses history as context.
- Add autocomplete support for `executeCommand` method (command ID -only).
- Macro templates are grouped by category.

## 0.2.3
- New **Macros** view container on the Activity Bar allows to create a new type of webview.
- New `Language Model`, `Tree View (Sidebar)`, `Webview (Sidebar)` templates.
- Update `Webview` template:
   - Renamed to `Webview (Editor)` and style changes.
   - Fix: stopping macro disposes view correctly.
- Add a `@macros` chat agent (experimental).

## 0.2.2
- Add **Download .d.ts** code action on `.d.ts` URLs.
- New `Git` template.

## 0.2.1
- Update templates.

## 0.2.0
- Remove `javascriptmacro` language and lean on `.macro.js` whenever surfacing a feature would cause confusion with standard JavaScript files (e.g. UI buttons).
- Add `__disposable` API. Check README and example template.
- Add`.load` and `.save` commands in REPL, fully leveraging VS Code integration.
- Add **Reset Context** CodeLens on `@macro:persistent` macros.
- Add autocomplete support for `@macro` options.
- Updated and new macro templates.
- Statusbar item shows running macros on click.
- Fix: Error line location for Error dialogs was calculated incorrectly in some cases.

## 0.1.10
- Rewrite Macro REPL to use Node.js' `repl`, providing a fully functional REPL.

## 0.1.9
- Update REPL to use Node.js' `inspect` to print results and handle incomplete new-line when writing results.

## 0.1.8
- Update REPL:
  - Add history support (UP/DOWN) and clear line (ESC).
  - Object expressions (e.g., `{a: 1}`) are evaluated as such, not as blocks.
  - Object results are printed closer to their expected representation.
- Fix: `persistent` does not update saved root-scoped variables.

## 0.1.7
- Add initialization CodeLens for `javascriptmacro` editors:
  - Initial implementation, missing escape actions.
- Add **Create New REPL Terminal** command and REPL Terminal.
- Update macro selection picker.
- Fix: `persistent` does not save root-scoped variables.

## 0.1.6
- Define `javascriptmacro` language using the `.macro.js` extension:
  - Initial implementation, missing language server.
- Document macro keybindings.
- Add support for tokens in macro paths to improve keybinding scenarios.
- Add `References` macro example.
- Update existing macro examples.
- Update development files.

## 0.1.5
- Improve supporting development files.

## 0.1.4
- Fix: Unexpected behavior where no files are updated by **Setup Source Directory for Development**.

## 0.1.3
- Add **Setup Source Directory for Development** command to add optional files to support macro development.

## 0.1.2
- Prefer `TextDocument` version of macro content (over file-system version):
  - Allows running untitled editors rather than forcing a save.
- Improve extension package:
  - Minifying reduces it to 17KB.
  - Exclude dev-only files.

## 0.1.1
- Ignore `FileNotFound` on missing source directories.

## 0.1.0
- Complete basic scenarios.
- `.cjs` is now supported.

## 0.0.9
- Macro selection dropdown remembers the last selection.
- Error dialog for `persistent` macros allows **Reset State**.
- Add support for cooperative macro stop via a `CancellationToken`.

## 0.0.8
- Add **Open Macro…** command.
- Fix: incorrect tracking of running macros in case of error.
- Open-macro dropdown is configurable.

## 0.0.7
- **Run Macro…** and **Debug Macro…** commands take an optional `pathOrUri` argument.
- Better error dialog: `Rerun`, `Details`, and navigation to the error location.

## 0.0.6
- **Run Macro…** and **Debug Macro…** commands subsume **Run Macro (Source Directories)** and **Debug Macro (Source Directories)** commands to simplify UX.

## 0.0.5
- Initial `macros` API definition.
- Fix handling of untitled JavaScript documents.
- Command updates:
  - Add **New Macro…** command.
  - Add **Debug …** family of commands.

## 0.0.4
- Fix packaging issue (stale file name).

## 0.0.3
- Make `extensionKind: workspace` only.
- Add support for `${userHome}` and `${workspaceFolder}` variables in the `macros.sourceDirectories` setting.

## 0.0.2
- Add "Source Directories" concept to create macro libraries.

## 0.0.1
- Initial version.
