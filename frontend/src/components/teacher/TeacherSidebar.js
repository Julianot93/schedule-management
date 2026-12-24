import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Clock,
  MessageSquare,
  Megaphone,
  AlertTriangle,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

// Navigation propre à l'espace enseignant
const navigation = [
  {
    section: "Accueil",
    items: [
      {
        name: "Tableau de bord",
        href: "/teacher/dashboard",
        icon: LayoutDashboard,
        end: true,
      },
    ],
  },
  {
    section: "Gestion",
    items: [
      {
        name: "Emploi du temps",
        href: "/teacher/schedule",
        icon: Calendar,
      },
      {
        name: "Disponibilités",
        href: "/teacher/availability",
        icon: Clock,
      },
    ],
  },
  {
    section: "Communication",
    items: [
      {
        name: "Messagerie",
        href: "/teacher/messages",
        icon: MessageSquare,
        badge: "3",
      },
      {
        name: "Annonces",
        href: "/teacher/announcements",
        icon: Megaphone,
        badge: "2",
      },
      {
        name: "Annulations",
        href: "/teacher/cancellations",
        icon: AlertTriangle,
        badge: "1",
      },
    ],
  },
];

export function TeacherSidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  const getInitials = () => {
    const firstName = user?.prenom?.charAt(0) || "";
    const lastName = user?.nom?.charAt(0) || "";

    return `${firstName}${lastName}`.toUpperCase() || "EN";
  };

  return (
    <>
      {/* Overlay mobile */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs sm:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="teacher-sidebar"
        className={`
          fixed top-0 left-0 z-40
          w-64 h-screen
          transition-transform duration-300 ease-in-out
          border-r border-white/10
          bg-ift-primary shadow-xl
          ${isOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0"}
        `}
        aria-label="Navigation enseignant"
      >
        <div className="h-full px-4 py-6 overflow-y-auto flex flex-col justify-between bg-ift-primary">
          {/* Navigation principale */}
          <nav className="space-y-6">
            {/* Logo */}
            <div className="px-3 pt-2 pb-4 border-b border-ift-secondary flex items-center justify-center">
              <NavLink
                to="/teacher/dashboard"
                onClick={onClose}
                className="text-2xl font-extrabold tracking-tight text-ift-white"
              >
                Sched<span className="text-ift-secondary">Connect</span>
              </NavLink>
            </div>

            {/* Sections de navigation */}
            {navigation.map((group) => (
              <div key={group.section}>
                <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                  {group.section}
                </h4>

                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <li key={item.href}>
                        <NavLink
                          to={item.href}
                          end={item.end}
                          onClick={onClose}
                          className={({ isActive }) => `
                            flex items-center gap-3
                            px-3.5 py-2.5 rounded-xl
                            font-semibold text-sm
                            transition-all duration-200
                            ${
                              isActive
                                ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                                : "text-white/70 hover:bg-white/10 hover:text-white"
                            }
                          `}
                        >
                          {({ isActive }) => (
                            <>
                              <Icon
                                className={`w-5 h-5 flex-shrink-0 ${
                                  isActive ? "text-ift-white" : "text-white/70"
                                }`}
                              />

                              <span className="flex-1 truncate">
                                {item.name}
                              </span>

                              {item.badge && (
                                <span
                                  className={`
                                    min-w-[22px] h-[22px]
                                    px-1.5 rounded-full
                                    flex items-center justify-center
                                    text-[11px] font-bold
                                    ${
                                      isActive
                                        ? "bg-white/20 text-white"
                                        : "bg-white/10 text-white/80"
                                    }
                                  `}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Zone inférieure */}
          <div className="border-t border-white/10 pt-4">
            {/* Profil enseignant */}
            {user && (
              <div className="flex items-center gap-3 px-2 py-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                  {getInitials()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {user.prenom} {user.nom}
                  </p>

                  <p className="text-xs text-white/60 truncate capitalize">
                    Enseignant
                  </p>
                </div>
              </div>
            )}

            {/* Paramètres */}
            <NavLink
              to="/teacher/settings"
              onClick={onClose}
              className={({ isActive }) => `
                flex items-center gap-3
                px-3.5 py-2.5 rounded-xl
                font-semibold text-sm
                transition-all
                ${
                  isActive
                    ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }
              `}
            >
              <Settings className="w-5 h-5 flex-shrink-0" />
              <span>Paramètres</span>
            </NavLink>

            {/* Déconnexion */}
            <button
              onClick={logout}
              className="
                w-full flex items-center gap-3
                px-3.5 py-2.5 mt-1 rounded-xl
                font-semibold text-sm
                text-rose-300
                hover:bg-rose-500/10 hover:text-rose-200
                transition-all
              "
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
