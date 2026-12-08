import { useState, useEffect } from "react";
import { FiBell, FiBellRing, FiX, FiLink, FiChevronRight } from "react-icons/fi";
import { useNotifications } from "../../hooks/useNotifications";
import { usePushSubscription } from "../../hooks/usePushSubscription";
import { Link } from "react-router-dom";

const formatRelative = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return "À l'instant";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  return d.toLocaleDateString("fr-FR");
};

const typeConfig = {
  Annonce: { label: "Annonce", color: "bg-blue-50 text-blue-700 border-blue-200" },
  EmploiDuTemps: { label: "Planning", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  Examen: { label: "Examen", color: "bg-amber-50 text-amber-700 border-amber-200" },
  Administratif: { label: "Admin", color: "bg-rose-50 text-rose-700 border-rose-200" },
  Systeme: { label: "Système", color: "bg-slate-50 text-slate-700 border-slate-200" }
};

const NotificationItem = ({ notification, onMarkRead, onDelete, onNavigate }) => {
  const typeConf = typeConfig[notification.type] || typeConfig.Systeme;
  const handleClick = (e) => {
    e.stopPropagation();
    if (!notification.estLu) onMarkRead(notification.idNotification);
    if (notification.lien) onNavigate(notification.lien);
  };

  return (
    <div
      onClick={handleClick}
      className={`px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50/50 last:border-0 ${
        !notification.estLu ? "bg-blue-50/20" : ""
      } cursor-pointer`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${typeConf.color}`}>
              {typeConf.label}
            </span>
            {!notification.estLu && (
              <span className="inline-flex h-2 w-2 rounded-full bg-blue-600" />
            )}
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate leading-snug">
            {notification.titre}
          </p>
          <p className="text-xs text-slate-500 mt-1 line-clamp-2">{notification.contenu}</p>
          <span className="text-[10px] text-slate-400 mt-1 block">{formatRelative(notification.dateCreation)}</span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(notification.idNotification);
          }}
          className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
          aria-label="Supprimer"
        >
          <FiX className="w-4 h-4" />
        </button>
      </div>
      {notification.lien && (
        <div className="mt-2 pt-2 border-t border-slate-50/50">
          <Link
            to={notification.lien}
            onClick={(e) => e.stopPropagation()}
            className="text-xs text-ift-primary hover:underline flex items-center gap-1"
          >
            <FiLink className="w-3 h-3" /> Voir le contenu
          </Link>
        </div>
      )}
    </div>
  );
};

const NotificationBell = () => {
  const [showDropdown, setShowDropdown] = useState(false);
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, deleteNotification } =
    useNotifications();
  const { subscribe, isSupported, loading: subLoading } = usePushSubscription();

  const handleNavigate = (lien) => {
    setShowDropdown(false);
    window.location.href = lien.startsWith("/") ? lien : `/${lien}`;
  };

  const recent = notifications.slice(0, 5);

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="p-2.5 rounded-xl text-ift-primary hover:bg-ift-background transition-colors relative focus:outline-none cursor-pointer"
        aria-label="Notifications"
        aria-expanded={showDropdown}
      >
        <FiBell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-ift-secondary rounded-full ring-2 ring-ift-background">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl z-40 overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Notifications</span>
            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="text-[10px] text-ift-primary font-semibold hover:underline"
            >
              Tout marquer lu
            </button>
          </div>

          <div className="px-2 py-1">
            {loading ? (
              <div className="h-8 flex items-center justify-center text-slate-400 text-xs">Chargement...</div>
            ) : recent.length === 0 ? (
              <div className="px-4 py-4 text-center text-slate-400 text-xs italic">
                Aucune notification
              </div>
            ) : (
              recent.map((n) => (
                <NotificationItem
                  key={n.idNotification}
                  notification={n}
                  onMarkRead={markAsRead}
                  onDelete={deleteNotification}
                  onNavigate={handleNavigate}
                />
              ))
            )}
          </div>

          <div className="px-4 py-2 border-t border-slate-100">
            <button
              onClick={() => {
                setShowDropdown(false);
                window.location.href = "/notifications";
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-ift-primary hover:bg-slate-50 rounded-xl transition-colors"
            >
              <FiChevronRight className="w-4 h-4" /> Voir tout l'historique
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
