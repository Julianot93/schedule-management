import { FiX } from "react-icons/fi";

function formatMentions(annonce) {
  if (annonce.allMentions) return "Toutes les mentions";
  if (Array.isArray(annonce.mentions) && annonce.mentions.length > 0) {
    return annonce.mentions.join(", ");
  }
  if (typeof annonce.mentions === "string" && annonce.mentions.trim()) {
    return annonce.mentions;
  }
  if (Array.isArray(annonce.mentionIds) && annonce.mentionIds.length > 0) {
    return annonce.mentionIds.join(", ");
  }
  if (typeof annonce.mentionIds === "string" && annonce.mentionIds.trim()) {
    return annonce.mentionIds;
  }
  return "Toutes les mentions";
}

function formatNiveaux(annonce) {
  if (annonce.allNiveaux) return "Tous les niveaux";
  if (Array.isArray(annonce.niveaux) && annonce.niveaux.length > 0) {
    return annonce.niveaux.join(", ");
  }
  if (typeof annonce.niveaux === "string" && annonce.niveaux.trim()) {
    return annonce.niveaux;
  }
  if (Array.isArray(annonce.niveauIds) && annonce.niveauIds.length > 0) {
    return annonce.niveauIds.join(", ");
  }
  if (typeof annonce.niveauIds === "string" && annonce.niveauIds.trim()) {
    return annonce.niveauIds;
  }
  return "Tous les niveaux";
}

function AnnouncementPreviewModal({ annonce, onClose, formatDateFr }) {
  if (!annonce) return null;

  const title = annonce.title || annonce.titre || annonce.semaine || "Annonce";
  const category =
    annonce.category || annonce.categorie || "Annonce académique";
  const summary = annonce.summary || annonce.resume || "";
  const content =
    annonce.content || annonce.description || "Aucun détail supplémentaire.";
  const author =
    annonce.authorName || annonce.author || annonce.auteur || "Administration";

  const mentionsText = formatMentions(annonce);
  const niveauxText = formatNiveaux(annonce);

  const rawDate =
    annonce.publishedAt ||
    annonce.datePublication ||
    annonce.createdAt ||
    annonce.updatedAt;
  const formattedDate =
    rawDate && typeof formatDateFr === "function"
      ? formatDateFr(rawDate)
      : rawDate || "";

  const metaItems = [
    { label: category, bold: true },
    { label: mentionsText, bold: false },
    { label: niveauxText, bold: false },
    ...(formattedDate ? [{ label: formattedDate, bold: false }] : []),
  ];

  const hasHtmlTags = /<[a-z][\s\S]*>/i.test(content);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto font-sans"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200/90 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barre supérieure de contexte */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <p className="text-sm text-slate-500">
            Aperçu tel qu’affiché dans l’Espace Étudiant
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’aperçu"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {/* Contenu principal de l'annonce */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Métadonnées séparées par des points */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            {metaItems.map((item, index) => (
              <span
                key={`${item.label}-${index}`}
                className="inline-flex items-center gap-2"
              >
                {index > 0 && <span className="text-slate-300">·</span>}
                <span
                  className={item.bold ? "font-semibold text-slate-700" : ""}
                >
                  {item.label}
                </span>
              </span>
            ))}
          </div>

          {/* Titre */}
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight leading-snug">
            {title}
          </h2>

          {/* Chapeau / résumé */}
          {summary && (
            <p className="text-[15px] text-slate-600 leading-relaxed">
              {summary}
            </p>
          )}

          {/* Corps de l'annonce */}
          {hasHtmlTags ? (
            <div
              className="text-[15px] text-slate-700 leading-relaxed [&_p]:mb-2.5 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_li]:my-1"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            <div className="text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
              {content}
            </div>
          )}
        </div>

        {/* Pied de page */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 bg-white">
          <p className="text-xs text-slate-400">Publié par {author}</p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

export default AnnouncementPreviewModal;
