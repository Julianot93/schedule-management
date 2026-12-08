import React from 'react';
import { motion } from 'motion/react';
import { Award, GraduationCap, Layers, CalendarCheck } from 'lucide-react';
import type { InstitutionInfo } from '../../types/portal.ts';
import { cardVariants, containerVariants } from './shared.tsx';

interface HighlightsBannerProps {
  institutionInfo: InstitutionInfo;
  mentionsCount?: number;
}

export const HighlightsBanner: React.FC<HighlightsBannerProps> = ({
  institutionInfo,
  mentionsCount = 5,
}) => {
  const yearsMatch = institutionInfo.yearsOfExperience.match(/\d+/);
  const yearsValue = yearsMatch ? `${yearsMatch[0]}+` : '23+';

  const items = [
    {
      icon: Award,
      value: yearsValue,
      label: 'années d’expérience',
    },
    {
      icon: Layers,
      value: 'LMD',
      label: 'système Licence–Master–Doctorat',
    },
    {
      icon: GraduationCap,
      value: String(mentionsCount),
      label: 'mentions dispensées',
    },
    {
      icon: CalendarCheck,
      value: 'Nov. 2026',
      label: 'rentrée universitaire',
    },
  ];

  return (
    <motion.div
      className="bg-white border-b border-[#e2e8f0]"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#e2e8f0] overflow-hidden rounded-b-2xl">
          {items.map((item) => {
            const ItemIcon = item.icon;
            return (
              <motion.div
                key={item.label}
                variants={cardVariants}
                className="bg-white flex items-center gap-4 sm:gap-5 px-5 sm:px-8 py-7 sm:py-9"
              >
                <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#f0f3ff] text-[#19256c] flex items-center justify-center shrink-0">
                  <ItemIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#19256c] leading-none truncate">
                    {item.value}
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#64748b] leading-snug">
                    {item.label}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
      <span className="sr-only">{institutionInfo.shortName}</span>
    </motion.div>
  );
};