import { create } from "zustand";
import type { EdgeChange, NodeChange, XYPosition } from "@xyflow/react";
import { applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import {
  createDefaultEdgeData,
  cloneStoryConfig,
  cloneScenarioInfo,
  DEFAULT_SCENARIO_INFO,
  DEFAULT_STORY_CONFIG,
  buildExportPayload,
  createRootNode,
  findDescendants,
  fromExportPayload,
  isValidTreeConnection,
  layoutAsTree,
  makeId,
  parseImportPayload,
} from "./mapper";
import type { NodeAction, ScenarioInfo, StatKey, StoryConfig, TreeEdge, TreeExport, TreeNode } from "./types";
import type { EdgeCondition, EdgeConditionMode } from "./types";

type TreeStore = {
  scenarioInfo: ScenarioInfo;
  config: StoryConfig;
  nodes: TreeNode[];
  edges: TreeEdge[];
  rootId: string;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  isDirty: boolean;
  importError: string | null;
  setSelectedNodeId: (id: string | null) => void;
  setSelectedEdgeId: (id: string | null) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  setStatEnabled: (stat: StatKey, enabled: boolean) => void;
  setStatInitial: (stat: StatKey, initial: number) => void;
  updateScenarioInfo: (info: ScenarioInfo) => void;
  addChild: (parentId: string, fallbackPosition?: XYPosition) => void;
  connectNodes: (sourceId: string, targetId: string) => boolean;
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateNodeDescription: (nodeId: string, description: string) => void;
  setEdgeConditionMode: (edgeId: string, mode: EdgeConditionMode) => void;
  addEdgeCondition: (edgeId: string, stat: StatKey, op: EdgeCondition["op"], value: number) => void;
  removeEdgeCondition: (edgeId: string, conditionId: string) => void;
  addNodeAction: (nodeId: string, stat: StatKey, value: number) => void;
  removeNodeAction: (nodeId: string, actionId: string) => void;
  setNodeEditing: (nodeId: string, isEditing: boolean) => void;
  deleteSubtree: (nodeId: string) => void;
  resetTree: () => void;
  exportPayload: () => TreeExport;
  importFromRawJson: (raw: string) => { ok: true } | { ok: false; error: string };
  hydrateFromPayload: (payload: TreeExport) => void;
};

function initGraph() {
  const root = createRootNode();
  return {
    scenarioInfo: cloneScenarioInfo(DEFAULT_SCENARIO_INFO),
    config: cloneStoryConfig(DEFAULT_STORY_CONFIG),
    nodes: [root],
    edges: [] as TreeEdge[],
    rootId: root.id,
  };
}

function normalizeGraph(nodes: TreeNode[], edges: TreeEdge[], rootId: string): TreeNode[] {
  return layoutAsTree(nodes, edges, rootId);
}

export const useScenarioStore = create<TreeStore>((set, get) => {
  const initial = initGraph();

  return {
    ...initial,
    selectedNodeId: initial.rootId,
    selectedEdgeId: null,
    isDirty: false,
    importError: null,

    setSelectedNodeId: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
    setSelectedEdgeId: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),

    onNodesChange: (changes) => {
      const { nodes, edges, rootId } = get();
      const nextNodes = applyNodeChanges(changes, nodes);
      // On laisse le drag manuel, sans relayout automatique.
      set({
        nodes: nextNodes as TreeNode[],
        edges,
        rootId,
        isDirty: true,
      });
    },

    onEdgesChange: (changes) => {
      const { nodes, edges, rootId } = get();
      const nextEdges = applyEdgeChanges(changes, edges);
      const normalizedEdges = nextEdges.map((edge) => ({
        ...edge,
        data: edge.data ?? createDefaultEdgeData(),
      }));
      const nextNodes = normalizeGraph(nodes, nextEdges, rootId).map((node) => ({
        ...node,
        data: {
          ...node.data,
          parentId: normalizedEdges.find((edge) => edge.target === node.id)?.source ?? null,
        },
      }));
      set({ nodes: nextNodes, edges: normalizedEdges, isDirty: true });
    },

    setStatEnabled: (stat, enabled) => {
      const { config } = get();
      set({
        config: {
          ...config,
          stats: {
            ...config.stats,
            [stat]: { ...config.stats[stat], enabled },
          },
        },
        isDirty: true,
      });
    },

    setStatInitial: (stat, initial) => {
      const { config } = get();
      set({
        config: {
          ...config,
          stats: {
            ...config.stats,
            [stat]: { ...config.stats[stat], initial: Number.isFinite(initial) ? initial : 0 },
          },
        },
        isDirty: true,
      });
    },

    updateScenarioInfo: (info) => {
      set({
        scenarioInfo: {
          ...info,
          title: info.title.trim() || "Nouveau scenario",
          description: info.description,
          tags: info.tags.map((tag) => tag.trim()).filter(Boolean),
        },
        isDirty: true,
      });
    },

    addChild: (parentId, fallbackPosition) => {
      const { nodes, edges, rootId } = get();
      const parent = nodes.find((node) => node.id === parentId);
      if (!parent) return;

      const childId = makeId("node");
      const child: TreeNode = {
        id: childId,
        type: "treeNode",
        position: fallbackPosition ?? { x: parent.position.x + 260, y: parent.position.y + 120 },
        data: {
          label: "Nouveau noeud",
          description: "",
          actions: [],
          createdAt: new Date().toISOString(),
          parentId,
          isEditing: true,
        },
      };

      const edge: TreeEdge = {
        id: `e-${parentId}-${childId}`,
        source: parentId,
        target: childId,
        type: "smoothstep",
        data: createDefaultEdgeData(),
      };

      const nextNodes = normalizeGraph([...nodes, child], [...edges, edge], rootId);
      set({ nodes: nextNodes, edges: [...edges, edge], selectedNodeId: childId, isDirty: true });
    },

    connectNodes: (sourceId, targetId) => {
      const { nodes, edges, rootId } = get();
      if (!isValidTreeConnection(sourceId, targetId, edges)) return false;
      if (edges.some((edge) => edge.source === sourceId && edge.target === targetId)) return false;

      // Assure un parent unique en retirant l'ancienne arete entrante.
      const withoutIncoming = edges.filter((edge) => edge.target !== targetId);
      const nextEdge: TreeEdge = {
        id: `e-${sourceId}-${targetId}`,
        source: sourceId,
        target: targetId,
        type: "smoothstep",
        data: createDefaultEdgeData(),
      };
      const nextEdges = [...withoutIncoming, nextEdge];
      const nextNodes = normalizeGraph(nodes, nextEdges, rootId).map((node) => ({
        ...node,
        data: { ...node.data, parentId: nextEdges.find((edge) => edge.target === node.id)?.source ?? null },
      }));
      set({ nodes: nextNodes, edges: nextEdges, isDirty: true });
      return true;
    },

    updateNodeLabel: (nodeId, label) => {
      const { nodes } = get();
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, label } } : node
        ),
        isDirty: true,
      });
    },

    updateNodeDescription: (nodeId, description) => {
      const { nodes } = get();
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, description } } : node
        ),
        isDirty: true,
      });
    },

    setEdgeConditionMode: (edgeId, mode) => {
      const { edges } = get();
      set({
        edges: edges.map((edge) =>
          edge.id === edgeId ? { ...edge, data: { ...(edge.data ?? createDefaultEdgeData()), conditionMode: mode } } : edge
        ),
        isDirty: true,
      });
    },

    addEdgeCondition: (edgeId, stat, op, value) => {
      const { edges, config } = get();
      if (!config.stats[stat].enabled) return;
      const condition: EdgeCondition = {
        id: makeId("cond"),
        stat,
        op,
        value: Number.isFinite(value) ? value : 0,
      };
      set({
        edges: edges.map((edge) => {
          if (edge.id !== edgeId) return edge;
          const data = edge.data ?? createDefaultEdgeData();
          return { ...edge, data: { ...data, conditions: [...data.conditions, condition] } };
        }),
        isDirty: true,
      });
    },

    removeEdgeCondition: (edgeId, conditionId) => {
      const { edges } = get();
      set({
        edges: edges.map((edge) => {
          if (edge.id !== edgeId) return edge;
          const data = edge.data ?? createDefaultEdgeData();
          return {
            ...edge,
            data: {
              ...data,
              conditions: data.conditions.filter((condition) => condition.id !== conditionId),
            },
          };
        }),
        isDirty: true,
      });
    },

    addNodeAction: (nodeId, stat, value) => {
      const { nodes, config } = get();
      if (!config.stats[stat].enabled) return;
      const action: NodeAction = {
        id: makeId("action"),
        type: "stat_delta",
        stat,
        value: Number.isFinite(value) ? value : 0,
      };
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, actions: [...node.data.actions, action] } }
            : node
        ),
        isDirty: true,
      });
    },

    removeNodeAction: (nodeId, actionId) => {
      const { nodes } = get();
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                data: { ...node.data, actions: node.data.actions.filter((action) => action.id !== actionId) },
              }
            : node
        ),
        isDirty: true,
      });
    },

    setNodeEditing: (nodeId, isEditing) => {
      const { nodes } = get();
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, isEditing } } : node
        ),
      });
    },

    deleteSubtree: (nodeId) => {
      const { nodes, edges, rootId, selectedNodeId, selectedEdgeId } = get();
      if (nodeId === rootId) {
        const reset = initGraph();
        set({ ...reset, selectedNodeId: reset.rootId, selectedEdgeId: null, isDirty: true });
        return;
      }

      const toDelete = findDescendants(nodeId, edges);
      const nextNodes = nodes.filter((node) => !toDelete.has(node.id));
      const nextEdges = edges.filter((edge) => !toDelete.has(edge.source) && !toDelete.has(edge.target));
      const normalized = normalizeGraph(nextNodes, nextEdges, rootId).map((node) => ({
        ...node,
        data: { ...node.data, parentId: nextEdges.find((edge) => edge.target === node.id)?.source ?? null },
      }));

      set({
        nodes: normalized,
        edges: nextEdges,
        selectedNodeId: selectedNodeId && toDelete.has(selectedNodeId) ? rootId : selectedNodeId,
        selectedEdgeId: selectedEdgeId && nextEdges.some((edge) => edge.id === selectedEdgeId) ? selectedEdgeId : null,
        isDirty: true,
      });
    },

    resetTree: () => {
      const reset = initGraph();
      set({ ...reset, selectedNodeId: reset.rootId, selectedEdgeId: null, isDirty: true, importError: null });
    },

    exportPayload: () => {
      const { nodes, edges, rootId, config, scenarioInfo } = get();
      return buildExportPayload(nodes, edges, rootId, config, scenarioInfo);
    },

    importFromRawJson: (raw) => {
      const parsed = parseImportPayload(raw);
      if (!parsed.ok) {
        const message = "error" in parsed ? parsed.error : "Import impossible.";
        set({ importError: message });
        return { ok: false, error: message };
      }
      const imported = fromExportPayload(parsed.value);
      const normalized = normalizeGraph(imported.nodes, imported.edges, imported.rootId);
      set({
        scenarioInfo: imported.scenarioInfo,
        config: imported.config,
        nodes: normalized,
        edges: imported.edges,
        rootId: imported.rootId,
        selectedNodeId: imported.rootId,
        selectedEdgeId: null,
        isDirty: true,
        importError: null,
      });
      return { ok: true };
    },

    hydrateFromPayload: (payload) => {
      const imported = fromExportPayload(payload);
      const normalized = normalizeGraph(imported.nodes, imported.edges, imported.rootId);
      set({
        scenarioInfo: imported.scenarioInfo,
        config: imported.config,
        nodes: normalized,
        edges: imported.edges,
        rootId: imported.rootId,
        selectedNodeId: imported.rootId,
        selectedEdgeId: null,
        isDirty: false,
        importError: null,
      });
    },
  };
});
