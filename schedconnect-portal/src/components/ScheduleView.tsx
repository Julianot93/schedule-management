import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  Download,
  GraduationCap,
  History,
  LayoutGrid,
  List,
  MapPin,
  Megaphone,
  RotateCcw,
  Search,
  User,
} from 'lucide-react';
import type {
  CourseSession,
  CourseType,
  DayKey,
  PortalData,
  RoleMode,
} from '../types/portal.ts';

const DAYS_ORDER: DayKey[] = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
];

const SHORT_DAYS: Record<DayKey, string> = {
  Lundi: 'Lun',
  Mardi: 'Mar',
  Mercredi: 'Mer',
  Jeudi: 'Jeu',
  Vendredi: 'Ven',
  Samedi: 'Sam',
  Dimanche: 'Dim',
};

const COURSE_TYPES: Array<{ value: 'ALL' | CourseType; label: string }> = [
  { value: 'ALL', label: 'Tous' },
  { value: 'CM', label: 'CM' },
  { value: 'TD', label: 'TD' },
  { value: 'TP', label: 'TP' },
  { value: 'Examen', label: 'Examen' },
];

interface ScheduleViewProps {
  data: PortalData;
  roleMode: RoleMode;
  onChangeRoleMode: (mode: RoleMode) => void;
  selectedWeekId: string;
  onChangeWeekId: (weekId: string) => void;
  selectedMentionId: string;
  onChangeMentionId: (mentionId: string) => void;
  selectedLevelId: string;
  onChangeLevelId: (levelId: string) => void;
  selectedTeacherId: string;
  onChangeTeacherId: (teacherId: string) => void;
  selectedType: 'ALL' | CourseType;
  onChangeType: (type: 'ALL' | CourseType) => void;
  selectedRoomId: string;
  onChangeRoomId: (roomId: string) => void;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onSelectSession: (session: CourseSession) => void;
  onExportPdf: () => void;
  onOpenHistory: () => void;
  onOpenAnnouncements: () => void;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  return (h || 0) * 60 + (m || 0);
}

