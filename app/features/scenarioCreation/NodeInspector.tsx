"use client";

import React from "react";
import { useScenarioStore } from "./store";

export default function NodeInspector() {
  const selectedNodeId = useScenarioStore((state) => state.selectedNodeId);
  const node = useScenarioStore((state) =>
    selectedNodeId ? state.nodes.find((candidate) => candidate.id === selectedNodeId) : undefined
  );
  const updateNodeLabel = useScenarioStore((state) => state.updateNodeLabel);
  const updateNodeDescription = useScenarioStore((state) => state.updateNodeDescription);

  return (
    <aside
      style={{
        borderLeft: "1px solid #dbeafe",
        background: "#f8fafc",
        padding: 12,
        overflowY: "auto",
      }}
    >
      <h3 style={{ marginTop: 0 }}>Node Inspector</h3>
      {!node && <p style={{ color: "#64748b" }}>Selectionnez un noeud pour voir ses details.</p>}
      {node && (
        <div style={{ display: "grid", gap: 10 }}>
          <div>
            <label htmlFor="inspector-label" style={{ display: "block", fontSize: 12, color: "#334155" }}>
              Label
            </label>
            <input
              id="inspector-label"
              value={node.data.label}
              onChange={(event) => updateNodeLabel(node.id, event.target.value)}
              style={{ width: "100%" }}
            />
          </div>
          <div>
            <label htmlFor="inspector-description" style={{ display: "block", fontSize: 12, color: "#334155" }}>
              Description
            </label>
            <textarea
              id="inspector-description"
              value={node.data.description}
              onChange={(event) => updateNodeDescription(node.id, event.target.value)}
              rows={4}
              placeholder="Ecrire la description narrative de ce noeud..."
              style={{ width: "100%", resize: "vertical" }}
            />
          </div>
          <div style={{ fontSize: 13 }}>
            <strong>ID:</strong> {node.id}
          </div>
          <div style={{ fontSize: 13 }}>
            <strong>Parent:</strong> {node.data.parentId ?? "null"}
          </div>
          <div style={{ fontSize: 13 }}>
            <strong>Cree le:</strong> {new Date(node.data.createdAt).toLocaleString("fr-FR")}
          </div>
          <div style={{ fontSize: 13 }}>
            <strong>Position:</strong> x={Math.round(node.position.x)}, y={Math.round(node.position.y)}
          </div>
        </div>
      )}
    </aside>
  );
}
