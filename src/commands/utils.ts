import * as vscode from 'vscode';
import { MacroFilter } from '../common/ui/macroOpenDialog';
import { saveTextEditor } from '../common/vscodeEx';

export async function activeMacroEditor(
  ensureSaved: boolean,
): Promise<vscode.TextEditor | undefined> {
  let editor = vscode.window.activeTextEditor;
  if (!editor) {
    return editor;
  }

  if (editor.document.isDirty && ensureSaved) {
    editor = await saveTextEditor(editor, { filters: MacroFilter });
  }
  return editor;
}