function computeTotalHours(sessions: CourseSession[]): string {
  const totalMinutes = sessions.reduce(
    (acc, s) => acc + Math.max(0, parseMinutes(s.endTime) - parseMinutes(s.startTime)),
    0
  );
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}h${String(mins).padStart(2, '0')}` : `${hours}h`;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  data,
  roleMode,
  onChangeRoleMode,
  selectedWeekId,
  onChangeWeekId,
  selectedMentionId,
  onChangeMentionId,
  selectedLevelId,
  onChangeLevelId,
  selectedTeacherId,
  onChangeTeacherId,
  selectedType,
  onChangeType,
  selectedRoomId,
  onChangeRoomId,
  searchQuery,
  onChangeSearchQuery,
  onSelectSession,
  onExportPdf,
  onOpenHistory,
  onOpenAnnouncements,
}) => {
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');
  const [mobileDay, setMobileDay] = useState<DayKey>('Lundi');

  const teachersById = useMemo(
    () => new Map(data.teachers.map((t) => [t.id, t])),
    [data.teachers]
  );
  const roomsById = useMemo(
    () => new Map(data.rooms.map((r) => [r.id, r])),
    [data.rooms]
  );
  const mentionsById = useMemo(
    () => new Map(data.mentions.map((m) => [m.id, m])),
    [data.mentions]
  );
  const levelsById = useMemo(
    () => new Map(data.levels.map((l) => [l.id, l])),
    [data.levels]
  );

  const currentWeek = useMemo(
    () => data.weeks.find((w) => w.isCurrent) ?? data.weeks[0],
    [data.weeks]
  );

  const selectedWeek = useMemo(
    () => data.weeks.find((w) => w.id === selectedWeekId) ?? data.weeks[0],
    [data.weeks, selectedWeekId]
  );

  const activeAndUpcomingWeeks = useMemo(
    () => data.weeks.filter((w) => w.isCurrent || w.label.includes('À venir')),
    [data.weeks]
  );

  const archivedWeeks = useMemo(
    () => data.weeks.filter((w) => !w.isCurrent && !w.label.includes('À venir')),
    [data.weeks]
  );

  const isArchiveWeek =
    Boolean(selectedWeek) &&
    !selectedWeek.isCurrent &&
    !selectedWeek.label.includes('À venir');

  const activeTeacher = teachersById.get(selectedTeacherId);
  const activeMention = mentionsById.get(selectedMentionId);
  const activeLevel = levelsById.get(selectedLevelId);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.sessions
      .filter((s) => {
        if (s.weekId !== selectedWeekId) return false;
        if (roleMode === 'student') {
          if (s.mentionId !== selectedMentionId) return false;
          if (s.levelId !== selectedLevelId) return false;
        } else {
          if (s.teacherId !== selectedTeacherId) return false;
        }
        if (selectedType !== 'ALL' && s.type !== selectedType) return false;
        if (selectedRoomId !== 'ALL' && s.roomId !== selectedRoomId) return false;
        if (q) {
          const teacherName = teachersById.get(s.teacherId)?.name.toLowerCase() ?? '';
          const roomName = roomsById.get(s.roomId)?.name.toLowerCase() ?? '';
          const match =
            s.title.toLowerCase().includes(q) ||
            s.courseCode.toLowerCase().includes(q) ||
            teacherName.includes(q) ||
            roomName.includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dayDiff = DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return parseMinutes(a.startTime) - parseMinutes(b.startTime);
      });
  }, [
    data.sessions,
    selectedWeekId,
    roleMode,
    selectedMentionId,
    selectedLevelId,
    selectedTeacherId,
    selectedType,
    selectedRoomId,
    searchQuery,
    teachersById,
    roomsById,
  ]);

  const sessionsByDay = useMemo(() => {
    const grouped = new Map<DayKey, CourseSession[]>();
    for (const day of DAYS_ORDER) grouped.set(day, []);
    for (const s of filteredSessions) {
      grouped.get(s.day)?.push(s);
    }
    return grouped;
  }, [filteredSessions]);

  const totalHoursLabel = useMemo(
    () => computeTotalHours(filteredSessions),
    [filteredSessions]
  );

  const hasActiveFilters =
    selectedType !== 'ALL' || selectedRoomId !== 'ALL' || searchQuery.trim() !== '';

  const resetFilters = () => {
    onChangeType('ALL');
    onChangeRoomId('ALL');
    onChangeSearchQuery('');
  };

  const recentAnnouncements = useMemo(
    () => data.announcements.slice(0, 3),
    [data.announcements]
  );

  const renderSessionCard = (session: CourseSession, compact = false) => {
    const teacher = teachersById.get(session.teacherId);
    const room = roomsById.get(session.roomId);
    const mention = mentionsById.get(session.mentionId);
    const isEvaluation = session.type === 'Examen' || session.status === 'Évaluation';
    const isModified = session.status === 'Salle modifiée' || session.status === 'Rattrapage';

    return (
      <button
        key={session.id}
        type="button"
        onClick={() => onSelectSession(session)}
        className={`w-full text-left rounded-xl border transition-all duration-150 p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c] print-break-avoid ${
          isEvaluation
            ? 'bg-amber-50/75 border-[#dea400]/70 hover:border-[#dea400] hover:shadow-sm'
            : 'bg-white border-[#e2e8f0] hover:border-[#dea400] hover:shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-[#64748b]">
          <span className="font-mono-tabular font-semibold text-[#9a6f00]">
            {session.startTime} – {session.endTime}
          </span>
          <span className="font-mono-tabular font-semibold text-[#19256c]">
            {session.type} · {session.courseCode}
          </span>
        </div>

        <h3
          className={`mt-1.5 font-display font-bold text-[#19256c] leading-snug tracking-tight ${
            compact ? 'text-[15px]' : 'text-base'
          }`}
        >
          {session.title}
        </h3>

        <div className="mt-2.5 space-y-1 text-xs text-[#64748b]">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#19256c]/70 shrink-0" />
            <span className="truncate">{room?.name ?? session.roomId}</span>
          </div>

          {roleMode === 'student' ? (
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#19256c]/70 shrink-0" />
              <span className="truncate">{teacher?.name ?? session.teacherId}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#19256c]/70 shrink-0" />
              <span className="truncate">
                {mention?.shortName ?? session.mentionId} · {session.levelId}
                {session.groupLabel ? ` (${session.groupLabel})` : ''}
              </span>
            </div>
          )}
        </div>

        {(isModified || isEvaluation) && (
          <div className="mt-2.5 pt-2 border-t border-[#e2e8f0] flex items-center gap-1.5 text-xs font-semibold text-[#9a6f00]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{session.status}</span>
          </div>
        )}
      </button>
    );
  };

  return (
    <section className="space-y-6">
      {/* En-tête imprimable uniquement lors de l'export PDF */}
      <div className="hidden print-only pb-4 mb-4 border-b-2 border-[#19256c]">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-xs tracking-wide text-[#64748b]">
              {data.institutionName} · {data.academicYear} · {data.semesterLabel}
            </p>
            <h1 className="text-2xl font-display font-bold text-[#19256c] mt-1">
              {roleMode === 'student'
                ? `Emploi du temps — ${activeMention?.name ?? ''} (${activeLevel?.code ?? ''})`
                : `Planning Enseignant — ${activeTeacher?.name ?? ''}`}
            </h1>
          </div>
          <div className="text-right text-xs text-[#64748b] tabular-nums shrink-0">
            <p className="font-semibold text-[#19256c]">{selectedWeek?.dateRange}</p>
            <p>
              {selectedWeek?.versionNumber} · {filteredSessions.length} séances ({totalHoursLabel})
            </p>
          </div>
        </div>
      </div>

      {/* En-tête éditorial & actions rapides de l'espace */}
      <div className="no-print flex flex-col xl:flex-row xl:items-end justify-between gap-5 pb-6 border-b border-[#e2e8f0]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
            {data.institutionName} · {data.academicYear} · {data.semesterLabel}
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            {roleMode === 'student'
              ? 'Espace Étudiant — Emplois du temps'
              : 'Espace Enseignant — Planning des cours'}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#19256c]/85 leading-relaxed">
            {selectedWeek?.dateRange} · Publié le {selectedWeek?.publishedAt} ·{' '}
            <span className="font-mono-tabular text-[#19256c] font-semibold">
              {filteredSessions.length} séance{filteredSessions.length > 1 ? 's' : ''} ({totalHoursLabel})
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sélecteur Étudiant / Enseignant */}
          <div
            role="group"
            aria-label="Mode de consultation"
            className="inline-flex items-center p-1 bg-white border border-[#e2e8f0] rounded-xl"
          >
            <button
              type="button"
              onClick={() => onChangeRoleMode('student')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                roleMode === 'student'
                  ? 'bg-[#19256c] text-white'
                  : 'text-[#64748b] hover:text-[#19256c]'
              }`}
            >
              Espace Étudiant
            </button>
            <button
              type="button"
              onClick={() => onChangeRoleMode('teacher')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                roleMode === 'teacher'
                  ? 'bg-[#19256c] text-white'
                  : 'text-[#64748b] hover:text-[#19256c]'
              }`}
            >
              Espace Enseignant
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#e2e8f0] hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <History className="w-3.5 h-3.5 text-[#19256c]" />
            <span>Historique ({archivedWeeks.length} archives)</span>
          </button>

          <button
            type="button"
            onClick={onOpenAnnouncements}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#e2e8f0] hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Megaphone className="w-3.5 h-3.5 text-[#9a6f00]" />
            <span>Annonces ({data.announcements.length})</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#dea400]" />
            <span>Télécharger PDF</span>
          </button>
        </div>
      </div>

      {/* Panneau de filtres */}
      <div className="no-print bg-white border border-[#e2e8f0] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Sélecteur de semaine (avec séparation claire En cours / Anciens emplois du temps) */}
          <div>
            <label
              htmlFor="week-select"
              className="block text-xs font-semibold text-[#19256c] mb-1.5"
            >
              Semaine (actuelle ou archive)
            </label>
            <select
              id="week-select"
              value={selectedWeekId}
              onChange={(e) => onChangeWeekId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
            >
              <optgroup label="Semaine en cours & à venir">
                {activeAndUpcomingWeeks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label} ({w.dateRange})
                  </option>
                ))}
              </optgroup>
              {archivedWeeks.length > 0 && (
                <optgroup label="Anciens emplois du temps (Archives)">
                  {archivedWeeks.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label} ({w.dateRange})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {roleMode === 'student' ? (
            <>
              <div>
                <label
                  htmlFor="mention-select"
                  className="block text-xs font-semibold text-[#19256c] mb-1.5"
                >
                  Mention
                </label>
                <select
                  id="mention-select"
                  value={selectedMentionId}
                  onChange={(e) => onChangeMentionId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
                >
                  {data.mentions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.shortName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="level-select"
                  className="block text-xs font-semibold text-[#19256c] mb-1.5"
                >
                  Niveau d’études
                </label>
                <select
                  id="level-select"
                  value={selectedLevelId}
                  onChange={(e) => onChangeLevelId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
                >
                  {data.levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.code} — {lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="sm:col-span-2">
              <label
                htmlFor="teacher-select"
                className="block text-xs font-semibold text-[#19256c] mb-1.5"
              >
                Enseignant
              </label>
              <select
                id="teacher-select"
                value={selectedTeacherId}
                onChange={(e) => onChangeTeacherId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              >
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.department}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Recherche directe */}
          <div>
            <label
              htmlFor="course-search"
              className="block text-xs font-semibold text-[#19256c] mb-1.5"
            >
              Rechercher un cours ou enseignant
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="course-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                placeholder="Matière, code, enseignant…"
                className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              />
            </div>
          </div>
        </div>

        {/* Barre secondaire : Type de cours + Filtre Salle + Réinitialiser + Vue Grille/Liste */}
        <div className="pt-3 border-t border-[#e2e8f0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#64748b]">Type :</span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#f5f7fc] border border-[#e2e8f0] rounded-lg">
                {COURSE_TYPES.map((ct) => {
                  const active = selectedType === ct.value;
                  return (
                    <button
                      key={ct.value}
                      type="button"
                      onClick={() => onChangeType(ct.value)}
                      className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#19256c] text-white'
                          : 'text-[#64748b] hover:text-[#19256c]'
                      }`}
                    >
                      {ct.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="room-select" className="text-xs font-medium text-[#64748b]">
                Salle :
              </label>
              <select
                id="room-select"
                value={selectedRoomId}
                onChange={(e) => onChangeRoomId(e.target.value)}
                className="min-h-[38px] px-2.5 py-1 text-xs font-medium bg-[#f5f7fc] border border-[#e2e8f0] rounded-lg text-[#19256c] focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
              >
                <option value="ALL">Toutes les salles</option>
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-[#19256c] hover:text-[#9a6f00] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1 p-1 bg-[#f5f7fc] border border-[#e2e8f0] rounded-lg self-end lg:self-auto">
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewLayout === 'grid'
                  ? 'bg-white text-[#19256c] shadow-sm'
                  : 'text-[#64748b] hover:text-[#19256c]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grille</span>
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('list')}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                viewLayout === 'list'
                  ? 'bg-white text-[#19256c] shadow-sm'
                  : 'text-[#64748b] hover:text-[#19256c]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Liste</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bandeau contextuel lorsque l'on consulte un ancien emploi du temps ou une semaine à venir */}
      {selectedWeek && !selectedWeek.isCurrent && (
        <div className="no-print px-4 py-3 rounded-xl bg-amber-50/75 border border-[#dea400]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-start sm:items-center gap-2.5 text-[#19256c]">
            <History className="w-4 h-4 text-[#9a6f00] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="font-semibold">
                {isArchiveWeek
                  ? 'Consultation d’un ancien emploi du temps'
                  : 'Consultation d’une semaine à venir'}
                {' · '}
              </strong>
              <span className="text-[#64748b]">
                {selectedWeek.label} ({selectedWeek.dateRange} · {selectedWeek.versionNumber})
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {currentWeek && (
              <button
                type="button"
                onClick={() => onChangeWeekId(currentWeek.id)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold whitespace-nowrap transition-colors"
              >
                Revenir à la semaine en cours
              </button>
            )}
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#e2e8f0] hover:border-[#dea400] text-[#19256c] text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Voir tout l’historique
            </button>
          </div>
        </div>
      )}

      {/* Bandeau résumé Enseignant (séances à venir et spécialité) */}
      {roleMode === 'teacher' && activeTeacher && (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
              {activeTeacher.title} · {activeTeacher.department}
            </p>
            <h2 className="font-display text-xl font-bold text-[#19256c] tracking-tight mt-0.5">
              {activeTeacher.name}
            </h2>
            <p className="text-sm text-[#19256c]/85 leading-relaxed mt-1">{activeTeacher.specialty}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <p className="text-xs text-[#64748b]">Séances sur la période</p>
              <p className="font-mono-tabular text-lg font-bold text-[#19256c]">
                {filteredSessions.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748b]">Volume horaire</p>
              <p className="font-mono-tabular text-lg font-bold text-[#19256c]">
                {totalHoursLabel}
              </p>
            </div>
            {filteredSessions[0] && (
              <div>
                <p className="text-xs text-[#64748b]">Prochaine séance</p>
                <p className="text-sm font-semibold text-[#19256c]">
                  {filteredSessions[0].day} · {filteredSessions[0].startTime} (
                  {roomsById.get(filteredSessions[0].roomId)?.name})
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Note de publication de la semaine */}
      {selectedWeek && (
        <div className="no-print px-4 py-3 rounded-xl bg-white border border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-start sm:items-center gap-2 text-[#19256c]">
            <Calendar className="w-4 h-4 text-[#9a6f00] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="font-semibold">Note d’édition :</strong>{' '}
              <span className="text-[#64748b]">{selectedWeek.changeSummary}</span>
            </span>
          </div>
          <span className="font-mono-tabular text-xs text-[#64748b] shrink-0">
            {selectedWeek.versionNumber}
          </span>
        </div>
      )}

      {/* État vide */}
      {filteredSessions.length === 0 ? (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center">
          <p className="font-display text-lg font-bold text-[#19256c]">
            Aucune séance trouvée pour cette sélection
          </p>
          <p className="mt-2 text-sm text-[#64748b] max-w-md mx-auto">
            Modifiez la semaine, la mention, le niveau ou réinitialisez les filtres de recherche pour afficher la grille complète.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#131d56] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser les filtres</span>
              </button>
            )}
            {currentWeek && selectedWeekId !== currentWeek.id && (
              <button
                type="button"
                onClick={() => onChangeWeekId(currentWeek.id)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white border border-[#e2e8f0] hover:border-[#dea400] text-[#19256c] text-xs font-semibold transition-colors"
              >
                Afficher la semaine en cours
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Vue Mobile : sélecteur de jour tactile + cartes chronologiques */}
          <div className="md:hidden no-print space-y-4">
            <div
              role="tablist"
              aria-label="Jours de la semaine"
              className="grid grid-cols-6 gap-1.5 bg-white border border-[#e2e8f0] rounded-xl p-1.5"
            >
              {DAYS_ORDER.map((day) => {
                const count = sessionsByDay.get(day)?.length ?? 0;
                const active = mobileDay === day;
                return (
                  <button
                    key={day}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setMobileDay(day)}
                    className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center text-xs transition-colors ${
                      active
                        ? 'bg-[#19256c] text-white font-semibold'
                        : 'text-[#64748b] hover:bg-[#f5f7fc] hover:text-[#19256c]'
                    }`}
                  >
                    <span>{SHORT_DAYS[day]}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'text-[#dea400]' : 'text-[#64748b]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {(sessionsByDay.get(mobileDay) ?? []).length === 0 ? (
                <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 text-center text-sm text-[#64748b]">
                  Aucun cours programmé le {mobileDay.toLowerCase()}.
                </div>
              ) : (
                (sessionsByDay.get(mobileDay) ?? []).map((session) =>
                  renderSessionCard(session, false)
                )
              )}
            </div>
          </div>

          {/* Vue Desktop & Export PDF : Grille hebdomadaire 6 jours ou Liste */}
          <div className="hidden md:block print:block">
            {viewLayout === 'grid' ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 print:grid-cols-6 gap-3.5 items-stretch">
                {DAYS_ORDER.map((day) => {
                  const daySessions = sessionsByDay.get(day) ?? [];
                  const dayHours = computeTotalHours(daySessions);
                  return (
                    <div
                      key={day}
                      className="bg-[#f5f7fc] print:bg-white border border-[#e2e8f0] rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="px-3.5 py-2.5 bg-white border-b border-[#e2e8f0] flex items-center justify-between">
                        <h2 className="font-display text-sm font-bold text-[#19256c]">
                          {day}
                        </h2>
                        <span className="font-mono-tabular text-xs text-[#64748b]">
                          {daySessions.length > 0 ? `${daySessions.length} · ${dayHours}` : '0'}
                        </span>
                      </div>

                      <div className="p-2.5 space-y-2.5 flex-1 min-h-[200px]">
                        {daySessions.length === 0 ? (
                          <p className="py-12 text-center text-xs text-[#64748b]">
                            Libre
                          </p>
                        ) : (
                          daySessions.map((session) => renderSessionCard(session, true))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] bg-[#f5f7fc] text-xs font-semibold text-[#64748b]">
                      <th className="py-3 px-4">Jour &amp; Horaire</th>
                      <th className="py-3 px-4">Matière</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">
                        {roleMode === 'student' ? 'Enseignant' : 'Promotion'}
                      </th>
                      <th className="py-3 px-4">Salle</th>
                      <th className="py-3 px-4 text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] text-sm">
                    {filteredSessions.map((session) => {
                      const teacher = teachersById.get(session.teacherId);
                      const room = roomsById.get(session.roomId);
                      const mention = mentionsById.get(session.mentionId);
                      return (
                        <tr
                          key={session.id}
                          onClick={() => onSelectSession(session)}
                          className="hover:bg-[#f5f7fc] cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-[#19256c]">{session.day}</div>
                            <div className="font-mono-tabular text-xs text-[#64748b] flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              <span>
                                {session.startTime} – {session.endTime}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#19256c]">{session.title}</div>
                            <div className="font-mono-tabular text-xs text-[#64748b]">
                              {session.courseCode}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium text-[#19256c] whitespace-nowrap">
                            {session.type}
                          </td>
                          <td className="py-3 px-4 text-[#64748b]">
                            {roleMode === 'student'
                              ? teacher?.name
                              : `${mention?.shortName ?? ''} · ${session.levelId}`}
                          </td>
                          <td className="py-3 px-4 text-[#19256c] font-medium whitespace-nowrap">
                            {room?.name}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                session.status === 'Confirmé'
                                  ? 'text-[#19256c]'
                                  : 'text-[#9a6f00]'
                              }`}
                            >
                              {session.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Espace Annonces de l'Institut (aperçu rapide directement accessible depuis l'espace étudiant) */}
      {recentAnnouncements.length > 0 && (
        <div className="no-print pt-8 border-t border-[#e2e8f0] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
                Communications Officielles · IFT Fianarantsoa
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#19256c] tracking-tight mt-1">
                Dernières annonces de l’institut
              </h2>
            </div>

            <button
              type="button"
              onClick={onOpenAnnouncements}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-white border border-[#e2e8f0] hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
            >
              <span>Toutes les annonces ({data.announcements.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentAnnouncements.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={onOpenAnnouncements}
                className="text-left bg-white border border-[#e2e8f0] hover:border-[#dea400] hover:shadow-sm rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                    <span
                      className={`font-semibold ${
                        item.category === 'Urgent' ? 'text-[#9a6f00]' : 'text-[#19256c]'
                      }`}
                    >
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.publishedAt}</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#19256c] leading-snug tracking-tight line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#19256c]/80 leading-relaxed line-clamp-2">
                    {item.excerpt}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#64748b] truncate">{item.targetAudience}</span>
                  <span className="font-semibold text-[#19256c] inline-flex items-center gap-1 shrink-0">
                    Lire <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
