import * as vscode from 'vscode';
import * as os from 'os';
import { Context } from '../../context';

export const SKILL_NAME = 'create-macro';
export const SKILL_FILE = 'SKILL.md';

export interface SkillLocationPreset {
  readonly label: string;
  readonly description: string;
  readonly scope: 'user' | 'workspace';
  readonly baseDirUri: vscode.Uri;
}

export function getSkillLocationPresets(workspaceUri?: vscode.Uri): SkillLocationPreset[] {
  const homeUri = vscode.Uri.file(os.homedir());
  const isCursor = vscode.env.appName.toLowerCase().includes('cursor');

  const presets: SkillLocationPreset[] = [
    {
      label: 'Claude Code',
      description: `~/.claude/skills/${SKILL_NAME}/${SKILL_FILE}`,
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.claude', 'skills'),
    },
    {
      label: 'Codex',
      description: `~/.codex/skills/${SKILL_NAME}/${SKILL_FILE}`,
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.codex', 'skills'),
    },
  ];

  if (isCursor) {
    presets.push({
      label: 'Cursor',
      description: `~/.cursor/skills/${SKILL_NAME}/${SKILL_FILE}`,
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.cursor', 'skills'),
    });
  }

  if (workspaceUri) {
    presets.push(
      {
        label: 'Claude Code',
        description: `.claude/skills/${SKILL_NAME}/${SKILL_FILE}`,
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.claude', 'skills'),
      },
      {
        label: 'Codex',
        description: `.codex/skills/${SKILL_NAME}/${SKILL_FILE}`,
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.codex', 'skills'),
      },
    );

    if (isCursor) {
      presets.push({
        label: 'Cursor',
        description: `.cursor/skills/${SKILL_NAME}/${SKILL_FILE}`,
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.cursor', 'skills'),
      });
    }
  }

  return presets;
}

export async function copySkillToDirectory(
  { extensionContext }: Context,
  baseDirUri: vscode.Uri,
): Promise<vscode.Uri> {
  const sourceUri = vscode.Uri.joinPath(
    extensionContext.extensionUri,
    'resources',
    'skills',
    SKILL_NAME,
    SKILL_FILE,
  );
  const targetDirUri = vscode.Uri.joinPath(baseDirUri, SKILL_NAME);
  const targetFileUri = vscode.Uri.joinPath(targetDirUri, SKILL_FILE);

  await vscode.workspace.fs.createDirectory(targetDirUri);
  await vscode.workspace.fs.copy(sourceUri, targetFileUri, { overwrite: true });

  return targetFileUri;
}
