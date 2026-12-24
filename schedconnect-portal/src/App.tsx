import { useCallback, useEffect, useState } from 'react';
import { AccessGate } from './components/AccessGate.tsx';
import { AnnouncementsView } from './components/AnnouncementsView.tsx';
import { Footer } from './components/Footer.tsx';
import { HelpView } from './components/HelpView.tsx';
import { HeroCarousel } from './components/HeroCarousel.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { AboutSection } from './components/institution/AboutSection.tsx';
import { HighlightsBanner } from './components/institution/HighlightsBanner.tsx';
import { FormationsSection } from './components/institution/FormationsSection.tsx';
import { AdmissionsSection } from './components/institution/AdmissionsSection.tsx';
import { ActivitesSection } from './components/institution/ActivitesSection.tsx';
import { LocalisationSection } from './components/institution/LocalisationSection.tsx';
import { ScheduleView } from './components/ScheduleView.tsx';
import { SessionDetailModal } from './components/SessionDetailModal.tsx';
import { TopBar, type PortalTab, type PublicSectionAnchor } from './components/TopBar.tsx';
import { exportSchedulePdf } from './utils/exportSchedulePdf.ts';
import type {
  CourseSession,
  CourseType,
  PortalData,
  PublicInstitutionPayload,
  RoleMode,
} from './types/portal.ts';

const SECTION_ID_BY_ANCHOR: Record<PublicSectionAnchor, string> = {
  formations: 'mentions',
  admissions: 'admissions',
  activites: 'activites',
  localisation: 'localisation',
};

const TAB_PATHS: Record<PortalTab, string> = {
  discover: '/accueil',
  schedule: '/schedule',
  announcements: '/announcements',
  history: '/history',
  help: '/help',
};

const SECTION_PATHS: Record<PublicSectionAnchor, string> = {
  formations: '/formations',
  admissions: '/admissions',
  activites: '/activites',
  localisation: '/localisation',
};

const PROTECTED_TABS: PortalTab[] = ['schedule', 'announcements', 'history'];

function pathForRoute(
  tab: PortalTab,
  section: PublicSectionAnchor | null,
): string {
  if (tab === 'discover') {
    return section ? SECTION_PATHS[section] : '/';
  }
  return TAB_PATHS[tab];
}

function parseRoute(pathname: string): {
  tab: PortalTab;
  section: PublicSectionAnchor | null;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { tab: 'discover', section: null };

  const sectionEntry = (
    Object.entries(SECTION_PATHS) as Array<[PublicSectionAnchor, string]>
  ).find(([, path]) => path === clean);
  if (sectionEntry) return { tab: 'discover', section: sectionEntry[0] };

  const tabEntry = (
    Object.entries(TAB_PATHS) as Array<[PortalTab, string]>
  ).find(([, path]) => path !== '/' && path === clean);
  if (tabEntry) return { tab: tabEntry[0], section: null };

  return { tab: 'discover', section: null };
}

