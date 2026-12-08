import { useState, useEffect } from "react";
import { FiFilter, FiBell, FiTrash2, FiCheckCircle } from "react-icons/fi";
import api from "../../hooks/api";
import Swal from "sweetalert2";
import { BellRing } from "lucide-react";

const swalTheme = {
  backdrop: "rgba(25, 37, 108, 0.35)",
  confirmButtonColor: "#19256c",
};

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const typeConfig = {
  Annonce: {
    label: "Annonce",
    color: "bg-blue-50 text-blue-700 border-blue-200",
  },
  EmploiDuTemps: {
    label: "Planning",
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  Examen: {
    label: "Examen",
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  Administratif: {
    label: "Admin",
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  Systeme: {
    label: "Système",
    color: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

export default function NotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all"); // all, lues, nonlues
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/notifications", {
        params: filter === "all" ? undefined : { filter },
      });
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Erreur chargement notifications:", err);
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de charger les notifications.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const filtered = notifications.filter((n) => {
    if (filter === "lues") return n.estLu;
    if (filter === "nonlues") return !n.estLu;
    return true;
  });

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.idNotification === id ? { ...n, estLu: true } : n)),
      );
    } catch (err) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de marquer comme lu.",
      });
    }
  };

  const markAllRead = async () => {
    try {
      await api.put("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, estLu: true })));
    } catch (err) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de tout marquer lu.",
      });
    }
  };

  const remove = async (id) => {
    const confirmed = await Swal.fire({
      ...swalTheme,
      icon: "warning",
      title: "Supprimer cette notification ?",
      showCancelButton: true,
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
    });
    if (!confirmed.isConfirmed) return;
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.idNotification !== id));
    } catch (err) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de supprimer.",
      });
    }
  };

  const clearHistory = async () => {
    const confirmed = await Swal.fire({
      ...swalTheme,
      icon: "warning",
      title: "Vider tout l'historique ?",
      text: "Cette action est irréversible.",
      showCancelButton: true,
      confirmButtonText: "Vider",
      cancelButtonText: "Annuler",
    });
    if (!confirmed.isConfirmed) return;
    try {
      for (const n of notifications)
        await api.delete(`/notifications/${n.idNotification}`);
      setNotifications([]);
    } catch (err) {
      Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Erreur",
        text: "Impossible de vider l'historique.",
      });
    }
  };

  const unreadCount = notifications.filter((n) => !n.estLu).length;

  const statusBadge = (estLu) =>
    estLu ? (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200">
        <FiCheckCircle className="w-3 h-3 mr-1" /> Lu
      </span>
    ) : (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
        <BellRing className="w-3 h-3 mr-1" /> Non lu
      </span>
    );

  const typeBadge = (type) => {
    const c = typeConfig[type] || typeConfig.Systeme;
    return (
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${c.color}`}
      >
        {c.label}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Notifications
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
          >
            <option value="all">Toutes</option>
            <option value="lues">Lues</option>
            <option value="nonlues">Non lues</option>
          </select>
          <button
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="px-4 py-2 text-sm font-medium text-ift-primary hover:bg-slate-50 rounded-xl transition-colors"
          >
            Tout marquer lu
          </button>
          <button
            onClick={clearHistory}
            className="px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50/60 rounded-xl transition-colors"
          >
            <FiTrash2 className="w-4 h-4 mr-1" /> Vider l'historique
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/80">
          <FiBell className="w-10 h-10 animate-spin text-slate-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/80 text-slate-400 italic text-sm">
          <FiBell className="w-12 h-12 mx-auto mb-4 text-slate-300 opacity-50" />
          <p>Aucune notification pour ce filtre.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {filtered.map((n) => (
              <div
                key={n.idNotification}
                onClick={() => {
                  if (!n.estLu) markRead(n.idNotification);
                  if (n.lien) window.location.href = n.lien;
                }}
                className={`px-5 py-4 hover:bg-slate-50/40 transition-colors cursor-pointer ${
                  !n.estLu ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        !n.estLu
                          ? "bg-blue-50 text-blue-600"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <FiBell className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {typeBadge(n.type)}
                        {statusBadge(n.estLu)}
                      </div>
                      <p className="font-semibold text-slate-900 truncate sm:truncate">
                        {n.titre}
                      </p>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                        {n.contenu}
                      </p>
                      <span className="text-xs text-slate-400">
                        {formatDate(n.dateCreation)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {n.lien && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = n.lien;
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-ift-primary bg-ift-primary/10 hover:bg-ift-primary/20 rounded-lg transition-colors"
                      >
                        Ouvrir
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(n.idNotification);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                      aria-label="Supprimer"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
