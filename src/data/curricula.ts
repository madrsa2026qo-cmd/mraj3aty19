import { CurriculumRecord, CurriculumSelectionState, SubjectKey } from '../types';

export const GENERAL_CURRICULUM_ID = 'grade1_t1_general';

export const GENERAL_CURRICULUM: CurriculumRecord = {
  id: GENERAL_CURRICULUM_ID,
  title: 'أولى ثانوي 1-1 · المنهج العام الموحّد',
  shortLabel: 'أولى ثانوي 1-1',
  gradeLabel: 'الصف الأول الثانوي',
  termLabel: 'الفصل الدراسي الأول',
  datasetKey: 'default_grade1_t1',
  subjectKeys: [
    'biology',
    'kifayat',
    'chemistry',
    'english',
    'critical_thinking',
    'quran',
    'digital_tech',
    'math',
  ] as SubjectKey[],
  available: true,
};

/**
 * سجل المناهج المعتمدة. يدعم التوسع مستقبلًا لبقية الصفوف والفصول عبر datasetKey بدون أي أكواد مدارس.
 */
export const CURRICULA_REGISTRY: Record<string, CurriculumRecord> = {
  [GENERAL_CURRICULUM_ID]: GENERAL_CURRICULUM,
};

export function createGeneralCurriculumSelection(verifiedAt?: string): CurriculumSelectionState {
  return {
    mode: 'general',
    schoolId: null,
    curriculumId: GENERAL_CURRICULUM_ID,
    ...(verifiedAt ? { verifiedAt } : {}),
  };
}

export function getCurriculumById(curriculumId: string | null | undefined): CurriculumRecord {
  if (typeof curriculumId === 'string' && CURRICULA_REGISTRY[curriculumId]) {
    return CURRICULA_REGISTRY[curriculumId];
  }
  return GENERAL_CURRICULUM;
}
