import { useEffect, useMemo, useState } from "react";
import {
  FiPlus,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiRotateCcw,
  FiX,
  FiKey,
  FiCheck,
  FiClock,
  FiAlertTriangle,
  FiLayers,
  FiCopy,
  FiCalendar,
  FiUsers,
  FiFilter,
} from "react-icons/fi";
import { toast } from "sonner";
import api from "../../hooks/api";
import { useConfirm } from "../common/ConfirmDialog";
import CodeAccesEditorModal from "./CodeAccesEditorModal";
import CodeAccesRenewModal from "./CodeAccesRenewModal";
import CodeAccesDetailModal from "./CodeAccesDetailModal";

export default function CodeAccesManagement() {
  const confirm = useConfirm();
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Modales
  const [editorOpen, setEditorOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewCode, setRenewCode] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailCode, setDetailCode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState(null);

  // Filtres & recherche
  const [activeTab, setActiveTab] = useState("Tous");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchCodes();
  }, []);

  const fetchCodes = async () => {
    try {
      setError(null);
      const rep = await api.get("/admin/access-codes");
      setCodes(Array.isArray(rep.data) ? rep.data : []);
    } catch (err) {
      setError("Impossible de charger les codes d'accès.");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditorError(null);
    setEditorOpen(true);
  };

  const openRenewModal = (code) => {
    setRenewCode(code);
    setRenewOpen(true);
  };

  const openDetailModal = (code) => {
    setDetailCode(code);
    setDetailOpen(true);
  };

  const handleCopyId = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      toast.success("Identifiant copié dans le presse-papiers.");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Impossible de copier l'identifiant.");
    }
  };

  const handleEditorSubmit = async (payload) => {
    setSaving(true);
    setEditorError(null);

    try {
      const rep = await api.post("/admin/access-codes", {
        mentionId: parseInt(payload.mentionId, 10),
        niveauId: parseInt(payload.niveauId, 10),
        dateExpiration: payload.dateExpiration || null,
      });

      await fetchCodes();
      toast.success("Code d'accès généré.");
      return rep.data?.codeAffichage || rep.data?.code || null;
    } catch (err) {
      setEditorError(
        err.response?.data?.message ||
          "Échec de la génération du code d'accès."
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async (id, dateExpiration) => {
    setSaving(true);
    try {
      const rep = await api.post(`/admin/access-codes/${id}/renouveler`, {
        dateExpiration: dateExpiration || null,
      });
      await fetchCodes();
      toast.success("Code d'accès renouvelé.");
      return rep.data?.codeAffichage || rep.data?.code || null;
    } catch (err) {
      const msg =
        err.response?.data?.message || "Échec du renouvellement du code.";
      setEditorError(msg);
      throw msg;
    } finally {
      setSaving(false);
    }
  };

  const toggleActivate = async (code) => {
    try {
      setError(null);
      if (code.estActive) {
        await api.delete(`/admin/access-codes/${code.id}`);
        toast.success("Code d'accès désactivé.");
      } else {
        await api.post(`/admin/access-codes/${code.id}/reactiver`);
        toast.success("Code d'accès réactivé.");
      }
      await fetchCodes();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Échec de la mise à jour du statut."
      );
    }
  };

  const handleDelete = async (code) => {
    const ok = await confirm({
      title: "Supprimer définitivement ce code ?",
      message: `Le code ${code.mentionNom || ""} ${code.niveauIntitule || ""} sera supprimé. Les étudiants ne pourront plus s'y connecter.`,
      confirmText: "Supprimer",
      cancelText: "Annuler",
      variant: "danger",
    });
    if (!ok) return;
    try {
      setError(null);
      await api.delete(`/admin/access-codes/${code.id}/definitive`);
      toast.success("Code d'accès supprimé définitivement.");
      await fetchCodes();
    } catch (err) {
      toast.error(err.response?.data?.message || "Échec de la suppression.");
    }
  };

  const stats = useMemo(() => {
    const actifsList = codes.filter((c) => c.estActive);
    const inactifs = codes.filter((c) => !c.estActive).length;
    const expirant = codes.filter((c) => {
      if (!c.dateExpiration || !c.estActive) return false;
      const exp = new Date(c.dateExpiration);
      const now = new Date();
      const diff = exp - now;
      return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
    }).length;

    const firstActive = actifsList[0];
    const activePreview = firstActive
      ? `${firstActive.mentionNom || `Mention #${firstActive.mentionId}`} · ${
          firstActive.niveauIntitule || `Niveau #${firstActive.niveauId}`
        }`
      : null;

    return {
      actifs: actifsList.length,
      inactifs,
      expirant,
      total: codes.length,
      activePreview,
    };
  }, [codes]);

  const filteredCodes = useMemo(() => {
    return codes.filter((c) => {
      if (activeTab === "Actifs" && !c.estActive) return false;
      if (activeTab === "Inactifs" && c.estActive) return false;
      if (activeTab === "Expirant") {
        if (!c.dateExpiration || !c.estActive) return false;
        const diff = new Date(c.dateExpiration) - new Date();
        if (diff <= 0 || diff >= 7 * 24 * 60 * 60 * 1000) return false;
      }

      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const hay = [c.mentionNom, c.niveauIntitule, c.id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [codes, activeTab, searchQuery]);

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

  const renderStatusBadge = (estActive, dateExpiration) => {
    if (!estActive) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Inactif
        </span>
      );
    }
    if (dateExpiration) {
      const exp = new Date(dateExpiration);
      const now = new Date();
      if (exp < now) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Expiré
          </span>
        );
      }
      const diff = exp - now;
      if (diff < 7 * 24 * 60 * 60 * 1000) {
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Expire bientôt
          </span>
        );
      }
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Actif
      </span>
    );
  };

  // Skeleton de chargement moderne
  if (loading) {
    return (
      <div className="access-code-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-7 w-64 bg-slate-200 rounded-lg" />
              <div className="h-4 w-96 bg-slate-200/80 rounded-lg" />
            </div>
            <div className="h-10 w-40 bg-slate-200 rounded-xl" />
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

  const tabs = [
    { key: "Tous", label: "Tous", count: stats.total },
    { key: "Actifs", label: "Actifs", count: stats.actifs },
    { key: "Inactifs", label: "Inactifs", count: stats.inactifs },
    { key: "Expirant", label: "Expirant", count: stats.expirant },
  ];

  return (
    <div className="access-code-container min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* En-tête épuré façon SaaS */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Gestion des codes d&apos;accès
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-ift-primary border border-indigo-100">
                {stats.actifs} {stats.actifs > 1 ? "codes actifs" : "code actif"}
              </span>
            </div>
            <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
              Gérez les codes d&apos;accès par promotion (mention + niveau). Un
              code actif par promotion. Le code est affiché une seule fois à la
              création ou au renouvellement.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer shrink-0 self-start"
          >
            <FiPlus className="w-4 h-4" />
            <span>Générer un code</span>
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

        {/* 4 Cartes KPI distinctes et cliquables */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1 : Actifs */}
          <button
            type="button"
            onClick={() => setActiveTab("Actifs")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Actifs"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Codes actifs
              </span>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FiKey className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.actifs}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700">
                Utilisables par les étudiants
              </span>
            </div>
            {stats.activePreview && (
              <p className="text-xs text-slate-400 mt-2.5 truncate">
                Actif pour {stats.activePreview}
              </p>
            )}
          </button>

          {/* KPI 2 : Inactifs */}
          <button
            type="button"
            onClick={() => setActiveTab("Inactifs")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Inactifs"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Codes inactifs
              </span>
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center">
                <FiClock className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.inactifs}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600">
                Désactivés ou expirés
              </span>
            </div>
          </button>

          {/* KPI 3 : Expirant */}
          <button
            type="button"
            onClick={() => setActiveTab("Expirant")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Expirant"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Expirant (&lt; 7 j)
              </span>
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <FiAlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.expirant}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-700">
                Attention requise
              </span>
            </div>
          </button>

          {/* KPI 4 : Total */}
          <button
            type="button"
            onClick={() => setActiveTab("Tous")}
            className={`text-left bg-ift-white p-5 rounded-2xl border transition-all shadow-2xs cursor-pointer ${
              activeTab === "Tous"
                ? "border-ift-primary ring-2 ring-indigo-500/10"
                : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Total codes
              </span>
              <span className="w-8 h-8 rounded-lg bg-indigo-50 text-ift-primary flex items-center justify-center">
                <FiLayers className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.total}
            </p>
            <div className="mt-3">
              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-ift-primary">
                Créés depuis le début
              </span>
            </div>
          </button>
        </div>

        {/* Barre unifiée : Onglets avec compteurs + Recherche */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          <div className="inline-flex items-center bg-ift-white p-1 rounded-xl border border-slate-200/80 shadow-2xs w-fit overflow-x-auto max-w-full">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-ift-primary text-ift-white shadow-2xs"
                      : "text-slate-600 hover:text-ift-primary"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80">
            <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none">
              <FiSearch className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-slate-200 bg-ift-white py-2 ps-10 pe-9 text-sm text-slate-800 rounded-xl shadow-2xs transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-ift-primary"
              placeholder="Rechercher (mention, niveau, ID)..."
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

        {/* Liste des cartes de codes */}
        <div className="space-y-3">
          {codes.length === 0 ? (
            /* État vide initial : aucun code enregistré */
            <div className="bg-ift-white border border-slate-200/80 rounded-2xl shadow-2xs py-14 px-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <FiKey className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-800">
                Aucun code d&apos;accès enregistré
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                Générez un code unique pour une mention et un niveau afin de
                permettre aux étudiants concernés de s&apos;authentifier dans leur
                espace dédié.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ift-primary hover:opacity-95 px-4 py-2.5 text-sm font-semibold text-ift-white shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <FiPlus className="w-4 h-4" />
                Générer un premier code
              </button>
            </div>
          ) : filteredCodes.length === 0 ? (
            /* État vide après filtrage / recherche */
            <div className="bg-ift-white border border-slate-200/80 rounded-2xl shadow-2xs py-12 px-6 text-center">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <FiFilter className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-700">
                Aucun code d&apos;accès ne correspond à vos filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("Tous");
                  setSearchQuery("");
                }}
                className="mt-3 text-xs font-semibold text-ift-primary hover:underline cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            filteredCodes.map((c) => {
              const isActive = c.estActive;
              const mentionText = c.mentionNom || `Mention #${c.mentionId}`;
              const niveauText = c.niveauIntitule || `Niveau #${c.niveauId}`;
              const expiration = c.dateExpiration;
              const creation = c.dateCreation;
              const renouvellement = c.dateRenouvellement;
              const isCopied = copiedId === c.id;

              return (
                <div
                  key={c.id}
                  className="bg-ift-white border border-slate-200/80 rounded-2xl p-5 hover:border-indigo-200 transition-all shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    {/* Ligne 1 : Badge statut + Mention + Niveau */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {renderStatusBadge(c.estActive, c.dateExpiration)}
                      <span className="font-bold text-slate-800">
                        {mentionText}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-slate-500">
                        {niveauText}
                      </span>
                    </div>

                    {/* Ligne 2 : ID tronqué + Bouton Copier */}
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-mono text-lg font-bold text-slate-900 tracking-tight">
                        {c.id.slice(0, 8)}…{c.id.slice(-4)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopyId(c.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Copier l'ID complet"
                      >
                        {isCopied ? (
                          <>
                            <FiCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Copié</span>
                          </>
                        ) : (
                          <>
                            <FiCopy className="w-3.5 h-3.5" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Ligne 3 : Dates avec icône */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <FiCalendar className="w-3.5 h-3.5 text-slate-400" />
                        Créé le {formatDateFr(creation)}
                        {renouvellement &&
                          ` · Renouvelé le ${formatDateFr(renouvellement)}`}
                        {expiration && ` · Expire le ${formatDateFr(expiration)}`}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <FiUsers className="w-3.5 h-3.5 text-slate-400" />1
                        promotion associée ·{" "}
                        {isActive
                          ? "Utilisable par les étudiants"
                          : "Accès suspendu"}
                      </span>
                    </div>
                  </div>

                  {/* Actions à droite */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => toggleActivate(c)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-ift-white text-slate-700 text-xs font-semibold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                      >
                        <FiEyeOff className="w-3.5 h-3.5" />
                        Désactiver
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleActivate(c)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ift-primary text-ift-white text-xs font-semibold shadow-sm hover:opacity-95 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <FiCheck className="w-3.5 h-3.5" />
                        Réactiver
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openRenewModal(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-ift-white text-slate-700 text-xs font-semibold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <FiRotateCcw className="w-3.5 h-3.5" />
                      Renouveler
                    </button>

                    <button
                      type="button"
                      onClick={() => openDetailModal(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-ift-white text-slate-700 text-xs font-semibold shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <FiEye className="w-3.5 h-3.5" />
                      Détails
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      title="Supprimer définitivement"
                      className="p-2 rounded-lg border border-red-200 bg-ift-white text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modale création */}
      <CodeAccesEditorModal
        open={editorOpen}
        saving={saving}
        error={editorError}
        existingCodes={codes}
        onClose={() => {
          setEditorOpen(false);
          setEditorError(null);
        }}
        onSubmit={handleEditorSubmit}
      />

      {/* Modale renouvellement */}
      <CodeAccesRenewModal
        open={renewOpen}
        code={renewCode}
        saving={saving}
        onClose={() => {
          setRenewOpen(false);
          setRenewCode(null);
        }}
        onSubmit={handleRenew}
      />

      {/* Modale détail */}
      <CodeAccesDetailModal
        open={detailOpen}
        code={detailCode}
        onClose={() => {
          setDetailOpen(false);
          setDetailCode(null);
        }}
      />
    </div>
  );
}