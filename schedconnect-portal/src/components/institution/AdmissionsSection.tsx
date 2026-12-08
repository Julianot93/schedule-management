import React, { useState } from 'react';
import { ArrowRight, PhoneCall } from 'lucide-react';
import type { AdmissionsInfo, Mention } from '../../types/portal.ts';
import { Reveal } from './shared.tsx';

interface AdmissionsSectionProps {
  admissions: AdmissionsInfo;
  mentions: Mention[];
  onNavigateLocalisation: () => void;
}

export const AdmissionsSection: React.FC<AdmissionsSectionProps> = ({
  admissions,
  mentions,
  onNavigateLocalisation,
}) => {
  const [activeAdmissionStep, setActiveAdmissionStep] = useState(0);

  return (
    <section id="admissions" className="scroll-mt-24 space-y-10">
      {/* Introduction institutionnelle */}
      <Reveal className="space-y-6">
        <div className="max-w-3xl space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-[2px] bg-[#DEA400]" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a6f00]">
              Admissions · Rentrée 2026–2027
            </p>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight leading-tight">
            Construisez votre avenir avec l'IFT
          </h2>

          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            L'Institut de Formation Technique ouvre ses portes aux nouveaux
            bacheliers ainsi qu'aux candidats souhaitant poursuivre leur
            parcours universitaire dans le cadre d'une admission parallèle.
          </p>

          <p className="text-sm sm:text-base text-[#64748b] leading-relaxed">
            L'admission s'effectue sur étude de dossier, en fonction du niveau
            d'études du candidat et de la formation choisie. Découvrez les
            conditions de candidature et les différentes étapes à suivre pour
            rejoindre notre établissement.
          </p>
        </div>

        {/* Profils de candidats */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#19256c] mr-1">
            Candidats concernés :
          </span>

          {[
            'Nouveaux bacheliers',
            'Admission en L2 / L3',
            'Admission en Master M1 / M2',
          ].map((item, index) => (
            <span
              key={index}
              className="px-3 py-2 rounded-lg border border-[#e2e8f0] bg-white text-xs font-medium text-[#475569]"
            >
              {item}
            </span>
          ))}
        </div>

        {/* Informations sur les inscriptions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-y border-[#e2e8f0]">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />

            <div>
              <p className="text-sm font-bold text-[#19256c]">
                {admissions.inscriptionsStatus}
              </p>
              <p className="text-xs text-[#64748b]">
                {admissions.intakeDate}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onNavigateLocalisation}
              className="min-h-[42px] px-5 py-2 rounded-lg border border-[#e2e8f0] bg-white hover:bg-[#f5f7fc] text-[#19256c] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              Bureau de dépôt
            </button>
          </div>
        </div>
      </Reveal>

      {/* Parcours de candidature */}
      <Reveal className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9a6f00]">
            Procédure d'admission
          </p>

          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#19256c]">
            Comment se déroule votre inscription ?
          </h3>

          <p className="text-sm text-[#64748b] leading-relaxed">
            Pour faciliter votre candidature, l'IFT vous accompagne à travers
            quatre étapes simples, de la préparation de votre dossier jusqu'au
            suivi de votre demande d'admission.
          </p>
        </div>

        {/* Étapes sans arrière-plan coloré */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-7 gap-y-6">
          {admissions.steps.map((step, idx) => {
            const isSelected = activeAdmissionStep === idx;

            return (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => setActiveAdmissionStep(idx)}
                aria-pressed={isSelected}
                className={`group text-left flex flex-col gap-3 py-4 border-t-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c] focus-visible:ring-offset-4 rounded-sm ${
                  isSelected
                    ? 'border-[#DEA400]'
                    : 'border-[#e2e8f0] hover:border-[#19256c]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-display text-3xl font-bold ${
                      isSelected ? 'text-[#19256c]' : 'text-[#cbd5e1]'
                    }`}
                  >
                    {step.stepNumber}
                  </span>

                  {isSelected && (
                    <span className="text-[10px] uppercase tracking-wider font-bold text-[#9a6f00]">
                      Étape sélectionnée
                    </span>
                  )}
                </div>

                <h4 className="font-display text-base sm:text-lg font-bold text-[#19256c] leading-snug">
                  {step.title}
                </h4>

                <p className="text-xs sm:text-sm text-[#64748b] leading-relaxed">
                  {step.description}
                </p>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#19256c] group-hover:text-[#9a6f00] transition-colors">
                  <span>En savoir plus</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Mentions concernées et contact */}
      <div className="pt-5 border-t border-[#e2e8f0] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#19256c]">
            Mentions ouvertes aux admissions
          </p>
          <p className="text-xs text-[#64748b]">
            {mentions.map((m) => m.shortName).join(' · ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href={`tel:${admissions.depositOffice.phone.replace(/\s+/g, '')}`}
            className="text-xs sm:text-sm font-semibold text-[#19256c] hover:text-[#9a6f00] inline-flex items-center gap-2 transition-colors"
          >
            <PhoneCall className="w-4 h-4 text-[#9a6f00]" />
            {admissions.depositOffice.phone}
          </a>

          <button
            type="button"
            onClick={onNavigateLocalisation}
            className="text-xs sm:text-sm font-semibold text-[#19256c] hover:text-[#9a6f00] inline-flex items-center gap-1.5 transition-colors"
          >
            Localiser le campus
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};