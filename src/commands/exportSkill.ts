import * as vscode from 'vscode';
import { copySkillToDirectory, getSkillLocationPresets, SKILL_NAME } from '../common/ai/skill';
import { Context } from '../context';

interface SkillTargetItem extends vscode.QuickPickItem {
  readonly baseDirUri?: vscode.Uri;
  readonly isCustom?: boolean;
}

export async function exportAgentSkill(context: Context): Promise<void> {
  const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri;
  const presets = getSkillLocationPresets(workspaceUri);
  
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
    placeHolder: `Select where to export the ${SKILL_NAME} Agent Skill`,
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
    const targetFileUri = await copySkillToDirectory(context, baseDirUri);
    const action = await vscode.window.showInformationMessage(
      `Exported ${SKILL_NAME} skill to ${targetFileUri.fsPath}`,
      'Open File',
    );
    if (action === 'Open File') {
      await vscode.window.showTextDocument(targetFileUri);
    }
  } catch (error: unknown) {
    context.log.error(`ExportSkill: failed to export ${SKILL_NAME} skill`, error);
    await vscode.window.showErrorMessage(`Failed to export ${SKILL_NAME} skill.`);
  }
}
