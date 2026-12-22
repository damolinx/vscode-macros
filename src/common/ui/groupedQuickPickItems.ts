import * as vscode from 'vscode';
import { NaturalComparer } from '../comparer';

export function createGroupedQuickPickItems<TItem, TQuickPickItem extends vscode.QuickPickItem>(
  items: readonly TItem[],
  options: {
    groupBy: (item: TItem) => string;
    itemBuilder: (item: TItem) => TQuickPickItem;
  },
): TQuickPickItem[] {
  const groups = new Map<string, TItem[]>();
  for (const item of items) {
    const groupName = options.groupBy(item);
    let group = groups.get(groupName);
    if (!group) {
      group = [];
      groups.set(groupName, group);
    }
    group.push(item);
  }

  const quickPickItems: TQuickPickItem[] = [];
  const sortedGroups = [...groups.keys()].sort(NaturalComparer.compare);
  for (const groupName of sortedGroups) {
    quickPickItems.push({
      label: groupName,
      kind: vscode.QuickPickItemKind.Separator,
    } as any);

    quickPickItems.push(
      ...groups
        .get(groupName)!
        .map(options.itemBuilder)
        .sort(({ label: a }, { label: b }) => NaturalComparer.compare(a, b)),
    );
  }

  return quickPickItems;
}
