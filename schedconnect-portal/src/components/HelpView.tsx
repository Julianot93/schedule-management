import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Lock,
  Mail,
  MapPin,
  PhoneCall,
} from 'lucide-react';
import type { AdmissionsInfo, HelpArticle, InstitutionInfo } from '../types/portal.ts';
import type { PublicSectionAnchor } from './TopBar.tsx';

interface HelpViewProps {
  articles: HelpArticle[];
  institutionName: string;
  institutionInfo: InstitutionInfo;
  admissions: AdmissionsInfo;
  isAuthenticated: boolean;
  onNavigatePublicSection: (anchor: PublicSectionAnchor) => void;
  onLockPortal: () => void;
  onRequestAccess: () => void;
}

export const HelpView: React.FC<HelpViewProps> = ({
  articles,
  institutionName,
  institutionInfo,
  admissions,
  isAuthenticated,
  onNavigatePublicSection,
  onLockPortal,
  onRequestAccess,
}) => {
  const [openId, setOpenId] = useState<string>(articles[0]?.id ?? '');

  return (
    <section className="space-y-8">
      <div className="pb-6 border-b border-[#e2e8f0]">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9a6f00]">
          {institutionName} · Informations Bacheliers, Parents &amp; Visiteurs
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
          Aide &amp; Questions fréquentes
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-2xl">
          Réponses aux questions les plus posées par les bacheliers, les parents et les candidats souhaitant rejoindre l’IFT Fianarantsoa.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Questions fréquentes grand public */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#19256c] mb-3">
            Questions les plus fréquentes
          </h2>

          <div className="bg-white border border-[#e2e8f0] rounded-xl divide-y divide-[#e2e8f0]">
            {articles.map((article) => {
              const isOpen = openId === article.id;
              return (
                <div key={article.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : article.id)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#f5f7fc]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#19256c]"
                  >
                    <div>
                      <span className="block text-xs font-medium text-[#9a6f00]">
                        {article.category}
                      </span>
                      <span className="mt-0.5 block text-sm sm:text-base font-semibold text-[#19256c]">
                        {article.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748b] shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#19256c]' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-sm text-[#64748b] leading-relaxed">
                      {article.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Colonne droite : Infos pratiques d'inscription & accueil public */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#19256c]">
              Accueil &amp; bureau des inscriptions
            </h2>
            <p className="text-sm text-[#64748b] leading-relaxed">
              Pour tout renseignement sur les filières, le dépôt de dossier ou une visite d’orientation avec vos parents :
            </p>

            <div className="space-y-3 pt-2 border-t border-[#e2e8f0] text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[#9a6f00] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#19256c]">
                    {admissions.inscriptionsStatus}
                  </p>
                  <p className="text-xs text-[#64748b]">{admissions.intakeDate}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#19256c] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-[#19256c] font-medium">
                  {admissions.depositOffice.location}
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#19256c] shrink-0 mt-0.5" />
                <p className="text-xs text-[#64748b] leading-relaxed">
                  {admissions.depositOffice.hours}
                </p>
              </div>

              <a
                href={`tel:${institutionInfo.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 text-[#19256c] font-bold font-mono-tabular hover:underline"
              >
                <PhoneCall className="w-4 h-4 text-[#19256c] shrink-0" />
                <span>{institutionInfo.phone}</span>
              </a>

              <a
                href={`mailto:${admissions.depositOffice.email}`}
                className="flex items-center gap-2.5 font-medium text-[#19256c] hover:underline"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{admissions.depositOffice.email}</span>
              </a>
            </div>

            <div className="pt-4 border-t border-[#e2e8f0] flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onNavigatePublicSection('admissions')}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-[#19256c] hover:bg-[#131d56] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Consulter les dossiers requis</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigatePublicSection('localisation')}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-[#e2e8f0] hover:border-[#19256c] text-[#19256c] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Voir le campus sur OpenStreetMap</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#19256c]">
              Vous êtes déjà étudiant à l’IFT ?
            </h2>
            <p className="text-xs sm:text-sm text-[#64748b] leading-relaxed">
              {isAuthenticated
                ? 'Votre session étudiant est actuellement déverrouillée. Vous pouvez verrouiller l’accès à tout moment.'
                : 'Utilisez le code d’accès remis lors de votre inscription pour consulter les emplois du temps et annonces internes.'}
            </p>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onLockPortal}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#e2e8f0] hover:border-[#19256c] text-xs font-semibold text-[#19256c] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Verrouiller la session étudiant</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRequestAccess}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-[#e2e8f0] hover:border-[#19256c] text-xs font-semibold text-[#19256c] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-[#9a6f00]" />
                <span>Accès Étudiant IFT</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
