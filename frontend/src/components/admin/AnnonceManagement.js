import { useEffect, useMemo, useState } from "react";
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
} from "react-icons/fi";
import { BsPinAngle, BsPinAngleFill } from "react-icons/bs";
import api from "../../hooks/api";
import AnnouncementEditorModal from "./AnnouncementEditorModal";
import AnnouncementPreviewModal from "./AnnouncementPreviewModal";

const CATEGORIES = [
  "Scolarité",
  "Examens",
  "Événements",
  "Bourses",
  "Administration",
];

export default function AnnonceManagement() {
  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modale création / édition
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAnnonce, setEditingAnnonce] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState(null);

  // Filtres & recherche
  const [activeTab, setActiveTab] = useState("Toutes");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Toutes");

  // Modale d'aperçu
  const [previewAnnonce, setPreviewAnnonce] = useState(null);

  useEffect(() => {
    fetchAnnonces();
  }, []);

  const fetchAnnonces = async () => {
    try {
      setError(null);
      const rep = await api.get("/publication");
      setAnnonces(Array.isArray(rep.data) ? rep.data : []);
    } catch (err) {
      setError("Impossible de charger les annonces.");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingAnnonce(null);
    setEditorError(null);
    setEditorOpen(true);
  };

  const openEditModal = (annonce) => {
    setEditingAnnonce(annonce);
    setEditorError(null);
    setEditorOpen(true);
  };

  const handleEditorSubmit = async (payload) => {
    setSaving(true);
    setEditorError(null);

    const apiPayload = {
      title: payload.title,
      titre: payload.title,
      semaine: payload.title,
      summary: payload.summary,
      content: payload.content,
      description: payload.summary || payload.content,
      category: payload.category,
      categorie: payload.category,
      mentions: payload.mentions,
      mentionIds: payload.mentions.join(", "),
      niveaux: payload.niveaux,
      niveauIds: payload.niveaux.join(", "),
      priority: payload.priority,
      pinned: payload.pinned,
      epinglee: payload.pinned,
      expiresAt: payload.expiresAt,
      dateDebut: new Date().toISOString().slice(0, 10),
      dateFin: payload.expiresAt
        ? payload.expiresAt.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      status: payload.publishNow ? "Publié" : "Brouillon",
    };

    try {
      let savedId = editingAnnonce?.idPublication;

      if (editingAnnonce) {
        const res = await api.put(
          `/publication/${editingAnnonce.idPublication}`,
          apiPayload,
        );
        savedId = res.data?.idPublication || editingAnnonce.idPublication;
      } else {
        const res = await api.post("/publication", apiPayload);
        savedId = res.data?.idPublication;
      }

      if (payload.publishNow && savedId) {
        try {
          await api.put(`/publication/${savedId}/publish`);
        } catch {
          // Si le statut est déjà géré dans le POST/PUT principal
        }
      }

      setEditorOpen(false);
      setEditingAnnonce(null);
      await fetchAnnonces();
    } catch (err) {
      setEditorError(
        err.response?.data?.message ||
          "Échec de l'enregistrement de l'annonce.",
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (annonce) => {
    try {
      setError(null);
      if (annonce.status === "Publié") {
        await api.put(`/publication/${annonce.idPublication}/unpublish`);
      } else {
        await api.put(`/publication/${annonce.idPublication}/publish`);
      }
      await fetchAnnonces();
    } catch (err) {
      setError("Échec de la mise à jour du statut de publication.");
    }
  };

  const togglePin = async (annonce) => {
    const nextPinned = !Boolean(annonce.pinned ?? annonce.epinglee);
    setAnnonces((prev) =>
      prev.map((item) =>
        item.idPublication === annonce.idPublication
          ? { ...item, pinned: nextPinned, epinglee: nextPinned }
          : item,
      ),
    );
    try {
      await api.put(`/publication/${annonce.idPublication}`, {
        ...annonce,
        pinned: nextPinned,
        epinglee: nextPinned,
      });
    } catch {
      // Conserve l'état local si non supporté côté back-end
    }
  };

  const handleArchive = async (annonce) => {
    try {
      setError(null);
      await api.put(`/publication/${annonce.idPublication}/archive`);
      await fetchAnnonces();
    } catch {
      setAnnonces((prev) =>
        prev.map((item) =>
          item.idPublication === annonce.idPublication
            ? { ...item, status: "Archivé" }
            : item,
        ),
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer définitivement cette annonce ?")) return;
    try {
      setError(null);
      await api.delete(`/publication/${id}`);
      await fetchAnnonces();
    } catch (err) {
      setError("Échec de la suppression.");
    }
  };

  const stats = useMemo(() => {
    const publiees = annonces.filter((a) => a.status === "Publié").length;
    const brouillons = annonces.filter(
      (a) => !a.status || a.status === "Brouillon" || a.status === "Dépublié",
    ).length;
    const epinglees = annonces.filter((a) =>
      Boolean(a.pinned ?? a.epinglee),
    ).length;
    const lectures = annonces.reduce(
      (acc, a) => acc + (Number(a.lectures ?? a.viewsCount ?? 0) || 0),
      0,
    );
    return { publiees, brouillons, epinglees, lectures };
  }, [annonces]);

  const categories = useMemo(() => {
    const set = new Set(CATEGORIES);
    annonces.forEach((a) => {
      const cat = a.category || a.categorie;
      if (cat) set.add(cat);
    });
    return ["Toutes", ...Array.from(set)];
  }, [annonces]);

  const filteredAnnonces = useMemo(() => {
    return annonces.filter((a) => {
      const status = a.status || "Brouillon";
      if (activeTab === "Publiées" && status !== "Publié") return false;
      if (
        activeTab === "Brouillons" &&
        status !== "Brouillon" &&
        status !== "Dépublié"
      ) {
        return false;
      }
      if (activeTab === "Archivées" && status !== "Archivé") return false;

      const cat = a.category || a.categorie || "Scolarité";
      if (selectedCategory !== "Toutes" && cat !== selectedCategory) {
        return false;
      }

      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const hay = [
          a.title,
          a.titre,
          a.semaine,
          a.summary,
          a.content,
          a.description,
          cat,
          a.mentionIds,
          a.niveauIds,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [annonces, activeTab, selectedCategory, searchQuery]);

  const formatDateFr = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const renderStatusBadge = (status) => {
    if (status === "Publié") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          Publiée
        </span>
      );
    }
    if (status === "Archivé") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          Archivée
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        Brouillon
      </span>
    );
  };

  const renderPriorityBadge = (priorite) => {
    if (!priorite || priorite === "normal") return null;
    const lower = String(priorite).toLowerCase();
    if (lower.includes("urgent")) {
      return (
        <span className="text-xs font-semibold text-rose-600">
          Priorité urgente
        </span>
      );
    }
    if (lower.includes("import")) {
      return (
        <span className="text-xs font-semibold text-amber-700">
          Priorité importante
        </span>
      );
    }
    return (
      <span className="text-xs font-medium text-[#19256c]">{priorite}</span>
    );
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 text-center text-slate-500">
        Chargement des annonces...
      </div>
    );
  }

  return (
    // <div className="max-w-6xl mx-auto p-6 space-y-6 bg-[#f5f7fc] min-h-screen">
    <div className="teacher-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      {/* En-tête principal */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#19256c]">
            Gestion et publication des annonces
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Rédigez, planifiez et publiez les communications académiques. Toute
            annonce publiée apparaît immédiatement dans l'espace dédié des
            étudiants ciblés.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#19256c] text-white text-sm font-semibold hover:bg-[#131d56] transition-colors shrink-0 shadow-xs"
        >
          <FiPlus className="w-4 h-4" />
          Ajouter une annonce
        </button>
      </div>

      {/* Erreur globale */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-600 hover:text-red-800"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bandeau des 4 statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#e2e8f0] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0] shadow-xs">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Annonces publiées
          </p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.publiees}
          </p>
          <p className="text-xs font-medium text-emerald-700 mt-2">
            Visibles côté étudiants
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Brouillons en préparation
          </p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.brouillons}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            En attente de publication
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Annonces épinglées
          </p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.epinglees}
          </p>
          <p className="text-xs text-slate-400 mt-2">Affichées en priorité</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Lectures confirmées
          </p>
          <p className="text-2xl font-bold text-[#19256c] mt-2">
            {stats.lectures}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Consultations étudiantes
          </p>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="inline-flex items-center bg-white p-1 rounded-lg border border-[#e2e8f0] w-fit">
          {["Toutes", "Publiées", "Brouillons", "Archivées"].map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#19256c] text-white"
                    : "text-slate-600 hover:text-[#19256c]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une annonce..."
              className="pl-9 pr-3 py-2 text-xs bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-slate-400 w-full sm:w-60 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "Toutes" ? "Toutes les catégories" : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Liste des cartes d'annonces */}
      <div className="space-y-3">
        {filteredAnnonces.length === 0 ? (
          <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center text-sm text-slate-400">
            Aucune annonce ne correspond à vos filtres.
          </div>
        ) : (
          filteredAnnonces.map((a) => {
            const isPublie = a.status === "Publié";
            const isPinned = Boolean(a.pinned ?? a.epinglee);
            const title =
              a.title || a.titre || a.semaine || "Annonce sans titre";
            const description =
              a.summary ||
              a.description ||
              a.content ||
              `Période du ${formatDateFr(a.dateDebut)} au ${formatDateFr(
                a.dateFin,
              )}`;
            const mentionsText = Array.isArray(a.mentions)
              ? a.mentions.join(", ")
              : a.mentionIds || "Toutes les mentions";
            const niveauxText = Array.isArray(a.niveaux)
              ? a.niveaux.join(", ")
              : a.niveauIds || "Tous les niveaux";
            const expiration = a.expiresAt || a.dateFin;
            const lecturesCount = Number(a.lectures ?? a.viewsCount ?? 0) || 0;

            return (
              <div
                key={a.idPublication}
                className="bg-white border border-[#e2e8f0] rounded-xl p-5 hover:border-[#19256c]/40 transition-colors shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    {renderStatusBadge(a.status)}
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-[#19256c]">
                      {a.category || a.categorie || "Scolarité"}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{mentionsText}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{niveauxText}</span>
                    {renderPriorityBadge(a.priority || a.priorite)}
                    {isPinned && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#19256c]">
                          <BsPinAngleFill className="w-3 h-3" />
                          Épinglée
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-[#19256c] leading-snug">
                    {title}
                  </h3>

                  <p className="text-sm text-slate-600 line-clamp-2">
                    {description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 pt-1">
                    <span>Par {a.auteur || "Administration"}</span>
                    <span>·</span>
                    <span>
                      {isPublie
                        ? `Publiée le ${formatDateFr(
                            a.published_at || a.created_at,
                          )}`
                        : `Modifiée le ${formatDateFr(
                            a.updated_at || a.created_at,
                          )}`}
                    </span>
                    {expiration && (
                      <>
                        <span>·</span>
                        <span>Expire le {formatDateFr(expiration)}</span>
                      </>
                    )}
                    <span>·</span>
                    <span>{lecturesCount} lecture(s)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                  {isPublie ? (
                    <button
                      type="button"
                      onClick={() => togglePublish(a)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-xs font-semibold hover:bg-[#f5f7fc] transition-colors"
                    >
                      <FiEyeOff className="w-3.5 h-3.5" />
                      Dépublier
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => togglePublish(a)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#19256c] text-white text-xs font-semibold hover:bg-[#131d56] transition-colors"
                    >
                      <FiSend className="w-3.5 h-3.5" />
                      Publier
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPreviewAnnonce(a)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] text-xs font-semibold hover:bg-[#f5f7fc] transition-colors"
                  >
                    <FiEye className="w-3.5 h-3.5" />
                    Aperçu
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePin(a)}
                    title={isPinned ? "Désépingler" : "Épingler"}
                    className={`p-2 rounded-lg border transition-colors ${
                      isPinned
                        ? "border-[#19256c]/30 bg-[#19256c]/10 text-[#19256c]"
                        : "border-[#e2e8f0] bg-white text-slate-600 hover:bg-[#f5f7fc] hover:text-[#19256c]"
                    }`}
                  >
                    {isPinned ? (
                      <BsPinAngleFill className="w-3.5 h-3.5" />
                    ) : (
                      <BsPinAngle className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(a)}
                    title="Modifier"
                    className="p-2 rounded-lg border border-[#e2e8f0] bg-white text-slate-600 hover:bg-[#f5f7fc] hover:text-[#19256c] transition-colors"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleArchive(a)}
                    title="Archiver"
                    className="p-2 rounded-lg border border-[#e2e8f0] bg-white text-slate-600 hover:bg-[#f5f7fc] hover:text-[#19256c] transition-colors"
                  >
                    <FiArchive className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(a.idPublication)}
                    title="Supprimer"
                    className="p-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modale d'édition / création */}
      <AnnouncementEditorModal
        open={editorOpen}
        editing={editingAnnonce}
        saving={saving}
        error={editorError}
        onClose={() => {
          setEditorOpen(false);
          setEditingAnnonce(null);
        }}
        onSubmit={handleEditorSubmit}
      />

      {/* Modale d'aperçu */}
      <AnnouncementPreviewModal
        annonce={previewAnnonce}
        onClose={() => setPreviewAnnonce(null)}
        formatDateFr={formatDateFr}
      />
    </div>
  );
}
