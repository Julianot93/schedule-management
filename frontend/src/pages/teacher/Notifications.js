import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCircle,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Eye,
  Trash2,
  Mail,
  AlertTriangle,
  Megaphone,
  MessageSquare,
  Search,
  X,
  Shield,
  ArrowRight,
} from "lucide-react";
import teacherApi from "../../hooks/teacherApi";
import { useConfirm } from "../../components/common/ConfirmDialog";
import { formatDateTime, truncate } from "../../utils/dateUtils";

export default function Notifications() {
  const confirm = useConfirm();
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    read: "all",
    page: 1,
    limit: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, [filters]);

  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      setError("");
      const response = await teacherApi.notifications.getMyNotifications(filters);
      setNotifications(response.data || []);
      setTotalPages(response.totalPages || 1);
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du chargement des notifications");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSearch = (e) => {
    setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }));
  };

  const markAsRead = async (id) => {
    try {
      await teacherApi.notifications.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.idNotification === id ? { ...n, estLu: true } : n)));
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du marquage");
    }
  };

  const markAllAsRead = async () => {
    try {
      await teacherApi.notifications.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, estLu: true })));
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors du marquage");
    }
  };

  const deleteNotification = async (id) => {
    const ok = await confirm({
      title: "Supprimer la notification ?",
      message: "Cette notification sera définitivement supprimée.",
      confirmText: "Supprimer",
      cancelText: "Annuler",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await teacherApi.notifications.delete(id);
      setNotifications((prev) => prev.filter((n) => n.idNotification !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la suppression");
    }
  };

  const openDetail = (notification) => {
    setSelectedNotification(notification);
    setShowDetail(true);
    if (!notification.estLu) {
      markAsRead(notification.idNotification);
    }
  };

  const unreadCount = notifications.filter((n) => !n.estLu).length;

  const readFilters = [
    { value: "all", label: "Toutes" },
    { value: "unread", label: "Non lues" },
    { value: "read", label: "Lues" },
  ];

  const getNotificationColor = (type) => {
    switch (type) {
      case "annonce":
        return "bg-ift-background text-ift-primary";
      case "annulation":
        return "bg-amber-100 text-amber-600";
      case "message":
        return "bg-ift-background text-ift-primary";
      case "rappel":
        return "bg-emerald-100 text-emerald-600";
      case "systeme":
        return "bg-ift-background text-ift-muted";
      default:
        return "bg-ift-background text-ift-muted";
    }
  };

  const getNotificationBadgeColor = (type) => {
    switch (type) {
      case "annonce":
        return "bg-ift-background text-ift-primary";
      case "annulation":
        return "bg-amber-100 text-amber-700";
      case "message":
        return "bg-ift-background text-ift-primary";
      case "rappel":
        return "bg-emerald-100 text-emerald-700";
      case "systeme":
        return "bg-ift-background text-ift-text";
      default:
        return "bg-ift-background text-ift-text";
    }
  };

  const getNotificationTypeLabel = (type) => {
    switch (type) {
      case "annonce":
        return "Annonce";
      case "annulation":
        return "Annulation";
      case "message":
        return "Message";
      case "rappel":
        return "Rappel";
      case "systeme":
        return "Système";
      default:
        return type;
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "annonce":
        return <Megaphone className="w-5 h-5" />;
      case "annulation":
        return <AlertTriangle className="w-5 h-5" />;
      case "message":
        return <MessageSquare className="w-5 h-5" />;
      case "rappel":
        return <Bell className="w-5 h-5" />;
      case "systeme":
        return <Shield className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-ift-white p-6 rounded-2xl shadow-xs border-b-2 border-ift-primary">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ift-primary text-ift-white flex items-center justify-center shrink-0 shadow-xs">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ift-text">Notifications</h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-ift-background text-ift-primary border border-ift-border">
                  {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <p className="text-sm text-ift-muted mt-1">
              Suivez vos alertes et communications importantes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {unreadCount > 0 && (
            <button onClick={markAllAsRead} className="btn-secondary text-sm">
              <Check className="w-4 h-4 mr-1" />
              Tout marquer comme lu
            </button>
          )}
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ift-muted" />
            <input
              type="text"
              placeholder="Rechercher dans les notifications..."
              value={filters.search}
              onChange={handleSearch}
              className="input pl-10"
            />
          </div>
          <select
            value={filters.read}
            onChange={(e) => handleFilterChange("read", e.target.value)}
            className="input w-auto"
          >
            {readFilters.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="divide-y divide-ift-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-ift-border rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-ift-border rounded w-1/3" />
                    <div className="h-3 bg-ift-border rounded w-2/3" />
                    <div className="h-3 bg-ift-border rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-ift-muted">
            <AlertCircle className="w-12 h-12 text-ift-muted mx-auto mb-3" />
            <p>{error}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-16 h-16 text-ift-muted mx-auto mb-4" />
            <h3 className="text-lg font-medium text-ift-text mb-2">Aucune notification</h3>
            <p className="text-ift-muted">Vous n'avez aucune notification pour le moment.</p>
          </div>
        ) : (
          <div className="divide-y divide-ift-border">
            {notifications.map((notification) => (
              <button
                key={notification.idNotification}
                onClick={() => openDetail(notification)}
                className={`w-full p-4 text-left hover:bg-ift-background transition-colors flex flex-col md:flex-row md:items-start gap-4 ${
                  !notification.estLu ? "bg-ift-background" : ""
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getNotificationColor(notification.type)}`}>
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className={`font-semibold ${!notification.estLu ? "text-ift-text" : "text-ift-text"}`}>
                        {notification.titre}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-ift-muted">
                        <span className={`${getNotificationBadgeColor(notification.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                          {getNotificationTypeLabel(notification.type)}
                        </span>
                        <span>{formatDateTime(notification.dateCreation)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!notification.estLu && <span className="w-2 h-2 rounded-full bg-ift-primary" />}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notification.idNotification);
                        }}
                        className="p-1.5 rounded-lg text-ift-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-ift-muted mt-2 line-clamp-2">{truncate(notification.contenu, 200)}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-ift-border flex items-center justify-between">
            <p className="text-sm text-ift-muted">Page {filters.page} sur {totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                disabled={filters.page === 1}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                disabled={filters.page >= totalPages}
                className="btn-secondary"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showDetail && selectedNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto font-sans">
          <div className="bg-ift-white border border-ift-border rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-ift-border flex items-center justify-between">
              <h2 className="text-xl font-bold text-ift-text">Notification</h2>
              <button
                onClick={() => setShowDetail(false)}
                className="w-8 h-8 rounded-full bg-ift-background flex items-center justify-center text-ift-muted hover:bg-ift-border transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getNotificationColor(selectedNotification.type)}`}>
                  {getNotificationIcon(selectedNotification.type)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-ift-text">{selectedNotification.titre}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-ift-muted">
                    <span className={`${getNotificationBadgeColor(selectedNotification.type)} px-2 py-0.5 rounded-full text-xs font-medium`}>
                      {getNotificationTypeLabel(selectedNotification.type)}
                    </span>
                    <span>{formatDateTime(selectedNotification.dateCreation)}</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-ift-border">
                <p className="text-ift-text whitespace-pre-wrap">{selectedNotification.contenu}</p>
              </div>
              {selectedNotification.lienAction && (
                <div className="pt-4 border-t border-ift-border">
                  <a
                    href={selectedNotification.lienAction}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-ift-primary hover:underline font-medium"
                  >
                    <ArrowRight className="w-4 h-4" />
                    Voir l'action liée
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}