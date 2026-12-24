import { useEffect, useMemo, useState } from "react";
import { FiX, FiKey, FiAlertCircle, FiCopy, FiCheck, FiShield } from "react-icons/fi";
import api from "../../hooks/api";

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
  const [generatedCode, setGeneratedCode] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    setGeneratedCode(null);
    setCopied(false);
    setLoadingRefs(true);
    Promise.all([api.get("/mention"), api.get("/niveau")])
      .then(([mRes, nRes]) => {
        setMentions(Array.isArray(mRes.data) ? mRes.data : []);
        setNiveaux(Array.isArray(nRes.data) ? nRes.data : []);
      })
      .catch(() => {
        setMentions([]);
        setNiveaux([]);
        setLocalError(
          "Impossible de charger les mentions et niveaux. Vérifiez votre session.",
        );
      })
      .finally(() => setLoadingRefs(false));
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

  const handleSubmit = async (e) => {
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

    const newCode = await onSubmit(form);
    if (newCode) {
      setGeneratedCode(newCode);
    }
  };

  const handleCopy = async () => {
    if (!generatedCode) return;
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLocalError("Copie impossible : sélectionnez le code et copiez-le manuellement.");
    }
  };

  if (!open) return null;

  const selectedMentionObj = mentions.find(
    (m) => String(m.idMent ?? m.id) === String(form.mentionId),
  );
  const selectedNiveauObj = niveaux.find(
    (n) => String(n.idNiv ?? n.id) === String(form.niveauId),
  );

  const selectedMentionLabel =
    selectedMentionObj?.nomMention ||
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="code-editor-title"
    >
      <div className="w-full max-w-2xl bg-ift-white border border-slate-200/80 rounded-2xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2
              id="code-editor-title"
              className="text-xl font-bold text-slate-900"
            >
              Générer un nouveau code d&apos;accès
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sélectionnez une mention et un niveau : un seul code actif par
              promotion.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors shrink-0 cursor-pointer"
            aria-label="Fermer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {generatedCode ? (
          <div className="p-6 space-y-5 overflow-y-auto bg-emerald-50">
            <div className="flex items-center gap-3 mb-2">
              <FiShield className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">Code généré</h3>
            </div>
            <div className="flex gap-3">
              <input
                type="text"
                value={generatedCode}
                readOnly
                className="flex-1 px-4 py-3 bg-ift-white border border-slate-200 rounded-xl text-lg font-mono font-bold text-ift-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-3 rounded-xl bg-ift-primary text-ift-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all active:scale-[0.98] cursor-pointer inline-flex items-center gap-2"
              >
                {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
                {copied ? "Copié !" : "Copier le code"}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Ce code est affiché une seule fois. Communiquez-le aux étudiants
              de la promotion concernée avant de fermer cette fenêtre.
            </p>
            {localError && (
              <div role="alert" className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
                {localError}
              </div>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-ift-primary hover:opacity-95 text-ift-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {displayedError && (
            <div
              role="alert"
              className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl"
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
                  <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Mention concernée{" "}
                    <span className="text-xs font-normal normal-case tracking-normal text-slate-500">
                      (1 choix)
                    </span>
                  </legend>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {mentions.map((m) => {
                    const mId = String(m.idMent ?? m.id);
                    const mLabel = m.nomMention || m.nomMent || m.nom;
                    const selected = String(form.mentionId) === mId;

                    return (
                      <label
                        key={mId}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                          selected
                            ? "border-ift-primary bg-indigo-50 text-ift-primary font-semibold"
                            : "border-slate-200 bg-ift-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="mentionId"
                          value={mId}
                          checked={selected}
                          onChange={handleChange}
                          className="h-4 w-4 text-ift-primary border-slate-300 focus:ring-indigo-500/20 shrink-0"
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
                  <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Niveau concerné{" "}
                    <span className="text-xs font-normal normal-case tracking-normal text-slate-500">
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
                            ? "border-ift-primary bg-indigo-50 text-ift-primary font-semibold"
                            : "border-slate-200 bg-ift-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="radio"
                            name="niveauId"
                            value={nId}
                            checked={selected}
                            onChange={handleChange}
                            className="h-4 w-4 text-ift-primary border-slate-300 focus:ring-indigo-500/20 shrink-0"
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
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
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
                  <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">
                        Code pour {selectedMentionLabel} — {selectedNiveauLabel}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        Valable pour les étudiants de cette mention et de ce
                        niveau.
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-ift-primary bg-ift-white border border-slate-200 px-2.5 py-1 rounded-lg shrink-0">
                      {selectedMentionLabel} · {selectedNiveauLabel}
                    </div>
                  </div>
                ))}

              {/* Date d'expiration (conservée de votre formulaire) */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Date d&apos;expiration (optionnelle)
                </label>
                <input
                  type="date"
                  name="dateExpiration"
                  value={form.dateExpiration}
                  onChange={handleChange}
                  className="w-full border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary transition-all text-slate-800"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="inline-flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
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
        )}
      </div>
    </div>
  );
}

export default CodeAccesEditorModal;
