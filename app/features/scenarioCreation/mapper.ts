import type { XYPosition } from "@xyflow/react";
import type {
  EdgeCondition,
  ExportedTreeEdge,
  ExportedTreeNode,
  ImportResult,
  NodeAction,
  ScenarioInfo,
  StoryGenre,
  StoryConfig,
  TreeEdge,
  TreeEdgeData,
  TreeExport,
  TreeNode,
} from "./types";

const NODE_WIDTH = 240;
const LEVEL_GAP_X = 320;
const LEVEL_GAP_Y = 140;

export const DEFAULT_STORY_CONFIG: StoryConfig = {
  stats: {
    life: { enabled: true, initial: 100 },
    gold: { enabled: false, initial: 0 },
  },
};

export const DEFAULT_SCENARIO_INFO: ScenarioInfo = {
  title: "Nouveau scenario",
  language: "fr",
  description: "",
  tags: [],
  genre: "FANTASY",
};

export function cloneStoryConfig(config: StoryConfig = DEFAULT_STORY_CONFIG): StoryConfig {
  return {
    stats: {
      life: { ...config.stats.life },
      gold: { ...config.stats.gold },
    },
  };
}

export function cloneScenarioInfo(info: ScenarioInfo = DEFAULT_SCENARIO_INFO): ScenarioInfo {
  return {
    title: info.title,
    language: info.language,
    description: info.description,
    tags: [...info.tags],
    genre: info.genre,
  };
}

export function makeId(prefix = "node"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function createRootNode(): TreeNode {
  return {
    id: "root",
    type: "treeNode",
    position: { x: 0, y: 0 },
    data: {
      label: "Racine",
      description: "Debut de l'histoire.",
      actions: [],
      createdAt: new Date().toISOString(),
      parentId: null,
      isEditing: false,
    },
  };
}

export function createDefaultEdgeData(): TreeEdgeData {
  return {
    conditionMode: "all",
    conditions: [],
  };
}

export function buildParentMap(edges: TreeEdge[]): Map<string, string | null> {
  const parentByNode = new Map<string, string | null>();
  for (const edge of edges) {
    parentByNode.set(edge.target, edge.source);
  }
  return parentByNode;
}

export function buildChildrenMap(edges: TreeEdge[]): Map<string, string[]> {
  const childrenByNode = new Map<string, string[]>();
  for (const edge of edges) {
    const children = childrenByNode.get(edge.source) ?? [];
    children.push(edge.target);
    childrenByNode.set(edge.source, children);
  }
  return childrenByNode;
}

export function createsCycle(source: string, target: string, edges: TreeEdge[]): boolean {
  if (source === target) return true;
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.source) ?? [];
    list.push(edge.target);
    adjacency.set(edge.source, list);
  }

  const stack = [target];
  const visited = new Set<string>();

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === source) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const next = adjacency.get(current) ?? [];
    for (const nodeId of next) stack.push(nodeId);
  }

  return false;
}

export function isValidTreeConnection(source: string, target: string, edges: TreeEdge[]): boolean {
  if (!source || !target) return false;
  if (createsCycle(source, target, edges)) return false;

  // Structure arbre: un seul parent par noeud (hors root).
  const existingParent = edges.find((edge) => edge.target === target);
  if (existingParent && existingParent.source !== source) return false;

  return true;
}

export function findDescendants(startId: string, edges: TreeEdge[]): Set<string> {
  const descendants = new Set<string>([startId]);
  const stack = [startId];

  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const edge of edges) {
      if (edge.source !== current) continue;
      if (descendants.has(edge.target)) continue;
      descendants.add(edge.target);
      stack.push(edge.target);
    }
  }

  return descendants;
}

export function formatEdgeConditionsLabel(data?: TreeEdgeData): string {
  if (!data || data.conditions.length === 0) return "";
  const joiner = data.conditionMode === "any" ? " OR " : " AND ";
  return data.conditions
    .map((condition) => `${condition.stat} ${condition.op} ${condition.value}`)
    .join(joiner);
}

function testCondition(playerValue: number, condition: EdgeCondition): boolean {
  switch (condition.op) {
    case ">=":
      return playerValue >= condition.value;
    case ">":
      return playerValue > condition.value;
    case "<=":
      return playerValue <= condition.value;
    case "<":
      return playerValue < condition.value;
    case "==":
      return playerValue === condition.value;
    case "!=":
      return playerValue !== condition.value;
    default:
      return false;
  }
}

export function areEdgeConditionsMet(
  data: TreeEdgeData | undefined,
  getStatValue: (stat: "life" | "gold") => number | null
): boolean {
  if (!data || data.conditions.length === 0) return true;

  const results = data.conditions.map((condition) => {
    const value = getStatValue(condition.stat);
    if (value === null) return false;
    return testCondition(value, condition);
  });

  if (data.conditionMode === "any") return results.some(Boolean);
  return results.every(Boolean);
}

