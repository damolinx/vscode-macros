---
name: create-quick-action
description: Create, edit, or refine VS Code Quick Actions under macros.quickActions in settings.json for the damolinx-macros extension. Use whenever the user asks to create a Quick Action, chain VS Code commands in settings, or automate a simple sequence of commands without writing a script macro.
---

# Authoring VS Code Quick Actions (`damolinx.damolinx-macros`)

You are helping the user create or refine a **Quick Action** for the **Macros for VS Code** extension—a lightweight, settings-based macro stored under `macros.quickActions` in VS Code's `settings.json` (User or Workspace scope).

## 1. Quick Action vs. Script Macro

- **Use a Quick Action** when the task is a fixed sequence of existing VS Code or extension commands, optionally with static arguments, delays, or repetitions.
- **Use a Script Macro** (`.macro.js` / `.macro.ts`) if the task requires conditional logic (`if`/`else`), loops over dynamic workspace items, file system access, custom UIs, or reading command return values.

## 2. Schema (`macros.quickActions`)

Quick Actions are defined as an object map under `"macros.quickActions"` in `settings.json`, where each key is the display name of the Quick Action:

```json
{
  "macros.quickActions": {
    "Save and Open Terminal": {
      "description": "Save all files and toggle the integrated terminal",
      "createCommand": true,
      "commands": [
        "workbench.action.files.saveAll",
        {
          "command": "workbench.action.terminal.toggleTerminal",
          "delay": 200
        }
      ]
    }
  }
}
```

### Quick Action Properties
- `commands` *(required)*: Array of command steps executed sequentially. Each step can be:
  - A **string**: VS Code command ID (e.g., `"editor.action.formatDocument"`).
  - An **object**:
    - `command` *(required string)*: VS Code command ID to execute.
    - `args` *(optional array)*: Arguments array passed to `vscode.commands.executeCommand(command, ...args)`.
    - `delay` *(optional number, `>= 0`)*: Milliseconds to wait **after** this command completes before running the next step.
    - `repeat` *(optional integer, `>= 1`)*: Number of times to execute this command.
- `description` *(optional string)*: Description shown in the **Macros** view.
- `createCommand` *(optional boolean | `{ "id": string }`)*: Exposes the Quick Action as a bindable VS Code command (`macros.user.<derived-name>`, or `macros.user.<id>` when `{ "id": "..." }` is provided; `id` must match `^[a-zA-Z0-9._-]+$`) so it can be assigned a keyboard shortcut in the Keyboard Shortcuts editor.

## 3. Common Built-In Command Patterns

- **Insert snippet / text**:
  ```json
  {
    "command": "editor.action.insertSnippet",
    "args": [{ "snippet": "console.log('\$TM_SELECTED_TEXT');" }]
  }
  ```
- **Run a terminal command**:
  ```json
  {
    "command": "workbench.action.terminal.sendSequence",
    "args": [{ "text": "npm test\u000D" }]
  }
  ```
- **Format and save**:
  ```json
  [
    "editor.action.formatDocument",
    "workbench.action.files.save"
  ]
  ```

## 4. Strict Grounding & Editing Rules

- **Valid JSON & safe merging**: Ensure the target `settings.json` remains valid JSON (or JSONC if comments are already present). If `"macros.quickActions"` already exists, merge the new or updated key into it—never create a duplicate `"macros.quickActions"` property or overwrite unrelated entries.
- **No invented properties**: Only use `commands`, `description`, and `createCommand` on a Quick Action, and `command`, `args`, `delay`, and `repeat` on step objects.
- **Verify command IDs**: Use real built-in VS Code command IDs (e.g., `workbench.action.*`, `editor.action.*`) or extension command IDs explicitly mentioned by the user. If an ID is uncertain, note it clearly for the user.
- **Target file priority**:
  1. **Attached or open `settings.json`**: Edit the attached or currently active `settings.json` file directly, adding or updating the requested entry under `"macros.quickActions"`.
  2. **No `settings.json` attached**: Ask the user whether they want the Quick Action added to **Workspace** settings (`.vscode/settings.json`) or **User** settings (`~/Library/Application Support/Code/User/settings.json` on macOS, `%APPDATA%\Code\User\settings.json` on Windows, `~/.config/Code/User/settings.json` on Linux), then update that file.
