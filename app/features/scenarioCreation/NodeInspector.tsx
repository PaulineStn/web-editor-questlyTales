"use client";

import React, { useMemo, useState } from "react";
import { useScenarioStore } from "./store";
import type { EdgeCondition, StatKey } from "./types";

export default function NodeInspector() {
  const config = useScenarioStore((state) => state.config);
  const selectedNodeId = useScenarioStore((state) => state.selectedNodeId);
  const selectedEdgeId = useScenarioStore((state) => state.selectedEdgeId);
  const node = useScenarioStore((state) =>
    selectedNodeId ? state.nodes.find((candidate) => candidate.id === selectedNodeId) : undefined
  );
  const edge = useScenarioStore((state) =>
    selectedEdgeId ? state.edges.find((candidate) => candidate.id === selectedEdgeId) : undefined
  );
  const setStatEnabled = useScenarioStore((state) => state.setStatEnabled);
  const setStatInitial = useScenarioStore((state) => state.setStatInitial);
  const updateNodeLabel = useScenarioStore((state) => state.updateNodeLabel);
  const updateNodeDescription = useScenarioStore((state) => state.updateNodeDescription);
  const setEdgeConditionMode = useScenarioStore((state) => state.setEdgeConditionMode);
  const addEdgeCondition = useScenarioStore((state) => state.addEdgeCondition);
  const removeEdgeCondition = useScenarioStore((state) => state.removeEdgeCondition);
  const addNodeAction = useScenarioStore((state) => state.addNodeAction);
  const removeNodeAction = useScenarioStore((state) => state.removeNodeAction);
  const enabledStats = useMemo(
    () => (Object.entries(config.stats).filter(([, value]) => value.enabled).map(([key]) => key) as StatKey[]),
    [config.stats]
  );
  const [actionStat, setActionStat] = useState<StatKey>("life");
  const [actionMode, setActionMode] = useState<"add" | "remove">("add");
  const [actionValue, setActionValue] = useState<number>(10);
  const [conditionStat, setConditionStat] = useState<StatKey>("life");
  const [conditionOp, setConditionOp] = useState<EdgeCondition["op"]>(">=");
  const [conditionValue, setConditionValue] = useState<number>(0);

  const statLabel: Record<StatKey, string> = {
    life: "Vie",
    gold: "Argent",
  };

  const effectiveActionStat: StatKey =
    enabledStats.length === 0 ? actionStat : enabledStats.includes(actionStat) ? actionStat : enabledStats[0];
  const signedActionValue = actionMode === "remove" ? -Math.abs(actionValue) : Math.abs(actionValue);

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
      <section style={{ marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid #dbeafe" }}>
        <h4 style={{ margin: "0 0 8px 0" }}>Ressources Histoire</h4>
        {(["life", "gold"] as StatKey[]).map((stat) => (
          <div key={stat} style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 8, marginBottom: 8 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={config.stats[stat].enabled}
                onChange={(event) => setStatEnabled(stat, event.target.checked)}
              />
              {statLabel[stat]}
            </label>
            <input
              type="number"
              value={config.stats[stat].initial}
              onChange={(event) => setStatInitial(stat, Number(event.target.value))}
              title={`Valeur initiale ${statLabel[stat]}`}
            />
          </div>
        ))}
      </section>
      {!node && !edge && <p style={{ color: "#64748b" }}>Selectionnez un noeud ou une branche.</p>}
      {edge && (
        <section style={{ marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid #dbeafe" }}>
          <h4 style={{ margin: "0 0 8px 0" }}>Conditions de branche</h4>
          <div style={{ fontSize: 12, marginBottom: 6 }}>
            <strong>Edge:</strong> {edge.source} -&gt; {edge.target}
          </div>
          <label style={{ display: "block", fontSize: 12, marginBottom: 4 }}>Mode</label>
          <select
            value={edge.data?.conditionMode ?? "all"}
            onChange={(event) => setEdgeConditionMode(edge.id, event.target.value as "all" | "any")}
            style={{ width: "100%", marginBottom: 8 }}
          >
            <option value="all">Toutes les conditions (AND)</option>
            <option value="any">Au moins une condition (OR)</option>
          </select>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 6 }}>
            <select
              value={conditionStat}
              onChange={(event) => setConditionStat(event.target.value as StatKey)}
              disabled={enabledStats.length === 0}
            >
              {(["life", "gold"] as StatKey[]).map((stat) => (
                <option key={stat} value={stat} disabled={!config.stats[stat].enabled}>
                  {statLabel[stat]}
                </option>
              ))}
            </select>
            <select value={conditionOp} onChange={(event) => setConditionOp(event.target.value as EdgeCondition["op"])}>
              {([">=", ">", "<=", "<", "==", "!="] as EdgeCondition["op"][]).map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={conditionValue}
              onChange={(event) => setConditionValue(Number(event.target.value))}
            />
            <button
              type="button"
              onClick={() => addEdgeCondition(edge.id, conditionStat, conditionOp, conditionValue)}
              disabled={enabledStats.length === 0}
            >
              Ajouter
            </button>
          </div>
          <div style={{ marginTop: 8, display: "grid", gap: 4 }}>
            {(edge.data?.conditions ?? []).map((condition) => (
              <div
                key={condition.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: "4px 6px",
                  fontSize: 12,
                }}
              >
                <span>
                  {statLabel[condition.stat]} {condition.op} {condition.value}
                </span>
                <button type="button" onClick={() => removeEdgeCondition(edge.id, condition.id)}>
                  Retirer
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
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
          <div>
            <label style={{ display: "block", fontSize: 12, color: "#334155", marginBottom: 4 }}>Actions</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 6 }}>
              <select
                value={actionMode}
                onChange={(event) => setActionMode(event.target.value as "add" | "remove")}
                disabled={enabledStats.length === 0}
              >
                <option value="add">Ajouter</option>
                <option value="remove">Enlever</option>
              </select>
              <select
                value={effectiveActionStat}
                onChange={(event) => setActionStat(event.target.value as StatKey)}
                disabled={enabledStats.length === 0}
              >
                {(["life", "gold"] as StatKey[]).map((stat) => (
                  <option key={stat} value={stat} disabled={!config.stats[stat].enabled}>
                    {statLabel[stat]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={Math.abs(actionValue)}
                onChange={(event) => setActionValue(Math.abs(Number(event.target.value)))}
              />
              <button
                type="button"
                onClick={() => addNodeAction(node.id, effectiveActionStat, signedActionValue)}
                disabled={enabledStats.length === 0}
              >
                Ajouter
              </button>
            </div>
            {enabledStats.length === 0 && (
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
                Activez au moins une ressource pour ajouter des actions.
              </div>
            )}
            <div style={{ marginTop: 8, display: "grid", gap: 4 }}>
              {node.data.actions.map((action) => (
                <div
                  key={action.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    padding: "4px 6px",
                    fontSize: 12,
                  }}
                >
                  <span>
                    {statLabel[action.stat]} {action.value >= 0 ? "+" : ""}
                    {action.value}
                  </span>
                  <button type="button" onClick={() => removeNodeAction(node.id, action.id)}>
                    Retirer
                  </button>
                </div>
              ))}
            </div>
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
