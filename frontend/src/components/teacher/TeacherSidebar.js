import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  Clock,
  MessageSquare,
  Megaphone,
  AlertTriangle,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  { name: "Tableau de bord", href: "/teacher/dashboard", icon: LayoutDashboard },
  { name: "Emploi du temps", href: "/teacher/schedule", icon: Calendar },
  { name: "Disponibilités", href: "/teacher/availability", icon: Clock },
  { name: "Messagerie", href: "/teacher/messages", icon: MessageSquare, badge: "3" },
  { name: "Annonces", href: "/teacher/announcements", icon: Megaphone, badge: "2" },
  { name: "Annulations", href: "/teacher/cancellations", icon: AlertTriangle, badge: "1" },
];

export function TeacherSidebar({ isOpen, onClose, onToggleCollapse, isCollapsed }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex flex-col
          ${isCollapsed ? "w-16" : "w-64"}
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
        aria-label="Barre latérale enseignant"
      >
        <div className="h-full px-4 py-6 overflow-y-auto flex flex-col justify-between bg-white">
          <nav className="space-y-6">
            <div className="px-3 pt-2 pb-4 border-b border-slate-200 flex items-center justify-center">
              {!isCollapsed && (
                <NavLink to="/teacher/dashboard" className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center text-white font-display font-bold text-lg">
                    S
                  </div>
                  <span className="font-display font-bold text-lg text-slate-900">SchedConnect</span>
                </NavLink>
              )}
              <button
                onClick={onToggleCollapse}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors lg:hidden"
                aria-label={isCollapsed ? "Étendre la barre latérale" : "Réduire la barre latérale"}
              >
                {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
              </button>
            </div>

            <div>
              <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                Navigation
              </h4>
              <ul className="space-y-1">
                {navigation.map((item) => {
                  const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + "/");
                  return (
                    <NavLink
                      key={item.name}
                      to={item.href}
                      onClick={onClose}
                      className={`
                        flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                        ${isActive
                          ? "bg-primary-50 text-primary-700 border-l-3 border-primary-500"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
                        ${isCollapsed && "justify-center px-0"}
                      `}
                      title={isCollapsed ? item.name : undefined}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <span className="flex-shrink-0 w-5 h-5" aria-hidden="true">
                        <item.icon className="w-5 h-5" />
                      </span>
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.name}</span>
                          {item.badge && (
                            <span className="ml-auto px-2 py-0.5 text-xs font-semibold bg-primary-100 text-primary-700 rounded-full">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </ul>
            </div>
          </nav>

          <div className="p-3 border-t border-slate-200">
            {!isCollapsed && user && (
              <div className="flex items-center gap-3 px-2 py-2">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-lg">
                  {user.prenom?.charAt(0)}{user.nom?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {user.prenom} {user.nom}
                  </p>
                  <p className="text-xs text-slate-500 truncate capitalize">{user.role}</p>
                </div>
              </div>
            )}

            <NavLink
              to="/teacher/settings"
              onClick={onClose}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors
                ${isCollapsed && "justify-center px-0"}
              `}
              title={isCollapsed ? "Paramètres" : undefined}
            >
              <Settings className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!isCollapsed && <span>Paramètres</span>}
            </NavLink>

            <button
              onClick={logout}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors w-full
                ${isCollapsed && "justify-center px-0"}
              `}
              title={isCollapsed ? "Déconnexion" : undefined}
            >
              <LogOut className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!isCollapsed && <span>Déconnexion</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}