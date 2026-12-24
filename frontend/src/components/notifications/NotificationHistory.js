import { useState, useEffect, useMemo, useCallback } from "react";
import {
  FiTrash2,
  FiCheck,
  FiCalendar,
  FiFileText,
  FiBookOpen,
  FiSettings,
  FiInfo,
  FiMessageCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiLoader,
  FiInbox,
  FiX,
  FiRotateCcw,
} from "react-icons/fi";

import api from "../../hooks/api";
import { toast } from "sonner";
import { useConfirm } from "../common/ConfirmDialog";

// --------------------------------------------------
// FORMATAGE DATE
// --------------------------------------------------

const formatDate = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// --------------------------------------------------
// CONFIGURATION DES TYPES
// --------------------------------------------------

const typeConfig = {
  Annonce: {
    label: "Annonce",
    icon: FiFileText,
    color: "bg-amber-50 text-amber-800",
    iconBox: "bg-amber-50/70 text-amber-700 border-amber-100",
  },
  EmploiDuTemps: {
    label: "Planning",
    icon: FiCalendar,
    color: "bg-indigo-50 text-indigo-700",
    iconBox: "bg-indigo-50/70 text-indigo-700 border-indigo-100",
  },
  Examen: {
    label: "Examen",
    icon: FiBookOpen,
    color: "bg-violet-50 text-violet-700",
    iconBox: "bg-violet-50/70 text-violet-700 border-violet-100",
  },
  Administratif: {
    label: "Administration",
    icon: FiSettings,
    color: "bg-rose-50 text-rose-700",
    iconBox: "bg-rose-50/70 text-rose-700 border-rose-100",
  },
  Systeme: {
    label: "Système",
    icon: FiInfo,
    color: "bg-slate-100 text-slate-600",
    iconBox: "bg-slate-50 text-slate-600 border-slate-200/80",
  },
  Message: {
    label: "Message",
    icon: FiMessageCircle,
    color: "bg-blue-50 text-blue-700",
    iconBox: "bg-blue-50/70 text-blue-700 border-blue-100",
  },
};

const STATUS_TABS = [
  { value: "all", label: "Toutes" },
  { value: "nonlues", label: "Non lues" },
  { value: "lues", label: "Lues" },
];

// --------------------------------------------------
// COMPOSANT
// --------------------------------------------------

