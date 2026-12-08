import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CampusEvent } from '../../types/portal.ts';
import { cardVariants, containerVariants, Reveal } from './shared.tsx';

interface ActivitesSectionProps {
  events: CampusEvent[];
}

const PAGE_SIZE = 4;

export const ActivitesSection: React.FC<ActivitesSectionProps> = ({
  events,
}) => {
  const [failedEventImages, setFailedEventImages] = useState<
    Record<string, boolean>
  >({});
  const [currentPage, setCurrentPage] = useState(0);

  // Les événements sont supposés triés du plus récent au plus ancien.
  const totalPages = Math.max(1, Math.ceil(events.length / PAGE_SIZE));

  const pageEvents = useMemo(() => {
    const start = currentPage * PAGE_SIZE;
    return events.slice(start, start + PAGE_SIZE);
  }, [events, currentPage]);

  const goToPage = (page: number) => {
    const next = Math.min(Math.max(page, 0), totalPages - 1);
    if (next === currentPage) return;
    setCurrentPage(next);
    document
      .getElementById('activites')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="activites" className="scroll-mt-24 pt-4 space-y-10 sm:space-y-12">
      <Reveal>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#19256c]">
          Activités &amp; vie du campus
        </h2>
        <p className="mt-1.5 text-sm text-[#64748b] max-w-2xl">
          Temps forts de l’année universitaire à l’IFT : sortie de promotion,
          réception des nouveaux étudiants et salon universitaire.
        </p>
      </Reveal>

      {events.length === 0 ? (
        <Reveal>
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-10 text-center">
            <Calendar className="w-8 h-8 text-[#dea400] mx-auto mb-2" />
            <p className="text-sm text-[#64748b]">
              Aucune activité publiée pour le moment.
            </p>
          </div>
        </Reveal>
      ) : (
        <>
          <motion.div
            key={currentPage}
            className="space-y-14 sm:space-y-20"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            {pageEvents.map((evt, localIndex) => {
              const index = currentPage * PAGE_SIZE + localIndex;
              const imageOnRight = index % 2 === 1;
              return (
                <motion.article
                  key={evt.id}
                  variants={cardVariants}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
                >
                  {/* Colonne Image (gauche pour index pair, droite pour index impair) */}
                  <div
                    className={`lg:col-span-6 relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#19256c] ${
                      imageOnRight ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    {evt.imageUrl && !failedEventImages[evt.id] ? (
                      <img
                        src={evt.imageUrl}
                        alt={evt.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedEventImages((prev) => ({
                            ...prev,
                            [evt.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white bg-gradient-to-br from-[#19256c] to-[#11194d]">
                        <Calendar className="w-8 h-8 text-[#dea400] mb-2" />
                        <p className="text-xs text-white/80 text-center">
                          {evt.category}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Colonne Texte ouverte sans cadre */}
                  <div
                    className={`lg:col-span-6 py-2 lg:py-4 flex flex-col justify-center ${
                      imageOnRight ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                      <span className="font-mono-tabular font-semibold text-[#19256c]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#9a6f00]">
                        {evt.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{evt.periodLabel}</span>
                    </div>

                    <h3 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#19256c] leading-snug">
                      {evt.title}
                    </h3>

                    <p className="mt-4 text-sm sm:text-base text-[#64748b] leading-relaxed max-w-prose">
                      {evt.description}
                    </p>

                    <div className="mt-6 pt-4 border-t border-[#e2e8f0] text-xs sm:text-sm text-[#64748b]">
                      Public concerné :{' '}
                      <span className="font-semibold text-[#19256c]">
                        {evt.audience}
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>

          {/* Pagination récent / ancien */}
          <Reveal className="flex flex-col items-center justify-center gap-3 pt-2 border-t border-[#e2e8f0]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 0}
                aria-label="Activités plus récentes"
                className="w-9 h-9 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] inline-flex items-center justify-center transition-colors hover:border-[#19256c] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#e2e8f0]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }).map((_, page) => {
                  const isActive = page === currentPage;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => goToPage(page)}
                      aria-label={`Page ${page + 1}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-9 h-9 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                        isActive
                          ? 'bg-[#19256c] text-white'
                          : 'border border-[#e2e8f0] bg-white text-[#19256c] hover:border-[#19256c]'
                      }`}
                    >
                      {page + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages - 1}
                aria-label="Activités plus anciennes"
                className="w-9 h-9 rounded-lg border border-[#e2e8f0] bg-white text-[#19256c] inline-flex items-center justify-center transition-colors hover:border-[#19256c] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#e2e8f0]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#64748b]">
              Page <span className="font-semibold text-[#19256c]">{currentPage + 1}</span> sur{' '}
              {totalPages} · {events.length} activité{events.length > 1 ? 's' : ''}
            </p>
          </Reveal>
        </>
      )}
    </section>
  );
};