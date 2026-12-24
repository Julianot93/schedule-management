import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, KeyRound, X } from "lucide-react";

import {
  ALL_MENTIONS,
  ALL_NIVEAUX,
  MENTION_SHORT_CODES,
  NIVEAU_SHORT_CODES,
} from "../types";

export function GenerateCodeModal({
  open,
  generating,
  error,
  existingCodes,
  onClose,
  onGenerate,
}) {
  const [mention, setMention] = useState("Droit");
  const [niveau, setNiveau] = useState("Licence 1");
  const [ttlDays, setTtlDays] = useState(90);
  const [usageMode, setUsageMode] = useState("multi");
  const [notes, setNotes] = useState("");
  const [localError, setLocalError] = useState(null);

  // Identifier les couples Mention / Niveau qui possèdent déjà un code actif
  const activePairMap = useMemo(() => {
    const map = new Map();

    for (const code of existingCodes) {
      if (
        code.status === "active" &&
        code.mentions.length === 1 &&
        code.niveaux.length === 1
      ) {
        map.set(`${code.mentions[0]}::${code.niveaux[0]}`, code);
      }
    }

    return map;
  }, [existingCodes]);

  // Sélectionner automatiquement le premier couple disponible
  useEffect(() => {
    if (!open) return;

    setLocalError(null);

    for (const m of ALL_MENTIONS) {
      for (const n of ALL_NIVEAUX) {
        if (!activePairMap.has(`${m}::${n}`)) {
          setMention(m);
          setNiveau(n);
          return;
        }
      }
    }
  }, [open, activePairMap]);

  if (!open) return null;

  const existingActive = activePairMap.get(`${mention}::${niveau}`) ?? null;

  const previewFormat = `${MENTION_SHORT_CODES[mention]}-${NIVEAU_SHORT_CODES[niveau]}-••••-••••`;

  // Génération du code
  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError(null);

    if (existingActive) {
      setLocalError(
        `Un code actif existe déjà pour ${mention} — ${niveau}. Utilisez « Régénérer » sur la ligne existante.`,
      );
      return;
    }

    await onGenerate({
      mention,
      niveau,
      ttlDays,
      usageMode,
      notes: notes.trim(),
    });
  }

  const displayedError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-code-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* En-tête */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="gen-code-title"
              className="text-lg font-semibold text-slate-900"
            >
              Générer un code d’accès unique
            </h2>

            <p className="text-xs text-slate-500 mt-0.5">
              Sélectionnez une seule mention et un seul niveau : un code est
              strictement dédié à un couple Mention &amp; Niveau.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Message d'erreur */}
          {displayedError && (
            <div
              role="alert"
              className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {displayedError}
            </div>
          )}

          {/* Sélection de la mention */}
          <fieldset className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <legend className="text-sm font-medium text-slate-700">
                Mention concernée{" "}
                <span className="text-xs font-normal text-slate-500">
                  (1 choix unique)
                </span>
              </legend>

              <span className="text-xs font-mono text-slate-500">
                {MENTION_SHORT_CODES[mention]}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_MENTIONS.map((item) => {
                const selected = mention === item;

                return (
                  <label
                    key={item}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-blue-600 bg-blue-50/70 text-slate-900 font-medium"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="code-mention"
                      value={item}
                      checked={selected}
                      onChange={() => {
                        setMention(item);
                        setLocalError(null);
                      }}
                      className="h-4 w-4 text-blue-700 border-slate-300 focus:ring-blue-600"
                    />

                    <span className="truncate">{item}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Sélection du niveau */}
          <fieldset className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <legend className="text-sm font-medium text-slate-700">
                Niveau concerné{" "}
                <span className="text-xs font-normal text-slate-500">
                  (1 choix unique)
                </span>
              </legend>

              <span className="text-xs font-mono text-slate-500">
                {NIVEAU_SHORT_CODES[niveau]}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_NIVEAUX.map((item) => {
                const selected = niveau === item;
                const pairHasActive = activePairMap.has(`${mention}::${item}`);

                return (
                  <label
                    key={item}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-blue-600 bg-blue-50/70 text-slate-900 font-medium"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="code-niveau"
                        value={item}
                        checked={selected}
                        onChange={() => {
                          setNiveau(item);
                          setLocalError(null);
                        }}
                        className="h-4 w-4 text-blue-700 border-slate-300 focus:ring-blue-600 shrink-0"
                      />

                      <span className="truncate">{item}</span>
                    </span>

                    {pairHasActive && (
                      <span className="text-[11px] font-normal text-amber-700 shrink-0">
                        Actif
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Prévisualisation et vérification d'unicité */}
          {existingActive ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />

              <div className="space-y-0.5">
                <div className="font-semibold">
                  Un code actif existe déjà pour {mention} — {niveau}
                </div>

                <p className="text-amber-800 leading-relaxed">
                  Code actuel :{" "}
                  <span className="font-mono font-medium">
                    {existingActive.maskedCode}
                  </span>
                  . Pour renouveler le secret de cette promotion, fermez cette
                  fenêtre et cliquez sur « Régénérer » ou « Révoquer » sur la
                  ligne correspondante.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-medium text-slate-900">
                  Code unique pour {mention} — {niveau}
                </div>

                <div className="text-slate-500 mt-0.5">
                  Valable uniquement pour les étudiants de cette mention et de
                  ce niveau.
                </div>
              </div>

              <div className="font-mono text-sm font-semibold text-slate-900 shrink-0">
                {previewFormat}
              </div>
            </div>
          )}

          {/* Paramètres du code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Durée de validité
              </label>

              <select
                value={ttlDays}
                onChange={(e) => setTtlDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value={30}>30 jours</option>
                <option value={90}>90 jours (Trimestre)</option>
                <option value={180}>180 jours (Semestre)</option>
                <option value={365}>365 jours (Année académique)</option>
                <option value={0}>Sans date d’expiration</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Politique d’utilisation
              </label>

              <select
                value={usageMode}
                onChange={(e) => setUsageMode(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="multi">
                  Accès collectif promotion (recommandé)
                </option>

                <option value="single">
                  Usage unique (expiré après 1ère connexion)
                </option>
              </select>
            </div>
          </div>

          {/* Note administrative */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Note administrative (optionnelle)
            </label>

            <input
              type="text"
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex. Communiqué par la responsable de mention en début de semestre"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Boutons d'action */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={generating}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={generating || Boolean(existingActive)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4 shrink-0" />

              <span>
                {generating ? "Génération…" : "Générer le code sécurisé"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default GenerateCodeModal;