export default function NotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [page, setPage] = useState(1);

  const ITEMS_PER_PAGE = 5;
  const confirm = useConfirm();

  // ------------------------------------------------
  // CHARGEMENT
  // ------------------------------------------------

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/notifications", {
        params: filter === "all" ? undefined : { filter },
      });

      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Erreur chargement notifications:", err);

      toast.error("Erreur", {
        description: "Impossible de charger les notifications.",
      });
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [filter, typeFilter, search]);

  // ------------------------------------------------
  // FILTRAGE & COMPTEURS
  // ------------------------------------------------

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.estLu).length,
    [notifications],
  );

  const readCount = notifications.length - unreadCount;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return notifications.filter((n) => {
      if (filter === "nonlues" && n.estLu) return false;
      if (filter === "lues" && !n.estLu) return false;

      const matchesType = typeFilter === "all" || n.type === typeFilter;

      const matchesSearch =
        !query ||
        n.titre?.toLowerCase().includes(query) ||
        n.contenu?.toLowerCase().includes(query) ||
        typeConfig[n.type]?.label.toLowerCase().includes(query);

      return matchesType && matchesSearch;
    });
  }, [notifications, filter, typeFilter, search]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);

  const safePage = Math.min(page, Math.max(1, totalPages));

  const paginatedNotifications = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  const hasActiveRefinements = typeFilter !== "all" || search.trim() !== "";

  // ------------------------------------------------
  // MARQUER COMME LU
  // ------------------------------------------------

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((n) => (n.idNotification === id ? { ...n, estLu: true } : n)),
      );
    } catch (err) {
      toast.error("Erreur", {
        description: "Impossible de marquer comme lu.",
      });
    }
  };

  // ------------------------------------------------
  // TOUT MARQUER COMME LU
  // ------------------------------------------------

  const markAllRead = async () => {
    if (unreadCount === 0) return;

    try {
      await api.put("/notifications/read-all");

      setNotifications((prev) => prev.map((n) => ({ ...n, estLu: true })));

      toast.success("Toutes les notifications sont marquées comme lues.");
    } catch (err) {
      toast.error("Erreur", {
        description: "Impossible de tout marquer comme lu.",
      });
    }
  };

  // ------------------------------------------------
  // SUPPRESSION
  // ------------------------------------------------

  const remove = async (id) => {
    const confirmed = await confirm({
      title: "Supprimer cette notification ?",
      confirmText: "Supprimer",
      cancelText: "Annuler",
      variant: "danger",
    });

    if (!confirmed) return;

    try {
      await api.delete(`/notifications/${id}`);

      setNotifications((prev) => prev.filter((n) => n.idNotification !== id));

      toast.success("Notification supprimée.");
    } catch (err) {
      toast.error("Erreur", {
        description: "Impossible de supprimer.",
      });
    }
  };

  // ------------------------------------------------
  // VIDER L'HISTORIQUE
  // ------------------------------------------------

  const clearHistory = async () => {
    if (!notifications.length || clearing) return;

    const confirmed = await confirm({
      title: "Vider tout l'historique ?",
      message: "Cette action est irréversible.",
      confirmText: "Vider",
      cancelText: "Annuler",
      variant: "danger",
    });

    if (!confirmed) return;

    setClearing(true);

    try {
      for (const n of notifications) {
        await api.delete(`/notifications/${n.idNotification}`);
      }

      setNotifications([]);
      setPage(1);

      toast.success("Historique vidé.");
    } catch (err) {
      toast.error("Erreur", {
        description: "Impossible de vider l'historique.",
      });

      await load();
    } finally {
      setClearing(false);
    }
  };

  // ------------------------------------------------
  // OUVERTURE
  // ------------------------------------------------

  const openNotification = (n) => {
    if (!n.estLu) {
      markRead(n.idNotification);
    }

    if (n.lien) {
      window.location.href = n.lien;
    }
  };

  const resetFilters = () => {
    setFilter("all");
    setTypeFilter("all");
    setSearch("");
    setPage(1);
  };

  // ------------------------------------------------
  // RENDU
  // ------------------------------------------------

  return (
    <div className="min-h-screen p-5 sm:p-6 md:p-8 bg-slate-50/70 font-sans">
      <div className="max-w-7xl mx-auto space-y-5 pb-10">
        {/* EN-TÊTE */}
        <div className="bg-white border border-slate-200/80 rounded-2xl px-5 py-5 sm:px-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center flex-wrap gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#19256C]">
                  Notifications
                </h1>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    unreadCount > 0
                      ? "bg-blue-50 text-blue-700 border border-blue-100"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
                </span>
              </div>

              <p className="text-sm text-slate-500 mt-1">
                Consultez vos dernières notifications.
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0 || clearing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#19256C] hover:bg-slate-50 border border-transparent hover:border-slate-200 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <FiCheck className="w-4 h-4" />
                <span>Tout marquer lu</span>
              </button>

              <button
                type="button"
                onClick={clearHistory}
                disabled={notifications.length === 0 || clearing}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200/80 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <FiTrash2 className="w-4 h-4" />
                <span>
                  {clearing ? "Suppression..." : "Vider l'historique"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* FILTRES & RECHERCHE */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl w-fit shadow-2xs overflow-x-auto max-w-full">
            {STATUS_TABS.map((item) => {
              const count =
                item.value === "all"
                  ? notifications.length
                  : item.value === "nonlues"
                    ? unreadCount
                    : readCount;
              const isActive = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#19256C] text-white shadow-2xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-[#19256C]"
                  }`}
                >
                  {item.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filtrer par type de notification"
              className="px-3.5 py-2 text-xs sm:text-sm font-medium bg-white border border-slate-200/80 rounded-xl text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#19256C]/15 focus:border-[#19256C] cursor-pointer"
            >
              <option value="all">Tous les types</option>
              {Object.entries(typeConfig).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.label}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-64">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-9 py-2 text-sm bg-white border border-slate-200/80 rounded-xl text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#19256C]/15 focus:border-[#19256C]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  title="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <FiX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {hasActiveRefinements && (
              <button
                type="button"
                onClick={resetFilters}
                title="Réinitialiser les filtres"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/80 bg-white text-xs font-semibold text-slate-600 hover:text-[#19256C] hover:bg-slate-50 transition cursor-pointer"
              >
                <FiRotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>
        </div>

        {/* LISTE */}
        {loading ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl py-20 flex flex-col items-center gap-3 shadow-2xs">
            <FiLoader className="w-7 h-7 text-[#19256C] animate-spin" />

            <p className="text-sm text-slate-500">
              Chargement des notifications...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl py-16 px-6 text-center shadow-2xs">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto mb-4">
              <FiInbox className="w-7 h-7 text-slate-400" />
            </div>

            <h3 className="text-sm font-semibold text-slate-800">
              Aucune notification
            </h3>

            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              Aucune notification ne correspond à votre sélection.
            </p>

            {(filter !== "all" || hasActiveRefinements) && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#19256C] hover:underline cursor-pointer"
              >
                <FiRotateCcw className="w-3.5 h-3.5" />
                <span>Afficher toutes les notifications</span>
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
            <div className="divide-y divide-slate-100">
              {paginatedNotifications.map((n) => {
                const config = typeConfig[n.type] || typeConfig.Systeme;
                const Icon = config.icon;
                const isInteractive = Boolean(n.lien);

                return (
                  <div
                    key={n.idNotification}
                    onClick={() => isInteractive && openNotification(n)}
                    role={isInteractive ? "button" : undefined}
                    tabIndex={isInteractive ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (
                        isInteractive &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        openNotification(n);
                      }
                    }}
                    className={`group relative px-4 sm:px-5 py-4 transition-colors ${
                      isInteractive ? "cursor-pointer" : ""
                    } ${
                      !n.estLu
                        ? "bg-blue-50/35 hover:bg-blue-50/65"
                        : "hover:bg-slate-50/80"
                    }`}
                  >
                    {!n.estLu && (
                      <div
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-[3.5px] bg-[#19256C]"
                      />
                    )}

                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* ICÔNE */}
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                          !n.estLu
                            ? "bg-white text-[#19256C] border-indigo-100 shadow-2xs"
                            : config.iconBox
                        }`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>

                      {/* CONTENU */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2 mb-1.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${config.color}`}
                          >
                            {config.label}
                          </span>

                          {!n.estLu && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#19256C]">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                              Non lu
                            </span>
                          )}
                        </div>

                        <h2
                          className={`text-sm sm:text-base leading-snug ${
                            !n.estLu
                              ? "font-bold text-[#19256C]"
                              : "font-semibold text-slate-800"
                          }`}
                        >
                          {n.titre}
                        </h2>

                        <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                          {n.contenu}
                        </p>

                        <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-400">
                          <FiClock className="w-3.5 h-3.5 shrink-0" />
                          <span>{formatDate(n.dateCreation)}</span>
                        </div>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex items-center gap-1 shrink-0 self-center">
                        {!n.estLu && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              markRead(n.idNotification);
                            }}
                            title="Marquer comme lu"
                            aria-label="Marquer comme lu"
                            className="p-2 rounded-lg text-slate-400 hover:text-[#19256C] hover:bg-indigo-50/70 transition cursor-pointer"
                          >
                            <FiCheck className="w-4 h-4" />
                          </button>
                        )}

                        {n.lien && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openNotification(n);
                            }}
                            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#19256C] rounded-lg hover:bg-[#19256C]/5 transition cursor-pointer"
                          >
                            <span>
                              {n.type === "Message"
                                ? "Voir la discussion"
                                : "Consulter"}
                            </span>
                            <FiChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            remove(n.idNotification);
                          }}
                          title="Supprimer"
                          aria-label="Supprimer la notification"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50/40">
              <p className="text-xs text-slate-500">
                {filtered.length === 0
                  ? "Aucune notification"
                  : `${(safePage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                      safePage * ITEMS_PER_PAGE,
                      filtered.length,
                    )} sur ${filtered.length} notifications`}
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    aria-label="Page précédente"
                  >
                    <FiChevronLeft className="w-4 h-4" />
                  </button>

                  <span className="text-xs font-semibold text-slate-700 px-1">
                    Page {safePage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    aria-label="Page suivante"
                  >
                    <FiChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
