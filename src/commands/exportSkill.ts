import * as vscode from 'vscode';
import { copySkillsToDirectory, getSkillLocationPresets } from '../common/ai/skill';
import { Context } from '../context';

interface SkillTargetItem extends vscode.QuickPickItem {
  readonly baseDirUri?: vscode.Uri;
  readonly isCustom?: boolean;
}

export async function exportAgentSkill(context: Context): Promise<void> {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const presets = getSkillLocationPresets(context, workspaceFolder);
  const items: SkillTargetItem[] = [
    {
      label: '$(folder-opened) Choose target folder…',
      isCustom: true,
    },
    { label: '', kind: vscode.QuickPickItemKind.Separator },
    { label: 'User', kind: vscode.QuickPickItemKind.Separator },
    ...presets.filter((p) => p.scope === 'user'),
  ];

  const workspaceItems: SkillTargetItem[] = presets.filter((p) => p.scope === 'workspace');
  if (workspaceItems.length > 0) {
    items.push({ label: 'Workspace', kind: vscode.QuickPickItemKind.Separator }, ...workspaceItems);
  }

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select where to export the Agent Skills',
  });
  if (!picked) {
    return;
  }

  let baseDirUri = picked.baseDirUri;
  if (picked.isCustom) {
    const selected = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: 'Select Folder',
    });
    if (!selected?.length) {
      return;
    }
    baseDirUri = selected[0];
  }

  if (!baseDirUri) {
    return;
  }

  try {
    const exportedFiles = await copySkillsToDirectory(context, baseDirUri);
    const action = await vscode.window.showInformationMessage(
      `Exported ${exportedFiles.length} agent skills to ${baseDirUri.fsPath}`,
      'Open Files',
    );
    if (action === 'Open Files') {
      for (const fileUri of exportedFiles) {
        await vscode.window.showTextDocument(fileUri, { preview: false });
      }
    }
  } catch (error: unknown) {
    context.log.error('ExportSkill: failed to export agent skills', error);
    await vscode.window.showErrorMessage('Failed to export agent skills.');
  }
}
