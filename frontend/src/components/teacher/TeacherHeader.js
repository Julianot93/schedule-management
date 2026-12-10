import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { Bell, Menu, ChevronDown, LogOut, Settings, Moon, Sun, ChevronRight, ChevronLeft, X } from "lucide-react";

export function TeacherHeader({ onMenuClick, isSidebarCollapsed, onToggleSidebarCollapse }) {
  const { user, logout } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const notificationsRef = useRef(null);
  const userMenuRef = useRef(null);

  const notifications = [
    { id: "1", title: "Nouveau message", message: "Vous avez un nouveau message de l'administration", time: "Il y a 10 min", unread: true },
    { id: "2", title: "Emploi du temps modifié", message: "Votre cours de Mathématiques a été déplacé", time: "Il y a 1h", unread: true },
    { id: "3", title: "Annonce publiée", message: "Nouvelle annonce : Examens de fin de semestre", time: "Hier", unread: false },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getInitials = (nom, prenom) => {
    return `${prenom?.charAt(0) || ""}${nom?.charAt(0) || ""}`.toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <button
            onClick={onToggleSidebarCollapse}
            className="hidden lg:flex p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label={isSidebarCollapsed ? "Étendre la barre latérale" : "Réduire la barre latérale"}
          >
            {isSidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label={isDark ? "Mode clair" : "Mode sombre"}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`
                relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors
                ${showNotifications && "bg-slate-100 text-slate-700"}
              `}
              aria-label="Notifications"
              aria-expanded={showNotifications}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-semibold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">Notifications</h3>
                  {unreadCount > 0 && (
                    <button className="text-xs text-primary-600 hover:text-primary-700">Tout marquer comme lu</button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-slate-500 text-sm">Aucune notification</p>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        className={`
                          w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0
                          ${notif.unread && "bg-blue-50"}
                        `}
                      >
                        <p className={`text-sm font-medium ${notif.unread ? "text-slate-900" : "text-slate-700"}`}>
                          {notif.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{notif.message}</p>
                        <p className="text-xs text-slate-400 mt-1">{notif.time}</p>
                      </button>
                    ))
                  )}
                </div>
                <div className="px-4 py-2 border-t border-slate-200">
                  <a href="/teacher/notifications" className="text-sm text-primary-600 hover:text-primary-700 font-medium block text-center">
                    Voir toutes les notifications
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className={`
                flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors
                ${showUserMenu && "bg-slate-100"}
              `}
              aria-label="Menu utilisateur"
              aria-expanded={showUserMenu}
            >
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
                {user ? getInitials(user.nom, user.prenom) : "EN"}
              </div>
              {!isSidebarCollapsed && user && (
                <span className="hidden sm:block text-sm font-medium text-slate-700">
                  {user.prenom} {user.nom}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showUserMenu && "rotate-180"}`} />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
                {user && (
                  <div className="px-4 py-3 border-b border-slate-200">
                    <p className="text-sm font-semibold text-slate-900">{user.prenom} {user.nom}</p>
                    <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                  </div>
                )}
                <a href="/teacher/settings" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <Settings className="w-4 h-4" />
                  Paramètres
                </a>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Déconnexion
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}