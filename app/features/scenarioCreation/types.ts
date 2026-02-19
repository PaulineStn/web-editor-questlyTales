import type { Edge, Node, XYPosition } from "@xyflow/react";

export const TREE_STORAGE_KEY = "questly-tree-v1";

export type StatKey = "life" | "gold";
export type StoryGenre = "FANTASY" | "SCI_FI" | "HORROR" | "MYSTERY" | "ADVENTURE" | "ROMANCE";

export type ScenarioInfo = {
  title: string;
  language: "fr" | "en" | "es" | "de" | "it" | "pt";
  description: string;
  tags: string[];
  genre: StoryGenre;
};

export type StoryStatConfig = {
  enabled: boolean;
  initial: number;
};

export type StoryConfig = {
  stats: Record<StatKey, StoryStatConfig>;
};

export type NodeAction = {
  id: string;
  type: "stat_delta";
  stat: StatKey;
  value: number;
};

export type EdgeCondition = {
  id: string;
  stat: StatKey;
  op: ">=" | ">" | "<=" | "<" | "==" | "!=";
  value: number;
};

export type EdgeConditionMode = "all" | "any";

export type TreeEdgeData = {
  conditionMode: EdgeConditionMode;
  conditions: EdgeCondition[];
};

export type TreeNodeData = {
  label: string;
  description: string;
  actions: NodeAction[];
  createdAt: string;
  parentId: string | null;
  isEditing: boolean;
};

export type TreeNode = Node<TreeNodeData>;
export type TreeEdge = Edge<TreeEdgeData>;

export type ExportedTreeNode = {
  id: string;
  label: string;
  description?: string;
  actions?: NodeAction[];
  parentId: string | null;
  childrenIds?: string[];
  position: XYPosition;
};

export type ExportedTreeEdge = {
  id: string;
  source: string;
  target: string;
  conditionMode?: EdgeConditionMode;
  conditions?: EdgeCondition[];
};

export type TreeExport = {
  version: 1;
  rootId: string;
  scenarioInfo?: ScenarioInfo;
  config?: StoryConfig;
  nodes: ExportedTreeNode[];
  edges: ExportedTreeEdge[];
};

export type ImportResult =
  | { ok: true; value: TreeExport }
  | { ok: false; error: string };
