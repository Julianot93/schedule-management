import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Search, X } from 'lucide-react';
import type { Announcement, AnnouncementCategory } from '../types/portal.ts';

const CATEGORIES: Array<'Toutes' | AnnouncementCategory> = [
  'Toutes',
  'Examens',
  'Pédagogie',
  'Urgent',
  'Événements',
  'Infrastructure',
];

interface AnnouncementsViewProps {
  announcements: Announcement[];
  institutionName: string;
  onBackToSchedule?: () => void;
  onOpenAnnouncement?: (id: string) => void;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  announcements,
  institutionName,
  onBackToSchedule,
  onOpenAnnouncement,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Toutes' | AnnouncementCategory>('Toutes');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!activeAnnouncement) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveAnnouncement(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeAnnouncement]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((a) => {
      if (selectedCategory !== 'Toutes' && a.category !== selectedCategory) return false;
      if (q) {
        const match =
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [announcements, selectedCategory, searchQuery]);

  const leadAnnouncement = filtered[0] ?? null;
  const secondaryAnnouncements = filtered.slice(1, 3);
  const archiveAnnouncements = filtered.slice(3);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const openAnnouncement = (announcement: Announcement) => {
    setActiveAnnouncement(announcement);
    onOpenAnnouncement?.(announcement.id);
  };

