import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import type { InstitutionInfo, Mention } from '../../types/portal.ts';
import {
  cardVariants,
  containerVariants,
  getMentionIcon,
  Reveal,
} from './shared.tsx';

interface FormationsSectionProps {
  mentions: Mention[];
  institutionInfo: InstitutionInfo;
  isAuthenticated: boolean;
  onOpenMentionSchedule: (mentionId: string) => void;
  onRequestDossiers: () => void;
}

export const FormationsSection: React.FC<FormationsSectionProps> = ({
  mentions,
  institutionInfo,
  isAuthenticated,
  onOpenMentionSchedule,
  onRequestDossiers,
}) => {
  const [detailMention, setDetailMention] = useState<Mention | null>(null);

  useEffect(() => {
    if (!detailMention) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailMention(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailMention]);

  return (
    <section id="mentions" className="scroll-mt-24 space-y-8">
      {/* En-tête de section */}
      <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3 mb-3">
            <span className="w-10 h-[2px] bg-[#DEA400]" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a6f00]">
              Offre de formation · Système LMD
            </p>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            Nos formations
          </h2>

          <p className="mt-3 text-sm sm:text-base text-[#64748b] leading-relaxed max-w-xl">
            Découvrez nos parcours de formation et choisissez celui qui
            correspond à votre projet professionnel.
          </p>
        </div>

        <div className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-[#e9edfc] border border-[#dce3fb] self-start lg:self-auto">
          <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#19256c]">
            <span className="text-lg font-bold">{mentions.length}</span>
          </div>
          <div>
            <p className="text-sm font-bold text-[#19256c]">
              Mentions habilitées
            </p>
            <p className="text-[11px] text-[#64748b]">Licence & Master</p>
          </div>
        </div>
      </Reveal>

      {/* Liste des formations */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={containerVariants}
      >
        {mentions.map((mention, index) => {
          const MentionIcon = getMentionIcon(mention.id);

          const isFullWidthLast =
            index === mentions.length - 1 && mentions.length % 2 === 1;

          return (
            <motion.article
              key={mention.id}
              variants={cardVariants}
              className={`
            group relative flex flex-col overflow-hidden
            bg-white border border-[#e2e8f0]
            rounded-2xl
            transition-all duration-300
            hover:-translate-y-1
            hover:border-[#c7d2fe]
            hover:shadow-[0_12px_35px_rgba(25,37,108,0.10)]
            ${isFullWidthLast ? 'md:col-span-2' : ''}
          `}
            >
              {/* En-tête de la carte */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#19256c] via-[#202f7e] to-[#101b50] px-6 py-6 sm:px-7 sm:py-7">
                {/* Décoration */}
                <div className="absolute -right-10 -top-16 w-48 h-48 rounded-full border-[20px] border-white/[0.04]" />
                <div className="absolute -right-5 -bottom-16 w-40 h-40 rounded-full bg-[#DEA400]/10 blur-2xl" />

                <div className="relative z-10 space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#DEA400] text-[#19256c] text-xs font-bold">
                      0{index + 1} · {mention.shortName}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold text-white/90 border border-white/25 bg-white/10 px-3 py-1.5 rounded-full">
                      <span>✦</span>
                      {mention.levelsOffered}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#DEA400] shrink-0">
                      <MentionIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                        {mention.name}
                      </h3>

                      <p className="mt-1 text-xs sm:text-sm text-white/70 leading-relaxed">
                        {mention.department}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Accent décoratif */}
                <div className="absolute bottom-0 right-0 w-20 h-1 bg-[#DEA400]" />
              </div>

              {/* Contenu de la carte */}
              <div
                className={`
            flex-1 p-6 sm:p-7 space-y-6
            ${isFullWidthLast ? 'lg:grid lg:grid-cols-2 lg:gap-8 lg:space-y-0' : ''}
          `}
              >
                {/* Description */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#f0f3ff] flex items-center justify-center text-[#19256c] shrink-0">
                      <MentionIcon className="w-5 h-5" />
                    </div>

                    <p className="text-sm text-[#475569] leading-relaxed pt-1.5">
                      {mention.description}
                    </p>
                  </div>

                  {/* Parcours proposés */}
                  {mention.parcours.length > 0 && (
                    <div className="pt-5 border-t border-[#e2e8f0]">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-[#DEA400] text-lg">▱</span>
                        <h4 className="text-sm font-bold text-[#19256c]">
                          Parcours proposés
                        </h4>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {mention.parcours.map((parcoursItem, pIdx) => (
                          <span
                            key={pIdx}
                            className="inline-flex items-center px-3 py-2 rounded-lg bg-[#f1f4fc] border border-[#e2e8f0] text-xs font-medium text-[#19256c] transition-colors hover:bg-[#e5eafd]"
                          >
                            {parcoursItem}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Niveau d'entrée */}
                <div
                  className={`
              pt-5 border-t border-[#e2e8f0]
              ${isFullWidthLast ? 'lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8' : ''}
            `}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[#DEA400] text-lg">▤</span>
                    <h4 className="text-sm font-bold text-[#19256c]">
                      Niveau d'entrée
                    </h4>
                  </div>

                  <p className="text-sm text-[#64748b] leading-relaxed">
                    {mention.requiredEntryLevel}
                  </p>
                </div>
              </div>

              {/* Pied de carte */}
              <div className="px-6 sm:px-7 pb-6 sm:pb-7 mt-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#f5f7fc] border border-[#e8ecf5]">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#19256c] shrink-0 border border-[#e2e8f0]">
                      <span className="text-lg">▣</span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#9a6f00] mb-1">
                        Débouchés professionnels
                      </p>

                      <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                        {mention.careers}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailMention(mention)}
                    className="
                  min-h-[42px] px-5 py-2.5 rounded-lg
                  bg-[#19256c] text-white
                  text-xs sm:text-sm font-semibold
                  inline-flex items-center justify-center gap-2
                  whitespace-nowrap shrink-0
                  transition-all duration-200
                  hover:bg-[#DEA400] hover:text-[#19256c]
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-[#19256c]
                  focus-visible:ring-offset-2
                "
                  >
                    Voir détails
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* Pied de section */}
      <Reveal className="flex justify-center pt-2">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#64748b]">
          <span className="w-2 h-2 rounded-full bg-[#DEA400]" />
          Découvrez toutes les opportunités de formation proposées par l'IFT.
        </div>
      </Reveal>

      {/* Modale de détails d'une formation */}
      {detailMention &&
        (() => {
          const ModalIcon = getMentionIcon(detailMention.id);
          const mentionIdx = mentions.findIndex(
            (m) => m.id === detailMention.id,
          );
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1b4d]/65 backdrop-blur-[2px] p-4"
              onClick={() => setDetailMention(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`Détails de la formation ${detailMention.name}`}
            >
              <div
                className="relative max-w-2xl w-full bg-white border border-[#e2e8f0] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-6 py-5 bg-[#19256c] text-white flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <span className="w-11 h-11 rounded-xl bg-[var(--ift-secondary)] text-[#0e1b4d] inline-flex items-center justify-center shrink-0">
                      <ModalIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#dea400] font-mono-tabular">
                        Mention 0{mentionIdx + 1} · {detailMention.shortName} ·{' '}
                        {detailMention.levelsOffered}
                      </p>
                      <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                        {detailMention.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-white/80">
                        {detailMention.department}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailMention(null)}
                    aria-label="Fermer les détails de la formation"
                    className="w-9 h-9 rounded-lg border border-white/20 text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-6">
                  <p className="text-sm sm:text-base text-[#19256c]/90 leading-relaxed">
                    {detailMention.description}
                  </p>

                  {detailMention.parcours.length > 0 && (
                    <div className="pt-4 border-t border-[#e2e8f0] space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
                        Parcours de spécialisation
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {detailMention.parcours.map((parcoursItem, pIdx) => (
                          <div
                            key={pIdx}
                            className="rounded-xl bg-[#f5f7fc] border border-[#e2e8f0] p-3.5"
                          >
                            <p className="font-mono-tabular text-xs font-semibold text-[#9a6f00]">
                              Parcours 0{pIdx + 1}
                            </p>
                            <p className="mt-0.5 font-display text-sm font-bold text-[#19256c]">
                              {parcoursItem}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <dl className="divide-y divide-[#e2e8f0] border-t border-[#e2e8f0] text-sm">
                    <div className="py-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
                        Niveau d’étude requis à l’entrée
                      </dt>
                      <dd className="mt-1 text-sm text-[#19256c]/90 leading-relaxed">
                        {detailMention.requiredEntryLevel}
                      </dd>
                    </div>

                    <div className="py-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
                        Débouchés professionnels
                      </dt>
                      <dd className="mt-1 text-sm text-[#19256c]/90 leading-relaxed">
                        {detailMention.careers}
                      </dd>
                    </div>

                    <div className="pt-3.5">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
                        Reconnaissance officielle
                      </dt>
                      <dd className="mt-1 text-xs sm:text-sm text-[#64748b] leading-relaxed">
                        {institutionInfo.habilitation} ·{' '}
                        {institutionInfo.equivalenceFop}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="px-6 py-4 bg-[#f5f7fc] border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailMention(null)}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-[#e2e8f0] bg-white hover:border-[#19256c] text-xs font-semibold text-[#19256c] transition-colors"
                  >
                    Fermer
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => {
                          const id = detailMention.id;
                          setDetailMention(null);
                          onOpenMentionSchedule(id);
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-lg border border-[#19256c] text-xs font-semibold text-[#19256c] hover:bg-white inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Voir l’emploi du temps</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDetailMention(null);
                        onRequestDossiers();
                      }}
                      className="min-h-[40px] px-5 py-2 rounded-lg bg-[var(--ift-secondary)] hover:bg-[#f0b400] text-[#0e1b4d] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Dossiers à fournir</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </section>
  );
};