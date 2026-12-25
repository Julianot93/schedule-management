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
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import nProgress from "nprogress";
import "nprogress/nprogress.css";
import api from "../hooks/api";
import { can } from "../hooks/permission";

const Navbar = ({ isOpen, onClose }) => {
  const [openStats, setOpenStats] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);

  // Récupération de l'état actif initial depuis le localStorage si disponible
  const [active, setActive] = useState(() => {
    return localStorage.getItem("menuActive") || "Dashboard";
  });

  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState("Dashboard");
  const [role, setRole] = useState("");

  useEffect(() => {
    document.title = `SchedConnect | ${currentPage}`;
    api
      .get("/user/profile")
      .then((rep) => {
        if (rep.data.userRole === "Responsable_planning") {
          setRole("secretary");
        } else if (rep.data.userRole === "Admin") {
          setRole("admin");
        } else {
          setRole("");
        }
      })
      .catch(() => {
        setRole("");
      });
  }, [currentPage]);

  const menuClick = (menu, path) => {
    setActive(menu);
    localStorage.setItem("menuActive", menu);
    nProgress.start();
    setCurrentPage(menu);
    if (onClose) onClose(); // Ferme le menu sur mobile après clic
    setTimeout(() => {
      nProgress.done();
      navigate(path);
    }, 500);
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
            <div className="px-3 pt-2 pb-4 border-b border-ift-secondary flex items-center justify-center">
              <span className="text-3xl font-extrabold tracking-tight text-ift-white">
                Sched<span className="text-ift-secondary">Connect</span>
              </span>
            </div>

            {/* Section Accueil */}
            <div>
              <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                Accueil
              </h4>
              <ul className="space-y-1">
                <li>
                  <button type="button"
                    onClick={() => menuClick("Dashboard", "/dashboard")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl
                        font-semibold text-sm transition-all ${
                          active === "Dashboard"
                            ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                  >
                    <MdAnalytics
                      className={`w-5 h-5 ${active === "Dashboard" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Dashboard
                  </button>
                </li>
              </ul>
            </div>

            {/* Section Gestion */}
            <div>
              <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                Gestion
              </h4>
              <ul className="space-y-1">
                <li>
                  <button type="button"
                    onClick={() => menuClick("Enseignant", "/enseignant")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      active === "Enseignant"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <MdGroup
                      className={`w-5 h-5 ${active === "Enseignant" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Enseignants
                  </button>
                </li>
                <li>
                  <button type="button"
                    onClick={() => menuClick("Matiere", "/matiere")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      active === "Matiere"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <MdMenuBook
                      className={`w-5 h-5 ${active === "Matiere" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Matières
                  </button>
                </li>
                <li>
                  <button type="button"
                    onClick={() => menuClick("Salle", "/salle")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      active === "Salle"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <MdMeetingRoom
                      className={`w-5 h-5 ${active === "Salle" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Salles
                  </button>
                </li>
                <li>
                  <button type="button"
                    onClick={() => menuClick("Planning", "/planning")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      active === "Planning"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <FiCalendar
                      className={`w-5 h-5 ${active === "Planning" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Emploi du temps
                  </button>
                </li>

                <li>
                  <button type="button"
                    onClick={() => menuClick("Notifications", "/notifications")}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                      active === "Notifications"
                        ? "bg-ift-secondary text-ift-white shadow-md shadow-amber-500/20"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <FiBell
                      className={`w-5 h-5 ${active === "Notifications" ? "text-ift-white" : "text-white/70"}`}
                    />
                    Notifications
                  </button>
                </li>

                {/* Menu Statistiques avec Accordéon */}
                <li>
                  <button
                    onClick={() => setOpenStats(!openStats)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-sm text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <MdBarChart className="w-5 h-5 text-white/70" />
                      <span>Statistiques</span>
                    </div>
                    <MdExpandMore
                      className={`w-4 h-4 text-slate-400 transform transition-transform duration-200 ${
                        openStats ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>

                  {openStats && (
                    <ul className="ml-9 mt-1 space-y-1 text-sm border-l-2 border-slate-800 pl-3">
                      <li>
                        <button type="button"
                          onClick={() =>
                            menuClick(
                              "Disponibilite",
                              "/statistique/disponibilite",
                            )
                          }
                          className={`block py-1.5 px-2 rounded-lg font-medium transition-colors ${
                            active === "Disponibilite"
                              ? "text-ift-primary font-bold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          Disponibilité
                        </button>
                      </li>
                      <li>
                        <button type="button"
                          onClick={() =>
                            menuClick(
                              "Heures",
                              "/statistique/heures-enseignants",
                            )
                          }
                          className={`block py-1.5 px-2 rounded-lg font-medium transition-colors ${
                            active === "Heures"
                              ? "text-ift-primary font-bold"
                              : "text-slate-400 hover:text-slate-200"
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
                    <button type="button"
                      onClick={() => menuClick("Profile", "/profile")}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                        active === "Profile"
                          ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <FiUser
                        className={`w-5 h-5 ${active === "Profile" ? "text-white" : "text-white/70"}`}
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
                <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                  Administration
                </h4>
                <ul className="space-y-1">
                  <li>
                    <button type="button"
                      onClick={() => menuClick("users", "/users")}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                        active === "users"
                          ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <MdPerson
                        className={`w-5 h-5 ${active === "users" ? "text-white" : "text-white/70"}`}
                      />
                      Utilisateurs
                    </button>
                  </li>

                  {can(role, "audit") && (
                    <li>
                      <button type="button"
                        onClick={() => menuClick("audit", "/audit")}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                          active === "audit"
                            ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <MdOutlineHistory
                          className={`w-5 h-5 ${active === "audit" ? "text-white" : "text-white/70"}`}
                        />
                        Audit
                      </button>
                    </li>
                  )}

                  {can(role, "corbeille") && (
                    <li>
                      <button type="button"
                        onClick={() => menuClick("corbeille", "/corbeille")}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                          active === "corbeille"
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                            : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                        }`}
                      >
                        <MdOutlineHistory
                          className={`w-5 h-5 ${active === "corbeille" ? "text-ift-primary" : "text-white/70"}`}
                        />
                        Corbeille
                      </button>
                    </li>
                  )}

                  <li>
                    <button
                      onClick={() => setOpenSettings(!openSettings)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-sm text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <MdSettings className="w-5 h-5 text-slate-400" />
                        <span>Paramètres</span>
                      </div>
                      <MdExpandMore
                        className={`w-4 h-4 text-slate-400 transform transition-transform duration-200 ${
                          openSettings ? "rotate-180" : "rotate-0"
                        }`}
                      />
                    </button>

                    {openSettings && (
                      <ul className="ml-9 mt-1 space-y-1 text-sm border-l-2 border-slate-800 pl-3">
                        <li>
                          <button type="button"
                            onClick={() =>
                              menuClick("ParamProfile", "/parametre/profile")
                            }
                            className={`block py-1.5 px-2 rounded-lg font-medium transition-colors ${
                              active === "ParamProfile"
                                ? "text-blue-400 font-bold"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            Profil
                          </button>
                        </li>
                        <li>
                          <button type="button"
                            onClick={() =>
                              menuClick("Curcus", "/parametre/curcus")
                            }
                            className={`block py-1.5 px-2 rounded-lg font-medium transition-colors ${
                              active === "Curcus"
                                ? "text-blue-400 font-bold"
                                : "text-slate-400 hover:text-slate-200"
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
                <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                  Messagerie
                </h4>
                <ul className="space-y-1">
                  <li>
                    <button type="button"
                      onClick={() =>
                        menuClick("adminMessages", "/admin/messages")
                      }
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                        active === "adminMessages"
                          ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <FiMail
                        className={`w-5 h-5 ${active === "adminMessages" ? "text-white" : "text-white/70"}`}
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
                <h4 className="text-[11px] font-bold px-3 text-slate-400 uppercase tracking-wider mb-2">
                  Publishing
                </h4>
                <ul className="space-y-1">
                  {can(role, "annonces") && (
                    <li>
                      <button type="button"
                        onClick={() => menuClick("annonces", "/annonces")}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                          active === "Annonces"
                            ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <FiMail className={`w-5 h-5 ${active === "Annonces" ? "text-white" : "text-white/70"}`} />
                        Annonces
                      </button>
                    </li>
                  )}
                  {can(role, "accessCodes") && (
                    <li>
                      <button type="button"
                        onClick={() => menuClick("codesAcces", "/codes-acces")}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                          active === "CodesAcces"
                            ? "bg-ift-secondary text-ift-primary shadow-md shadow-amber-500/20"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <KeyRound className={`w-5 h-5 ${active === "CodesAcces" ? "text-white" : "text-white/70"}`} />
                        Codes d’accès portail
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
