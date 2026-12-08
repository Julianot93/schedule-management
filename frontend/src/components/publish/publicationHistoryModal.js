import React, { useCallback, useEffect, useState } from "react";
import {
  X,
  History,
  Trash2,
  RefreshCw,
  CalendarDays,
  Layers,
  FileText,
  Clock,
} from "lucide-react";
import { format } from "date-fns";
import Swal from "sweetalert2";
import api from "../../hooks/api";

const STATUS_STYLES = {
  Publié: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Brouillon: "bg-amber-50 text-amber-700 border-amber-200",
  Dépublié: "bg-slate-100 text-slate-600 border-slate-200",
};

const toDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDay = (value) => {
  const date = toDate(value);
  return date ? format(date, "dd/MM/yyyy") : "—";
};

const formatDateTime = (value) => {
  const date = toDate(value);
  return date ? format(date, "dd/MM/yyyy HH:mm") : "—";
};

const splitIds = (value) =>
  (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const PublicationHistoryModal = ({ isOpen, onClose }) => {
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const loadHistory = useCallback(() => {
    setLoading(true);
    api
      .get("/publication")
      .then((res) => setPublications(res.data || []))
      .catch((err) => {
        console.error("Erreur de chargement de l'historique :", err);
        Swal.fire({
          title: "Erreur",
          text: "Impossible de charger l'historique des publications.",
          icon: "error",
          confirmButtonText: "OK",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isOpen) loadHistory();
  }, [isOpen, loadHistory]);

  if (!isOpen) return null;

  const handleDelete = async (pub) => {
    const confirmation = await Swal.fire({
      title: "Supprimer la publication",
      text: `Voulez-vous supprimer la publication du ${formatDay(
        pub.dateDebut,
      )} au ${formatDay(pub.dateFin)} ? Cette action est irréversible.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    });

    if (!confirmation.isConfirmed) return;

    setDeletingId(pub.idPublication);
    try {
      await api.delete(`/publication/${pub.idPublication}`);
      setPublications((prev) =>
        prev.filter((item) => item.idPublication !== pub.idPublication),
      );
      Swal.fire({
        title: "Supprimée",
        text: "La publication a été supprimée de l'historique.",
        icon: "success",
        confirmButtonText: "OK",
      });
    } catch (err) {
      console.error("Erreur de suppression de la publication :", err);
      Swal.fire({
        title: "Erreur",
        text: "Impossible de supprimer cette publication.",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#19256c]/45 backdrop-blur-sm flex items-center justify-center p-3 md:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publication-history-title"
    >
      <div className="bg-white w-full max-w-4xl h-[88vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#e2e8f0]">
        {/* En-tête */}
        <div className="px-6 py-4 border-b border-[#e2e8f0] bg-white flex items-start justify-between gap-4">
          <div>
            <h2
              id="publication-history-title"
              className="text-lg font-bold text-[#19256c] flex items-center gap-2"
            >
              <History size={20} className="text-[#19256c]" />
              Historique des publications
            </h2>
            <p className="text-sm text-[#64748b] mt-1">
              Suivez les emplois du temps publiés et supprimez-les si
              nécessaire.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadHistory}
              disabled={loading}
              className="p-2 rounded-lg text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc] transition-colors disabled:opacity-50"
              aria-label="Actualiser"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#64748b] hover:bg-[#f5f7fc] hover:text-[#19256c] transition-colors"
              aria-label="Fermer"
            >
              <X size={21} />
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#f5f7fc]/40">
          {loading && publications.length === 0 ? (
            <div className="h-full min-h-64 flex items-center justify-center text-[#64748b]">
              <RefreshCw size={22} className="animate-spin mr-2" />
              Chargement de l'historique...
            </div>
          ) : publications.length === 0 ? (
            <div className="h-full min-h-64 flex flex-col items-center justify-center text-center">
              <History size={38} className="text-[#64748b]/40 mb-3" />
              <h3 className="font-semibold text-[#19256c]">
                Aucune publication
              </h3>
              <p className="text-sm text-[#64748b] mt-1">
                Les emplois du temps publiés apparaîtront ici.
              </p>
            </div>
          ) : (
            publications.map((pub) => {
              const mentions = splitIds(pub.mentionIds);
              const niveaux = splitIds(pub.niveauIds);
              const edtCount = splitIds(pub.edtIds).length;
              const statusStyle =
                STATUS_STYLES[pub.status] ||
                "bg-slate-100 text-slate-600 border-slate-200";

              return (
                <div
                  key={pub.idPublication}
                  className="bg-white border border-[#e2e8f0] rounded-xl p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#19256c]">
                          <CalendarDays size={15} className="text-[#64748b]" />
                          Du {formatDay(pub.dateDebut)} au{" "}
                          {formatDay(pub.dateFin)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusStyle}`}
                        >
                          {pub.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748b]">
                        <span className="inline-flex items-center gap-1">
                          <FileText size={13} />
                          {edtCount} séance{edtCount > 1 ? "s" : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} />
                          Créée le {formatDateTime(pub.created_at)}
                        </span>
                        {pub.published_at && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} />
                            Publiée le {formatDateTime(pub.published_at)}
                          </span>
                        )}
                      </div>

                      {(mentions.length > 0 || niveaux.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {mentions.map((mention) => (
                            <span
                              key={`m-${mention}`}
                              className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f5f7fc] border border-[#e2e8f0] text-[#19256c]"
                            >
                              {mention}
                            </span>
                          ))}
                          {niveaux.map((niveau) => (
                            <span
                              key={`n-${niveau}`}
                              className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#19256c] text-[#dea400]"
                            >
                              {niveau}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(pub)}
                      disabled={deletingId === pub.idPublication}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                      {deletingId === pub.idPublication ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pied de page */}
        <div className="px-6 py-4 border-t border-[#e2e8f0] bg-white flex items-center justify-between gap-3">
          <div className="text-xs text-[#64748b] inline-flex items-center gap-1.5">
            <Layers size={14} />
            {publications.length} publication
            {publications.length > 1 ? "s" : ""} au total
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-sm font-medium hover:bg-[#f5f7fc] transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default PublicationHistoryModal;