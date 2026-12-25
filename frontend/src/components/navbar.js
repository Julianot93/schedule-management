import { FiCalendar, FiMail, FiUser, FiBell } from "react-icons/fi";
import {
  MdPerson,
  MdMenuBook,
  MdMeetingRoom,
  MdAnalytics,
  MdSettings,
  MdBarChart,
  MdExpandMore,
  MdGroup,
  MdOutlineHistory,
} from "react-icons/md";
import { FiKey as KeyRound } from "react-icons/fi";
import nProgress from "nprogress";
import "nprogress/nprogress.css";
import api from "../hooks/api";
import { can } from "../hooks/permission";

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const NAV_ITEMS = [
  { key: "Dashboard", label: "Dashboard", path: "/dashboard", group: null },
  { key: "Enseignant", label: "Enseignants", path: "/enseignant", group: null },
  { key: "Matiere", label: "Matières", path: "/matiere", group: null },
  { key: "Salle", label: "Salles", path: "/salle", group: null },
  { key: "Planning", label: "Emploi du temps", path: "/planning", group: null },
  {
    key: "Notifications",
    label: "Notifications",
    path: "/notifications",
    group: null,
  },
  {
    key: "Disponibilite",
    label: "Disponibilité",
    path: "/statistique/disponibilite",
    group: "stats",
  },
  {
    key: "Heures",
    label: "Heures enseignants",
    path: "/statistique/heures-enseignants",
    group: "stats",
  },
  { key: "Profile", label: "Profil", path: "/profile", group: null },
  { key: "users", label: "Utilisateurs", path: "/users", group: null },
  { key: "audit", label: "Audit", path: "/audit", group: null },
  { key: "corbeille", label: "Corbeille", path: "/corbeille", group: null },
  {
    key: "ParamProfile",
    label: "Profil",
    path: "/parametre/profile",
    group: "settings",
  },
  {
    key: "Curcus",
    label: "Cursus",
    path: "/parametre/curcus",
    group: "settings",
  },
  {
    key: "adminMessages",
    label: "Messages",
    path: "/admin/messages",
    group: null,
  },
  { key: "annonces", label: "Annonces", path: "/annonces", group: null },
  {
    key: "codesAcces",
    label: "Codes d’accès",
    path: "/codes-acces",
    group: null,
  },
];

const LAST_ROUTE_KEY = "schedconnect:lastRoute";

