import React from "react";
import { Lock, Mail, MapPin, Phone } from "lucide-react";
import type { InstitutionInfo } from "../types/portal.ts";
import type { PortalTab, PublicSectionAnchor } from "./TopBar.tsx";

interface FooterProps {
  institutionName: string;
  institutionInfo: InstitutionInfo;
  admissionsEmail: string;
  isAuthenticated: boolean;
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  onNavigatePublicSection: (anchor: PublicSectionAnchor) => void;
  onRequestAccess: () => void;
  onLockPortal: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  institutionName,
  institutionInfo,
  admissionsEmail,
  isAuthenticated,
  activeTab,
  onSelectTab,
  onNavigatePublicSection,
  onRequestAccess,
  onLockPortal,
}) => {
  return (
    <footer className="no-print bg-[#0e1b4d] text-white mt-12 border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        {/* Slogan institutionnel */}
        <div className="text-center pb-10 mb-12 border-b border-white/10">
          <h2 className="font-display italic text-3xl sm:text-4xl lg:text-5xl tracking-tight text-white leading-tight">
            <span className="text-[#dea400]/85 font-black not-italic mr-1.5 select-none">
              “
            </span>
            <span className="text-[#dea400] font-black not-italic inline-block -skew-x-12 mr-1">
              IFT
            </span>
            <span className="font-medium">, pour un avenir meilleur.</span>
            <span className="text-[#dea400]/85 font-black not-italic ml-1.5 select-none">
              ”
            </span>
          </h2>

          {/* Soulignement dynamique incurvé façon coup de pinceau */}
          <div className="flex justify-center mt-2">
            <svg
              className="w-64 sm:w-80 lg:w-96 h-4 text-[#dea400]"
              viewBox="0 0 320 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M5 10.5C95 2.5 225 2.5 315 8.5C225 5.5 115 6.5 25 13.5"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>

        {/* Grille principale */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 items-start">
          {/* Colonne 1 : Emblème & habilitation IFT */}
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => onSelectTab("discover")}
              aria-label="Retour à la présentation de l'Université IFT"
              className="inline-block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-sm transition-opacity hover:opacity-90"
            >
              <svg
                width="74"
                height="44"
                viewBox="0 0 74 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M2 15V2H17"
                  stroke="#dea400"
                  strokeWidth="2.5"
                  strokeLinecap="square"
                />
                <path
                  d="M72 29V42H57"
                  stroke="#dea400"
                  strokeWidth="2.5"
                  strokeLinecap="square"
                />
                <text
                  x="37"
                  y="30"
                  textAnchor="middle"
                  fill="#dea400"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="700"
                  fontSize="24"
                  letterSpacing="2"
                >
                  IFT
                </text>
              </svg>
            </button>

            <div className="space-y-3.5 text-sm text-white/80 leading-relaxed">
              <p>
                Formation habilitée par l’État suivant le système LMD
                <br />
                <span className="text-white/95 font-medium">
                  {institutionInfo.yearsOfExperience}
                </span>
              </p>
              <div className="pt-3 border-t border-white/10 text-xs text-white/70 space-y-1">
                <p>{institutionInfo.habilitation}</p>
                <p>{institutionInfo.equivalenceFop}</p>
              </div>
            </div>
          </div>

          {/* Colonne 2 : Contact */}
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wider text-white">
              Contact
            </h3>

            <div className="mt-4 space-y-4 text-sm text-white/80 leading-relaxed">
              <div className="flex items-start gap-3">
                <MapPin
                  className="w-4 h-4 text-[#dea400] shrink-0 mt-1"
                  aria-hidden="true"
                />
                <address className="not-italic space-y-0.5">
                  <p className="text-white/95 font-medium">
                    IFT Ambalapaiso Ambony
                  </p>
                  <p>Lot C109/3702, {institutionInfo.city}</p>
                  <p>301, {institutionInfo.country}</p>
                </address>
              </div>

              <a
                href={`tel:${institutionInfo.phone.replace(/\s+/g, "")}`}
                className="flex items-center gap-3 font-mono-tabular text-white/85 hover:text-[#dea400] transition-colors"
              >
                <Phone
                  className="w-4 h-4 text-[#dea400] shrink-0"
                  aria-hidden="true"
                />
                <span>{institutionInfo.phone}</span>
              </a>

              <a
                href={`mailto:${admissionsEmail}`}
                className="flex items-start gap-3 text-white/85 hover:text-[#dea400] transition-colors break-all"
              >
                <Mail
                  className="w-4 h-4 text-[#dea400] shrink-0 mt-1"
                  aria-hidden="true"
                />
                <span>{admissionsEmail}</span>
              </a>
            </div>
          </div>

          {/* Colonne 3 : Navigation */}
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wider text-white">
              Navigation
            </h3>
            <nav
              aria-label="Navigation pied de page"
              className="mt-4 flex flex-col items-start space-y-2.5 text-sm"
            >
              <button
                type="button"
                onClick={() => onSelectTab("discover")}
                className={`cursor-pointer whitespace-nowrap transition-colors ${
                  activeTab === "discover"
                    ? "text-[#dea400] font-semibold"
                    : "text-white/80 hover:text-[#dea400]"
                }`}
              >
                Découvrir IFT
              </button>
              <button
                type="button"
                onClick={() => onNavigatePublicSection("formations")}
                className="cursor-pointer whitespace-nowrap text-white/80 hover:text-[#dea400] transition-colors"
              >
                Mentions &amp; parcours
              </button>
              <button
                type="button"
                onClick={() => onNavigatePublicSection("admissions")}
                className="cursor-pointer whitespace-nowrap text-white/80 hover:text-[#dea400] transition-colors"
              >
                Admissions &amp; dossiers
              </button>
              <button
                type="button"
                onClick={() => onNavigatePublicSection("activites")}
                className="cursor-pointer whitespace-nowrap text-white/80 hover:text-[#dea400] transition-colors"
              >
                Activités
              </button>
              <button
                type="button"
                onClick={() => onNavigatePublicSection("localisation")}
                className="cursor-pointer whitespace-nowrap text-white/80 hover:text-[#dea400] transition-colors"
              >
                Localisation
              </button>
              <button
                type="button"
                onClick={() => onSelectTab("help")}
                className={`cursor-pointer whitespace-nowrap transition-colors ${
                  activeTab === "help"
                    ? "text-[#dea400] font-semibold"
                    : "text-white/80 hover:text-[#dea400]"
                }`}
              >
                Aide &amp; FAQ
              </button>

              {isAuthenticated && (
                <div className="w-full pt-2.5 mt-1 border-t border-white/10 flex flex-col items-start space-y-2">
                  <span className="text-[11px] uppercase tracking-wider text-[#dea400]/80 font-semibold">
                    Espace connecté
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTab("schedule")}
                    className={`cursor-pointer whitespace-nowrap transition-colors ${
                      activeTab === "schedule"
                        ? "text-[#dea400] font-semibold"
                        : "text-white/80 hover:text-[#dea400]"
                    }`}
                  >
                    Emploi du temps
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab("announcements")}
                    className={`cursor-pointer whitespace-nowrap transition-colors ${
                      activeTab === "announcements"
                        ? "text-[#dea400] font-semibold"
                        : "text-white/80 hover:text-[#dea400]"
                    }`}
                  >
                    Annonces
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab("history")}
                    className={`cursor-pointer whitespace-nowrap transition-colors ${
                      activeTab === "history"
                        ? "text-[#dea400] font-semibold"
                        : "text-white/80 hover:text-[#dea400]"
                    }`}
                  >
                    Historique
                  </button>
                </div>
              )}
            </nav>
          </div>

          {/* Colonne 4 : Médias sociaux */}
          <div>
            <h3 className="font-display text-base font-bold uppercase tracking-wider text-white">
              Médias sociaux
            </h3>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://www.facebook.com/search/top?q=Institut%20de%20Formation%20Technique%20Fianarantsoa"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Université IFT Fianarantsoa sur Facebook"
                className="w-10 h-10 rounded-full bg-[#dea400] hover:bg-[#f0b400] hover:-translate-y-0.5 text-[#0e1b4d] inline-flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
              </a>

              <a
                href="https://www.linkedin.com/search/results/all/?keywords=Institut%20de%20Formation%20Technique%20Fianarantsoa"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Université IFT Fianarantsoa sur LinkedIn"
                className="w-10 h-10 rounded-full bg-[#dea400] hover:bg-[#f0b400] hover:-translate-y-0.5 text-[#0e1b4d] inline-flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                </svg>
              </a>

              <a
                href="https://www.instagram.com/explore/tags/iftfianarantsoa/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Université IFT Fianarantsoa sur Instagram"
                className="w-10 h-10 rounded-full bg-[#dea400] hover:bg-[#f0b400] hover:-translate-y-0.5 text-[#0e1b4d] inline-flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <svg
                  className="w-4 h-4 stroke-current"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Ligne discrète inférieure : copyright & accès étudiant */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-white/70">
          <p>
            © {new Date().getFullYear()} {institutionName} · «{" "}
            {institutionInfo.motto} »
          </p>
          <div>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onLockPortal}
                className="cursor-pointer inline-flex items-center gap-1.5 font-semibold text-[#dea400] hover:underline whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Verrouiller l’accès</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequestAccess}
                className="cursor-pointer inline-flex items-center gap-1.5 font-semibold text-[#dea400] hover:underline whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Accès Étudiant IFT</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
