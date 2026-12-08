import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AdmissionsInfo, InstitutionInfo } from "../types/portal.ts";

interface HeroSlide {
  src: string;
  alt: string;
  caption: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: "/src/assets/images/ift_symposium_hall_1796362896314.jpg",
    alt: "Amphithéâtre et cérémonie académique à l’Université IFT Fianarantsoa",
    caption: "Amphithéâtre & vie académique IFT",
  },
  {
    src: "/src/assets/images/ift_campus_atrium_1796362896297.jpg",
    alt: "Campus principal de l’Institut de Formation Technique (IFT) Fianarantsoa",
    caption: "Campus Ambalapaiso Ambony · Fianarantsoa",
  },
  {
    src: "/src/assets/images/ift_computing_lab_1796362896674.jpg",
    alt: "Ateliers pratiques et laboratoires techniques à l’IFT Fianarantsoa",
    caption: "Laboratoires & ateliers pratiques",
  },
];

interface HeroCarouselProps {
  institutionInfo: InstitutionInfo;
  admissions: AdmissionsInfo;
  isAuthenticated: boolean;
  onScrollToSection: (
    sectionId: "mentions" | "admissions" | "activites" | "localisation",
  ) => void;
  onRequestStudentAccess: () => void;
  onOpenSchedule: () => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  institutionInfo,
  admissions,
  isAuthenticated,
  onScrollToSection,
  onRequestStudentAccess,
  onOpenSchedule,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (paused) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [paused]);

  const handlePrev = () => {
    setActiveSlide(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
    );
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const currentCaption = HERO_SLIDES[activeSlide]?.caption ?? "";

  return (
    <section
      aria-label="Présentation de l’Université IFT Fianarantsoa"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative w-full min-h-[500px] sm:min-h-[540px] lg:min-h-[580px] flex items-center justify-center overflow-hidden bg-[#0e1b4d]"
    >
      {/* Images d'arrière-plan en carrousel */}
      {HERO_SLIDES.map((slide, index) => {
        const isCurrent = index === activeSlide;
        const hasFailed = Boolean(failedSlides[index]);

        return (
          <div
            key={slide.src}
            aria-hidden={!isCurrent}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isCurrent ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            {!hasFailed ? (
              <motion.img
                src={slide.src}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedSlides((prev) => ({ ...prev, [index]: true }))
                }
                className="w-full h-full object-cover object-center"
                initial={false}
                animate={
                  isCurrent && !reduceMotion
                    ? { scale: [1, 1.08] }
                    : { scale: 1 }
                }
                transition={{ duration: 7, ease: "linear" }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#19256c] via-[#131d56] to-[#0e1b4d]" />
            )}
          </div>
        );
      })}

      {/* Voile contrasté pour la lisibilité du texte */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0e1b4d]/80 via-[#0e1b4d]/70 to-[#0e1b4d]/85"
      />

      {/* Navigation Précédent / Suivant */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Image précédente du campus"
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#0e1b4d]/65 hover:bg-[#0e1b4d]/95 border border-white/20 text-white inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={handleNext}
        aria-label="Image suivante du campus"
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#0e1b4d]/65 hover:bg-[#0e1b4d]/95 border border-white/20 text-white inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Contenu principal épuré */}
      <motion.div
        className="relative z-10 w-full max-w-3xl mx-auto px-12 sm:px-14 py-12 text-center flex flex-col items-center"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="text-xs sm:text-sm font-medium tracking-wide text-white/85">
          {institutionInfo.name} · {institutionInfo.yearsOfExperience}
        </p>

        <h1 className="mt-2.5 font-display text-3xl sm:text-5xl lg:text-[52px] font-bold text-white tracking-tight leading-tight text-balance">
          Institut de Formation Technique
        </h1>

        <p className="mt-3 font-display text-lg sm:text-2xl font-bold text-[#dea400] tracking-tight">
          « {institutionInfo.motto} »
        </p>

        <p className="mt-4 text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
          Formations supérieures en BTP, Gestion, Informatique, Droit et
          Communication à Fianarantsoa, alliant pratique terrain et insertion
          professionnelle.
        </p>

        {/* Statut d'admission concis */}
        <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-y border-white/20 py-2.5 px-4 text-xs sm:text-sm font-semibold text-white">
          <span>{admissions.inscriptionsStatus}</span>
          <span className="text-[#dea400]" aria-hidden="true">
            ·
          </span>
          <span className="text-[#dea400]">Rentrée Novembre 2026</span>
        </p>

        {/* 2 CTA prioritaires : 1 primaire + 1 secondaire contextuel */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onScrollToSection("admissions")}
            className="min-h-[44px] px-6 py-2.5 rounded-md bg-white hover:bg-[#f5f7fc] text-[#19256c] text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
          >
            Inscrivez-vous ici
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#dea400] hover:bg-[#f0b400] text-[#0e1b4d] text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Emploi du temps
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onScrollToSection("mentions")}
              className="min-h-[44px] px-6 py-2.5 rounded-md bg-[#19256c] hover:bg-[#131d56] border border-white/25 text-white text-sm font-bold whitespace-nowrap shrink-0 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400]"
            >
              Programme &amp; mentions
            </button>
          )}
        </div>

        {/* Lien discret vers l'habilitation & accès étudiant */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/80">
          <button
            type="button"
            onClick={() => onScrollToSection("admissions")}
            className="underline underline-offset-4 decoration-[#dea400]/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-sm"
          >
            {institutionInfo.habilitation} · {institutionInfo.equivalenceFop}
          </button>
          {!isAuthenticated && (
            <>
              <span aria-hidden="true" className="text-white/35">
                •
              </span>
              <button
                type="button"
                onClick={onRequestStudentAccess}
                className="font-semibold text-[#dea400] hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-sm"
              >
                Accès Étudiant
              </button>
            </>
          )}
        </div>

        {/* Indicateurs + légende discrète */}
        <div className="mt-6 flex flex-col items-center gap-1.5">
          <div
            className="flex items-center justify-center gap-2.5"
            role="group"
            aria-label="Sélectionner une vue du campus"
          >
            {HERO_SLIDES.map((slide, index) => {
              const isCurrent = index === activeSlide;
              return (
                <button
                  key={slide.caption}
                  type="button"
                  onClick={() => setActiveSlide(index)}
                  aria-label={`Afficher : ${slide.caption}`}
                  aria-pressed={isCurrent}
                  className="py-1.5 px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dea400] rounded-sm"
                >
                  <span
                    className={`block h-1 transition-all duration-200 rounded-sm ${
                      isCurrent
                        ? "w-10 bg-[#dea400]"
                        : "w-6 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                </button>
              );
            })}
          </div>
          {currentCaption && (
            <span className="text-[11px] text-white/65 tracking-wide">
              {currentCaption}
            </span>
          )}
        </div>
      </motion.div>
    </section>
  );
};
