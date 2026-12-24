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
  FiBell,
  FiFileText,
  FiCheckCircle,
  FiUsers,
  FiCalendar,
} from "react-icons/fi";
import { BsPinAngle, BsPinAngleFill } from "react-icons/bs";
import { toast } from "sonner";
import api from "../../hooks/api";
import { useConfirm } from "../common/ConfirmDialog";
import AnnouncementEditorModal from "./AnnouncementEditorModal";
import AnnouncementPreviewModal from "./AnnouncementPreviewModal";

const getId = (a) => a?.idAnnonce || a?.idPublication;

const CATEGORIES = [
  "Scolarité",
  "Examens",
  "Événements",
  "Bourses",
  "Administration",
];

const TABS = ["Toutes", "Publiées", "Brouillons", "Archivées"];

export default function AnnonceManagement() {
  const confirm = useConfirm();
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
      const rep = await api.get("/annonce");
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
      titre: payload.title,
      resume: payload.summary,
      contenu: payload.content,
      categorie: payload.category,
      priorite: payload.priority,
      epinglee: payload.pinned,
      mentionIds: payload.mentions.join(", "),
      niveauIds: payload.niveaux.join(", "),
      dateExpiration: payload.expiresAt,
      pdfPath: payload.pdfPath,
      edtIds: payload.edtIds,
    };

    try {
      let savedId = getId(editingAnnonce);

      if (editingAnnonce) {
        await api.put(`/annonce/${savedId}`, apiPayload);
      } else {
        const res = await api.post("/annonce", apiPayload);
        savedId = res.data?.idAnnonce || res.data?.idPublication;
      }

      if (payload.publishNow && savedId) {
        await api.put(`/annonce/${savedId}/publish`);
      }

      setEditorOpen(false);
      setEditingAnnonce(null);
      await fetchAnnonces();
      toast.success(
        payload.publishNow
          ? "Annonce publiée."
          : "Annonce enregistrée en brouillon.",
      );
    } catch (err) {
      setEditorError(
        err.response?.data?.message ||
          "Échec de l'enregistrement de l'annonce.",
      );
      toast.error("Échec de l'enregistrement de l'annonce.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (annonce) => {
    try {
      setError(null);
      if (annonce.status === "Publié") {
        await api.put(`/annonce/${getId(annonce)}/unpublish`);
        toast.success("Annonce dépubliée.");
      } else {
        await api.put(`/annonce/${getId(annonce)}/publish`);
        toast.success("Annonce publiée.");
      }
      await fetchAnnonces();
    } catch (err) {
      toast.error("Échec de la mise à jour du statut de publication.");
    }
  };

  const togglePin = async (annonce) => {
    const id = getId(annonce);
    const nextPinned = !Boolean(annonce.pinned ?? annonce.epinglee);
    setAnnonces((prev) =>
      prev.map((item) =>
        getId(item) === id
          ? { ...item, pinned: nextPinned, epinglee: nextPinned }
          : item,
      ),
    );
    try {
      await api.put(`/annonce/${id}`, { epinglee: nextPinned });
      toast.success(nextPinned ? "Annonce épinglée." : "Annonce désépinglée.");
    } catch {
      setAnnonces((prev) =>
        prev.map((item) =>
          getId(item) === id
            ? { ...item, pinned: !nextPinned, epinglee: !nextPinned }
            : item,
        ),
      );
      toast.error("Échec de la mise à jour de l'épinglage.");
    }
  };

  const handleArchive = async (annonce) => {
    try {
      setError(null);
      await api.put(`/annonce/${getId(annonce)}/archive`);
      toast.success("Annonce archivée.");
      await fetchAnnonces();
    } catch {
      toast.error("Échec de l'archivage de l'annonce.");
    }
  };

  const handleDelete = async (annonce) => {
    const ok = await confirm({
      title: "Supprimer l'annonce ?",
      message: `« ${annonce.title || annonce.titre || "Cette annonce"} » sera définitivement supprimée.`,
      confirmText: "Supprimer",
      cancelText: "Annuler",
      variant: "danger",
    });
    if (!ok) return;
    try {
      setError(null);
      await api.delete(`/annonce/${getId(annonce)}`);
      toast.success("Annonce supprimée.");
      await fetchAnnonces();
    } catch (err) {
      toast.error("Échec de la suppression.");
    }
  };

  const stats = useMemo(() => {
    const publiees = annonces.filter((a) => a.status === "Publié").length;
    const brouillons = annonces.filter(
      (a) => !a.status || a.status === "Brouillon" || a.status === "Dépublié",
    ).length;
    const archivees = annonces.filter((a) => a.status === "Archivé").length;
    const epinglees = annonces.filter((a) =>
      Boolean(a.pinned ?? a.epinglee),
    ).length;
    const lectures = annonces.reduce(
      (acc, a) => acc + (Number(a.lectures ?? a.viewsCount ?? 0) || 0),
      0,
    );
    return {
      publiees,
      brouillons,
      archivees,
      epinglees,
      lectures,
      total: annonces.length,
    };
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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Publiée
        </span>
      );
    }
    if (status === "Archivé") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Archivée
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Brouillon
      </span>
    );
  };

  const renderPriorityBadge = (priorite) => {
    if (!priorite || priorite === "normal") return null;
    const lower = String(priorite).toLowerCase();
    if (lower.includes("urgent")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
          Priorité urgente
        </span>
      );
    }
    if (lower.includes("import")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
          Priorité importante
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-ift-primary">
        {priorite}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="announcement-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-7 w-72 bg-slate-200 rounded-lg" />
              <div className="h-4 w-96 bg-slate-200/80 rounded-lg" />
            </div>
            <div className="h-10 w-44 bg-slate-200 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-32 bg-ift-white rounded-2xl border border-slate-200/80"
              />
            ))}
          </div>
          <div className="h-28 bg-ift-white rounded-2xl border border-slate-200/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="announcement-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* En-tête éditorial */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Gestion et publication des annonces
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                {stats.total} {stats.total > 1 ? "annonces" : "annonce"}
              </span>
            </div>
            <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
              Rédigez, planifiez et publiez les communications académiques.
              Toute annonce publiée apparaît immédiatement dans l&apos;espace
              dédié des étudiants ciblés.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer shrink-0 self-start"
          >
            <FiPlus className="w-4 h-4" />
            <span>Ajouter une annonce</span>
          </button>
        </div>

        {/* Erreur globale */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800 cursor-pointer"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4 Cartes KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("Publiées")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Publiées"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Annonces publiées
              </span>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FiBell className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.publiees}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700">
                Visibles côté étudiants
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("Brouillons")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Brouillons"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Brouillons en préparation
              </span>
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center">
                <FiFileText className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.brouillons}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600">
                En attente de publication
              </span>
            </div>
          </button>

          <div className="bg-ift-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Annonces épinglées
              </span>
              <span className="w-8 h-8 rounded-lg bg-indigo-50 text-ift-primary flex items-center justify-center">
                <BsPinAngleFill className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.epinglees}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-ift-primary">
                Affichées en priorité
              </span>
            </div>
          </div>

          <div className="bg-ift-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Lectures confirmées
              </span>
              <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <FiCheckCircle className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.lectures}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-50 text-sky-700">
                Consultations étudiantes
              </span>
            </div>
          </div>
        </div>

        {/* Barre de filtres : Onglets + Catégorie + Recherche */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center bg-ift-white p-1 rounded-xl border border-slate-200/80 shadow-2xs max-w-full overflow-x-auto">
              {TABS.map((tab) => {
                const count =
                  tab === "Toutes"
                    ? stats.total
                    : tab === "Publiées"
                      ? stats.publiees
                      : tab === "Brouillons"
                        ? stats.brouillons
                        : stats.archivees;
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-ift-primary text-ift-white shadow-2xs"
                        : "text-slate-600 hover:text-ift-primary"
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filtrer par catégorie"
              className="border border-slate-200 bg-ift-white py-2 px-3.5 text-xs font-semibold text-slate-700 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "Toutes" ? "Toutes les catégories" : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full lg:w-80">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none">
              <FiSearch className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-slate-200 bg-ift-white py-2 ps-10 pe-9 text-sm text-slate-800 rounded-xl shadow-2xs transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary"
              placeholder="Rechercher une annonce..."
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Effacer la recherche"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Liste des cartes d'annonces */}
        <div className="space-y-3">
          {filteredAnnonces.length === 0 ? (
            <div className="bg-ift-white border border-slate-200/80 rounded-2xl shadow-2xs py-14 px-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <FiBell className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-800">
                Aucune annonce ne correspond à vos filtres
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                Modifiez vos critères de recherche ou créez une nouvelle annonce
                pour informer les étudiants concernés.
              </p>
              {annonces.length === 0 ? (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  <FiPlus className="w-4 h-4" />
                  Ajouter une annonce
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("Toutes");
                    setSelectedCategory("Toutes");
                    setSearchQuery("");
                  }}
                  className="mt-4 text-xs font-semibold text-ift-primary hover:underline cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              )}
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
              const lecturesCount =
                Number(a.lectures ?? a.viewsCount ?? 0) || 0;

              return (
                <article
                  key={getId(a)}
                  className="bg-ift-white border border-slate-200/80 rounded-2xl p-5 hover:border-indigo-200 transition-all shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    {/* Ligne 1 : Statut + Catégorie + Ciblage + Priorité + Épinglée */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {renderStatusBadge(a.status)}
                      <span className="font-bold text-ift-primary">
                        {a.category || a.categorie || "Scolarité"}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-600 truncate max-w-md">
                        <FiUsers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {mentionsText}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">{niveauxText}</span>
                      {renderPriorityBadge(a.priority || a.priorite)}
                      {isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-ift-primary">
                          <BsPinAngleFill className="w-3 h-3" />
                          Épinglée
                        </span>
                      )}
                    </div>

                    {/* Ligne 2 : Titre + Résumé */}
                    <div className="space-y-1">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {title}
                      </h2>
                      <p className="text-sm text-slate-600 line-clamp-2">
                        {description}
                      </p>
                    </div>

                    {/* Ligne 3 : Auteur + Dates + Lectures */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
                      <span>Par {a.auteur || "Administration"}</span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1">
                        <FiCalendar className="w-3.5 h-3.5 text-slate-400" />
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
                          <span className="text-slate-300">·</span>
                          <span>Expire le {formatDateFr(expiration)}</span>
                        </>
                      )}
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-slate-600">
                        {lecturesCount} lecture(s)
                      </span>
                    </div>
                  </div>

                  {/* Actions à droite */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start xl:self-center">
                    {isPublie ? (
                      <button
                        type="button"
                        onClick={() => togglePublish(a)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-ift-white text-slate-700 text-xs font-semibold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                      >
                        <FiEyeOff className="w-3.5 h-3.5" />
                        Dépublier
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => togglePublish(a)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ift-primary text-ift-white text-xs font-semibold shadow-sm hover:opacity-95 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <FiSend className="w-3.5 h-3.5" />
                        Publier
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewAnnonce(a)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-ift-white text-slate-700 text-xs font-semibold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <FiEye className="w-3.5 h-3.5" />
                      Aperçu
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePin(a)}
                      title={isPinned ? "Désépingler" : "Épingler"}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        isPinned
                          ? "border-indigo-200 bg-indigo-50 text-ift-primary"
                          : "border-slate-200 bg-ift-white text-slate-600 hover:bg-slate-50"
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
                      className="p-2 rounded-lg border border-slate-200 bg-ift-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleArchive(a)}
                      title="Archiver"
                      className="p-2 rounded-lg border border-slate-200 bg-ift-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <FiArchive className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
                      title="Supprimer"
                      className="p-2 rounded-lg border border-red-200 bg-ift-white text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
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