  return (
    <section className="space-y-8">
      {/* En-tête */}
      <div className="pb-6 border-b border-[#e2e8f0] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
            {institutionName} · Communications Officielles
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            Annonces de l’institut
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-2xl">
            Informations académiques, calendriers d’examens, notes de scolarité et avis techniques publiés par l’IFT Fianarantsoa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-72 lg:flex-initial">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Rechercher dans les annonces"
              placeholder="Rechercher un communiqué…"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-white border border-[#e2e8f0] rounded-lg text-[#19256c] placeholder:text-[#64748b]/70 focus:outline-none focus:ring-2 focus:ring-[#19256c]/20 focus:border-[#19256c]"
            />
          </div>

          {onBackToSchedule && (
            <button
              type="button"
              onClick={onBackToSchedule}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#e2e8f0] hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Emploi du temps</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtres de catégories */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#e2e8f0] rounded-xl w-fit max-w-full">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#19256c] text-white'
                  : 'text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-10 text-center">
          <p className="font-display text-lg font-bold text-[#19256c]">
            Aucune annonce correspondante
          </p>
          <p className="mt-2 text-sm text-[#64748b]">
            Modifiez la catégorie ou le mot-clé saisi pour consulter les autres communiqués.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Rang 1 : Communiqué principal à la une */}
          {leadAnnouncement && (
            <article className="bg-white border border-[#e2e8f0] hover:border-[#dea400] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch transition-colors">
              <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[320px] bg-[#19256c]">
                {leadAnnouncement.imageUrl && !failedImages[leadAnnouncement.id] ? (
                  <img
                    src={leadAnnouncement.imageUrl}
                    alt={leadAnnouncement.title}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(leadAnnouncement.id)}
                    className="w-full h-full object-cover lg:absolute lg:inset-0"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white/90 bg-gradient-to-br from-[#19256c] to-[#11194d]">
                    <BookOpen className="w-8 h-8 text-[#dea400] mb-3" />
                    <p className="text-xs font-medium text-center text-white/80">
                      Communiqué officiel IFT
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                    <span
                      className={`font-semibold ${
                        leadAnnouncement.category === 'Urgent'
                          ? 'text-[#9a6f00]'
                          : 'text-[#19256c]'
                      }`}
                    >
                      {leadAnnouncement.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{leadAnnouncement.publishedAt}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadAnnouncement.targetAudience}</span>
                  </div>

                  <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold text-[#19256c] tracking-tight leading-snug">
                    {leadAnnouncement.title}
                  </h2>

                  <p className="mt-3 text-sm sm:text-base text-[#19256c]/85 leading-relaxed">
                    {leadAnnouncement.excerpt}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs font-medium text-[#64748b]">
                    Publié par {leadAnnouncement.author}
                  </span>
                  <button
                    type="button"
                    onClick={() => openAnnouncement(leadAnnouncement)}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <span>Lire le communiqué</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#dea400]" />
                  </button>
                </div>
              </div>
            </article>
          )}

          {/* Rang 2 : Annonces secondaires */}
          {secondaryAnnouncements.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {secondaryAnnouncements.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#e2e8f0] hover:border-[#dea400] rounded-xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  {item.imageUrl && !failedImages[item.id] && (
                    <div className="aspect-[16/9] bg-[#f5f7fc] overflow-hidden border-b border-[#e2e8f0]">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(item.id)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between">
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
                        <span aria-hidden="true">·</span>
                        <span>{item.targetAudience}</span>
                      </div>

                      <h3 className="mt-2.5 font-display text-xl font-bold text-[#19256c] tracking-tight leading-snug">
                        {item.title}
                      </h3>

                      <p className="mt-2 text-sm sm:text-base text-[#19256c]/85 leading-relaxed">
                        {item.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#e2e8f0] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#64748b] truncate">{item.author}</span>
                      <button
                        type="button"
                        onClick={() => openAnnouncement(item)}
                        className="text-xs font-semibold text-[#19256c] hover:text-[#9a6f00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>Consulter</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Rang 3 : Liste chronologique des autres notes */}
          {archiveAnnouncements.length > 0 && (
            <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#e2e8f0]">
              {archiveAnnouncements.map((item) => (
                <div
                  key={item.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f5f7fc]/60 transition-colors"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                      <span className="font-semibold text-[#19256c]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{item.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.targetAudience}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#19256c] tracking-tight leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#19256c]/85 leading-relaxed">{item.excerpt}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAnnouncement(item)}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-[#e2e8f0] bg-white hover:border-[#dea400] text-xs font-semibold text-[#19256c] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
                  >
                    <span>Lire la note</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Lecteur complet d'annonce */}
      {activeAnnouncement && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#19256c]/40 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setActiveAnnouncement(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-reader-title"
        >
          <div
            className="w-full sm:max-w-2xl bg-white border border-[#e2e8f0] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-lg max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#e2e8f0] flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                  <span className="font-semibold text-[#19256c]">
                    {activeAnnouncement.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Calendar className="w-3 h-3" />
                    {activeAnnouncement.publishedAt}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeAnnouncement.targetAudience}</span>
                </div>
                <h2
                  id="announcement-reader-title"
                  className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#19256c] leading-snug"
                >
                  {activeAnnouncement.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActiveAnnouncement(null)}
                aria-label="Fermer l’annonce"
                className="w-10 h-10 shrink-0 rounded-lg border border-[#e2e8f0] text-[#64748b] hover:text-[#19256c] hover:bg-[#f5f7fc] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {activeAnnouncement.imageUrl && !failedImages[activeAnnouncement.id] && (
                <figure>
                  <img
                    src={activeAnnouncement.imageUrl}
                    alt={activeAnnouncement.title}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(activeAnnouncement.id)}
                    className="w-full max-h-64 object-cover rounded-xl border border-[#e2e8f0]"
                  />
                  {activeAnnouncement.imageCaption && (
                    <figcaption className="mt-2 text-xs text-[#64748b] italic">
                      {activeAnnouncement.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              <div className="max-w-prose space-y-4 text-sm sm:text-[15px] text-[#19256c] leading-relaxed">
                {activeAnnouncement.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-[#e2e8f0] text-xs text-[#64748b]">
                Émis par <strong className="text-[#19256c]">{activeAnnouncement.author}</strong>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e2e8f0] bg-[#f5f7fc] flex justify-end">
              <button
                type="button"
                onClick={() => setActiveAnnouncement(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
