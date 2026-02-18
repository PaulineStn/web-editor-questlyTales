import { create } from "zustand";
import type { EdgeChange, NodeChange, XYPosition } from "@xyflow/react";
import { applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import {
  buildExportPayload,
  createRootNode,
  findDescendants,
  fromExportPayload,
  isValidTreeConnection,
  layoutAsTree,
  makeId,
  parseImportPayload,
} from "./mapper";
import type { TreeEdge, TreeExport, TreeNode } from "./types";

type TreeStore = {
  nodes: TreeNode[];
  edges: TreeEdge[];
  rootId: string;
  selectedNodeId: string | null;
  isDirty: boolean;
  importError: string | null;
  setSelectedNodeId: (id: string | null) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  addChild: (parentId: string, fallbackPosition?: XYPosition) => void;
  connectNodes: (sourceId: string, targetId: string) => boolean;
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateNodeDescription: (nodeId: string, description: string) => void;
  setNodeEditing: (nodeId: string, isEditing: boolean) => void;
  deleteSubtree: (nodeId: string) => void;
  resetTree: () => void;
  exportPayload: () => TreeExport;
  importFromRawJson: (raw: string) => { ok: true } | { ok: false; error: string };
  hydrateFromPayload: (payload: TreeExport) => void;
};

function initGraph() {
  const root = createRootNode();
  return { nodes: [root], edges: [] as TreeEdge[], rootId: root.id };
}

function normalizeGraph(nodes: TreeNode[], edges: TreeEdge[], rootId: string): TreeNode[] {
  return layoutAsTree(nodes, edges, rootId);
}

export const useScenarioStore = create<TreeStore>((set, get) => {
  const initial = initGraph();

  return {
    ...initial,
    selectedNodeId: initial.rootId,
    isDirty: false,
    importError: null,

    setSelectedNodeId: (id) => set({ selectedNodeId: id }),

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
      const nextNodes = normalizeGraph(nodes, nextEdges, rootId).map((node) => ({
        ...node,
        data: {
          ...node.data,
          parentId: nextEdges.find((edge) => edge.target === node.id)?.source ?? null,
        },
      }));
      set({ nodes: nextNodes, edges: nextEdges, isDirty: true });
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

    setNodeEditing: (nodeId, isEditing) => {
      const { nodes } = get();
      set({
        nodes: nodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, isEditing } } : node
        ),
      });
    },

    deleteSubtree: (nodeId) => {
      const { nodes, edges, rootId, selectedNodeId } = get();
      if (nodeId === rootId) {
        const reset = initGraph();
        set({ ...reset, selectedNodeId: reset.rootId, isDirty: true });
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
        isDirty: true,
      });
    },

    resetTree: () => {
      const reset = initGraph();
      set({ ...reset, selectedNodeId: reset.rootId, isDirty: true, importError: null });
    },

    exportPayload: () => {
      const { nodes, edges, rootId } = get();
      return buildExportPayload(nodes, edges, rootId);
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
        nodes: normalized,
        edges: imported.edges,
        rootId: imported.rootId,
        selectedNodeId: imported.rootId,
        isDirty: true,
        importError: null,
      });
      return { ok: true };
    },

    hydrateFromPayload: (payload) => {
      const imported = fromExportPayload(payload);
      const normalized = normalizeGraph(imported.nodes, imported.edges, imported.rootId);
      set({
        nodes: normalized,
        edges: imported.edges,
        rootId: imported.rootId,
        selectedNodeId: imported.rootId,
        isDirty: false,
        importError: null,
      });
    },
  };
});
