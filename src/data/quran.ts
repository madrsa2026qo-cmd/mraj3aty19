import { RawLessonData } from '../types';
import { QURAN_U1_U4_LESSONS } from './quran_u1_u4';
import { QURAN_U5_U7_LESSONS } from './quran_u5_u7';
import { QURAN_U8_U10_LESSONS } from './quran_u8_u10';

/**
 * بنك دروس وأسئلة مادة «القرآن الكريم وتفسيره» (تقويم مستمر · شامل للمنهج كاملاً).
 * يضم 25 درساً موزعة على 10 وحدات (250 سؤالاً معتمداً من الكتاب المدرسي).
 */
export const QURAN_LESSONS: RawLessonData[] = [
  ...QURAN_U1_U4_LESSONS,
  ...QURAN_U5_U7_LESSONS,
  ...QURAN_U8_U10_LESSONS,
];
