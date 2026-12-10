import { RawLessonData } from '../types';
import { BIOLOGY_P1_LESSONS } from './biology_p1';
import { BIOLOGY_P2_LESSONS } from './biology_p2';
import { BIOLOGY_FINAL_A_LESSONS } from './biology_final_a';
import { BIOLOGY_FINAL_B_LESSONS } from './biology_final_b';

export const BIOLOGY_LESSONS: RawLessonData[] = [
  ...BIOLOGY_P1_LESSONS,
  ...BIOLOGY_P2_LESSONS,
  ...BIOLOGY_FINAL_A_LESSONS,
  ...BIOLOGY_FINAL_B_LESSONS,
];
