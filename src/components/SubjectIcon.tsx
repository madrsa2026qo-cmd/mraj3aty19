import React from 'react';
import {
  BookOpen,
  Brain,
  Compass,
  Dna,
  FlaskConical,
  Laptop,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import { SubjectKey } from '../types';
import { EnglishBadgeIcon } from './EnglishBadgeIcon';

interface SubjectIconProps {
  subject: SubjectKey | 'general';
  className?: string;
  englishClassName?: string;
}

export const SubjectIcon: React.FC<SubjectIconProps> = ({
  subject,
  className = 'w-6 h-6',
  englishClassName = 'w-7 h-7',
}) => {
  switch (subject) {
    case 'biology':
      return <Dna className={className} aria-hidden="true" />;
    case 'kifayat':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'chemistry':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'english':
      return <EnglishBadgeIcon className={englishClassName} />;
    case 'critical_thinking':
      return <Brain className={className} aria-hidden="true" />;
    case 'quran':
      return <MoonStar className={className} aria-hidden="true" />;
    case 'digital_tech':
      return <Laptop className={className} aria-hidden="true" />;
    case 'math':
      return <Compass className={className} aria-hidden="true" />;
    case 'general':
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
};
