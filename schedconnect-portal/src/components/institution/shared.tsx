import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Briefcase,
  GraduationCap,
  HardHat,
  Laptop,
  Newspaper,
  Scale,
} from 'lucide-react';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const revealVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

export const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

export const cardVariants = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT },
  },
};

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  className,
  id,
  delay = 0,
}) => {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return (
      <div id={id} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      id={id}
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={revealVariants}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
};

export const getMentionIcon = (mentionId: string) => {
  switch (mentionId) {
    case 'btp':
      return HardHat;
    case 'gestion':
      return Briefcase;
    case 'info':
      return Laptop;
    case 'droit':
      return Scale;
    case 'icj':
      return Newspaper;
    default:
      return GraduationCap;
  }
};