const Navbar = ({ isOpen, onClose }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [role, setRole] = useState("");
  const [openStats, setOpenStats] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);

  const currentItem = useMemo(() => {
    const sorted = [...NAV_ITEMS].sort((a, b) => b.path.length - a.path.length);
    return (
      sorted.find(
        (item) =>
          pathname === item.path || pathname.startsWith(`${item.path}/`),
      ) || NAV_ITEMS[0]
    );
  }, [pathname]);

  const active = currentItem.key;

  // Charger le rôle une seule fois au montage
  useEffect(() => {
    let mounted = true;
    api
      .get("/user/profile")
      .then((rep) => {
        if (!mounted) return;
        const userRole = rep.data?.userRole;
        if (userRole === "Responsable_planning") setRole("secretary");
        else if (userRole === "Admin") setRole("admin");
        else setRole("");
      })
      .catch(() => {
        if (mounted) setRole("");
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Synchroniser le titre, la dernière route et l'ouverture des accordéons
  useEffect(() => {
    document.title = `SchedConnect | ${currentItem.label}`;
    if (pathname !== "/" && pathname !== "/login") {
      localStorage.setItem(LAST_ROUTE_KEY, pathname);
      localStorage.setItem("menuActive", currentItem.key);
    }
    if (currentItem.group === "stats") setOpenStats(true);
    if (currentItem.group === "settings") setOpenSettings(true);
  }, [pathname, currentItem]);

  const menuClick = (_menu, path) => {
    if (onClose) onClose();
    if (path === pathname) return;

    nProgress.start();
    navigate(path);
    requestAnimationFrame(() => setTimeout(() => nProgress.done(), 200));
  };

  return (
    <>
      {/* Overlay sombre pour mobile quand le menu est ouvert */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs sm:hidden transition-opacity"
        />
      )}

      <aside
        id="separator-sidebar"
        className={`fixed top-0 left-0 z-40 w-64 h-screen
            transition-transform duration-300 ease-in-out
            border-r border-white/10 bg-ift-primary shadow-xl ${
              isOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0"
            }`}
        aria-label="Sidebar"
      >
        <div className="h-full px-4 py-6 overflow-y-auto flex flex-col justify-between bg-ift-primary">
          <nav className="space-y-6">
            {/* Logo / En-tête de la Sidebar */}
            <div className="px-3 pt-2 pb-4 border-b border-ift-secondary/40 flex items-center justify-center">
              <span className="text-3xl font-extrabold tracking-tight text-ift-white">
                Sched<span className="text-ift-secondary">Connect</span>
              </span>
            </div>

            {/* Section Accueil */}
            <div>
              <h4 className="text-[11px] font-bold px-3 text-white/50 uppercase tracking-wider mb-2">
                Accueil
              </h4>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Dashboard", "/dashboard")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Dashboard"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <MdAnalytics
                      className={`w-5 h-5 shrink-0 ${
                        active === "Dashboard"
                          ? "text-ift-white"
                          : "text-white/70"
                      }`}
                    />
                    Dashboard
                  </button>
                </li>
              </ul>
            </div>

            {/* Section Gestion */}
            <div>
              <h4 className="text-[11px] font-bold px-3 text-white/50 uppercase tracking-wider mb-2">
                Gestion
              </h4>
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Enseignant", "/enseignant")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Enseignant"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <MdGroup
                      className={`w-5 h-5 shrink-0 ${
                        active === "Enseignant"
                          ? "text-ift-white"
                          : "text-white/70"
                      }`}
                    />
                    Enseignants
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Matiere", "/matiere")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Matiere"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <MdMenuBook
                      className={`w-5 h-5 shrink-0 ${
                        active === "Matiere"
                          ? "text-ift-white"
                          : "text-white/70"
                      }`}
                    />
                    Matières
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Salle", "/salle")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Salle"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <MdMeetingRoom
                      className={`w-5 h-5 shrink-0 ${
                        active === "Salle" ? "text-ift-white" : "text-white/70"
                      }`}
                    />
                    Salles
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Planning", "/planning")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Planning"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <FiCalendar
                      className={`w-5 h-5 shrink-0 ${
                        active === "Planning"
                          ? "text-ift-white"
                          : "text-white/70"
                      }`}
                    />
                    Emploi du temps
                  </button>
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => menuClick("Notifications", "/notifications")}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Notifications"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <FiBell
                      className={`w-5 h-5 shrink-0 ${
                        active === "Notifications"
                          ? "text-ift-white"
                          : "text-white/70"
                      }`}
                    />
                    Notifications
                  </button>
                </li>

                {/* Menu Statistiques avec Accordéon */}
                <li>
                  <button
                    type="button"
                    onClick={() => setOpenStats(!openStats)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                      active === "Disponibilite" || active === "Heures"
                        ? "bg-white/10 text-ift-white"
                        : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <MdBarChart className="w-5 h-5 shrink-0 text-white/70" />
                      <span>Statistiques</span>
                    </div>
                    <MdExpandMore
                      className={`w-4 h-4 text-white/70 transform transition-transform duration-200 ${
                        openStats ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>

                  {openStats && (
                    <ul className="ml-6 mt-1 space-y-1 text-sm border-l-2 border-white/15 pl-3">
                      <li>
                        <button
                          type="button"
                          onClick={() =>
                            menuClick(
                              "Disponibilite",
                              "/statistique/disponibilite",
                            )
                          }
                          className={`w-full text-left block py-2 px-3 rounded-xl font-medium transition-all cursor-pointer ${
                            active === "Disponibilite"
                              ? "bg-ift-secondary text-ift-white font-semibold shadow-md shadow-amber-500/20"
                              : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                          }`}
                        >
                          Disponibilité
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() =>
                            menuClick(
                              "Heures",
                              "/statistique/heures-enseignants",
                            )
                          }
                          className={`w-full text-left block py-2 px-3 rounded-xl font-medium transition-all cursor-pointer ${
                            active === "Heures"
                              ? "bg-ift-secondary text-ift-white font-semibold shadow-md shadow-amber-500/20"
                              : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                          }`}
                        >
                          Heures enseignants
                        </button>
                      </li>
                    </ul>
                  )}
                </li>

                {can(role, "profil") && (
                  <li>
                    <button
                      type="button"
                      onClick={() => menuClick("Profile", "/profile")}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                        active === "Profile"
                          ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                      }`}
                    >
                      <FiUser
                        className={`w-5 h-5 shrink-0 ${
                          active === "Profile"
                            ? "text-ift-white"
                            : "text-white/70"
                        }`}
                      />
                      Profil
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {/* Section Administration */}
            {can(role, "user") && (
              <div>
                <h4 className="text-[11px] font-bold px-3 text-white/50 uppercase tracking-wider mb-2">
                  Administration
                </h4>
                <ul className="space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => menuClick("users", "/users")}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                        active === "users"
                          ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                      }`}
                    >
                      <MdPerson
                        className={`w-5 h-5 shrink-0 ${
                          active === "users"
                            ? "text-ift-white"
                            : "text-white/70"
                        }`}
                      />
                      Utilisateurs
                    </button>
                  </li>

                  {can(role, "audit") && (
                    <li>
                      <button
                        type="button"
                        onClick={() => menuClick("audit", "/audit")}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                          active === "audit"
                            ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                        }`}
                      >
                        <MdOutlineHistory
                          className={`w-5 h-5 shrink-0 ${
                            active === "audit"
                              ? "text-ift-white"
                              : "text-white/70"
                          }`}
                        />
                        Audit
                      </button>
                    </li>
                  )}

                  {can(role, "corbeille") && (
                    <li>
                      <button
                        type="button"
                        onClick={() => menuClick("corbeille", "/corbeille")}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                          active === "corbeille"
                            ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                        }`}
                      >
                        <MdOutlineHistory
                          className={`w-5 h-5 shrink-0 ${
                            active === "corbeille"
                              ? "text-ift-white"
                              : "text-white/70"
                          }`}
                        />
                        Corbeille
                      </button>
                    </li>
                  )}

                  {/* Menu Paramètres avec Accordéon */}
                  <li>
                    <button
                      type="button"
                      onClick={() => setOpenSettings(!openSettings)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                        active === "ParamProfile" || active === "Curcus"
                          ? "bg-white/10 text-ift-white"
                          : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <MdSettings className="w-5 h-5 shrink-0 text-white/70" />
                        <span>Paramètres</span>
                      </div>
                      <MdExpandMore
                        className={`w-4 h-4 text-white/70 transform transition-transform duration-200 ${
                          openSettings ? "rotate-180" : "rotate-0"
                        }`}
                      />
                    </button>

                    {openSettings && (
                      <ul className="ml-6 mt-1 space-y-1 text-sm border-l-2 border-white/15 pl-3">
                        <li>
                          <button
                            type="button"
                            onClick={() =>
                              menuClick("ParamProfile", "/parametre/profile")
                            }
                            className={`w-full text-left block py-2 px-3 rounded-xl font-medium transition-all cursor-pointer ${
                              active === "ParamProfile"
                                ? "bg-ift-secondary text-ift-white font-semibold shadow-md shadow-amber-500/20"
                                : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                            }`}
                          >
                            Profil
                          </button>
                        </li>
                        <li>
                          <button
                            type="button"
                            onClick={() =>
                              menuClick("Curcus", "/parametre/curcus")
                            }
                            className={`w-full text-left block py-2 px-3 rounded-xl font-medium transition-all cursor-pointer ${
                              active === "Curcus"
                                ? "bg-ift-secondary text-ift-white font-semibold shadow-md shadow-amber-500/20"
                                : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                            }`}
                          >
                            Cursus
                          </button>
                        </li>
                      </ul>
                    )}
                  </li>
                </ul>
              </div>
            )}

            {/* Section Messagerie */}
            {can(role, "messages") && (
              <div>
                <h4 className="text-[11px] font-bold px-3 text-white/50 uppercase tracking-wider mb-2">
                  Messagerie
                </h4>
                <ul className="space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        menuClick("adminMessages", "/admin/messages")
                      }
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                        active === "adminMessages"
                          ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                      }`}
                    >
                      <FiMail
                        className={`w-5 h-5 shrink-0 ${
                          active === "adminMessages"
                            ? "text-ift-white"
                            : "text-white/70"
                        }`}
                      />
                      Messages
                    </button>
                  </li>
                </ul>
              </div>
            )}

            {/* Section Publishing (Annonces & Codes d'accès) */}
            {(can(role, "annonces") || can(role, "accessCodes")) && (
              <div>
                <h4 className="text-[11px] font-bold px-3 text-white/50 uppercase tracking-wider mb-2">
                  Publishing
                </h4>
                <ul className="space-y-1">
                  {can(role, "annonces") && (
                    <li>
                      <button
                        type="button"
                        onClick={() => menuClick("annonces", "/annonces")}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                          active === "annonces"
                            ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                        }`}
                      >
                        <FiMail
                          className={`w-5 h-5 shrink-0 ${
                            active === "annonces"
                              ? "text-ift-white"
                              : "text-white/70"
                          }`}
                        />
                        Annonces
                      </button>
                    </li>
                  )}
                  {can(role, "accessCodes") && (
                    <li>
                      <button
                        type="button"
                        onClick={() => menuClick("codesAcces", "/codes-acces")}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm text-left transition-all cursor-pointer ${
                          active === "codesAcces"
                            ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-ift-white"
                        }`}
                      >
                        <KeyRound
                          className={`w-5 h-5 shrink-0 ${
                            active === "codesAcces"
                              ? "text-ift-white"
                              : "text-white/70"
                          }`}
                        />
                        Codes d’accès
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </nav>
        </div>
      </aside>
    </>
  );
};

export default Navbar;
