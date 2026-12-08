import React, { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Building2,
  CalendarDays,
  Eye,
  FlaskConical,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Mountain,
  Plane,
  Quote,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import type { InstitutionInfo } from "../../types/portal.ts";
import { cardVariants, containerVariants, Reveal } from "./shared.tsx";

interface AboutSectionProps {
  institutionInfo: InstitutionInfo;
  mentionsCount?: number;
  onNavigateFormations?: () => void;
  onNavigateAdmissions?: () => void;
  onNavigateActivites?: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  institutionInfo,
  mentionsCount = 5,
  onNavigateFormations,
  onNavigateAdmissions,
  onNavigateActivites,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgBackFailed, setImgBackFailed] = useState(false);

  const stats = [
    { value: "23+", label: "ans d’expérience", icon: Award },
    {
      value: String(mentionsCount),
      label: "mentions habilitées",
      icon: GraduationCap,
    },
    { value: "LMD", label: "Licence & Master", icon: ShieldCheck },
    { value: "2026", label: "rentrée novembre", icon: Sparkles },
  ];

  const pillars = [
    {
      icon: Target,
      title: "Formation professionnalisante",
      text: "Cours fondamentaux, ateliers pratiques et parcours spécialisés pour une insertion rapide.",
    },
    {
      icon: Users,
      title: "Corps enseignant engagé",
      text: "Enseignants-chercheurs et praticiens du terrain accompagnent chaque promotion.",
    },
    {
      icon: ShieldCheck,
      title: "Diplômes reconnus",
      text: "Habilitation MESupRES et équivalence FOP pour des diplômes Licence et Master officiels.",
    },
  ];

  const missions = [
    {
      icon: GraduationCap,
      title: "Former",
      text: "Délivrer des diplômes Licence et Master (LMD) solides, alliant théorie et pratique, dans cinq mentions techniques.",
    },
    {
      icon: Building2,
      title: "Insérer",
      text: "Préparer les étudiants à l’employabilité grâce aux stages, ateliers et liens étroits avec le monde professionnel.",
    },
    {
      icon: FlaskConical,
      title: "Innover",
      text: "Développer la recherche appliquée et les projets techniques au service des besoins du territoire.",
    },
    {
      icon: HeartHandshake,
      title: "Accompagner",
      text: "Soutenir chaque apprenant dans son parcours, du bachelier au cadre en formation continue.",
    },
  ];

  const activities = [
    {
      icon: Trophy,
      title: "Sport & compétitions",
      text: "Tournois inter-campus, matchs amicaux et journées sportives pour renforcer l’esprit d’équipe.",
    },
    {
      icon: Plane,
      title: "Voyages d’étude",
      text: "Visites d’entreprises et de chantiers pour confronter les cours aux réalités du terrain.",
    },
    {
      icon: Mountain,
      title: "Excursions & sorties",
      text: "Découvertes pédagogiques et excursions culturelles pour s’ouvrir à d’autres horizons.",
    },
    {
      icon: Users,
      title: "Clubs & associations",
      text: "Clubs scientifiques, culturels et associatifs animés par les étudiants tout au long de l’année.",
    },
    {
      icon: Wrench,
      title: "Ateliers pratiques",
      text: "Travaux pratiques en laboratoire et sur plateaux techniques encadrés par des professionnels.",
    },
    {
      icon: Globe2,
      title: "Cérémonies & salons",
      text: "Rentrée solennelle, sortie de promotion et salon universitaire rythment la vie du campus.",
    },
  ];

  return (
    <section className="space-y-12">
      {/* À propos de nous (composition légère à 2 photos + 3 blocs) */}
      <Reveal className="py-4 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Colonne gauche : Composition à deux photos superposées */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto w-full max-w-[500px] pb-12 sm:pb-16">
            {/* Accent géométrique discret en arrière-plan */}
            <div
              aria-hidden="true"
              className="absolute left-3 bottom-4 w-28 h-28 border-l-2 border-b-2 border-[#dea400]/50 rounded-bl-2xl pointer-events-none"
            />

            {/* Photo arrière gauche */}
            <div className="relative w-[64%] aspect-[4/5] rounded-2xl overflow-hidden bg-[#19256c] shadow-sm">
              {!imgBackFailed ? (
                <img
                  src="/src/assets/images/ift_computing_lab_1796362896674.jpg"
                  alt="Travaux pratiques des étudiants à l’IFT Fianarantsoa"
                  referrerPolicy="no-referrer"
                  onError={() => setImgBackFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white bg-gradient-to-br from-[#19256c] to-[#0e1b4d]">
                  <GraduationCap className="w-8 h-8 text-[#dea400] mb-2" />
                  <p className="font-display text-sm font-bold text-center">
                    {institutionInfo.shortName}
                  </p>
                </div>
              )}
            </div>

            {/* Photo avant droite superposée */}
            <div className="absolute right-0 bottom-0 w-[60%] aspect-[4/5] rounded-2xl overflow-hidden bg-[#19256c] ring-4 ring-white shadow-lg">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/ift_campus_atrium_1796362896297.jpg"
                  alt="Campus de l’Institut de Formation Technique (IFT) Fianarantsoa"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white bg-gradient-to-br from-[#19256c] to-[#11194d]">
                  <GraduationCap className="w-9 h-9 text-[#dea400] mb-3" />
                  <p className="font-display text-base font-bold text-center">
                    {institutionInfo.shortName}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Colonne droite : À propos de nous en 3 blocs simples */}
        <div className="lg:col-span-6 space-y-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            À propos de nous
          </h2>

          <div className="space-y-7">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <GraduationCap className="w-7 h-7 text-[#dea400] shrink-0" />
                <h3 className="font-display text-xl font-bold text-[#19256c]">
                  +23 ans d’expérience
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-xl">
                Depuis 23 ans, nous formons à Fianarantsoa des techniciens
                supérieurs et des cadres opérationnels dans cinq mentions : BTP,
                Gestion, Informatique, Droit et Communication.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-7 h-7 text-[#dea400] shrink-0" />
                <h3 className="font-display text-xl font-bold text-[#19256c]">
                  5 mentions habilitées LMD
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-xl">
                Reconnue par l’État ({institutionInfo.habilitation} ·{" "}
                {institutionInfo.equivalenceFop}), notre formation associe cours
                académiques et ateliers pratiques.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Users className="w-7 h-7 text-[#dea400] shrink-0" />
                <h3 className="font-display text-xl font-bold text-[#19256c]">
                  Notre mission
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#19256c]/85 leading-relaxed max-w-xl">
                Accompagner les bacheliers et futurs diplômés vers
                l’employabilité et le développement de Madagascar autour de
                notre devise : « {institutionInfo.motto} »
              </p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Bandeau de chiffres clés */}
      {/* <Reveal>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const StatIcon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#e2e8f0] bg-white p-5 flex flex-col gap-2 hover:border-[#c7d2fe] hover:shadow-[0_12px_35px_rgba(25,37,108,0.08)] transition-all"
              >
                <span className="w-10 h-10 rounded-xl bg-[#f0f3ff] text-[#19256c] flex items-center justify-center">
                  <StatIcon className="w-5 h-5" />
                </span>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#19256c] leading-none">
                  {stat.value}
                </p>
                <p className="text-xs sm:text-sm text-[#64748b]">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </Reveal> */}

      {/* Nos points forts */}
      <section className="space-y-8">
        <Reveal className="max-w-2xl">
          <div className="flex items-center gap-3 mb-2.5">
            <span className="w-8 h-[2px] bg-[#DEA400]" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6f00]">
              Pourquoi choisir l’IFT
            </p>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            Nos points forts
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#64748b] leading-relaxed">
            Un environnement académique et technique qui conjugue rigueur,
            pratique et accompagnement personnalisé.
          </p>
        </Reveal>

        {/* Piliers en colonnes ouvertes avec filet supérieur */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={containerVariants}
        >
          {pillars.map((pillar) => {
            const PillarIcon = pillar.icon;
            return (
              <motion.div
                key={pillar.title}
                variants={cardVariants}
                className="border-t-2 border-[#19256c]/20 pt-5 space-y-2.5"
              >
                <div className="flex items-center gap-2.5 text-[#19256c]">
                  <PillarIcon
                    className="w-5 h-5 text-[#9a6f00] shrink-0"
                    strokeWidth={1.8}
                  />
                  <h3 className="font-display text-lg font-bold">
                    {pillar.title}
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {pillar.text}
                </p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Repères clés en liste horizontale sobre */}
        <Reveal>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-b border-[#e2e8f0] py-5">
            {institutionInfo.highlights.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 md:border-r md:last:border-r-0 md:pr-6 border-[#e2e8f0]"
              >
                <span className="text-xs font-bold text-[#9a6f00] tabular-nums pt-0.5 shrink-0">
                  0{idx + 1}
                </span>
                <p className="text-sm text-[#475569] leading-relaxed">{item}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* Missions de l'IFT */}
      <section className="space-y-7 pt-6">
        <Reveal className="max-w-2xl">
          <div className="flex items-center gap-3 mb-2.5">
            <span className="w-8 h-[2px] bg-[#DEA400]" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6f00]">
              Raison d’être
            </p>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight">
            Nos missions
          </h2>

          <p className="mt-3 text-sm sm:text-base text-[#64748b] leading-relaxed">
            L’IFT remplit quatre missions complémentaires au service des
            étudiants, des familles et du développement de Madagascar.
          </p>
        </Reveal>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[#e2e8f0]"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={containerVariants}
        >
          {missions.map((mission, idx) => {
            const MissionIcon = mission.icon;

            return (
              <motion.div
                key={mission.title}
                variants={cardVariants}
                className={`py-6 px-5 ${
                  idx !== 0 ? "lg:border-l border-[#e2e8f0]" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-5">
                  <MissionIcon
                    className="w-6 h-6 text-[#19256c]"
                    strokeWidth={1.7}
                  />

                  <span className="text-sm font-bold text-[#9a6f00] tabular-nums">
                    0{idx + 1}
                  </span>
                </div>

                <h3 className="font-display text-base sm:text-lg font-bold text-[#19256c]">
                  {mission.title}
                </h3>

                <p className="mt-2 text-sm text-[#64748b] leading-relaxed">
                  {mission.text}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Vision & devise */}
      <section className="pt-2">
        <Reveal>
          <div className="rounded-xl bg-[#19256c] px-6 py-7 sm:px-9 sm:py-8 text-white">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
              {/* Notre vision */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-5 h-5 text-[#DEA400]" strokeWidth={1.8} />

                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#DEA400]">
                    Notre vision
                  </p>
                </div>

                <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                  {institutionInfo.summary}
                </p>
              </div>

              {/* Devise */}
              <div className="lg:col-span-5 lg:border-l lg:border-white/20 lg:pl-8">
                <div className="flex items-start gap-3">
                  <Quote
                    className="w-6 h-6 shrink-0 text-[#DEA400]"
                    strokeWidth={1.8}
                  />

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
                      Notre devise
                    </p>

                    <p className="mt-3 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                      « {institutionInfo.motto} »
                    </p>

                    <p className="mt-3 text-xs text-white/65">
                      {institutionInfo.alternateName}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Activités & vie de campus détaillées */}
      <section className="space-y-8 pt-6">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="flex items-center gap-3 mb-2.5">
                <span className="w-8 h-[2px] bg-[#DEA400]" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6f00]">
                  Au-delà des cours
                </p>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#19256c] tracking-tight leading-tight">
                Activités &amp; vie de campus
              </h2>

              <p className="mt-3 text-sm sm:text-base text-[#64748b] leading-relaxed max-w-xl">
                Sport, voyages d’étude, excursions et clubs : l’IFT fait vivre à
                ses étudiants une expérience formatrice et épanouissante.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-[190px] sm:h-[220px] overflow-hidden rounded-lg bg-[#f8f9fc]">
                <img
                  src="/images/ift-campus.jpg"
                  alt="Campus de l'IFT"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </Reveal>

        {/* Grille des activités sans boîtes fermées */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 border-t border-[#e2e8f0] pt-6"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={containerVariants}
        >
          {activities.map((activity) => {
            const ActivityIcon = activity.icon;

            return (
              <motion.div
                key={activity.title}
                variants={cardVariants}
                className="group flex items-start gap-3.5 pb-5 border-b border-[#f1f5f9]"
              >
                <ActivityIcon
                  className="w-5 h-5 text-[#19256c] group-hover:text-[#9a6f00] transition-colors mt-0.5 shrink-0"
                  strokeWidth={1.8}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#19256c] leading-snug">
                      {activity.title}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#19256c] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>

                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                    {activity.text}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Bandeau simple d'actualités et vie étudiante */}
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 rounded-xl bg-[#f8f9fc] border border-[#e2e8f0] p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              <img
                src="/images/ift-students.jpg"
                alt="Étudiants de l'IFT"
                className="w-full sm:w-32 h-28 sm:h-20 rounded-lg object-cover shrink-0"
              />

              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#9a6f00]">
                  <CalendarDays
                    className="w-4 h-4 shrink-0"
                    strokeWidth={1.8}
                  />
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#19256c]">
                    Envie de revivre ces temps forts ?
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Consultez les actualités et cérémonies du campus.
                </p>
              </div>
            </div>

            {onNavigateActivites && (
              <button
                type="button"
                onClick={onNavigateActivites}
                className="min-h-[42px] w-full lg:w-auto px-5 py-2.5 rounded-lg bg-[#19256c] hover:bg-[#121b52] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer shrink-0"
              >
                Voir les activités
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </Reveal>
      </section>

      {/* Appels à l'action */}
      {(onNavigateFormations || onNavigateAdmissions) && (
        <Reveal className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          {onNavigateFormations && (
            <button
              type="button"
              onClick={onNavigateFormations}
              className="min-h-[46px] px-6 py-2.5 rounded-md bg-[#19256c] hover:bg-[#131d56] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c] focus-visible:ring-offset-2"
            >
              Découvrir nos formations
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {onNavigateAdmissions && (
            <button
              type="button"
              onClick={onNavigateAdmissions}
              className="min-h-[46px] px-6 py-2.5 rounded-md bg-[#DEA400] hover:bg-[#f0b400] text-[#19256c] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19256c] focus-visible:ring-offset-2"
            >
              Conditions d’admission
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </Reveal>
      )}
    </section>
  );
};
