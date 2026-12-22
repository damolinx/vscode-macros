import * as vscode from 'vscode';
import * as posix from 'path/posix';
import { Context } from '../../context';
import { Macro } from '../../runtime/macros/macro';
import { MacroId } from '../../runtime/macros/macroId';
import { resolveMacroFileExtension } from '../../runtime/macros/macroLanguages';
import { Source } from '../../runtime/sources/source';
import { SourceId } from '../../runtime/sources/sourceId';
import { SourceFilter } from '../../runtime/sources/sourceManager';
import { NaturalComparer } from '../comparer';
import { formatDisplayRelativePath } from '../format';
import { showTextDocument } from '../vscodeEx';
import { showMacroOpenDialog } from './macroOpenDialog';

type GroupedMacros = Record<SourceId, { source: Source; macros: Macro[] }>;
export type MacroQuickPickOptions = Pick<
  vscode.QuickPickOptions,
  'placeHolder' | 'ignoreFocusOut' | 'matchOnDescription' | 'matchOnDetail'
> & {
  activeId?: MacroId;
  hideConfigure?: true;
  hideOpen?: true;
  hideOpenPerItem?: true;
} & (
    | { macros: GroupedMacros; sourceFilter?: never }
    | { macros?: never; sourceFilter: SourceFilter }
    | { macros?: never; sourceFilter?: never }
  );

let lastSelectedMacroId: MacroId | undefined;
export async function showMacroQuickPick(
  context: Context,
  options: MacroQuickPickOptions = {},
): Promise<Macro | undefined> {
  const macros = options?.macros ?? (await getMacros(context, options.sourceFilter));
  if (!Object.keys(macros).length) {
    return;
  }

  const quickPick = createMacroQuickPick(macros, options);
  const activeMacroId = options?.activeId ?? lastSelectedMacroId;
  if (activeMacroId) {
    const activateItem = quickPick.items.find(({ macro }) => macro?.id === activeMacroId);
    if (activateItem) {
      quickPick.activeItems = [activateItem];
    }
  }

  const selection = await new Promise<MacroQuickPickItem | undefined>((resolve) => {
    quickPick.onDidHide(() => {
      quickPick.dispose();
      resolve(undefined);
    });
    quickPick.onDidAccept(() => {
      const selectedItem = quickPick.selectedItems[0];
      resolve(selectedItem);
      quickPick.hide();
    });
    quickPick.show();
  });

  let macro: Macro | undefined;
  if (selection) {
    if (selection === QuickPickOpenFile) {
      macro = await showMacroOpenDialog(context);
    } else if (selection === QuickPickConfigureSourceDirectories) {
      await vscode.commands.executeCommand('macros.sourceDirectories.settings');
    } else {
      macro = selection.macro;
    }

    if (macro) {
      lastSelectedMacroId = macro.id;
    }
  }

  return macro;
}

export async function showMacroUriQuickPick(
  context: Context,
  options: MacroQuickPickOptions = {},
): Promise<vscode.Uri | undefined> {
  const macro = await showMacroQuickPick(context, options);
  return macro?.uri;
}

interface MacroQuickPickItem extends vscode.QuickPickItem {
  macro?: Macro;
}

const QuickPickOpenFile: vscode.QuickPickItem = {
  label: 'Open …',
  iconPath: new vscode.ThemeIcon('folder-opened'),
};

const QuickPickConfigureSourceDirectories: vscode.QuickPickItem = {
  label: 'Configure Source Directories …',
  iconPath: new vscode.ThemeIcon('gear'),
};

function createMacroQuickPick(
  groupedMacros: GroupedMacros,
  options?: MacroQuickPickOptions,
): vscode.QuickPick<MacroQuickPickItem> {
  const items: MacroQuickPickItem[] = createMacroQuickPickItems(
    groupedMacros,
    options?.hideOpenPerItem
      ? undefined
      : {
          iconPath: new vscode.ThemeIcon('go-to-file'),
          tooltip: 'Open File',
        },
  );

  if (!options?.hideConfigure || !options?.hideOpen) {
    if (!options?.hideOpen) {
      items.unshift(QuickPickOpenFile);
    }
    if (!options?.hideConfigure) {
      items.unshift(QuickPickConfigureSourceDirectories);
    }

    items.unshift({
      label: '',
      kind: vscode.QuickPickItemKind.Separator,
    });
  }

  const quickPick = vscode.window.createQuickPick<MacroQuickPickItem>();
  quickPick.items = items;
  quickPick.onDidTriggerItemButton(({ item: { macro } }) => macro && showTextDocument(macro.uri));
  quickPick.placeholder = options?.placeHolder ?? 'Select a macro';
  quickPick.ignoreFocusOut = options?.ignoreFocusOut ?? false;
  quickPick.matchOnDescription = options?.matchOnDescription ?? false;
  quickPick.matchOnDetail = options?.matchOnDetail ?? false;
  return quickPick;
}

function createMacroQuickPickItems(
  groupedMacros: GroupedMacros,
  openFileButton?: {
    iconPath: vscode.ThemeIcon;
    tooltip: string;
  },
): MacroQuickPickItem[] {
  const items = [] as MacroQuickPickItem[];
  for (const [, { source, macros }] of Object.entries(groupedMacros).sort(([a], [b]) =>
    NaturalComparer.compare(a, b),
  )) {
    items.push(
      {
        label: posix.join(formatDisplayRelativePath(source.uri) ?? '', source.name),
        kind: vscode.QuickPickItemKind.Separator,
      },
      ...macros
        .map(
          (macro) =>
            ({
              buttons: openFileButton && [openFileButton],
              label: macro.name,
              description: resolveMacroFileExtension(macro.uri.fsPath),
              macro,
            }) as MacroQuickPickItem,
        )
        .sort((t1, t2) => NaturalComparer.compare(t1.label, t2.label)),
    );
  }

  return items;
}

async function getMacros(context: Context, filter?: SourceFilter): Promise<GroupedMacros> {
  const macros = await context.sources.getMacrosWithSources({
    ...filter,
    excludeQuickActions: true, // TODO: need a protocol handler
  });

  const grouped: GroupedMacros = {};
  for (const { macro, source } of macros) {
    (grouped[source.id] ??= { source, macros: [] }).macros.push(macro);
  }

  return grouped;
}