export function layoutAsTree(nodes: TreeNode[], edges: TreeEdge[], rootId: string): TreeNode[] {
  if (nodes.length === 0) return nodes;

  const childrenByParent = new Map<string, string[]>();
  for (const edge of edges) {
    const children = childrenByParent.get(edge.source) ?? [];
    children.push(edge.target);
    childrenByParent.set(edge.source, children);
  }

  const levelByNode = new Map<string, number>();
  const orderedByLevel = new Map<number, string[]>();
  const queue: string[] = [];

  if (nodes.some((node) => node.id === rootId)) {
    queue.push(rootId);
    levelByNode.set(rootId, 0);
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    const level = levelByNode.get(current) ?? 0;
    const list = orderedByLevel.get(level) ?? [];
    list.push(current);
    orderedByLevel.set(level, list);

    for (const childId of childrenByParent.get(current) ?? []) {
      if (levelByNode.has(childId)) continue;
      levelByNode.set(childId, level + 1);
      queue.push(childId);
    }
  }

  let fallbackLevel = Math.max(...Array.from(levelByNode.values(), (value) => value), 0) + 1;
  for (const node of nodes) {
    if (levelByNode.has(node.id)) continue;
    levelByNode.set(node.id, fallbackLevel);
    const list = orderedByLevel.get(fallbackLevel) ?? [];
    list.push(node.id);
    orderedByLevel.set(fallbackLevel, list);
    fallbackLevel += 1;
  }

  const positioned = new Map<string, XYPosition>();
  const maxLevel = Math.max(...Array.from(orderedByLevel.keys()), 0);

  for (let level = 0; level <= maxLevel; level += 1) {
    const ids = orderedByLevel.get(level) ?? [];
    ids.forEach((nodeId, index) => {
      positioned.set(nodeId, {
        x: level * LEVEL_GAP_X,
        y: index * LEVEL_GAP_Y,
      });
    });
  }

  return nodes.map((node) => ({
    ...node,
    position: positioned.get(node.id) ?? node.position,
    style: { width: NODE_WIDTH },
  }));
}

export function buildExportPayload(
  nodes: TreeNode[],
  edges: TreeEdge[],
  rootId: string,
  config: StoryConfig,
  scenarioInfo: ScenarioInfo
): TreeExport {
  const parentByNode = buildParentMap(edges);
  const childrenByNode = buildChildrenMap(edges);

  const exportedNodes: ExportedTreeNode[] = nodes.map((node) => ({
    id: node.id,
    label: node.data.label,
    description: node.data.description,
    actions: node.data.actions,
    parentId: parentByNode.get(node.id) ?? node.data.parentId ?? null,
    childrenIds: childrenByNode.get(node.id) ?? [],
    position: node.position,
  }));

  const exportedEdges: ExportedTreeEdge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    conditionMode: edge.data?.conditionMode ?? "all",
    conditions: edge.data?.conditions ?? [],
  }));

  return {
    version: 1,
    rootId,
    scenarioInfo,
    config,
    nodes: exportedNodes,
    edges: exportedEdges,
  };
}

