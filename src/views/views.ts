import { Context } from '../context';
import { ExplorerTree } from './explorer/explorerTree';
import { ExplorerTreeNode } from './explorer/nodes/explorerTreeNode';
import { StartupTreeNode } from './startup/nodes/startupTreeNode';
import { StartupTree } from './startup/startupTree';
import { StatusBarItem } from './statusBarItem';

let explorerTree: ExplorerTree | undefined;
let startupTree: StartupTree | undefined;

export function registerViews(context: Context): void {
  explorerTree = new ExplorerTree(context);
  startupTree = new StartupTree(context);
  context.disposables.push(explorerTree, startupTree);

  if (context.configuration.value<boolean>('statusBarItem.enabled', true)) {
    context.disposables.push(new StatusBarItem(context));
  }
}

export function getExplorerTree(): ExplorerTree | undefined {
  return explorerTree;
}

export function getExplorerTreeSelectedNode(): ExplorerTreeNode | undefined;
export function getExplorerTreeSelectedNode<T extends ExplorerTreeNode>(
  filter: (node: ExplorerTreeNode) => node is T,
): T | undefined;
export function getExplorerTreeSelectedNode<T extends ExplorerTreeNode>(
  filter?: (node: ExplorerTreeNode) => node is T,
): ExplorerTreeNode | T | undefined {
  const selection = explorerTree?.selection;

  return selection && filter ? selection.find(filter) : selection?.[0];
}

export function getStartupTree(): StartupTree | undefined {
  return startupTree;
}

export function getStartupTreeSelectedNode(): StartupTreeNode | undefined;
export function getStartupTreeSelectedNode<T extends StartupTreeNode>(
  filter: (node: StartupTreeNode) => node is T,
): T | undefined;
export function getStartupTreeSelectedNode<T extends StartupTreeNode>(
  filter?: (node: StartupTreeNode) => node is T,
): StartupTreeNode | T | undefined {
  const selection = startupTree?.selection;

  return selection && filter ? selection.find(filter) : selection?.[0];
}
