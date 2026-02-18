import type { Edge, Node, XYPosition } from "@xyflow/react";

export const TREE_STORAGE_KEY = "questly-tree-v1";

export type TreeNodeData = {
  label: string;
  description: string;
  createdAt: string;
  parentId: string | null;
  isEditing: boolean;
};

export type TreeNode = Node<TreeNodeData>;
export type TreeEdge = Edge;

export type ExportedTreeNode = {
  id: string;
  label: string;
  description?: string;
  parentId: string | null;
  childrenIds?: string[];
  position: XYPosition;
};

export type ExportedTreeEdge = {
  id: string;
  source: string;
  target: string;
};

export type TreeExport = {
  version: 1;
  rootId: string;
  nodes: ExportedTreeNode[];
  edges: ExportedTreeEdge[];
};

export type ImportResult =
  | { ok: true; value: TreeExport }
  | { ok: false; error: string };
