import * as vscode from 'vscode';
import * as os from 'os';
import { Context } from '../../context';
import { AgentLaunchTarget } from './agentLaunchOptions';

export const SKILL_NAMES = ['create-macro', 'create-quick-action'] as const;
export const SKILL_FILE = 'SKILL.md';

export type SkillName = (typeof SKILL_NAMES)[number];

export interface SkillLocationPreset {
  readonly label: string;
  readonly description: string;
  readonly scope: 'user' | 'workspace';
  readonly baseDirUri: vscode.Uri;
}

export async function copySkillsToDirectory(
  { extensionContext }: Context,
  baseDirUri: vscode.Uri,
): Promise<vscode.Uri[]> {
  const exported: vscode.Uri[] = [];

  for (const skillName of SKILL_NAMES) {
    const sourceUri = getSkillUri(extensionContext, skillName);
    const targetDirUri = vscode.Uri.joinPath(baseDirUri, skillName);
    const targetFileUri = vscode.Uri.joinPath(targetDirUri, SKILL_FILE);

    await vscode.workspace.fs.createDirectory(targetDirUri);
    await vscode.workspace.fs.copy(sourceUri, targetFileUri, { overwrite: true });
    exported.push(targetFileUri);
  }

  return exported;
}

export function getSkillLocationPresets(
  context: Context,
  workspaceFolder?: vscode.WorkspaceFolder,
): SkillLocationPreset[] {
  const homeUri = vscode.Uri.file(os.homedir());
  const presets: SkillLocationPreset[] = [
    {
      label: 'Claude Code',
      description: '~/.claude/skills/',
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.claude', 'skills'),
    },
    {
      label: 'Codex',
      description: '~/.agents/skills/',
      scope: 'user',
      baseDirUri: vscode.Uri.joinPath(homeUri, '.agents', 'skills'),
    },
  ];

  presets.push(
    context.appId === 'vscode'
      ? {
          label: 'VS Code Chat',
          description: '~/.copilot/skills/',
          scope: 'user',
          baseDirUri: vscode.Uri.joinPath(homeUri, '.copilot', 'skills'),
        }
      : {
          label: 'Cursor',
          description: '~/.cursor/skills/',
          scope: 'user',
          baseDirUri: vscode.Uri.joinPath(homeUri, '.cursor', 'skills'),
        },
  );

  if (workspaceFolder) {
    presets.push(
      {
        label: 'Claude Code',
        description: '.claude/skills/',
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceFolder.uri, '.claude', 'skills'),
      },
      {
        label: 'Codex',
        description: '.agents/skills/',
        scope: 'workspace',
        baseDirUri: vscode.Uri.joinPath(workspaceFolder.uri, '.agents', 'skills'),
      },
    );

    presets.push(
      context.appId === 'vscode'
        ? {
            label: 'VS Code Chat',
            description: '.github/skills/',
            scope: 'workspace',
            baseDirUri: vscode.Uri.joinPath(workspaceFolder.uri, '.github', 'skills'),
          }
        : {
            label: 'Cursor',
            description: '.cursor/skills/',
            scope: 'workspace',
            baseDirUri: vscode.Uri.joinPath(workspaceFolder.uri, '.cursor', 'skills'),
          },
    );
  }

  return presets;
}

export function getSkillName(target: AgentLaunchTarget): SkillName {
  return target === 'quickAction' ? 'create-quick-action' : 'create-macro';
}

function getSkillUri(extensionContext: vscode.ExtensionContext, skillName: SkillName): vscode.Uri {
  return vscode.Uri.joinPath(
    extensionContext.extensionUri,
    'resources',
    'skills',
    skillName,
    SKILL_FILE,
  );
}

export function getSkillUriForTarget(
  { extensionContext }: Context,
  target: AgentLaunchTarget,
): vscode.Uri {
  return getSkillUri(extensionContext, getSkillName(target));
}
