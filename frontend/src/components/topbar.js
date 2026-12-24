import { useEffect, useState } from "react";
import api from "../hooks/api";
import { Loader } from "./spin/Spinner";
import { FiChevronDown, FiLogOut, FiMenu, FiMessageSquare } from "react-icons/fi";
import NotificationBell from "./notifications/NotificationBell";
import { useAuth } from "../context/AuthContext";
import { useMessageNotification } from "../context/MessageNotificationContext";

const LogoutLoadingModal = ({ isOpen }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-[90%] max-w-sm text-center border border-slate-100">
        <div className="flex justify-center mb-4">
          <Loader size="lg" color="indigo" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Déconnexion en cours…
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Veuillez patienter quelques instants.
        </p>
      </div>
    </div>
  );
};

const TopBar = ({ setIsAuthenticated, onToggleSidebar }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [user, setUser] = useState(null);
  const [id, setId] = useState("");
  const [role, setRole] = useState("");
  const [isLoginOut, setIsLoginOut] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const { logout } = useAuth(); // Use the logout function from AuthContext
  const { unreadCount, markNotificationSeen } = useMessageNotification();

  useEffect(() => {
    api
      .get("/user/profile")
      .then((res) => {
        setId(res.data.userId);
        setRole(res.data.userRole);
      })
      .catch((err) => console.error("Erreur de recuperation: ", err));
  }, []);

  const getUser = (key) => {
    api
      .get(`/user/info?id=${key}&role=${role}`)
      .then((res) => {
        setUser(res.data);
      })
      .catch((err) => console.error("Erreur de recuperation: ", err));
  };

  useEffect(() => {
    if (id && role) {
      getUser(id);
    }
  }, [id, role]);

  const handleLogout = async () => {
    setShowDropdown(false);
    setIsLoginOut(true);
    setTimeout(async () => {
      try {
        // Appeler la fonction centralisée du AuthContext
        await logout();
      } catch (err) {
        console.error("Erreur lors de la déconnexion :", err);
      } finally {
        setIsLoginOut(false);
      }
    }, 2000);
  };

  // const handleLogout = async () => {
  //   setShowDropdown(false);
  //   setIsLoginOut(true);

  //   try {
  //     // Appeler la fonction centralisée du AuthContext
  //     await logout();
  //   } catch (err) {
  //     console.error("Erreur lors de la déconnexion :", err);
  //   } finally {
  //     setIsLoginOut(false);
  //   }
  // };

  const userData = user ? user[0] : null;

  return (
    <header className="bg-ift-white  shadow-md border-b border-ift-secondary fixed top-0 right-0 left-0 sm:left-64 z-30 h-16 transition-all">
      <LogoutLoadingModal isOpen={isLoginOut} />

      <div className="h-full px-4 sm:px-6 flex items-center justify-between">
        {/* Partie Gauche : Bouton Hamburger Mobile & Logo */}
        {/* Partie Gauche : Hamburger & Message de bienvenue */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Bouton Hamburger Mobile */}
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-ift-primary
      hover:bg-ift-background transition-colors
      sm:hidden focus:outline-none cursor-pointer"
            aria-label="Ouvrir le menu"
          >
            <FiMenu className="w-5 h-5" />
          </button>

          {/* Message de bienvenue */}
          <div className="min-w-0">
            <h2
              className="text-lg sm:text-xl font-bold
                text-ift-primary tracking-tight truncate"
            >
              Bienvenue sur{" "}
              <span className="font-extrabold">
                Sched<span className="text-ift-secondary">Connect</span>
              </span>
            </h2>

            <p className="hidden sm:block text-xs text-ift-muted mt-0.5">
              Voici un aperçu global de l'activité et des plannings de votre
              établissement.
            </p>
          </div>
        </div>

        {/* Partie Droite : Notifications & Profil Utilisateur */}
        <div className="flex items-center space-x-3 sm:space-x-4 relative ml-auto">
          <NotificationBell />

          {/* Nouveau message : bulle de notification + toast */}
          <button
            onClick={() => {
              markNotificationSeen();
              window.location.href = role === "teacher" ? "/teacher/messages" : "/admin/messages";
            }}
            className="p-2.5 rounded-xl text-ift-primary hover:bg-ift-background transition-colors relative focus:outline-none cursor-pointer"
            aria-label="Messages"
          >
            <FiMessageSquare className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-600 rounded-full ring-2 ring-ift-background">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Profil utilisateur & Menu déroulant */}
          <div className="relative">
            <button
              onClick={() => {
                setShowDropdown(!showDropdown);
                setShowNotifications(false);
              }}
              className="flex items-center gap-3 py-1.5 px-3 rounded-xl hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer border border-transparent"
            >
              <img
                className="h-9 w-9 rounded-xl object-cover border-2 border-slate-200 bg-slate-100 shrink-0 shadow-sm"
                src={
                  userData?.photo ||
                  `https://ui-avatars.com/api/?name=${userData?.prenom || userData?.email || "User"}+${userData?.nom || ""}&background=2563eb&color=fff`
                }
                alt="Avatar"
              />

              {userData ? (
                <div className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="text-sm font-bold text-slate-800">
                    {userData.nom
                      ? `${userData.nom} ${userData.prenom || ""}`
                      : userData.email}
                  </span>
                  <span className="text-xs font-medium text-slate-500 capitalize mt-0.5">
                    {userData.role || role || "Utilisateur"}
                  </span>
                </div>
              ) : (
                <div className="w-24 h-4 bg-slate-200 rounded animate-pulse"></div>
              )}

              <FiChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${showDropdown ? "rotate-180" : ""}`}
              />
            </button>

            {/* Dropdown Menu Profil */}
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-100 rounded-2xl shadow-xl z-40 overflow-hidden py-1.5 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-2 border-b border-slate-100 sm:hidden">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {userData?.email || "Connecté"}
                  </p>
                  <p className="text-[11px] text-slate-400 capitalize">
                    {userData?.role || role}
                  </p>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 text-left px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50/60 transition-colors cursor-pointer"
                >
                  <FiLogOut className="w-4 h-4" />
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
