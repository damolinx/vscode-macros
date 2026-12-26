import * as vscode from 'vscode';
import * as os from 'os';
import { Context } from '../../context';

export const SKILL_NAMES = ['create-macro', 'create-quick-action'] as const;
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
      description: '~/.claude/skills/',
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.claude', 'skills'),
    },
    {
      label: 'Codex',
      description: '~/.codex/skills/',
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.codex', 'skills'),
    },
  ];

  if (isCursor) {
    presets.push({
      label: 'Cursor',
      description: '~/.cursor/skills/',
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.cursor', 'skills'),
    });
  }

  if (workspaceUri) {
    presets.push(
      {
        label: 'Claude Code',
        description: '.claude/skills/',
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.claude', 'skills'),
      },
      {
        label: 'Codex',
        description: '.codex/skills/',
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.codex', 'skills'),
      },
    );

    if (isCursor) {
      presets.push({
        label: 'Cursor',
        description: '.cursor/skills/',
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceUri, '.cursor', 'skills'),
      });
    }
  }

  return presets;
}

export async function copySkillsToDirectory(
  { extensionContext }: Context,
  baseDirUri: vscode.Uri,
): Promise<vscode.Uri[]> {
  const exported: vscode.Uri[] = [];

  for (const skillName of SKILL_NAMES) {
    const sourceUri = vscode.Uri.joinPath(
      extensionContext.extensionUri,
      'resources',
      'skills',
      skillName,
      SKILL_FILE,
    );
    const targetDirUri = vscode.Uri.joinPath(baseDirUri, skillName);
    const targetFileUri = vscode.Uri.joinPath(targetDirUri, SKILL_FILE);

    await vscode.workspace.fs.createDirectory(targetDirUri);
    await vscode.workspace.fs.copy(sourceUri, targetFileUri, { overwrite: true });
    exported.push(targetFileUri);
  }

  return exported;
}
