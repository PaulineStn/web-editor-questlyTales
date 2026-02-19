"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type Connection,
  type Node,
  type NodeProps,
  type OnConnectEnd,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { areEdgeConditionsMet, formatEdgeConditionsLabel, parseImportPayload } from "./mapper";
import { useScenarioStore } from "./store";
import { TREE_STORAGE_KEY, type TreeNodeData } from "./types";
import Toolbar from "./Toolbar";
import NodeInspector from "./NodeInspector";

function TreeNodeComponent({ id, data, selected }: NodeProps<Node<TreeNodeData>>) {
  const addChild = useScenarioStore((state) => state.addChild);
  const deleteSubtree = useScenarioStore((state) => state.deleteSubtree);
  const setNodeEditing = useScenarioStore((state) => state.setNodeEditing);
  const updateNodeLabel = useScenarioStore((state) => state.updateNodeLabel);
  const [draft, setDraft] = useState(data.label);

  return (
    <div
      onDoubleClick={() => {
        setDraft(data.label);
        setNodeEditing(id, true);
      }}
      style={{
        border: selected ? "2px solid #0f766e" : "1px solid #94a3b8",
        borderRadius: 12,
        padding: 10,
        background: "#ffffff",
        minWidth: 220,
        boxShadow: selected ? "0 0 0 3px rgba(15, 118, 110, 0.15)" : "0 6px 14px rgba(15, 23, 42, 0.1)",
      }}
    >
      <Handle type="target" position={Position.Left} />
      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>
        {new Date(data.createdAt).toLocaleDateString("fr-FR")}
      </div>
      {data.isEditing ? (
        <input
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            updateNodeLabel(id, draft.trim() || "Sans titre");
            setNodeEditing(id, false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              updateNodeLabel(id, draft.trim() || "Sans titre");
              setNodeEditing(id, false);
            }
            if (event.key === "Escape") {
              setDraft(data.label);
              setNodeEditing(id, false);
            }
          }}
          style={{
            width: "100%",
            border: "1px solid #94a3b8",
            borderRadius: 8,
            padding: "6px 8px",
            marginBottom: 8,
          }}
        />
      ) : (
        <>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>{data.label}</div>
          {data.description.trim().length > 0 && (
            <div style={{ fontSize: 12, color: "#475569", marginBottom: 8 }}>
              {data.description.length > 90 ? `${data.description.slice(0, 90)}...` : data.description}
            </div>
          )}
          {data.actions.length > 0 && (
            <div style={{ fontSize: 11, color: "#0f766e", marginBottom: 8 }}>
              {data.actions
                .slice(0, 2)
                .map((action) => `${action.stat} ${action.value >= 0 ? "+" : ""}${action.value}`)
                .join(" | ")}
              {data.actions.length > 2 ? ` (+${data.actions.length - 2})` : ""}
            </div>
          )}
        </>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" onClick={() => addChild(id)} style={{ padding: "4px 8px", fontSize: 12 }}>
          Ajouter enfant
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(data.label);
            setNodeEditing(id, true);
          }}
          style={{ padding: "4px 8px", fontSize: 12 }}
        >
          Editer
        </button>
        <button
          type="button"
          onClick={() => deleteSubtree(id)}
          style={{ padding: "4px 8px", fontSize: 12, color: "#b91c1c" }}
        >
          Supprimer
        </button>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { treeNode: TreeNodeComponent };

