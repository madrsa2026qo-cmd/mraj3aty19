import { RawLessonData, RawQuestion } from '../types';
import { DIGITAL_TECH_PERIOD1_LESSONS } from './digital_tech_p1';
import { DIGITAL_TECH_PERIOD2_LESSONS } from './digital_tech_p2';

export interface DigitalTechLessonSlot {
  lessonNumber: number;
  id: string;
  period: 'period1' | 'period2';
  defaultTitle: string;
}

/**
 * البنية المعتمدة لدروس مادة «التقنية الرقمية 1»:
 * - مادة تقويم مستمر من فترتين فقط دون اختبار نهائي.
 * - الفترة الأولى: الدروس من 2 إلى 5.
 * - الفترة الثانية: الدروس من 6 إلى 12.
 */
export const DIGITAL_TECH_LESSON_SLOTS: readonly DigitalTechLessonSlot[] = [
  // الفترة الأولى (الدروس 2–5)
  { lessonNumber: 2, id: 'dt_l2', period: 'period1', defaultTitle: 'الدرس 2' },
  { lessonNumber: 3, id: 'dt_l3', period: 'period1', defaultTitle: 'الدرس 3' },
  { lessonNumber: 4, id: 'dt_l4', period: 'period1', defaultTitle: 'الدرس 4' },
  { lessonNumber: 5, id: 'dt_l5', period: 'period1', defaultTitle: 'الدرس 5' },
  // الفترة الثانية (الدروس 6–12)
  { lessonNumber: 6, id: 'dt_l6', period: 'period2', defaultTitle: 'الدرس 6' },
  { lessonNumber: 7, id: 'dt_l7', period: 'period2', defaultTitle: 'الدرس 7' },
  { lessonNumber: 8, id: 'dt_l8', period: 'period2', defaultTitle: 'الدرس 8' },
  { lessonNumber: 9, id: 'dt_l9', period: 'period2', defaultTitle: 'الدرس 9' },
  { lessonNumber: 10, id: 'dt_l10', period: 'period2', defaultTitle: 'الدرس 10' },
  { lessonNumber: 11, id: 'dt_l11', period: 'period2', defaultTitle: 'الدرس 11' },
  { lessonNumber: 12, id: 'dt_l12', period: 'period2', defaultTitle: 'الدرس 12' },
] as const;

export function resolveDigitalTechPeriod(lessonNumber: number): 'period1' | 'period2' {
  if (lessonNumber >= 2 && lessonNumber <= 5) return 'period1';
  if (lessonNumber >= 6 && lessonNumber <= 12) return 'period2';
  throw new Error(`رقم درس غير صالح لمادة التقنية الرقمية 1: ${lessonNumber} (المسموح 2–12 فقط).`);
}

export function createDigitalTechLesson(
  lessonNumber: number,
  title: string,
  questions: RawQuestion[],
): RawLessonData {
  const period = resolveDigitalTechPeriod(lessonNumber);
  return {
    id: `dt_l${lessonNumber}`,
    subject: 'digital_tech',
    period,
    lessonNumber,
    title,
    questions: questions.map((q) => ({
      ...q,
      sourceMeta: {
        ...q.sourceMeta,
        lesson: q.sourceMeta?.lesson || title,
        period: period === 'period1' ? 'الفترة الأولى (الدروس 2–5)' : 'الفترة الثانية (الدروس 6–12)',
      },
    })),
  };
}

/**
 * بنك دروس وأسئلة التقنية الرقمية 1:
 * مستخرج بالكامل من ملف أوراق العمل المعتمد للمنهج (11 درساً: الدروس 2–12، بإجمالي 140 سؤالاً).
 * - الفترة الأولى (الدروس 2–5): 50 سؤالاً (ورقة العمل 1).
 * - الفترة الثانية (الدروس 6–12): 90 سؤالاً (ورقتا العمل 2 و 3).
 * - بدون أي اختبار نهائي أو فترة نهائية.
 */
export const DIGITAL_TECH_LESSONS: RawLessonData[] = [
  ...DIGITAL_TECH_PERIOD1_LESSONS,
  ...DIGITAL_TECH_PERIOD2_LESSONS,
];

