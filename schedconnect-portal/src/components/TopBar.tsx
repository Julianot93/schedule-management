import React, { useMemo, useState } from "react";
import { ChevronRight, FileDown, Lock, Menu, X } from "lucide-react";

export type PortalTab =
  | "discover"
  | "schedule"
  | "announcements"
  | "history"
  | "help";

export type PublicSectionAnchor =
  | "formations"
  | "admissions"
  | "activites"
  | "localisation";

interface TopBarProps {
  isAuthenticated: boolean;
  activeTab: PortalTab;
  activeSection: PublicSectionAnchor | null;
  onSelectTab: (tab: PortalTab) => void;
  onNavigatePublicSection: (anchor: PublicSectionAnchor) => void;
  onRequestAccess: () => void;
  onExportPdf: () => void;
  onLockPortal: () => void;
}

interface NavEntry {
  key: string;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

const AUTH_TABS: Array<{ id: PortalTab; label: string }> = [
  { id: "schedule", label: "Emploi du temps" },
  { id: "announcements", label: "Annonces" },
  { id: "history", label: "Historique" },
  { id: "discover", label: "Découvrir IFT" },
  { id: "help", label: "Aide" },
];

export const TopBar: React.FC<TopBarProps> = ({
  isAuthenticated,
  activeTab,
  activeSection,
  onSelectTab,
  onNavigatePublicSection,
  onRequestAccess,
  onExportPdf,
  onLockPortal,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleNavClick = (tab: PortalTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const handleAnchorClick = (anchor: PublicSectionAnchor) => {
    onNavigatePublicSection(anchor);
    setMobileMenuOpen(false);
  };

  const navItems: NavEntry[] = useMemo(() => {
    if (isAuthenticated) {
      return AUTH_TABS.map((item) => ({
        key: item.id,
        label: item.label,
        isActive: activeTab === item.id,
        onClick: () => handleNavClick(item.id),
      }));
    }

    return [
      {
        key: "discover",
        label: "Découvrir IFT",
        isActive: activeTab === "discover" && activeSection === null,
        onClick: () => handleNavClick("discover"),
      },
      {
        key: "formations",
        label: "Formations",
        isActive: activeTab === "discover" && activeSection === "formations",
        onClick: () => handleAnchorClick("formations"),
      },
      {
        key: "admissions",
        label: "Admissions",
        isActive: activeTab === "discover" && activeSection === "admissions",
        onClick: () => handleAnchorClick("admissions"),
      },
      {
        key: "activites",
        label: "Activités",
        isActive: activeTab === "discover" && activeSection === "activites",
        onClick: () => handleAnchorClick("activites"),
      },
      {
        key: "help",
        label: "Aide",
        isActive: activeTab === "help",
        onClick: () => handleNavClick("help"),
      },
    ];
  }, [isAuthenticated, activeTab, activeSection]);

  return (
    <header className="no-print sticky top-0 z-30 bg-[#0e1b4d] text-white border-b border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1 : Identité IFT avec pastille claire pour un contraste net sur fond sombre */}
        <button
          type="button"
          onClick={() =>
            handleNavClick(isAuthenticated ? "schedule" : "discover")
          }
          aria-label="IFT SchedConnect — Accueil"
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-lg"
        >
          <span className="w-12 h-12 rounded-full bg-white/95 p-1 shadow-sm inline-flex items-center justify-center shrink-0 overflow-hidden">
            {!logoError ? (
              <img
                src="/logo.png"
                alt=""
                aria-hidden="true"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="font-display text-xs font-extrabold tracking-wider text-[#0e1b4d]">
                IFT
              </span>
            )}
          </span>
        </button>

        {/* Zone 2 : Navigation principale (desktop) */}
        <nav
          aria-label={
            isAuthenticated ? "Navigation principale" : "Navigation publique"
          }
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-sm ${
                item.isActive
                  ? "text-[#dea400] font-semibold"
                  : "text-white/90 hover:text-[#dea400]"
              }`}
            >
              {item.label}
              {item.isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#dea400]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3 : Action principale + bouton menu mobile */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onExportPdf}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-[#dea400] hover:bg-[#f0b400] text-[#0e1b4d] text-xs font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <FileDown className="w-4 h-4" />
              <span>Exporter PDF</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestAccess}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-[#dea400] hover:bg-[#f0b400] text-[#0e1b4d] text-xs font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Accès Étudiant</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0e1b4d] px-4 py-4 space-y-2">
          <nav
            aria-label={
              isAuthenticated
                ? "Navigation mobile"
                : "Navigation publique mobile"
            }
            className="space-y-1"
          >
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className={`w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium flex items-center justify-between transition-colors ${
                  item.isActive
                    ? "bg-white/10 text-[#dea400] font-semibold"
                    : "text-white/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.isActive && (
                  <ChevronRight className="w-4 h-4 text-[#dea400]" />
                )}
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportPdf();
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#dea400] text-[#0e1b4d] text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Exporter PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLockPortal();
                  }}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-white/25 text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-white/10"
                >
                  <Lock className="w-4 h-4" />
                  <span>Verrouiller le portail</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onRequestAccess();
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#dea400] text-[#0e1b4d] text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>Accès Étudiant IFT</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