export function parseImportPayload(raw: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "JSON invalide." };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Format invalide." };
  }

  const candidate = parsed as Partial<TreeExport>;

  if (candidate.version !== 1) {
    return { ok: false, error: "La version doit être 1." };
  }
  if (!Array.isArray(candidate.nodes) || !Array.isArray(candidate.edges)) {
    return { ok: false, error: "Les champs nodes et edges sont requis." };
  }
  if (!candidate.rootId || typeof candidate.rootId !== "string") {
    return { ok: false, error: "rootId est requis." };
  }
  if (candidate.scenarioInfo !== undefined) {
    const info = candidate.scenarioInfo as ScenarioInfo;
    const validGenres: StoryGenre[] = ["FANTASY", "SCI_FI", "HORROR", "MYSTERY", "ADVENTURE", "ROMANCE"];
    const validLanguages = ["fr", "en", "es", "de", "it", "pt"];
    if (!info || typeof info !== "object") {
      return { ok: false, error: "scenarioInfo est invalide." };
    }
    if (
      typeof info.title !== "string" ||
      typeof info.description !== "string" ||
      !Array.isArray(info.tags) ||
      info.tags.some((tag) => typeof tag !== "string") ||
      !validLanguages.includes(info.language) ||
      !validGenres.includes(info.genre)
    ) {
      return { ok: false, error: "scenarioInfo contient des champs invalides." };
    }
  }
  if (candidate.config !== undefined) {
    const stats = (candidate.config as StoryConfig).stats;
    if (!stats || typeof stats !== "object") {
      return { ok: false, error: "config.stats est invalide." };
    }
    for (const key of ["life", "gold"] as const) {
      const conf = stats[key];
      if (!conf || typeof conf.enabled !== "boolean" || typeof conf.initial !== "number") {
        return { ok: false, error: `config.stats.${key} est invalide.` };
      }
    }
  }

  const ids = new Set<string>();
  for (const node of candidate.nodes) {
    if (!node || typeof node !== "object") return { ok: false, error: "Un noeud est invalide." };
    const typedNode = node as Partial<ExportedTreeNode>;
    if (!typedNode.id || !typedNode.label || !typedNode.position) {
      return { ok: false, error: "Chaque noeud doit avoir id, label, position." };
    }
    if (typedNode.description !== undefined && typeof typedNode.description !== "string") {
      return { ok: false, error: "Le champ description d'un noeud doit etre une chaine." };
    }
    if (typedNode.actions !== undefined) {
      if (!Array.isArray(typedNode.actions)) {
        return { ok: false, error: "Le champ actions d'un noeud doit etre une liste." };
      }
      for (const action of typedNode.actions) {
        if (
          !action ||
          typeof action !== "object" ||
          (action as NodeAction).type !== "stat_delta" ||
          typeof (action as NodeAction).id !== "string" ||
          !["life", "gold"].includes((action as NodeAction).stat) ||
          typeof (action as NodeAction).value !== "number"
        ) {
          return { ok: false, error: "Une action de noeud est invalide." };
        }
      }
    }
    if (
      typedNode.childrenIds !== undefined &&
      (!Array.isArray(typedNode.childrenIds) || typedNode.childrenIds.some((id) => typeof id !== "string"))
    ) {
      return { ok: false, error: "Le champ childrenIds d'un noeud doit etre une liste de chaines." };
    }
    if (ids.has(typedNode.id)) {
      return { ok: false, error: "Les ids de noeuds doivent etre uniques." };
    }
    ids.add(typedNode.id);
  }

  if (!ids.has(candidate.rootId)) {
    return { ok: false, error: "rootId n'existe pas dans nodes." };
  }

  for (const edge of candidate.edges) {
    if (!edge || typeof edge !== "object") return { ok: false, error: "Une arete est invalide." };
    const typedEdge = edge as Partial<ExportedTreeEdge>;
    if (!typedEdge.id || !typedEdge.source || !typedEdge.target) {
      return { ok: false, error: "Chaque arete doit avoir id, source, target." };
    }
    if (
      typedEdge.conditionMode !== undefined &&
      typedEdge.conditionMode !== "all" &&
      typedEdge.conditionMode !== "any"
    ) {
      return { ok: false, error: "Le champ conditionMode d'une arete est invalide." };
    }
    if (typedEdge.conditions !== undefined) {
      if (!Array.isArray(typedEdge.conditions)) {
        return { ok: false, error: "Le champ conditions d'une arete doit etre une liste." };
      }
      for (const condition of typedEdge.conditions) {
        if (
          !condition ||
          typeof condition !== "object" ||
          typeof (condition as EdgeCondition).id !== "string" ||
          !["life", "gold"].includes((condition as EdgeCondition).stat) ||
          ![">=", ">", "<=", "<", "==", "!="].includes((condition as EdgeCondition).op) ||
          typeof (condition as EdgeCondition).value !== "number"
        ) {
          return { ok: false, error: "Une condition d'arete est invalide." };
        }
      }
    }
    if (!ids.has(typedEdge.source) || !ids.has(typedEdge.target)) {
      return { ok: false, error: "Une arete reference un noeud inexistant." };
    }
  }

  return { ok: true, value: candidate as TreeExport };
}

export function fromExportPayload(data: TreeExport): {
  nodes: TreeNode[];
  edges: TreeEdge[];
  rootId: string;
  config: StoryConfig;
  scenarioInfo: ScenarioInfo;
} {
  const nodes: TreeNode[] = data.nodes.map((node) => ({
    id: node.id,
    type: "treeNode",
    position: node.position,
    data: {
      label: node.label,
      description: typeof node.description === "string" ? node.description : "",
      actions: Array.isArray(node.actions) ? node.actions : [],
      createdAt: new Date().toISOString(),
      parentId: node.parentId ?? null,
      isEditing: false,
    },
  }));

  const edges: TreeEdge[] = data.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "smoothstep",
    animated: false,
    data: {
      conditionMode: edge.conditionMode ?? "all",
      conditions: Array.isArray(edge.conditions) ? edge.conditions : [],
    },
  }));

  return {
    nodes,
    edges,
    rootId: data.rootId,
    scenarioInfo: cloneScenarioInfo(data.scenarioInfo ?? DEFAULT_SCENARIO_INFO),
    config: cloneStoryConfig(data.config ?? DEFAULT_STORY_CONFIG),
  };
}
