import * as vscode from 'vscode';
import { Context } from '../../context';

export class TreeViewState<TId extends string = string> {
  private readonly mementoKey: string;
  private readonly memento: vscode.Memento;
  private readonly expanded: Set<TId>;

  constructor({ extensionContext: { globalState } }: Context, mementoKey: string) {
    this.mementoKey = mementoKey;
    this.memento = globalState;
    const saved = globalState.get<TId[]>(mementoKey) ?? [];
    this.expanded = new Set(saved);
  }

  public isExpanded(id: TId): boolean {
    return this.expanded.has(id);
  }

  public onExpand(id: TId): void {
    if (!this.expanded.has(id)) {
      this.expanded.add(id);
      this.save();
    }
  }

  public onCollapse(id: TId): void {
    if (this.expanded.delete(id)) {
      this.save();
    }
  }

  public prune(currentIds: Iterable<TId>): void {
    let changed = false;

    const currentIdsSet = new Set(currentIds);
    for (const id of this.expanded) {
      if (!currentIdsSet.has(id)) {
        changed ||= this.expanded.delete(id);
      }
    }

    if (changed) {
      this.save();
    }
  }

  private save(): void {
    this.memento.update(this.mementoKey, Array.from(this.expanded));
  }
}
