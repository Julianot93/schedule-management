import { FiX } from "react-icons/fi";

function AnnouncementPreviewModal({ annonce, onClose, formatDateFr }) {
  if (!annonce) return null;

  const title =
    annonce.title || annonce.titre || annonce.semaine || "Annonce";
  const category = annonce.category || annonce.categorie || "Annonce académique";
  const mentionsText = Array.isArray(annonce.mentions)
    ? annonce.mentions.join(", ")
    : annonce.mentionIds || "Toutes les mentions";
  const niveauxText = Array.isArray(annonce.niveaux)
    ? annonce.niveaux.join(", ")
    : annonce.niveauIds || "Tous les niveaux";

  return (
    <div className="fixed inset-0 z-50 bg-[#19256c]/45 flex items-center justify-center p-4">
      <div className="bg-white border border-[#e2e8f0] rounded-xl max-w-xl w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#19256c]">
              {category}
            </p>
            <h3 className="text-lg font-bold text-[#19256c] mt-0.5">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#19256c] hover:bg-[#f5f7fc]"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {annonce.summary && (
          <p className="text-sm font-medium text-[#19256c] bg-[#f5f7fc] p-3 rounded-lg border border-[#e2e8f0]">
            {annonce.summary}
          </p>
        )}

        <p className="text-sm text-slate-600 whitespace-pre-line">
          {annonce.content ||
            annonce.description ||
            "Aucun détail supplémentaire."}
        </p>

        <div className="text-xs text-slate-600 border-t border-[#e2e8f0] pt-3 space-y-1">
          <p>
            <strong className="text-[#19256c]">Mentions :</strong>{" "}
            {mentionsText}
          </p>
          <p>
            <strong className="text-[#19256c]">Niveaux :</strong>{" "}
            {niveauxText}
          </p>
          {(annonce.expiresAt || annonce.dateFin) && (
            <p>
              <strong className="text-[#19256c]">Expiration :</strong>{" "}
              {formatDateFr(annonce.expiresAt || annonce.dateFin)}
            </p>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#19256c] text-white text-xs font-semibold hover:bg-[#131d56]"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

export default AnnouncementPreviewModal;