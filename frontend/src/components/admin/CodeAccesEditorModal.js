import { useEffect, useMemo, useState } from "react";
import { FiX, FiKey, FiAlertCircle } from "react-icons/fi";

function CodeAccesEditorModal({
  open,
  saving,
  error,
  existingCodes = [],
  onClose,
  onSubmit,
}) {
  const [mentions, setMentions] = useState([]);
  const [niveaux, setNiveaux] = useState([]);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [form, setForm] = useState({
    mentionId: "",
    niveauId: "",
    dateExpiration: "",
  });
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    setLoadingRefs(true);
    Promise.all([
      fetch("/api/mention")
        .then((r) => r.json())
        .then((d) => setMentions(d ?? []))
        .catch(() => setMentions([])),
      fetch("/api/niveau")
        .then((r) => r.json())
        .then((d) => setNiveaux(d ?? []))
        .catch(() => setNiveaux([])),
    ]).finally(() => setLoadingRefs(false));
  }, [open]);

  // Sélectionne automatiquement le premier couple (mention, niveau) sans code actif
  useEffect(() => {
    if (!open || loadingRefs || mentions.length === 0 || niveaux.length === 0)
      return;

    const activeSet = new Set(
      (existingCodes ?? [])
        .filter((c) => c.estActive)
        .map((c) => `${String(c.mentionId)}::${String(c.niveauId)}`),
    );

    setForm((prev) => {
      if (prev.mentionId && prev.niveauId) return prev;
      for (const m of mentions) {
        const mId = String(m.idMent ?? m.id);
        for (const n of niveaux) {
          const nId = String(n.idNiv ?? n.id);
          if (!activeSet.has(`${mId}::${nId}`)) {
            return {
              ...prev,
              mentionId: prev.mentionId || mId,
              niveauId: prev.niveauId || nId,
            };
          }
        }
      }
      return prev;
    });
  }, [open, loadingRefs, mentions, niveaux, existingCodes]);

  const activePairMap = useMemo(() => {
    const map = new Map();
    for (const c of existingCodes ?? []) {
      if (c.estActive) {
        map.set(`${String(c.mentionId)}::${String(c.niveauId)}`, c);
      }
    }
    return map;
  }, [existingCodes]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setLocalError(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError(null);

    if (!form.mentionId) {
      setLocalError("Veuillez sélectionner une mention.");
      return;
    }
    if (!form.niveauId) {
      setLocalError("Veuillez sélectionner un niveau.");
      return;
    }
    if (existingActive) {
      setLocalError(
        `Un code actif existe déjà pour ${selectedMentionLabel} — ${selectedNiveauLabel}.`,
      );
      return;
    }

    onSubmit(form);
  };

  if (!open) return null;

  const selectedMentionObj = mentions.find(
    (m) => String(m.idMent ?? m.id) === String(form.mentionId),
  );
  const selectedNiveauObj = niveaux.find(
    (n) => String(n.idNiv ?? n.id) === String(form.niveauId),
  );

  const selectedMentionLabel =
    selectedMentionObj?.nomMent ||
    selectedMentionObj?.nom ||
    "Mention sélectionnée";
  const selectedNiveauLabel =
    selectedNiveauObj?.intitule ||
    selectedNiveauObj?.nom ||
    "Niveau sélectionné";

  const existingActive =
    form.mentionId && form.niveauId
      ? (activePairMap.get(
          `${String(form.mentionId)}::${String(form.niveauId)}`,
        ) ?? null)
      : null;

  const displayedError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19256c]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-editor-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#e2e8f0] rounded-xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f5f7fc]/60">
          <div>
            <h2
              id="code-editor-title"
              className="text-lg font-bold text-[#19256c]"
            >
              Générer un nouveau code d&apos;accès
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Sélectionnez une mention et un niveau : un seul code actif par
              promotion.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-[#19256c] rounded-lg hover:bg-white transition-colors"
            aria-label="Fermer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {displayedError && (
            <div
              role="alert"
              className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {displayedError}
            </div>
          )}

          {loadingRefs ? (
            <div className="text-center text-slate-500 py-6 text-sm">
              Chargement des mentions et niveaux…
            </div>
          ) : (
            <>
              {/* Sélection de la Mention */}
              <fieldset className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <legend className="text-sm font-semibold text-[#19256c]">
                    Mention concernée{" "}
                    <span className="text-xs font-normal text-slate-500">
                      (1 choix)
                    </span>
                  </legend>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {mentions.map((m) => {
                    const mId = String(m.idMent ?? m.id);
                    const mLabel = m.nomMent || m.nom;
                    const selected = String(form.mentionId) === mId;

                    return (
                      <label
                        key={mId}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                          selected
                            ? "border-[#19256c] bg-[#f5f7fc] text-[#19256c] font-semibold"
                            : "border-[#e2e8f0] bg-white text-slate-700 hover:bg-[#f5f7fc]/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="mentionId"
                          value={mId}
                          checked={selected}
                          onChange={handleChange}
                          className="h-4 w-4 text-[#19256c] border-[#e2e8f0] focus:ring-[#19256c]/20 shrink-0"
                        />
                        <span className="truncate">{mLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Sélection du Niveau */}
              <fieldset className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <legend className="text-sm font-semibold text-[#19256c]">
                    Niveau concerné{" "}
                    <span className="text-xs font-normal text-slate-500">
                      (1 choix)
                    </span>
                  </legend>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {niveaux.map((n) => {
                    const nId = String(n.idNiv ?? n.id);
                    const nLabel = n.intitule || n.nom;
                    const selected = String(form.niveauId) === nId;
                    const pairHasActive =
                      Boolean(form.mentionId) &&
                      activePairMap.has(`${String(form.mentionId)}::${nId}`);

                    return (
                      <label
                        key={nId}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                          selected
                            ? "border-[#19256c] bg-[#f5f7fc] text-[#19256c] font-semibold"
                            : "border-[#e2e8f0] bg-white text-slate-700 hover:bg-[#f5f7fc]/50"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="radio"
                            name="niveauId"
                            value={nId}
                            checked={selected}
                            onChange={handleChange}
                            className="h-4 w-4 text-[#19256c] border-[#e2e8f0] focus:ring-[#19256c]/20 shrink-0"
                          />
                          <span className="truncate">{nLabel}</span>
                        </span>
                        {pairHasActive && (
                          <span className="text-[11px] font-medium text-amber-700 shrink-0">
                            Actif
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Aperçu ou alerte si code actif existant */}
              {form.mentionId &&
                form.niveauId &&
                (existingActive ? (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
                    <FiAlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        Un code actif existe déjà pour {selectedMentionLabel} —{" "}
                        {selectedNiveauLabel}
                      </div>
                      <p className="text-amber-800 leading-relaxed">
                        Pour renouveler le code de cette promotion, fermez cette
                        fenêtre et utilisez l&apos;action « Renouveler » ou «
                        Désactiver » sur la ligne correspondante.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-[#f5f7fc] border border-[#e2e8f0] rounded-lg text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#19256c]">
                        Code pour {selectedMentionLabel} — {selectedNiveauLabel}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        Valable pour les étudiants de cette mention et de ce
                        niveau.
                      </div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-[#19256c] bg-white border border-[#e2e8f0] px-2.5 py-1 rounded-md shrink-0">
                      {selectedMentionLabel} · {selectedNiveauLabel}
                    </div>
                  </div>
                ))}

              {/* Date d'expiration (conservée de votre formulaire) */}
              <div>
                <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                  Date d&apos;expiration (optionnelle)
                </label>
                <input
                  type="date"
                  name="dateExpiration"
                  value={form.dateExpiration}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#e2e8f0]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-[#19256c] bg-white border border-[#e2e8f0] hover:bg-[#f5f7fc] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !form.mentionId ||
                    !form.niveauId ||
                    Boolean(existingActive)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#19256c] hover:bg-[#131d56] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {saving ? (
                    <>
                      <FiKey className="w-4 h-4 animate-spin" />
                      Génération…
                    </>
                  ) : (
                    <>
                      <FiKey className="w-4 h-4" />
                      Générer le code
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export default CodeAccesEditorModal;