export default function App() {
  // Jeton Bearer conservé uniquement en mémoire React (jamais dans localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [showAccessGate, setShowAccessGate] = useState(false);

  // Données publiques (toujours accessibles pour bacheliers, parents, visiteurs)
  const [publicData, setPublicData] = useState<PublicInstitutionPayload | null>(null);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  // Données protégées (accessibles uniquement après saisie du code d'accès IFT)
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>(
    () => parseRoute(window.location.pathname).tab,
  );
  // Section publique actuellement visible (scroll-spy) ; null = haut de page.
  const [activeSection, setActiveSection] = useState<PublicSectionAnchor | null>(
    () => parseRoute(window.location.pathname).section,
  );
  const [roleMode, setRoleMode] = useState<RoleMode>('student');
  const [selectedWeekId, setSelectedWeekId] = useState('w-curr');
  const [selectedMentionId, setSelectedMentionId] = useState('info');
  const [selectedLevelId, setSelectedLevelId] = useState('L3');
  const [selectedTeacherId, setSelectedTeacherId] = useState('t1');
  const [selectedCourseType, setSelectedCourseType] = useState<'ALL' | CourseType>('ALL');
  const [selectedRoomId, setSelectedRoomId] = useState('ALL');
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState<CourseSession | null>(null);

  const isAuthenticated = Boolean(authToken);

  // Navigation centralisée : met à jour l'état ET l'URL (History API).
  const navigate = useCallback(
    (
      tab: PortalTab,
      section: PublicSectionAnchor | null,
      opts?: { replace?: boolean; scroll?: 'top' | 'section' | 'none' },
    ) => {
      const { replace = false, scroll = 'none' } = opts ?? {};
      setActiveTab(tab);
      setActiveSection(section);

      const path = pathForRoute(tab, section);
      if (window.location.pathname !== path) {
        if (replace) {
          window.history.replaceState({}, '', path);
        } else {
          window.history.pushState({}, '', path);
        }
      }

      if (scroll === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (scroll === 'section' && section) {
        const id = SECTION_ID_BY_ANCHOR[section];
        window.setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 60);
      }
    },
    [],
  );

  const loadPublicData = useCallback(async () => {
    setPublicLoading(true);
    setPublicError(null);
    try {
      const response = await fetch('/api/public/institution');
      if (!response.ok) {
        throw new Error('Impossible de charger les informations de l’établissement.');
      }
      const data = (await response.json()) as PublicInstitutionPayload;
      setPublicData(data);
    } catch (err) {
      setPublicError(
        err instanceof Error
          ? err.message
          : 'Erreur de chargement de la présentation IFT.'
      );
    } finally {
      setPublicLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const loadPortalData = useCallback(
    async (token: string) => {
      setDataLoading(true);
      setDataError(null);
      try {
        const response = await fetch('/api/portal/bootstrap', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.status === 401) {
          setAuthToken(null);
          setPortalData(null);
          navigate('discover', null, { replace: true, scroll: 'top' });
          return;
        }
        if (!response.ok) {
          throw new Error('Erreur lors du chargement des données académiques.');
        }
        const data = (await response.json()) as PortalData;
        setPortalData(data);

        const currentWeek = data.weeks.find((w) => w.isCurrent) ?? data.weeks[0];
        if (currentWeek) {
          setSelectedWeekId(currentWeek.id);
        }
        if (data.access?.mentionId) {
          setSelectedMentionId(data.access.mentionId);
        } else if (data.mentions[0]) {
          setSelectedMentionId(data.mentions[0].id);
        }
        if (data.access?.niveauId) {
          setSelectedLevelId(data.access.niveauId);
        }
        if (data.teachers[0]) {
          setSelectedTeacherId(data.teachers[0].id);
        }
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : 'Impossible de charger les données du portail.'
        );
      } finally {
        setDataLoading(false);
      }
    },
    [navigate]
  );

  const handleAuthenticated = useCallback(
    (token: string) => {
      setAuthToken(token);
      setShowAccessGate(false);
      navigate('schedule', null, { scroll: 'top' });
      void loadPortalData(token);
    },
    [loadPortalData, navigate]
  );

  const handleLockPortal = useCallback(() => {
    setAuthToken(null);
    setPortalData(null);
    setSelectedSession(null);
    setShowAccessGate(false);
    navigate('discover', null, { replace: true, scroll: 'top' });
  }, [navigate]);

  const handleSelectTab = useCallback(
    (tab: PortalTab) => {
      if (!isAuthenticated && PROTECTED_TABS.includes(tab)) {
        setShowAccessGate(true);
        return;
      }
      navigate(tab, null, { scroll: 'top' });
    },
    [isAuthenticated, navigate]
  );

  const handleNavigatePublicSection = useCallback(
    (anchor: PublicSectionAnchor) => {
      navigate('discover', anchor, { scroll: 'top' });
    },
    [navigate]
  );

  // Bouton Précédent / Suivant du navigateur.
  useEffect(() => {
    const onPopState = () => {
      const route = parseRoute(window.location.pathname);
      if (!isAuthenticated && PROTECTED_TABS.includes(route.tab)) {
        navigate('discover', null, { replace: true, scroll: 'top' });
        return;
      }
      navigate(route.tab, route.section, {
        scroll: route.section ? 'section' : 'top',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isAuthenticated, navigate]);

  // Redirection initiale : lien profond protégé sans authentification -> accueil,
  // et normalisation de la racine « / » vers « /accueil ».
  useEffect(() => {
    if (!isAuthenticated && PROTECTED_TABS.includes(activeTab)) {
      navigate('discover', null, { replace: true, scroll: 'top' });
      return;
    }
    if (window.location.pathname === '/') {
      navigate('discover', null, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lien profond vers une section : scroller une fois les données chargées.
  const handleExportPdf = useCallback(() => {
    if (!isAuthenticated || !portalData) {
      setShowAccessGate(true);
      return;
    }
    exportSchedulePdf({
      data: portalData,
      roleMode,
      weekId: selectedWeekId,
      mentionId: selectedMentionId,
      levelId: selectedLevelId,
      teacherId: selectedTeacherId,
      selectedType: selectedCourseType,
      selectedRoomId,
      searchQuery: scheduleSearchQuery,
    });
  }, [
    isAuthenticated,
    portalData,
    roleMode,
    selectedWeekId,
    selectedMentionId,
    selectedLevelId,
    selectedTeacherId,
    selectedCourseType,
    selectedRoomId,
    scheduleSearchQuery,
  ]);

  const handleOpenWeekFromHistory = useCallback(
    (weekId: string) => {
      setSelectedWeekId(weekId);
      navigate('schedule', null, { scroll: 'top' });
    },
    [navigate]
  );

  const handleDownloadWeekPdf = useCallback(
    (weekId: string) => {
      if (!isAuthenticated || !portalData) {
        setShowAccessGate(true);
        return;
      }
      setSelectedWeekId(weekId);
      exportSchedulePdf({
        data: portalData,
        roleMode,
        weekId,
        mentionId: selectedMentionId,
        levelId: selectedLevelId,
        teacherId: selectedTeacherId,
      });
    },
    [
      isAuthenticated,
      portalData,
      roleMode,
      selectedMentionId,
      selectedLevelId,
      selectedTeacherId,
    ]
  );

  const handleOpenMentionSchedule = useCallback(
    (mentionId: string) => {
      if (!isAuthenticated) {
        setShowAccessGate(true);
        return;
      }
      setRoleMode('student');
      setSelectedMentionId(mentionId);
      navigate('schedule', null, { scroll: 'top' });
    },
    [isAuthenticated, navigate]
  );

  // Écran d'accès par code (uniquement lorsque l'utilisateur demande à entrer dans l'espace étudiant)
  if (!isAuthenticated && showAccessGate) {
    return (
      <AccessGate
        onAuthenticated={handleAuthenticated}
        onBackToPublic={() => setShowAccessGate(false)}
      />
    );
  }

  if (publicLoading && !publicData) {
    return (
      <div className="min-h-screen bg-[#f5f7fc] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-xl font-bold text-[#19256c]">SchedConnect</p>
          <p className="text-sm text-[#64748b]">Chargement du portail IFT…</p>
        </div>
      </div>
    );
  }

  if (publicError || !publicData) {
    return (
      <div className="min-h-screen bg-[#f5f7fc] flex items-center justify-center p-6">
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="font-display text-lg font-bold text-[#19256c]">
            Chargement interrompu
          </p>
          <p className="text-sm text-[#64748b]">
            {publicError || 'Impossible de contacter le serveur de l’établissement.'}
          </p>
          <button
            type="button"
            onClick={() => void loadPublicData()}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] text-white text-xs font-semibold"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const activeSessionTeacher =
    selectedSession && portalData
      ? portalData.teachers.find((t) => t.id === selectedSession.teacherId)
      : undefined;
  const activeSessionRoom =
    selectedSession && portalData
      ? portalData.rooms.find((r) => r.id === selectedSession.roomId)
      : undefined;
  const activeSessionMention =
    selectedSession && portalData
      ? portalData.mentions.find((m) => m.id === selectedSession.mentionId)
      : undefined;
  const activeSessionLevel =
    selectedSession && portalData
      ? portalData.levels.find((l) => l.id === selectedSession.levelId)
      : undefined;

  const isProtectedTab =
    activeTab === 'schedule' || activeTab === 'announcements' || activeTab === 'history';

  return (
    <div className="min-h-screen bg-[#f5f7fc] text-[#19256c] flex flex-col">
      <TopBar
        isAuthenticated={isAuthenticated}
        activeTab={activeTab}
        activeSection={activeSection}
        onSelectTab={handleSelectTab}
        onNavigatePublicSection={handleNavigatePublicSection}
        onRequestAccess={() => setShowAccessGate(true)}
        onExportPdf={handleExportPdf}
        onLockPortal={handleLockPortal}
      />

      {activeTab === 'discover' && activeSection === null && (
        <HeroCarousel
          institutionInfo={publicData.institutionInfo}
          admissions={publicData.admissions}
          isAuthenticated={isAuthenticated}
          onScrollToSection={(sectionId) =>
            handleNavigatePublicSection(
              sectionId === 'mentions' ? 'formations' : sectionId,
            )
          }
          onRequestStudentAccess={() => setShowAccessGate(true)}
          onOpenSchedule={() => handleSelectTab('schedule')}
        />
      )}

      {activeTab === 'discover' && activeSection === null && (
        <HighlightsBanner
          institutionInfo={publicData.institutionInfo}
          mentionsCount={publicData.mentions.length}
        />
      )}

      <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {isAuthenticated && isProtectedTab && (dataLoading || !portalData) ? (
          dataError ? (
            <div className="bg-white border border-[#e2e8f0] rounded-xl p-8 text-center space-y-4">
              <p className="font-display text-lg font-bold text-[#19256c]">
                Chargement interrompu
              </p>
              <p className="text-sm text-[#64748b]">{dataError}</p>
              <button
                type="button"
                onClick={() => authToken && void loadPortalData(authToken)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] text-white text-xs font-semibold"
              >
                Réessayer
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-[#e2e8f0]/70 rounded-lg animate-pulse" />
              <div className="h-24 w-full bg-white border border-[#e2e8f0] rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-64 bg-white border border-[#e2e8f0] rounded-xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          )
        ) : (
          <>
            {activeTab === 'discover' && activeSection === null && (
              <AboutSection
                institutionInfo={publicData.institutionInfo}
                mentionsCount={publicData.mentions.length}
                onNavigateFormations={() =>
                  handleNavigatePublicSection('formations')
                }
                onNavigateAdmissions={() =>
                  handleNavigatePublicSection('admissions')
                }
                onNavigateActivites={() =>
                  handleNavigatePublicSection('activites')
                }
              />
            )}

            {activeTab === 'discover' && activeSection === 'formations' && (
              <FormationsSection
                mentions={publicData.mentions}
                institutionInfo={publicData.institutionInfo}
                isAuthenticated={isAuthenticated}
                onOpenMentionSchedule={handleOpenMentionSchedule}
                onRequestDossiers={() =>
                  handleNavigatePublicSection('admissions')
                }
              />
            )}

            {activeTab === 'discover' && activeSection === 'admissions' && (
              <AdmissionsSection
                admissions={publicData.admissions}
                mentions={publicData.mentions}
                onNavigateLocalisation={() =>
                  handleNavigatePublicSection('localisation')
                }
              />
            )}

            {activeTab === 'discover' && activeSection === 'activites' && (
              <ActivitesSection events={publicData.events} />
            )}

            {activeTab === 'discover' && activeSection === 'localisation' && (
              <LocalisationSection
                institutionInfo={publicData.institutionInfo}
              />
            )}

            {isAuthenticated && portalData && activeTab === 'schedule' && (
              <ScheduleView
                data={portalData}
                roleMode={roleMode}
                onChangeRoleMode={setRoleMode}
                selectedWeekId={selectedWeekId}
                onChangeWeekId={setSelectedWeekId}
                selectedMentionId={selectedMentionId}
                onChangeMentionId={setSelectedMentionId}
                selectedLevelId={selectedLevelId}
                onChangeLevelId={setSelectedLevelId}
                selectedTeacherId={selectedTeacherId}
                onChangeTeacherId={setSelectedTeacherId}
                selectedType={selectedCourseType}
                onChangeType={setSelectedCourseType}
                selectedRoomId={selectedRoomId}
                onChangeRoomId={setSelectedRoomId}
                searchQuery={scheduleSearchQuery}
                onChangeSearchQuery={setScheduleSearchQuery}
                onSelectSession={setSelectedSession}
                onExportPdf={handleExportPdf}
                onOpenHistory={() => handleSelectTab('history')}
                onOpenAnnouncements={() => handleSelectTab('announcements')}
              />
            )}

            {isAuthenticated && portalData && activeTab === 'announcements' && (
              <AnnouncementsView
                announcements={portalData.announcements}
                institutionName={portalData.institutionName}
                onBackToSchedule={() => handleSelectTab('schedule')}
                onOpenAnnouncement={(id) => {
                  if (!authToken) return;
                  void fetch(`/api/portal/announcements/${id}/view`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${authToken}` },
                  }).catch(() => undefined);
                }}
              />
            )}

            {isAuthenticated && portalData && activeTab === 'history' && (
              <HistoryView
                weeks={portalData.weeks}
                sessions={portalData.sessions}
                institutionName={portalData.institutionName}
                onOpenWeekSchedule={handleOpenWeekFromHistory}
                onDownloadWeekPdf={handleDownloadWeekPdf}
                onBackToSchedule={() => handleSelectTab('schedule')}
              />
            )}

            {activeTab === 'help' && (
              <HelpView
                articles={publicData.helpArticles}
                institutionName={publicData.institutionName}
                institutionInfo={publicData.institutionInfo}
                admissions={publicData.admissions}
                isAuthenticated={isAuthenticated}
                onNavigatePublicSection={handleNavigatePublicSection}
                onLockPortal={handleLockPortal}
                onRequestAccess={() => setShowAccessGate(true)}
              />
            )}
          </>
        )}
      </main>

      <Footer
        institutionName={publicData.institutionName}
        institutionInfo={publicData.institutionInfo}
        admissionsEmail={publicData.admissions.depositOffice.email}
        isAuthenticated={isAuthenticated}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onNavigatePublicSection={handleNavigatePublicSection}
        onRequestAccess={() => setShowAccessGate(true)}
        onLockPortal={handleLockPortal}
      />

      <SessionDetailModal
        session={selectedSession}
        mention={activeSessionMention}
        level={activeSessionLevel}
        teacher={activeSessionTeacher}
        room={activeSessionRoom}
        onClose={() => setSelectedSession(null)}
      />
    </div>
  );
}
