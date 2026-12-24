import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  Bell,
  Menu,
  ChevronDown,
  LogOut,
  Settings,
  MessageSquare,
} from "lucide-react";

export function TeacherHeader({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notificationsRef = useRef(null);
  const userMenuRef = useRef(null);

  // Notifications temporaires : à remplacer par les données de l'API
  const [notifications, setNotifications] = useState([
    {
      id: "1",
      title: "Nouveau message",
      message: "Vous avez un nouveau message de l'administration",
      time: "Il y a 10 min",
      unread: true,
    },
    {
      id: "2",
      title: "Emploi du temps modifié",
      message: "Votre cours de Mathématiques a été déplacé",
      time: "Il y a 1h",
      unread: true,
    },
    {
      id: "3",
      title: "Annonce publiée",
      message: "Nouvelle annonce : Examens de fin de semestre",
      time: "Hier",
      unread: false,
    },
  ]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Fermeture des menus lors d'un clic extérieur
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }

      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Initiales de l'utilisateur
  const getInitials = () => {
    return (
      `${user?.prenom?.charAt(0) || ""}${
        user?.nom?.charAt(0) || ""
      }`.toUpperCase() || "EN"
    );
  };

  // Marquer toutes les notifications comme lues
  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notif) => ({
        ...notif,
        unread: false,
      })),
    );
  };

  // Marquer une notification comme lue
  const handleNotificationClick = (id) => {
    setNotifications((previous) =>
      previous.map((notif) =>
        notif.id === id ? { ...notif, unread: false } : notif,
      ),
    );
  };

  const handleLogout = () => {
    setShowUserMenu(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-30 bg-ift-white border-b-2 border-ift-secondary font-sans">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Partie gauche : Menu mobile et bienvenue */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-ift-primary hover:bg-ift-background transition-colors flex-shrink-0"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-ift-primary leading-tight truncate">
              Bienvenue sur Sched
              <span className="text-ift-secondary">Connect</span>
            </h1>

            <p className="hidden sm:block text-xs text-ift-muted mt-0.5 truncate">
              Voici un aperçu de votre espace enseignant.
            </p>
          </div>
        </div>

        {/* Partie droite : Actions et profil */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowUserMenu(false);
              }}
              className={`
                relative p-2 rounded-lg
                text-ift-primary
                hover:bg-ift-background
                transition-colors
                ${showNotifications ? "bg-ift-background" : ""}
              `}
              aria-label="Notifications"
              aria-expanded={showNotifications}
            >
              <Bell className="w-5 h-5" />

              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-ift-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-[calc(100vw-2rem)] sm:w-80 max-w-80 bg-ift-white border border-ift-border rounded-xl shadow-xl overflow-hidden z-50">
                {/* En-tête */}
                <div className="px-4 py-3 border-b border-ift-border flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-ift-primary">
                      Notifications
                    </h3>
                    <p className="text-xs text-ift-muted mt-0.5">
                      {unreadCount > 0
                        ? `${unreadCount} notification(s) non lue(s)`
                        : "Toutes les notifications sont lues"}
                    </p>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-[11px] font-semibold text-ift-primary hover:text-ift-secondary transition-colors"
                    >
                      Tout lire
                    </button>
                  )}
                </div>

                {/* Liste */}
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell className="w-8 h-8 mx-auto text-ift-muted mb-2" />
                      <p className="text-sm text-ift-muted">
                        Aucune notification
                      </p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif.id)}
                        className={`
                          w-full flex gap-3 px-4 py-3 text-left
                          border-b border-ift-border last:border-0
                          hover:bg-ift-background transition-colors
                          ${notif.unread ? "bg-ift-background/70" : ""}
                        `}
                      >
                        <div className="w-2 flex-shrink-0 flex justify-center pt-2">
                          {notif.unread && (
                            <span className="w-2 h-2 rounded-full bg-ift-secondary" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ift-text">
                            {notif.title}
                          </p>

                          <p className="text-xs text-ift-muted mt-1 leading-relaxed">
                            {notif.message}
                          </p>

                          <p className="text-[11px] text-ift-muted mt-1.5">
                            {notif.time}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Pied */}
                <div className="px-4 py-3 border-t border-ift-border bg-ift-background/50">
                  <Link
                    to="/teacher/notifications"
                    onClick={() => setShowNotifications(false)}
                    className="block text-center text-xs font-semibold text-ift-primary hover:text-ift-secondary transition-colors"
                  >
                    Voir toutes les notifications
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Messagerie */}
          <button
            onClick={() => navigate("/teacher/messages")}
            className="p-2 rounded-lg text-ift-primary hover:bg-ift-background transition-colors"
            aria-label="Ouvrir la messagerie"
            title="Messagerie"
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {/* Séparateur */}
          <div className="hidden sm:block h-7 w-px bg-ift-border mx-1" />

          {/* Profil utilisateur */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => {
                setShowUserMenu(!showUserMenu);
                setShowNotifications(false);
              }}
              className={`
                flex items-center gap-2 sm:gap-3
                p-1.5 rounded-lg
                hover:bg-ift-background
                transition-colors
                ${showUserMenu ? "bg-ift-background" : ""}
              `}
              aria-label="Menu utilisateur"
              aria-expanded={showUserMenu}
            >
              {/* Avatar */}
              <div className="w-8 h-8 rounded-full bg-blue-600 border border-blue-700 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                {getInitials()}
              </div>

              {/* Nom et rôle */}
              <div className="hidden md:flex flex-col items-start min-w-0">
                <span className="text-xs font-bold text-ift-text whitespace-nowrap">
                  {user ? `${user.prenom} ${user.nom}` : "Enseignant"}
                </span>

                <span className="text-[11px] text-ift-muted">Enseignant</span>
              </div>

              <ChevronDown
                className={`hidden sm:block w-4 h-4 text-ift-muted transition-transform ${
                  showUserMenu ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Menu déroulant utilisateur */}
            {showUserMenu && (
              <div className="absolute right-0 mt-3 w-56 bg-ift-white border border-ift-border rounded-xl shadow-xl overflow-hidden z-50">
                {/* Informations utilisateur */}
                {user && (
                  <div className="px-4 py-3 border-b border-ift-border">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                        {getInitials()}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ift-text truncate">
                          {user.prenom} {user.nom}
                        </p>

                        <p className="text-xs text-ift-muted">Enseignant</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Paramètres */}
                <Link
                  to="/teacher/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm text-ift-text hover:bg-ift-background transition-colors"
                >
                  <Settings className="w-4 h-4 text-ift-muted" />
                  Paramètres
                </Link>

                {/* Déconnexion */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 text-sm text-rose-600 hover:bg-rose-50 transition-colors border-t border-ift-border"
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
