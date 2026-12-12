import { LessonData } from '../types';

export function getLessonOrderNumber(lesson: LessonData): number {
  if (typeof lesson.lessonNumber === 'number' && !Number.isNaN(lesson.lessonNumber)) {
    return lesson.lessonNumber;
  }
  const idMatch = lesson.id.match(/(\d+)$/);
  if (idMatch) return Number(idMatch[1]);
  const titleMatch = lesson.title.match(/(\d+)/);
  if (titleMatch) return Number(titleMatch[1]);
  return 0;
}

export function getAvailableLessonsSorted(lessons: LessonData[]): LessonData[] {
  return lessons
    .filter((l) => l.questions.length > 0)
    .slice()
    .sort((a, b) => getLessonOrderNumber(a) - getLessonOrderNumber(b));
}

export interface LessonRangeResolution {
  valid: boolean;
  available: LessonData[];
  inRange: LessonData[];
  startLesson: LessonData | null;
  endLesson: LessonData | null;
  error?: string;
}

export function resolveLessonRange(
  lessons: LessonData[],
  startLessonId: string | null | undefined,
  endLessonId: string | null | undefined,
): LessonRangeResolution {
  const available = getAvailableLessonsSorted(lessons);
  if (available.length === 0) {
    return {
      valid: false,
      available: [],
      inRange: [],
      startLesson: null,
      endLesson: null,
      error: 'لا توجد دروس متاحة حالياً في بنك المادة.',
    };
  }

  const startIdx = startLessonId ? available.findIndex((l) => l.id === startLessonId) : 0;
  const endIdx = endLessonId ? available.findIndex((l) => l.id === endLessonId) : available.length - 1;

  if (startIdx === -1 || endIdx === -1) {
    return {
      valid: false,
      available,
      inRange: [],
      startLesson: startIdx !== -1 ? available[startIdx] : available[0],
      endLesson: endIdx !== -1 ? available[endIdx] : available[available.length - 1],
      error: 'يرجى اختيار درس بداية ودرس نهاية متاحين من القائمة.',
    };
  }

  const startLesson = available[startIdx];
  const endLesson = available[endIdx];
  if (startIdx > endIdx || getLessonOrderNumber(endLesson) < getLessonOrderNumber(startLesson)) {
    return {
      valid: false,
      available,
      inRange: [],
      startLesson,
      endLesson,
      error: 'نطاق غير صالح: يجب أن يكون درس النهاية مساوياً لدرس البداية أو لاحقاً له.',
    };
  }

  return {
    valid: true,
    available,
    inRange: available.slice(startIdx, endIdx + 1),
    startLesson,
    endLesson,
  };
}
