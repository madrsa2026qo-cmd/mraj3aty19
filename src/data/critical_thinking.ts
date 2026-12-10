import { RawLessonData } from '../types';
import { CRITICAL_THINKING_U1_LESSONS } from './critical_thinking_u1';
import { CRITICAL_THINKING_U2_LESSONS } from './critical_thinking_u2';

export const CRITICAL_THINKING_LESSONS: RawLessonData[] = [
  ...CRITICAL_THINKING_U1_LESSONS,
  ...CRITICAL_THINKING_U2_LESSONS,
];
