import { ExecutionTreeNode } from './executionTreeNode';
import { MacroTreeNode } from './macroTreeNode';
import { SourceTreeNode } from './sourceTreeNode';

export type ExplorerTreeNode = SourceTreeNode | MacroTreeNode | ExecutionTreeNode;
