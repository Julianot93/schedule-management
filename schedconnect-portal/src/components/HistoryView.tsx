import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Download,
  FileText,
  Search,
} from 'lucide-react';
import type { CourseSession, WeekEdition } from '../types/portal.ts';

type HistoryFilter = 'all' | 'active' | 'archived';

interface HistoryViewProps {
  weeks: WeekEdition[];
  sessions: CourseSession[];
  institutionName: string;
  onOpenWeekSchedule: (weekId: string) => void;
  onDownloadWeekPdf: (weekId: string) => void;
  onBackToSchedule: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  weeks,
  sessions,
  institutionName,
  onOpenWeekSchedule,
  onDownloadWeekPdf,
  onBackToSchedule,
}) => {
  const [filterMode, setFilterMode] = useState<HistoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const sessionCounts = useMemo(
    () =>
      weeks.reduce<Record<string, number>>((acc, week) => {
        acc[week.id] = sessions.filter((s) => s.weekId === week.id).length;
        return acc;
      }, {}),
    [weeks, sessions]
  );

  const filteredWeeks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return weeks.filter((week) => {
      const isUpcoming = week.label.includes('À venir');
      const isArchived = !week.isCurrent && !isUpcoming;

      if (filterMode === 'active' && isArchived) return false;
      if (filterMode === 'archived' && !isArchived) return false;

      if (q) {
        const match =
          week.label.toLowerCase().includes(q) ||
          week.dateRange.toLowerCase().includes(q) ||
          week.versionNumber.toLowerCase().includes(q) ||
          week.changeSummary.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [weeks, filterMode, searchQuery]);

  const archivedCount = useMemo(
    () => weeks.filter((w) => !w.isCurrent && !w.label.includes('À venir')).length,
    [weeks]
  );

  return (
    <section className="space-y-6">
      <div className="pb-6 border-b border-[#e2e8f0] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
            {institutionName} · Traçabilité &amp; Archives Hebdomadaires
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            Historique des emplois du temps
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-2xl">
            Consultez l’édition en cours, les prochaines planifications et l’ensemble des anciens emplois du temps publiés avec téléchargement direct en PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToSchedule}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#e2e8f0] hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour à la grille actuelle</span>
        </button>
      </div>

      {/* Filtres d'historique + recherche */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#e2e8f0] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filterMode === 'all'
                ? 'bg-[#19256c] text-white'
                : 'text-[#64748b] hover:text-[#19256c]'
            }`}
          >
            Toutes ({weeks.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('active')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filterMode === 'active'
                ? 'bg-[#19256c] text-white'
                : 'text-[#64748b] hover:text-[#19256c]'
            }`}
          >
            En cours &amp; à venir
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('archived')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filterMode === 'archived'
                ? 'bg-[#19256c] text-white'
                : 'text-[#64748b] hover:text-[#19256c]'
            }`}
          >
            Anciens emplois du temps ({archivedCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Rechercher une semaine publiée"
            placeholder="Rechercher semaine, note, édition…"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
          />
        </div>
      </div>

      {filteredWeeks.length === 0 ? (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center">
          <p className="font-display text-lg font-bold text-[#19256c]">
            Aucune édition trouvée
          </p>
          <p className="mt-2 text-sm text-[#64748b]">
            Modifiez le filtre ou la recherche pour afficher les éditions hebdomadaires.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredWeeks.map((week) => {
            const count = sessionCounts[week.id] ?? 0;
            const isUpcoming = week.label.includes('À venir');
            const statusText = week.isCurrent
              ? 'Édition en cours'
              : isUpcoming
                ? 'Planification à venir'
                : 'Ancien emploi du temps';

            return (
              <div
                key={week.id}
                className="bg-white border border-[#e2e8f0] hover:border-[#dea400] rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors"
              >
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                    <span className="font-mono-tabular font-semibold text-[#19256c]">
                      {week.versionNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {week.dateRange}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Publié le {week.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        week.isCurrent ? 'text-[#9a6f00]' : 'text-[#19256c]'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-[#19256c] tracking-tight leading-snug">
                    {week.label} — {week.semester}
                  </h2>

                  <p className="text-sm sm:text-base text-[#19256c]/85 leading-relaxed">{week.changeSummary}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748b]">
                    <span>{week.scopeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Responsable : {week.publishedBy}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#19256c] font-semibold">
                      {count} séance{count > 1 ? 's' : ''} publiée{count > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDownloadWeekPdf(week.id)}
                    className="min-h-[42px] px-4 py-2 rounded-lg bg-white border border-[#e2e8f0] hover:border-[#dea400] text-[#19256c] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#9a6f00]" />
                    <span>Télécharger PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenWeekSchedule(week.id)}
                    className="min-h-[42px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#dea400]" />
                    <span>Consulter la grille</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
