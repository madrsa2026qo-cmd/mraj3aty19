import { CurriculumOption, CurriculumRecord, SchoolRecord, SubjectKey } from '../types';

/**
 * الخيارات الرسمية في واجهة اختيار المنهج.
 * يمكن تفعيل «أولى ثانوي مسارات – عام» مستقبلًا عبر تغيير available إلى true وربط datasetKey المناسب فقط.
 */
export const CURRICULUM_OPTIONS: CurriculumOption[] = [
  {
    id: 'general-tracks-1',
    mode: 'general',
    title: 'أولى ثانوي مسارات – عام',
    subtitle: 'المنهج العام الموحّد للصف الأول الثانوي (مسارات)',
    available: false,
    statusLabel: 'قريبًا',
    curriculumId: null,
  },
  {
    id: 'school-curriculum',
    mode: 'school',
    title: 'اختيار منهج مدرستك',
    subtitle: 'أدخل كود مدرستك لعرض المنهج المخصص لها',
    available: true,
    curriculumId: null,
  },
];

/**
 * سجل المناهج المعتمدة. يدعم إضافة مناهج أو بنوك أسئلة جديدة مستقبلًا عبر datasetKey بدون تعديل البنية.
 */
export const CURRICULA_REGISTRY: Record<string, CurriculumRecord> = {
  grade1_t1_smb: {
    id: 'grade1_t1_smb',
    title: 'أولى ثانوي 1-1 · الفصل الدراسي الأول',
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
    ] as SubjectKey[],
    available: true,
  },
};

/**
 * سجل المدارس المفعّلة.
 * جميع الأكواد محفوظة ومقارنة بصيغة نصية (string) لدعم الأكواد التي تبدأ بصفر مستقبلًا.
 */
export const SCHOOLS_REGISTRY: SchoolRecord[] = [
  {
    id: 'school_smb',
    name: 'ثانوية الشيخ محمد بن إبراهيم',
    identitySubtitle: 'إدارة تعليم الرياض',
    code: '1111',
    curriculumId: 'grade1_t1_smb',
    available: true,
  },
];

export const SCHOOL_CODE_ERROR_MESSAGE = 'كود المدرسة غير صحيح، يرجى المحاولة مرة أخرى';

export function normalizeSchoolCodeInput(raw: string): string {
  // توحيد الأرقام العربية الهندية إن كتبها الطالب من لوحة المفاتيح مع الإبقاء على أي محارف أخرى ليتم رفضها بصرامة
  const arabicIndicMap: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
  };
  return raw
    .trim()
    .split('')
    .map((ch) => arabicIndicMap[ch] ?? ch)
    .join('');
}

export function isValidFourDigitCode(code: string): boolean {
  return /^\d{4}$/.test(code);
}

export function verifySchoolCode(rawInput: string): SchoolRecord | null {
  const normalized = normalizeSchoolCodeInput(rawInput);
  if (!isValidFourDigitCode(normalized)) return null;
  const match = SCHOOLS_REGISTRY.find((school) => school.available && school.code === normalized);
  return match ?? null;
}

export function getSchoolById(schoolId: string | null | undefined): SchoolRecord | null {
  if (!schoolId || typeof schoolId !== 'string') return null;
  return SCHOOLS_REGISTRY.find((s) => s.id === schoolId && s.available) ?? null;
}

export function getCurriculumById(curriculumId: string | null | undefined): CurriculumRecord | null {
  if (!curriculumId || typeof curriculumId !== 'string') return null;
  return CURRICULA_REGISTRY[curriculumId] ?? null;
}
