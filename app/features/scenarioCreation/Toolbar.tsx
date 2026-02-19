"use client";

import React, { useState } from "react";
import type { ScenarioInfo, StoryGenre, TreeExport } from "./types";

type ToolbarProps = {
  onExport: () => TreeExport;
  onImport: (raw: string) => { ok: true } | { ok: false; error: string };
  onReset: () => void;
  scenarioInfo: ScenarioInfo;
  onSaveScenarioInfo: (info: ScenarioInfo) => void;
};

const GENRES: StoryGenre[] = ["FANTASY", "SCI_FI", "HORROR", "MYSTERY", "ADVENTURE", "ROMANCE"];

export default function Toolbar({
  onExport,
  onImport,
  onReset,
  scenarioInfo,
  onSaveScenarioInfo,
}: ToolbarProps) {
  const [showImport, setShowImport] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showScenarioInfo, setShowScenarioInfo] = useState(false);
  const [importValue, setImportValue] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [infoDraft, setInfoDraft] = useState<ScenarioInfo>(scenarioInfo);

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

  const openScenarioInfoModal = () => {
    setInfoDraft(scenarioInfo);
    setTagInput("");
    setShowScenarioInfo(true);
  };

  const addTag = () => {
    const normalized = tagInput.trim();
    if (!normalized) return;
    if (infoDraft.tags.includes(normalized)) {
      setTagInput("");
      return;
    }
    setInfoDraft({ ...infoDraft, tags: [...infoDraft.tags, normalized] });
    setTagInput("");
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
        <button type="button" onClick={() => setShowHelp(true)}>
          Mode d&apos;emploi
        </button>
        <button type="button" onClick={openScenarioInfoModal}>
          Infos scenario
        </button>
        <button type="button" onClick={onReset} style={{ marginLeft: "auto", color: "#b91c1c" }}>
          Reset
        </button>
      </div>

      {showScenarioInfo && (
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
            <h3 style={{ marginTop: 0 }}>Parametres du scenario</h3>
            <div style={{ display: "grid", gap: 8 }}>
              <label style={{ fontSize: 12 }}>
                Titre
                <input
                  value={infoDraft.title}
                  onChange={(event) => setInfoDraft({ ...infoDraft, title: event.target.value })}
                  style={{ width: "100%" }}
                />
              </label>
              <label style={{ fontSize: 12 }}>
                Langue
                <select
                  value={infoDraft.language}
                  onChange={(event) =>
                    setInfoDraft({ ...infoDraft, language: event.target.value as ScenarioInfo["language"] })
                  }
                  style={{ width: "100%" }}
                >
                  <option value="fr">Francais</option>
                  <option value="en">English</option>
                  <option value="es">Espanol</option>
                  <option value="de">Deutsch</option>
                  <option value="it">Italiano</option>
                  <option value="pt">Portugues</option>
                </select>
              </label>
              <label style={{ fontSize: 12 }}>
                Genre
                <select
                  value={infoDraft.genre}
                  onChange={(event) =>
                    setInfoDraft({ ...infoDraft, genre: event.target.value as ScenarioInfo["genre"] })
                  }
                  style={{ width: "100%" }}
                >
                  {GENRES.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: 12 }}>
                Description
                <textarea
                  value={infoDraft.description}
                  onChange={(event) => setInfoDraft({ ...infoDraft, description: event.target.value })}
                  rows={4}
                  style={{ width: "100%", resize: "vertical" }}
                />
              </label>
              <div>
                <label style={{ fontSize: 12, display: "block" }}>Tags</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder="Ajouter un tag"
                    style={{ flex: 1 }}
                  />
                  <button type="button" onClick={addTag}>
                    Ajouter
                  </button>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                  {infoDraft.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: 999,
                        padding: "2px 8px",
                        fontSize: 12,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setInfoDraft({
                            ...infoDraft,
                            tags: infoDraft.tags.filter((candidate) => candidate !== tag),
                          })
                        }
                        style={{ fontSize: 11 }}
                      >
                        x
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
              <button type="button" onClick={() => setShowScenarioInfo(false)}>
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveScenarioInfo(infoDraft);
                  setShowScenarioInfo(false);
                }}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {showHelp && (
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
            <h3 style={{ marginTop: 0 }}>Mode d&apos;emploi - Creer un scenario</h3>
            <ol style={{ marginTop: 8 }}>
              <li>
                Cliquez sur un noeud puis utilisez &quot;Ajouter enfant&quot; pour creer une branche.
              </li>
              <li>Vous pouvez aussi tirer une connexion vers le canvas pour creer un enfant automatiquement.</li>
              <li>Double-cliquez un noeud (ou bouton Editer) pour modifier son titre.</li>
              <li>Dans l&apos;Inspector, renseignez la description narrative du noeud.</li>
              <li>Activez Vie/Argent puis ajoutez des actions (ex: Vie -10, Argent +5).</li>
              <li>Cliquez une branche pour definir ses conditions d&apos;acces (AND/OR).</li>
              <li>Exportez en JSON pour sauvegarder ou partager votre scenario.</li>
            </ol>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
              <button type="button" onClick={() => setShowHelp(false)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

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
