import { useEffect, useState } from "react";
import {
  FiPlus,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiSend,
  FiEdit2,
  FiArchive,
  FiX,
  FiSave,
  FiCheck,
} from "react-icons/fi";
import { BsPinAngle, BsPinAngleFill } from "react-icons/bs";

const ALL_MENTIONS = [
  "Informatique",
  "Mathématiques",
  "Physique",
  "Économie & Gestion",
  "Droit",
  "Lettres & Langues",
];

const ALL_NIVEAUX = [
  "Licence 1",
  "Licence 2",
  "Licence 3",
  "Master 1",
  "Master 2",
];

const CATEGORIES = [
  "Scolarité",
  "Examens",
  "Événements",
  "Bourses",
  "Administration",
];

const PRIORITIES = [
  { value: "normal", label: "Standard" },
  { value: "important", label: "Importante" },
  { value: "urgent", label: "Urgente" },
];

function MultiCheckboxGroup({
  label,
  hint,
  options,
  selected,
  onChange,
  columns = 3,
}) {
  const toggleOption = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  const allSelected =
    options.length > 0 && options.every((opt) => selected.includes(opt));

  const toggleAll = () => {
    onChange(allSelected ? [] : [...options]);
  };

  const gridColsClass =
    columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 4
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-sm font-medium text-[#19256c]">
            {label}
          </span>
          {hint && <span className="block text-xs text-slate-500">{hint}</span>}
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-semibold text-[#19256c] hover:underline"
        >
          {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
        </button>
      </div>

      <div
        className={`grid ${gridColsClass} gap-2 p-3 rounded-lg border border-[#e2e8f0] bg-[#f5f7fc]/60`}
      >
        {options.map((option) => {
          const checked = selected.includes(option);
          return (
            <label
              key={option}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                checked
                  ? "bg-[#19256c] text-white border-[#19256c]"
                  : "bg-white text-[#19256c] border-[#e2e8f0] hover:bg-[#f5f7fc]"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleOption(option)}
                className="sr-only"
              />
              <span
                className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                  checked
                    ? "bg-white border-white text-[#19256c]"
                    : "border-slate-300 bg-white"
                }`}
              >
                {checked && <FiCheck className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span className="truncate">{option}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function AnnouncementEditorModal({
  open,
  editing,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Scolarité");
  const [mentions, setMentions] = useState([...ALL_MENTIONS]);
  const [niveaux, setNiveaux] = useState([...ALL_NIVEAUX]);
  const [priority, setPriority] = useState("normal");
  const [pinned, setPinned] = useState(false);
  const [expiresDate, setExpiresDate] = useState("");
  const [pdfPath, setPdfPath] = useState("");
  const [edtIds, setEdtIds] = useState("");
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);

    if (editing) {
      const parsedMentions = Array.isArray(editing.mentions)
        ? editing.mentions
        : typeof editing.mentionIds === "string" && editing.mentionIds.trim()
          ? editing.mentionIds
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [...ALL_MENTIONS];

      const parsedNiveaux = Array.isArray(editing.niveaux)
        ? editing.niveaux
        : typeof editing.niveauIds === "string" && editing.niveauIds.trim()
          ? editing.niveauIds
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [...ALL_NIVEAUX];

      setTitle(editing.title || editing.titre || editing.semaine || "");
      setSummary(editing.summary || "");
      setContent(editing.content || editing.description || "");
      setCategory(editing.category || editing.categorie || "Scolarité");
      setMentions(
        parsedMentions.length > 0 ? parsedMentions : [...ALL_MENTIONS],
      );
      setNiveaux(parsedNiveaux.length > 0 ? parsedNiveaux : [...ALL_NIVEAUX]);
      setPriority(editing.priority || "normal");
      setPinned(Boolean(editing.pinned ?? editing.epinglee));
      setPdfPath(editing.pdfPath || "");
      setEdtIds(editing.edtIds || "");

      const rawExp = editing.expiresAt || editing.dateFin || "";
      setExpiresDate(rawExp ? String(rawExp).slice(0, 10) : "");
    } else {
      setTitle("");
      setSummary("");
      setContent("");
      setCategory("Scolarité");
      setMentions([...ALL_MENTIONS]);
      setNiveaux([...ALL_NIVEAUX]);
      setPriority("normal");
      setPinned(false);
      setExpiresDate("");
      setPdfPath("");
      setEdtIds("");
    }
  }, [open, editing]);

  if (!open) return null;

  const validateAndSubmit = (publishNow) => {
    setLocalError(null);

    if (mentions.length === 0) {
      setLocalError("Veuillez sélectionner au moins une mention concernée.");
      return;
    }
    if (niveaux.length === 0) {
      setLocalError("Veuillez sélectionner au moins un niveau concerné.");
      return;
    }

    void onSubmit({
      title: title.trim(),
      summary: summary.trim(),
      content: content.trim(),
      category,
      mentions,
      niveaux,
      priority,
      pinned,
      expiresAt: expiresDate
        ? new Date(`${expiresDate}T23:59:59`).toISOString()
        : null,
      pdfPath: pdfPath.trim() || null,
      edtIds: edtIds.trim() || null,
      publishNow,
    });
  };

  const displayedError = localError || error;
  const isAlreadyPublished =
    editing?.status === "Publié" || editing?.status === "published";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19256c]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ann-editor-title"
    >
      <div className="w-full max-w-3xl bg-white border border-[#e2e8f0] rounded-xl overflow-hidden max-h-[92vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f5f7fc]/60">
          <div>
            <h2
              id="ann-editor-title"
              className="text-lg font-bold text-[#19256c]"
            >
              {editing ? "Modifier l'annonce" : "Nouvelle annonce académique"}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Ciblez précisément les mentions et niveaux concernés avant
              publication vers l'espace étudiant.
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            validateAndSubmit(true);
          }}
          className="p-6 space-y-5 overflow-y-auto"
        >
          {displayedError && (
            <div
              role="alert"
              className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {displayedError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#19256c] mb-1.5">
              Titre de l'annonce
            </label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Ouverture des inscriptions aux rattrapages de février"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                Niveau de priorité
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <MultiCheckboxGroup
            label="Mentions concernées"
            hint="Cochez une ou plusieurs mentions destinataires de cette annonce."
            options={ALL_MENTIONS}
            selected={mentions}
            onChange={setMentions}
            columns={3}
          />

          <MultiCheckboxGroup
            label="Niveaux concernés"
            hint="Cochez un ou plusieurs niveaux d'études."
            options={ALL_NIVEAUX}
            selected={niveaux}
            onChange={setNiveaux}
            columns={3}
          />

          <div>
            <label className="block text-sm font-medium text-[#19256c] mb-1.5">
              Résumé d'accroche
            </label>
            <input
              type="text"
              required
              minLength={8}
              maxLength={280}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Synthèse en une ou deux phrases visible dans la liste étudiante"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#19256c] mb-1.5">
              Contenu complet
            </label>
            <textarea
              required
              minLength={10}
              maxLength={8000}
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Détails, consignes, horaires, lieux et contacts utiles pour les étudiants…"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                Chemin PDF (optionnel)
              </label>
              <input
                type="text"
                value={pdfPath}
                onChange={(e) => setPdfPath(e.target.value)}
                placeholder="/uploads/annonce.pdf"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                IDs EDT liés (csv, optionnel)
              </label>
              <input
                type="text"
                value={edtIds}
                onChange={(e) => setEdtIds(e.target.value)}
                placeholder="Ex. 101,102,103"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end pt-1">
            <div>
              <label className="block text-sm font-medium text-[#19256c] mb-1.5">
                Date d'expiration (optionnelle)
              </label>
              <input
                type="date"
                value={expiresDate}
                onChange={(e) => setExpiresDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
            </div>

            <label className="flex items-center gap-2.5 py-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="w-4 h-4 rounded border-[#e2e8f0] text-[#19256c] focus:ring-[#19256c]"
              />
              <span className="text-sm text-[#19256c] font-medium">
                Épingler en tête de l'espace étudiant
              </span>
            </label>
          </div>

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
              type="button"
              disabled={saving}
              onClick={() => validateAndSubmit(false)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#19256c] bg-[#f5f7fc] hover:bg-[#e2e8f0]/70 border border-[#e2e8f0] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FiSave className="w-4 h-4 shrink-0" />
              <span>Enregistrer en brouillon</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#19256c] hover:bg-[#131d56] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FiSend className="w-4 h-4 shrink-0" />
              <span>
                {saving
                  ? "Publication..."
                  : isAlreadyPublished
                    ? "Mettre à jour la publication"
                    : "Publier aux étudiants"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AnnouncementEditorModal;