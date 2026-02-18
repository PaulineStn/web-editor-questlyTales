"use client";

import React, { useState } from "react";
import type { TreeExport } from "./types";

type ToolbarProps = {
  onExport: () => TreeExport;
  onImport: (raw: string) => { ok: true } | { ok: false; error: string };
  onReset: () => void;
};

export default function Toolbar({ onExport, onImport, onReset }: ToolbarProps) {
  const [showImport, setShowImport] = useState(false);
  const [importValue, setImportValue] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const handleDownload = () => {
    const payload = onExport();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tree-export.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    const payload = onExport();
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
  };

  const handleImportSubmit = () => {
    const result = onImport(importValue);
    if (!result.ok) {
      const message = "error" in result ? result.error : "Import impossible.";
      setImportError(message);
      return;
    }
    setShowImport(false);
    setImportValue("");
    setImportError(null);
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          padding: 10,
          borderBottom: "1px solid #dbeafe",
          background: "linear-gradient(90deg, #f8fafc 0%, #e0f2fe 100%)",
        }}
      >
        <button type="button" onClick={handleDownload}>
          Exporter JSON
        </button>
        <button type="button" onClick={handleCopy}>
          Copier JSON
        </button>
        <button type="button" onClick={() => setShowImport(true)}>
          Importer JSON
        </button>
        <button type="button" onClick={onReset} style={{ marginLeft: "auto", color: "#b91c1c" }}>
          Reset
        </button>
      </div>

      {showImport && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.38)",
            display: "grid",
            placeItems: "center",
            zIndex: 1000,
          }}
        >
          <div style={{ background: "white", width: "min(90vw, 760px)", borderRadius: 12, padding: 16 }}>
            <h3 style={{ marginTop: 0 }}>Importer un arbre JSON</h3>
            <textarea
              value={importValue}
              onChange={(event) => setImportValue(event.target.value)}
              rows={14}
              style={{ width: "100%", fontFamily: "monospace", fontSize: 12 }}
            />
            {importError && <p style={{ color: "#b91c1c", marginBottom: 0 }}>{importError}</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setShowImport(false)}>
                Annuler
              </button>
              <button type="button" onClick={handleImportSubmit}>
                Importer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