function TreeFlowInner() {
  const nodes = useScenarioStore((state) => state.nodes);
  const edges = useScenarioStore((state) => state.edges);
  const rootId = useScenarioStore((state) => state.rootId);
  const scenarioInfo = useScenarioStore((state) => state.scenarioInfo);
  const config = useScenarioStore((state) => state.config);
  const selectedNodeId = useScenarioStore((state) => state.selectedNodeId);
  const selectedEdgeId = useScenarioStore((state) => state.selectedEdgeId);
  const onNodesChange = useScenarioStore((state) => state.onNodesChange);
  const onEdgesChange = useScenarioStore((state) => state.onEdgesChange);
  const setSelectedNodeId = useScenarioStore((state) => state.setSelectedNodeId);
  const setSelectedEdgeId = useScenarioStore((state) => state.setSelectedEdgeId);
  const connectNodes = useScenarioStore((state) => state.connectNodes);
  const addChild = useScenarioStore((state) => state.addChild);
  const importFromRawJson = useScenarioStore((state) => state.importFromRawJson);
  const updateScenarioInfo = useScenarioStore((state) => state.updateScenarioInfo);
  const exportPayload = useScenarioStore((state) => state.exportPayload);
  const resetTree = useScenarioStore((state) => state.resetTree);
  const hydrateFromPayload = useScenarioStore((state) => state.hydrateFromPayload);

  const [rf, setRf] = useState<ReactFlowInstance | null>(null);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    if (hasHydratedRef.current) return;
    hasHydratedRef.current = true;
    const raw = localStorage.getItem(TREE_STORAGE_KEY);
    if (!raw) return;
    const parsed = parseImportPayload(raw);
    if (!parsed.ok) return;
    hydrateFromPayload(parsed.value);
  }, [hydrateFromPayload]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const payload = exportPayload();
      localStorage.setItem(TREE_STORAGE_KEY, JSON.stringify(payload));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [nodes, edges, rootId, exportPayload]);

  const decoratedNodes = useMemo(
    () => nodes.map((node) => ({ ...node, selected: node.id === selectedNodeId })),
    [nodes, selectedNodeId]
  );
  const decoratedEdges = useMemo(
    () =>
      edges.map((edge) => {
        const isAvailable = areEdgeConditionsMet(edge.data, (stat) =>
          config.stats[stat].enabled ? config.stats[stat].initial : null
        );
        const conditionsLabel = formatEdgeConditionsLabel(edge.data);
        const isSelected = edge.id === selectedEdgeId;
        return {
          ...edge,
          selected: isSelected,
          label: conditionsLabel ? `Req: ${conditionsLabel}` : "",
          style: {
            stroke: isSelected ? "#0f766e" : isAvailable ? "#475569" : "#94a3b8",
            strokeWidth: isSelected ? 3 : 2,
            strokeDasharray: isAvailable ? "0" : "6 4",
          },
          labelStyle: { fill: isAvailable ? "#334155" : "#6b7280", fontSize: 11 },
        };
      }),
    [edges, config.stats, selectedEdgeId]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      connectNodes(connection.source, connection.target);
    },
    [connectNodes]
  );

  const onConnectEnd = useCallback<OnConnectEnd>(
    (event, connectionState) => {
      if (connectionState.isValid || !connectionState.fromNode || !rf) return;
      const { clientX, clientY } = "changedTouches" in event ? event.changedTouches[0] : event;
      addChild(connectionState.fromNode.id, rf.screenToFlowPosition({ x: clientX, y: clientY }));
    },
    [addChild, rf]
  );

  return (
    <div style={{ width: "100%", height: "100vh", display: "flex", flexDirection: "column" }}>
      <Toolbar
        onExport={() => exportPayload()}
        onImport={(raw) => importFromRawJson(raw)}
        scenarioInfo={scenarioInfo}
        onSaveScenarioInfo={updateScenarioInfo}
        onReset={resetTree}
      />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 320px", minHeight: 0 }}>
        <div style={{ width: "100%", height: "100%" }}>
          <ReactFlow
            nodes={decoratedNodes}
            edges={decoratedEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onConnectEnd={onConnectEnd}
            onEdgeClick={(_, edge) => setSelectedEdgeId(edge.id)}
            onInit={setRf}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            fitView
            fitViewOptions={{ padding: 0.24 }}
          >
            <Background />
            <MiniMap />
            <Controls />
          </ReactFlow>
        </div>
        <NodeInspector />
      </div>
    </div>
  );
}

export default function TreeFlow() {
  return (
    <ReactFlowProvider>
      <TreeFlowInner />
    </ReactFlowProvider>
  );
}
