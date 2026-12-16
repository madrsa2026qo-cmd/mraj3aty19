import {
  ASSISTANT_MAIN_SECTIONS,
  EXAM_TIPS_TOPICS,
  SIMPLE_REVIEW_PLANS,
  STUDY_TIPS_TOPICS,
  SUBJECT_IMPROVEMENT_TIPS,
} from '../data/assistantContent';
import { GLOSSARY_TERMS, LESSONS_DATA, SUBJECT_META } from '../data/curriculum';
import {
  AssistantActionOption,
  AssistantContextQuestion,
  AssistantFlowSnapshot,
  AssistantMainSectionId,
  GlossaryTerm,
  LessonData,
  NormalizedQuestion,
  QuestionMedia,
  SubjectKey,
} from '../types';
import {
  getAchievementMetrics,
  getDailyStorageState,
  getMasteredGlossaryTerms,
  getSavedExams,
  getSavedQuestions,
} from './storage';

const ALL_QUESTIONS: NormalizedQuestion[] = LESSONS_DATA.flatMap((l) => l.questions);

const SUBJECT_ORDER: SubjectKey[] = [
  'biology',
  'kifayat',
  'chemistry',
  'english',
  'critical_thinking',
  'quran',
  'digital_tech',
  'math',
];

const SUBJECT_EMOJI: Record<SubjectKey, string> = {
  biology: '🧬',
  kifayat: '📖',
  chemistry: '🧪',
  english: '🔤',
  critical_thinking: '🧠',
  quran: '🕌',
  digital_tech: '💻',
  math: '📐',
};

const ARABIC_LETTERS = ['أ', 'ب', 'ج', 'د'];

export interface AssistantEngineState {
  current: AssistantFlowSnapshot;
  history: AssistantFlowSnapshot[];
  lastVariantByKey: Record<string, number>;
}

export interface AssistantStepResult {
  nextState: AssistantEngineState;
  userBubbleText?: string;
  botReplyText: string;
  questionId?: string;
  questionMedia?: QuestionMedia;
}

export function createInitialAssistantEngineState(): AssistantEngineState {
  return {
    current: { step: 'root', activeContextQuestion: null },
    history: [],
    lastVariantByKey: {},
  };
}

function pickNonRepeatingIndex(
  poolKey: string,
  length: number,
  lastMap: Record<string, number>,
): { index: number; nextLastMap: Record<string, number> } {
  if (length <= 1) {
    return { index: 0, nextLastMap: { ...lastMap, [poolKey]: 0 } };
  }
  const prevIdx = lastMap[poolKey];
  const candidates: number[] = [];
  for (let i = 0; i < length; i++) {
    if (i !== prevIdx) candidates.push(i);
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return {
    index: chosen,
    nextLastMap: { ...lastMap, [poolKey]: chosen },
  };
}

function getGlossaryTermKey(t: GlossaryTerm): string {
  return `${t.subject}::${t.en}::${t.ar}`;
}

function normalizeArabicText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

function getLessonsForSubjectAndPeriod(subject: SubjectKey, periodKey?: string): LessonData[] {
  const subjLessons = LESSONS_DATA.filter((l) => l.subject === subject);
  if (!periodKey || periodKey === 'all') return subjLessons;
  if (subject === 'critical_thinking') {
    if (periodKey === 'ct_u1') return subjLessons.filter((l) => l.id.startsWith('ct_u1_'));
    if (periodKey === 'ct_u2') return subjLessons.filter((l) => l.id.startsWith('ct_u2_'));
    return subjLessons;
  }
  if (periodKey === 'final') {
    const explicitFinal = subjLessons.filter((l) => l.period === 'final');
    return explicitFinal.length > 0 ? explicitFinal : subjLessons;
  }
  return subjLessons.filter((l) => l.period === periodKey);
}

function findMatchingGlossaryTermsForLesson(lesson: LessonData): GlossaryTerm[] {
  const subjTerms = GLOSSARY_TERMS.filter((t) => t.subject === lesson.subject);
  if (subjTerms.length === 0) return [];

  const normLessonTitle = normalizeArabicText(lesson.title);
  const lessonNumMatch = lesson.title.match(/(?:الدرس|صفحة|Unit)\s*(\d+)/i);
  const lessonNumToken = lessonNumMatch ? lessonNumMatch[1] : null;

  return subjTerms.filter((t) => {
    const normTermLesson = normalizeArabicText(t.lesson);
    if (normLessonTitle.includes(normTermLesson) || normTermLesson.includes(normLessonTitle)) {
      return true;
    }
    if (lessonNumToken) {
      const termNumMatch = t.lesson.match(/(?:الدرس|صفحة|Unit)\s*(\d+)/i);
      if (termNumMatch && termNumMatch[1] === lessonNumToken) {
        return true;
      }
    }
    const normAr = normalizeArabicText(t.ar);
    const normEn = t.en.toLowerCase();
    return lesson.questions.some((q) => {
      const hay = normalizeArabicText(`${q.q} ${q.explanation}`);
      return (normAr.length >= 3 && hay.includes(normAr)) || (normEn.length >= 3 && q.q.toLowerCase().includes(normEn));
    });
  });
}

function formatLessonReviewText(lesson: LessonData, offset = 0): { text: string; hasMore: boolean } {
  const subjName = SUBJECT_META[lesson.subject].name;
  const totalQ = lesson.questions.length;
  const chunkSize = 4;
  const safeOffset = offset >= totalQ ? 0 : offset;
  const slice = lesson.questions.slice(safeOffset, safeOffset + chunkSize);

  const lines: string[] = [];
  lines.push(`### 📚 مراجعة: ${lesson.title}`);
  lines.push(`**المادة:** ${subjName} · **عدد الأسئلة المتاحة في البنك:** ${totalQ}`);

  if (safeOffset === 0) {
    const relatedTerms = findMatchingGlossaryTermsForLesson(lesson).slice(0, 4);
    if (relatedTerms.length > 0) {
      lines.push('');
      lines.push('**📖 مصطلحات ومفاهيم أساسية مرتبطة بالدرس:**');
      for (const term of relatedTerms) {
        lines.push(`- **${term.ar}** (\`${term.en}\`): ${term.def}`);
      }
    }
  }

  if (slice.length > 0) {
    lines.push('');
    lines.push(
      safeOffset === 0
        ? '**⚡ نقاط الفهم والمراجعة المستخلصة من شرح المنهج:**'
        : `**⚡ نقاط إضافية من الدرس (${safeOffset + 1}–${safeOffset + slice.length} من ${totalQ}):**`,
    );
    slice.forEach((q, idx) => {
      lines.push(`${safeOffset + idx + 1}. ${q.explanation}`);
    });
  }

  const traps = slice.map((q) => q.trap).filter((t): t is string => Boolean(t && t.trim())).slice(0, 2);
  if (traps.length > 0) {
    lines.push('');
    lines.push('**⚠️ تنبيهات وفخاخ شائعة في أسئلة هذا الدرس:**');
    traps.forEach((trap) => {
      lines.push(`- ${trap}`);
    });
  }

  return {
    text: lines.join('\n'),
    hasMore: totalQ > chunkSize,
  };
}

function resolveQuestionRecord(
  ctx?: AssistantContextQuestion | null,
  questionId?: string,
): NormalizedQuestion | null {
  if (questionId) {
    const byId = ALL_QUESTIONS.find((q) => q.id === questionId);
    if (byId) return byId;
  }
  if (ctx?.questionId) {
    const byCtxId = ALL_QUESTIONS.find((q) => q.id === ctx.questionId);
    if (byCtxId) return byCtxId;
  }
  if (ctx?.q) {
    const normTarget = ctx.q.trim().replace(/\s+/g, ' ');
    const byText = ALL_QUESTIONS.find((q) => q.q.trim().replace(/\s+/g, ' ') === normTarget);
    if (byText) return byText;
  }
  return null;
}

export function getActiveAssistantMediaQuestion(
  snapshot: AssistantFlowSnapshot,
  propContextQuestion?: AssistantContextQuestion | null,
  customQuestionsPool: NormalizedQuestion[] = ALL_QUESTIONS,
): { id?: string; media?: QuestionMedia } | null {
  if (
    snapshot.step === 'review_quiz' ||
    snapshot.step === 'hard_q_quiz' ||
    snapshot.step === 'improve_quiz'
  ) {
    if (!snapshot.quizQuestionId) return null;
    const quizQ = customQuestionsPool.find((q) => q.id === snapshot.quizQuestionId);
    if (quizQ?.media) {
      return { id: quizQ.id, media: quizQ.media };
    }
    return null;
  }

  const ctx = snapshot.activeContextQuestion || propContextQuestion;
  if (ctx) {
    const qId = ctx.questionId || snapshot.questionId;
    const matched = resolveQuestionRecord(ctx, qId);
    const media = ctx.media || matched?.media;
    if (media) {
      return { id: qId || matched?.id || media.questionId, media };
    }
  }

  return null;
}

function formatQuestionIntroText(
  qText: string,
  options?: string[],
  subjectName?: string,
  lessonTitle?: string,
): string {
  const lines: string[] = [];
  lines.push('### 🧠 تحليل السؤال خطوة بخطوة');
  if (subjectName || lessonTitle) {
    lines.push(`**النطاق:** ${[subjectName, lessonTitle].filter(Boolean).join(' • ')}`);
  }
  lines.push('');
  lines.push(`**نص السؤال:** ${qText}`);
  if (Array.isArray(options) && options.length > 0) {
    lines.push('');
    lines.push('**الخيارات:**');
    options.forEach((opt, i) => {
      lines.push(`- **${ARABIC_LETTERS[i] || i + 1})** ${opt}`);
    });
  }
  lines.push('');
  lines.push('اختر من الأزرار أدناه ما تريد عرضه حول هذا السؤال:');
  return lines.join('\n');
}

function formatPracticeQuestionPrompt(q: NormalizedQuestion, headerLabel = '📝 سؤال تدريبي'): string {
  const subjName = SUBJECT_META[q.subject]?.name || '';
  const diffLabel = q.difficulty === 'easy' ? 'سهل 🟢' : q.difficulty === 'hard' ? 'صعب 🔴' : 'متوسط 🟡';
  const lines: string[] = [];
  lines.push(`### ${headerLabel}`);
  lines.push(`**${subjName}** • ${q.lessonTitle} · (المستوى: ${diffLabel})`);
  lines.push('');
  lines.push(`**${q.q}**`);
  lines.push('');
  q.options.forEach((opt, idx) => {
    lines.push(`- **${ARABIC_LETTERS[idx] || idx + 1})** ${opt}`);
  });
  lines.push('');
  lines.push('اختر الإجابة الصحيحة من الأزرار بالأسفل:');
  return lines.join('\n');
}

function buildLocalProgressDiagnosis(): string {
  const savedExams = getSavedExams();
  const savedQuestions = getSavedQuestions();
  const metrics = getAchievementMetrics();
  const daily = getDailyStorageState();
  const masteredGlossaryCount = getMasteredGlossaryTerms().length;

  const hasAnyExamRecord = savedExams.length > 0;
  const hasAnyMetric =
    metrics.totalQuestionsAnswered > 0 ||
    Object.values(metrics.examsCompleted).some((c) => c > 0) ||
    Object.values(metrics.challengesCompleted).some((c) => c > 0);
  const hasSavedQuestions = savedQuestions.length > 0;
  const hasDailyOrGlossary = (daily.streak || 0) > 0 || Boolean(daily.lastAnsweredDate) || masteredGlossaryCount > 0;

  if (!hasAnyExamRecord && !hasAnyMetric && !hasSavedQuestions && !hasDailyOrGlossary) {
    return [
      '### 📊 قراءة مستواك من بيانات المتصفح الحالية',
      'لم يتم تسجيل أي اختبارات سابقة أو أسئلة محفوظة أو تقدم دراسي في هذا المتصفح حتى الآن، لذلك لا توجد بيانات كافية لتحليل نقاط القوة والضعف تلقائياً.',
      '',
      '**كيف تبدأ ببناء سجل أدائك خلال دقائق؟**',
      '- اختر مادة من صفحة «المواد» وابدأ اختباراً قصيراً من 5–10 أسئلة بتصحيح فوري، ثم اضغط «حفظ الاختبار» بعد النتيجة.',
      '- حل «☀️ سؤال اليوم» لتبدأ سلسلة أيامك اليومية.',
      '- أو اختر من الأزرار أدناه **«🎯 أريد التدريب على الأسئلة»** أو **«📈 تحسين مستواي في مادة معينة»** للبدء فوراً.',
    ].join('\n');
  }

  const lines: string[] = [];
  lines.push('### 📊 قراءة مستواك وفق بياناتك المحفوظة في المتصفح');

  if (metrics.totalQuestionsAnswered > 0) {
    const accuracy = Math.round((metrics.totalCorrectAnswers / metrics.totalQuestionsAnswered) * 100);
    lines.push(
      `- **إجمالي الأسئلة المجاب عنها:** ${metrics.totalQuestionsAnswered} سؤالاً (دقة الإجابات الصحيحة: **${accuracy}%**).`,
    );
  }
  if (daily.streak > 0) {
    lines.push(`- **سلسلة سؤال اليوم الحالية:** ${daily.streak} يوم متواصل.`);
  }
  if (masteredGlossaryCount > 0) {
    lines.push(`- **المصطلحات المتقنة في القاموس:** ${masteredGlossaryCount} من ${GLOSSARY_TERMS.length} مصطلحاً.`);
  }

  // Analyze saved exams by subject
  if (savedExams.length > 0) {
    const bySubj: Partial<Record<SubjectKey, { sumPct: number; count: number; lastPct: number }>> = {};
    for (const ex of savedExams) {
      const curr = bySubj[ex.subject] || { sumPct: 0, count: 0, lastPct: ex.percentage };
      curr.sumPct += ex.percentage;
      curr.count += 1;
      bySubj[ex.subject] = curr;
    }

    const sortedSubjects = (Object.entries(bySubj) as [SubjectKey, { sumPct: number; count: number; lastPct: number }][])
      .map(([subj, info]) => ({
        subj,
        avgPct: Math.round(info.sumPct / info.count),
        count: info.count,
      }))
      .sort((a, b) => a.avgPct - b.avgPct);

    if (sortedSubjects.length > 0) {
      const lowest = sortedSubjects[0];
      lines.push(
        `- **الاختبارات المحفوظة (${savedExams.length}):** أقل متوسط مسجل حالياً في **${SUBJECT_META[lowest.subj].name}** بمتوسط **${lowest.avgPct}%** عبر ${lowest.count} اختبار.`,
      );
    }
  }

  // Unpracticed populated subjects
  const populatedSubjects = SUBJECT_ORDER.filter((s) => ALL_QUESTIONS.some((q) => q.subject === s));
  const untouchedSubjects = populatedSubjects.filter(
    (s) => (metrics.examsCompleted[s] || 0) === 0 && (metrics.challengesCompleted[s] || 0) === 0,
  );
  if (untouchedSubjects.length > 0 && untouchedSubjects.length < populatedSubjects.length) {
    const names = untouchedSubjects.map((s) => SUBJECT_META[s].name).join('، ');
    lines.push(`- **مواد لم تكمل فيها اختباراً بعد:** ${names}.`);
  }

  if (savedQuestions.length > 0) {
    lines.push(
      `- **الأسئلة المحفوظة للمراجعة:** لديك **${savedQuestions.length}** سؤالاً محفوظاً؛ مراجعتها من قسم «🧠 فهم سؤال صعب» أو «🔖 الأسئلة المحفوظة» خطوة سريعة لرفع درجاتك.`,
    );
  }

  lines.push('');
  lines.push('**التوصية المباشرة لك الآن:**');
  if (savedQuestions.length > 0) {
    lines.push('- ابدأ بمراجعة أسئلتك المحفوظة وتثبيت أسباب إجاباتها.');
  }
  if (savedExams.length > 0) {
    const weakest = [...savedExams].sort((a, b) => a.percentage - b.percentage)[0];
    if (weakest && weakest.percentage < 85) {
      lines.push(`- خصص جلستك القادمة لمادة **${weakest.subjectName}** عبر «📚 مراجعة درس» ثم «🎯 التدريب على الأسئلة».`);
    } else {
      lines.push('- مستواك المسجل ممتاز! اختبر ثباتك في «اختبار التحدي» أو بالمستوى الصعب.');
    }
  } else {
    lines.push('- جرّب حفظ نتائج اختباراتك القادمة عبر زر «💾 حفظ الاختبار» ليظهر لك تحليل أدق لكل مادة.');
  }

  return lines.join('\n');
}

function buildSubjectImprovementMessage(
  subject: SubjectKey,
  lastMap: Record<string, number>,
): { text: string; nextLastMap: Record<string, number> } {
  const pool = SUBJECT_IMPROVEMENT_TIPS[subject];
  const { index, nextLastMap } = pickNonRepeatingIndex(`improve_subj_${subject}`, pool.length, lastMap);
  const tipBody = pool[index];

  const savedExams = getSavedExams().filter((ex) => ex.subject === subject);
  const savedQsCount = getSavedQuestions().filter((q) => q.subject === subject).length;
  const completedCount = getAchievementMetrics().examsCompleted[subject] || 0;

  const statusLines: string[] = [];
  if (savedExams.length > 0 || savedQsCount > 0 || completedCount > 0) {
    const avg =
      savedExams.length > 0
        ? Math.round(savedExams.reduce((acc, ex) => acc + ex.percentage, 0) / savedExams.length)
        : null;
    statusLines.push('**📌 وضعك المسجل حالياً في هذه المادة:**');
    if (completedCount > 0) statusLines.push(`- الاختبارات المكتملة بنجاح: ${completedCount}`);
    if (avg !== null) statusLines.push(`- متوسط الاختبارات المحفوظة: ${avg}% (${savedExams.length} اختبار)`);
    if (savedQsCount > 0) statusLines.push(`- أسئلة محفوظة للمراجعة في هذه المادة: ${savedQsCount}`);
    statusLines.push('');
  }

  return {
    text: `${statusLines.join('\n')}${tipBody}`,
    nextLastMap,
  };
}

export function getAssistantBreadcrumb(snapshot: AssistantFlowSnapshot): string {
  const parts: string[] = ['الأقسام الرئيسية'];
  if (snapshot.step === 'root') return parts[0];

  if (snapshot.step.startsWith('review_')) {
    parts.push('مراجعة درس');
  } else if (snapshot.step.startsWith('exam_tips_')) {
    parts.push('نصائح الاختبارات');
  } else if (snapshot.step.startsWith('hard_q_')) {
    parts.push('فهم سؤال صعب');
  } else if (snapshot.step.startsWith('improve_')) {
    parts.push('تحسين المستوى');
  } else if (snapshot.step.startsWith('glossary_')) {
    parts.push('شرح مصطلح');
  } else if (snapshot.step.startsWith('study_tips_')) {
    parts.push('نصيحة للمذاكرة');
  }

  if (snapshot.subject && SUBJECT_META[snapshot.subject]) {
    parts.push(SUBJECT_META[snapshot.subject].name);
  }
  if (snapshot.lessonId) {
    const lesson = LESSONS_DATA.find((l) => l.id === snapshot.lessonId);
    if (lesson) parts.push(lesson.title);
  }
  return parts.join(' ← ');
}

export function getOptionsForState(state: AssistantEngineState): AssistantActionOption[] {
  const { current, history } = state;
  const hasBack = history.length > 0;
  const navTail: AssistantActionOption[] = [];
  if (hasBack) {
    navTail.push({
      id: 'nav_back',
      label: '↩️ رجوع للخطوة السابقة',
      actionType: 'go_back',
      variant: 'secondary',
    });
  }
  if (current.step !== 'root') {
    navTail.push({
      id: 'nav_root',
      label: '🏠 الأقسام الرئيسية',
      actionType: 'go_root',
      variant: 'secondary',
    });
  }

  switch (current.step) {
    case 'root':
      return ASSISTANT_MAIN_SECTIONS.map((sec) => ({
        id: `sec_${sec.id}`,
        label: sec.label,
        userText: sec.userText,
        actionType: 'select_section',
        payload: sec.id,
        variant: 'primary',
      }));

    case 'review_subject':
      return [
        ...SUBJECT_ORDER.map((subj) => ({
          id: `rev_subj_${subj}`,
          label: `${SUBJECT_EMOJI[subj]} ${SUBJECT_META[subj].name}`,
          userText: `أريد مراجعة مادة ${SUBJECT_META[subj].name}`,
          actionType: 'select_subject' as const,
          payload: subj,
          variant: 'primary' as const,
        })),
        ...navTail,
      ];

    case 'review_period': {
      const subj = current.subject || 'biology';
      const meta = SUBJECT_META[subj];
      const periodOpts: AssistantActionOption[] =
        subj === 'critical_thinking'
          ? [
              {
                id: 'rev_p_ct_u1',
                label: '📘 الوحدة الأولى (الدروس 1–9)',
                userText: 'الوحدة الأولى من التفكير الناقد',
                actionType: 'select_period',
                payload: 'ct_u1',
                variant: 'primary',
              },
              {
                id: 'rev_p_ct_u2',
                label: '📗 الوحدة الثانية (الدروس 1–7)',
                userText: 'الوحدة الثانية من التفكير الناقد',
                actionType: 'select_period',
                payload: 'ct_u2',
                variant: 'primary',
              },
            ]
          : [
              {
                id: 'rev_p_p1',
                label: `📘 الفترة الأولى (${meta.p1Range})`,
                userText: 'الفترة الأولى',
                actionType: 'select_period',
                payload: 'period1',
                variant: 'primary',
              },
              {
                id: 'rev_p_p2',
                label: `📗 الفترة الثانية (${meta.p2Range})`,
                userText: 'الفترة الثانية',
                actionType: 'select_period',
                payload: 'period2',
                variant: 'primary',
              },
              ...(meta.hasFinalPeriod && meta.finalAvailable
                ? [
                    {
                      id: 'rev_p_final',
                      label: '🏆 محتوى التحديد النهائي',
                      userText: 'محتوى التحديد النهائي',
                      actionType: 'select_period' as const,
                      payload: 'final',
                      variant: 'primary' as const,
                    },
                  ]
                : []),
            ];
      return [...periodOpts, ...navTail];
    }

    case 'review_lesson': {
      const subj = current.subject || 'biology';
      const lessons = getLessonsForSubjectAndPeriod(subj, current.periodKey).filter(
        (l) => l.questions.length > 0,
      );
      return [
        ...lessons.map((l) => ({
          id: `rev_l_${l.id}`,
          label: `${l.title} (${l.questions.length})`,
          userText: l.title,
          actionType: 'select_lesson' as const,
          payload: l.id,
          variant: 'primary' as const,
        })),
        ...navTail,
      ];
    }

    case 'review_detail': {
      const lesson = LESSONS_DATA.find((l) => l.id === current.lessonId);
      const opts: AssistantActionOption[] = [];
      if (lesson && lesson.questions.length > 0) {
        opts.push({
          id: 'rev_quiz_start',
          label: '📝 تدرب على سؤال من هذا الدرس',
          userText: 'أريد سؤالاً تدريبياً من هذا الدرس.',
          actionType: 'start_lesson_quiz',
          payload: lesson.id,
          variant: 'accent',
        });
        if (lesson.questions.length > 4) {
          opts.push({
            id: 'rev_more_points',
            label: '📄 عرض نقاط إضافية من الدرس',
            userText: 'اعرض لي نقاطاً إضافية من نفس الدرس.',
            actionType: 'more_lesson_points',
            payload: lesson.id,
            variant: 'primary',
          });
        }
      }
      opts.push(
        {
          id: 'rev_other_lesson',
          label: '📚 اختيار درس آخر',
          actionType: 'go_back',
          variant: 'secondary',
        },
        {
          id: 'nav_root',
          label: '🏠 الأقسام الرئيسية',
          actionType: 'go_root',
          variant: 'secondary',
        },
      );
      return opts;
    }

    case 'review_quiz':
    case 'hard_q_quiz':
    case 'improve_quiz': {
      const q = ALL_QUESTIONS.find((item) => item.id === current.quizQuestionId);
      if (!q) return navTail;
      return [
        ...q.options.map((optText, idx) => ({
          id: `quiz_ans_${idx}`,
          label: `${ARABIC_LETTERS[idx] || idx + 1}) ${optText}`,
          userText: `إجابتي: ${ARABIC_LETTERS[idx] || idx + 1}) ${optText}`,
          actionType: 'answer_quiz_option' as const,
          payload: String(idx),
          variant: 'primary' as const,
        })),
        {
          id: 'quiz_hint',
          label: '💡 عرض تلميح السؤال',
          userText: 'أحتاج تلميحاً لهذا السؤال.',
          actionType: 'show_hint',
          payload: q.id,
          variant: 'accent',
        },
        ...navTail,
      ];
    }

    case 'exam_tips_menu':
      return [
        ...EXAM_TIPS_TOPICS.map((t) => ({
          id: `exam_tip_${t.id}`,
          label: t.label,
          userText: t.userText,
          actionType: 'select_tip_topic' as const,
          payload: `exam:${t.id}`,
          variant: 'primary' as const,
        })),
        ...navTail,
      ];

    case 'study_tips_menu':
      return [
        ...STUDY_TIPS_TOPICS.map((t) => ({
          id: `study_tip_${t.id}`,
          label: t.label,
          userText: t.userText,
          actionType: 'select_tip_topic' as const,
          payload: `study:${t.id}`,
          variant: 'primary' as const,
        })),
        ...navTail,
      ];

    case 'exam_tips_detail':
    case 'study_tips_detail':
      return [
        {
          id: 'tip_another',
          label: '🔄 نصيحة أخرى في نفس الموضوع',
          userText: 'أعطني نصيحة أخرى في نفس الموضوع.',
          actionType: 'another_tip',
          payload: current.tipTopicId,
          variant: 'accent',
        },
        ...navTail,
      ];

    case 'hard_q_menu': {
      const saved = getSavedQuestions();
      const opts: AssistantActionOption[] = [];
      if (saved.length > 0) {
        opts.push({
          id: 'hq_saved',
          label: `🔖 من أسئلتي المحفوظة (${saved.length})`,
          userText: 'أريد فهم سؤال من أسئلتي المحفوظة.',
          actionType: 'pick_saved_questions',
          variant: 'accent',
        });
      }
      SUBJECT_ORDER.forEach((subj) => {
        opts.push({
          id: `hq_subj_${subj}`,
          label: `${SUBJECT_EMOJI[subj]} ${SUBJECT_META[subj].name}`,
          userText: `أريد فهم سؤال صعب في ${SUBJECT_META[subj].name}`,
          actionType: 'select_subject',
          payload: subj,
          variant: 'primary',
        });
      });
      return [...opts, ...navTail];
    }

    case 'hard_q_subject': {
      const saved = getSavedQuestions();
      return [
        ...saved.slice(0, 12).map((item, idx) => ({
          id: `hq_saved_item_${idx}`,
          label: `${item.subjectName}: ${item.q.slice(0, 56)}${item.q.length > 56 ? '...' : ''}`,
          userText: `اشرح لي هذا السؤال المحفوظ: ${item.q}`,
          actionType: 'select_saved_question' as const,
          payload: item.id,
          variant: 'primary' as const,
        })),
        ...navTail,
      ];
    }

    case 'hard_q_lesson': {
      const subj = current.subject || 'biology';
      const lessons = LESSONS_DATA.filter((l) => l.subject === subj && l.questions.length > 0);
      const periodTag = (p: LessonData['period']) =>
        p === 'period1' ? '[ف1] ' : p === 'period2' ? '[ف2] ' : p === 'final' ? '[نهائي] ' : '';
      return [
        ...lessons.map((l) => {
          const hardCount = l.questions.filter((q) => q.difficulty === 'hard').length;
          const prefix = periodTag(l.period);
          return {
            id: `hq_l_${l.id}`,
            label:
              hardCount > 0
                ? `${prefix}${l.title} (🔴 ${hardCount} صعب)`
                : `${prefix}${l.title} (${l.questions.length} أسئلة)`,
            userText: `${prefix}${l.title}`,
            actionType: 'select_lesson' as const,
            payload: l.id,
            variant: 'primary' as const,
          };
        }),
        ...navTail,
      ];
    }

    case 'hard_q_list': {
      const lesson = LESSONS_DATA.find((l) => l.id === current.lessonId);
      if (!lesson) return navTail;
      const hardFirst = [
        ...lesson.questions.filter((q) => q.difficulty === 'hard'),
        ...lesson.questions.filter((q) => q.difficulty !== 'hard'),
      ];
      return [
        ...hardFirst.map((q) => {
          const tag = q.difficulty === 'hard' ? '🔴 ' : q.difficulty === 'medium' ? '🟡 ' : '🟢 ';
          return {
            id: `hq_q_${q.id}`,
            label: `${tag}${q.q.slice(0, 62)}${q.q.length > 62 ? '...' : ''}`,
            userText: q.q,
            actionType: 'select_question' as const,
            payload: q.id,
            variant: 'primary' as const,
          };
        }),
        ...navTail,
      ];
    }

    case 'hard_q_detail': {
      const opts: AssistantActionOption[] = [
        {
          id: 'hq_show_hint',
          label: '💡 عرض التلميح',
          userText: 'اعرض لي تلميح السؤال.',
          actionType: 'show_hint',
          variant: 'primary',
        },
        {
          id: 'hq_show_exp',
          label: '👨‍🏫 عرض تفسير الإجابة وسبب صحتها',
          userText: 'اعرض لي تفسير الإجابة ولماذا هي صحيحة.',
          actionType: 'show_explanation',
          variant: 'accent',
        },
        {
          id: 'hq_show_trap',
          label: '⚠️ توضيح التنبيه الشائع (الفخ)',
          userText: 'هل يوجد تنبيه أو فخ شائع في هذا السؤال؟',
          actionType: 'show_trap',
          variant: 'primary',
        },
      ];
      const matched = resolveQuestionRecord(current.activeContextQuestion, current.questionId);
      if (matched) {
        opts.push({
          id: 'hq_practice_another',
          label: '📝 التدريب على سؤال آخر من نفس الدرس',
          userText: 'أريد التدريب على سؤال آخر من نفس الدرس.',
          actionType: 'next_quiz_question',
          payload: matched.lessonId,
          variant: 'primary',
        });
      }
      return [...opts, ...navTail];
    }

    case 'improve_menu':
      return [
        {
          id: 'imp_subject',
          label: '📈 أريد تحسين مستواي في مادة معينة.',
          userText: 'أريد تحسين مستواي في مادة معينة.',
          actionType: 'select_improve_option',
          payload: 'by_subject',
          variant: 'primary',
        },
        {
          id: 'imp_what_to_review',
          label: '📊 أريد معرفة ما ينبغي أن أراجعه.',
          userText: 'أريد معرفة ما ينبغي أن أراجعه بناءً على تقدمي.',
          actionType: 'select_improve_option',
          payload: 'what_to_review',
          variant: 'accent',
        },
        {
          id: 'imp_plan',
          label: '🗓️ أريد خطة مراجعة بسيطة.',
          userText: 'أريد خطة مراجعة بسيطة ومنظمة.',
          actionType: 'select_improve_option',
          payload: 'simple_plan',
          variant: 'primary',
        },
        {
          id: 'imp_train',
          label: '📝 أريد التدريب على الأسئلة.',
          userText: 'أريد التدريب على الأسئلة الآن.',
          actionType: 'select_improve_option',
          payload: 'practice',
          variant: 'primary',
        },
        ...navTail,
      ];

    case 'improve_subject_pick': {
      const isPractice = current.improveActionId === 'practice';
      const opts: AssistantActionOption[] = SUBJECT_ORDER.map((subj) => ({
        id: `imp_pick_${subj}`,
        label: `${SUBJECT_EMOJI[subj]} ${SUBJECT_META[subj].name}`,
        userText: isPractice
          ? `أريد التدريب على سؤال في ${SUBJECT_META[subj].name}`
          : `أريد تحسين مستواي في ${SUBJECT_META[subj].name}`,
        actionType: 'select_subject',
        payload: subj,
        variant: 'primary',
      }));
      if (isPractice) {
        opts.unshift({
          id: 'imp_pick_random',
          label: '🎲 سؤال متنوع من جميع المواد',
          userText: 'أريد التدريب على سؤال متنوع من جميع المواد.',
          actionType: 'select_subject',
          payload: 'any',
          variant: 'accent',
        });
      }
      return [...opts, ...navTail];
    }

    case 'improve_result': {
      const opts: AssistantActionOption[] = [];
      if (current.improveActionId === 'simple_plan' || current.improveActionId === 'by_subject') {
        opts.push({
          id: 'imp_another_plan',
          label: current.improveActionId === 'simple_plan' ? '🔄 خطة مراجعة أخرى' : '🔄 نصيحة أخرى لهذه المادة',
          userText:
            current.improveActionId === 'simple_plan'
              ? 'أعطني خطة مراجعة أخرى.'
              : 'أعطني نصيحة إضافية لتحسين مستواي في هذه المادة.',
          actionType: 'another_tip',
          payload: current.improveActionId,
          variant: 'accent',
        });
      }
      if (current.subject && ALL_QUESTIONS.some((q) => q.subject === current.subject)) {
        opts.push({
          id: 'imp_subj_train',
          label: `📝 تدرب على سؤال في ${SUBJECT_META[current.subject].name}`,
          userText: `أريد سؤالاً تدريبياً في ${SUBJECT_META[current.subject].name}`,
          actionType: 'next_quiz_question',
          payload: current.subject,
          variant: 'primary',
        });
      } else if (!current.subject) {
        opts.push({
          id: 'imp_go_train',
          label: '📝 التدريب على سؤال سريع الآن',
          userText: 'أريد التدريب على سؤال سريع.',
          actionType: 'select_improve_option',
          payload: 'practice',
          variant: 'primary',
        });
      }
      return [...opts, ...navTail];
    }

    case 'glossary_subject': {
      const subjectsWithTerms = SUBJECT_ORDER.filter((s) => GLOSSARY_TERMS.some((t) => t.subject === s));
      return [
        ...subjectsWithTerms.map((subj) => {
          const count = GLOSSARY_TERMS.filter((t) => t.subject === subj).length;
          return {
            id: `gl_subj_${subj}`,
            label: `${SUBJECT_EMOJI[subj]} ${SUBJECT_META[subj].name} (${count})`,
            userText: `مصطلحات ${SUBJECT_META[subj].name}`,
            actionType: 'select_subject' as const,
            payload: subj,
            variant: 'primary' as const,
          };
        }),
        ...navTail,
      ];
    }

    case 'glossary_list': {
      const subj = current.subject || 'biology';
      const terms = GLOSSARY_TERMS.filter((t) => t.subject === subj);
      return [
        {
          id: 'gl_random',
          label: '🎲 اشرح لي مصطلحاً عشوائياً من هذه المادة',
          userText: 'اختر لي مصطلحاً عشوائياً من هذه المادة.',
          actionType: 'random_glossary_term',
          payload: subj,
          variant: 'accent',
        },
        ...terms.map((t) => ({
          id: `gl_t_${getGlossaryTermKey(t)}`,
          label: `${t.ar} (${t.en})`,
          userText: `اشرح لي مصطلح: ${t.ar}`,
          actionType: 'select_glossary_term' as const,
          payload: getGlossaryTermKey(t),
          variant: 'primary' as const,
        })),
        ...navTail,
      ];
    }

    case 'glossary_detail': {
      const subj = current.subject || 'biology';
      return [
        {
          id: 'gl_another_random',
          label: '🎲 مصطلح عشوائي آخر من المادة',
          userText: 'اشرح لي مصطلحاً عشوائياً آخر.',
          actionType: 'random_glossary_term',
          payload: subj,
          variant: 'accent',
        },
        {
          id: 'gl_back_list',
          label: '📖 اختيار مصطلح آخر',
          actionType: 'go_back',
          variant: 'secondary',
        },
        {
          id: 'nav_root',
          label: '🏠 الأقسام الرئيسية',
          actionType: 'go_root',
          variant: 'secondary',
        },
      ];
    }

    default:
      return navTail;
  }
}

export function enterAssistantWithContextQuestion(
  state: AssistantEngineState,
  ctx: AssistantContextQuestion,
): AssistantStepResult {
  const matched = resolveQuestionRecord(ctx);
  const resolvedMedia = ctx.media || matched?.media;
  const resolvedQId = ctx.questionId || matched?.id;
  const nextSnapshot: AssistantFlowSnapshot = {
    step: 'hard_q_detail',
    subject: ctx.subject || matched?.subject,
    lessonId: ctx.lessonId || matched?.lessonId,
    questionId: resolvedQId,
    activeContextQuestion: {
      ...ctx,
      hint: ctx.hint || matched?.hint,
      explanation: ctx.explanation || matched?.explanation,
      trap: ctx.trap || matched?.trap,
      lessonId: ctx.lessonId || matched?.lessonId,
      questionId: resolvedQId,
      ...(resolvedMedia ? { media: resolvedMedia } : {}),
    },
  };

  return {
    nextState: {
      current: nextSnapshot,
      history: [{ step: 'root', activeContextQuestion: null }],
      lastVariantByKey: state.lastVariantByKey,
    },
    userBubbleText: `أريد فهم هذا السؤال: «${ctx.q}»`,
    botReplyText: formatQuestionIntroText(
      ctx.q,
      ctx.options || matched?.options,
      ctx.subjectName || (matched ? SUBJECT_META[matched.subject].name : undefined),
      ctx.lessonTitle || matched?.lessonTitle,
    ),
    ...(resolvedQId ? { questionId: resolvedQId } : {}),
    ...(resolvedMedia ? { questionMedia: resolvedMedia } : {}),
  };
}

export function processAssistantAction(
  state: AssistantEngineState,
  option: AssistantActionOption,
): AssistantStepResult {
  const { current, history, lastVariantByKey } = state;

  const pushNext = (nextSnapshot: AssistantFlowSnapshot, nextLastMap = lastVariantByKey): AssistantEngineState => ({
    current: nextSnapshot,
    history: [...history, current].slice(-30),
    lastVariantByKey: nextLastMap,
  });

  if (option.actionType === 'go_root') {
    return {
      nextState: {
        current: { step: 'root', activeContextQuestion: null },
        history: [],
        lastVariantByKey,
      },
      userBubbleText: '🏠 العودة إلى الأقسام الرئيسية',
      botReplyText: 'عدنا إلى الأقسام الرئيسية. اختر ما تود القيام به الآن:',
    };
  }

  if (option.actionType === 'go_back') {
    if (history.length === 0) {
      return {
        nextState: { current: { step: 'root', activeContextQuestion: null }, history: [], lastVariantByKey },
        botReplyText: 'أنت الآن في الأقسام الرئيسية. اختر القسم الذي يناسبك:',
      };
    }
    const prevSnapshot = history[history.length - 1];
    const nextHistory = history.slice(0, -1);
    return {
      nextState: {
        current: prevSnapshot,
        history: nextHistory,
        lastVariantByKey,
      },
      userBubbleText: '↩️ رجوع للخطوة السابقة',
      botReplyText: `تم الرجوع إلى: **${getAssistantBreadcrumb(prevSnapshot)}**. اختر من الخيارات بالأسفل:`,
    };
  }

  if (option.actionType === 'select_section') {
    const secId = option.payload as AssistantMainSectionId;
    switch (secId) {
      case 'review_lesson':
        return {
          nextState: pushNext({ step: 'review_subject' }),
          userBubbleText: option.userText,
          botReplyText: 'اختر المادة الدراسية التي تريد مراجعة أحد دروسها:',
        };
      case 'exam_tips':
        return {
          nextState: pushNext({ step: 'exam_tips_menu' }),
          userBubbleText: option.userText,
          botReplyText: 'اختر موضوع النصيحة التي تحتاجها للاستعداد أو التعامل مع الاختبار:',
        };
      case 'hard_question':
        return {
          nextState: pushNext({ step: 'hard_q_menu' }),
          userBubbleText: option.userText,
          botReplyText: 'اختر المادة لاستعراض دروسها وأسئلتها، أو افتح أسئلتك المحفوظة إذا كانت متوفرة:',
        };
      case 'improve_level':
        return {
          nextState: pushNext({ step: 'improve_menu' }),
          userBubbleText: option.userText,
          botReplyText: 'كيف تود البدء بتطوير مستواك الدراسي الآن؟',
        };
      case 'glossary_term':
        return {
          nextState: pushNext({ step: 'glossary_subject' }),
          userBubbleText: option.userText,
          botReplyText: 'اختر المادة لعرض مصطلحاتها المعتمدة من قاموس المنصة:',
        };
      case 'study_tips':
        return {
          nextState: pushNext({ step: 'study_tips_menu' }),
          userBubbleText: option.userText,
          botReplyText: 'اختر التحدي أو الجانب الذي تريد فيه نصيحة للمذاكرة:',
        };
    }
  }

  if (option.actionType === 'select_subject') {
    const payload = option.payload || 'biology';

    if (current.step === 'review_subject') {
      const subj = payload as SubjectKey;
      if (SUBJECT_META[subj].continuousAssessment) {
        const lessons = getLessonsForSubjectAndPeriod(subj, 'all');
        if (lessons.length === 0) {
          return {
            nextState: state,
            userBubbleText: option.userText,
            botReplyText: `مادة **${SUBJECT_META[subj].name}** تتبع نظام **التقويم المستمر الشامل** دون تقسيم إلى فترات، ولم تُضف بعد دروس أو أسئلة معتمدة لهذه المادة في بنك المنهج الحالي. يمكنك اختيار مادة أخرى أو الاستفادة من نصائح المذاكرة العامة.`,
          };
        }
        return {
          nextState: pushNext({ step: 'review_lesson', subject: subj, periodKey: 'comprehensive' }),
          userBubbleText: option.userText,
          botReplyText: `تتبع مادة **${SUBJECT_META[subj].name}** نظام التقويم المستمر الشامل. اختر الدرس الذي تريد مراجعته (${lessons.length} دروس متاحة):`,
        };
      }
      return {
        nextState: pushNext({ step: 'review_period', subject: subj }),
        userBubbleText: option.userText,
        botReplyText:
          subj === 'critical_thinking'
            ? `اختر الوحدة التي تود مراجعة دروسها في **${SUBJECT_META[subj].name}**:`
            : `اختر الفترة في **${SUBJECT_META[subj].name}** لعرض دروسها:`,
      };
    }

    if (current.step === 'hard_q_menu') {
      const subj = payload as SubjectKey;
      const lessons = LESSONS_DATA.filter((l) => l.subject === subj && l.questions.length > 0);
      if (lessons.length === 0) {
        return {
          nextState: state,
          userBubbleText: option.userText,
          botReplyText: `لا تتوفر دروس أو أسئلة معتمدة مضافة حالياً لمادة **${SUBJECT_META[subj].name}**؛ فور إضافة الأسئلة المعتمدة ستظهر هنا مباشرة.`,
        };
      }
      return {
        nextState: pushNext({ step: 'hard_q_lesson', subject: subj }),
        userBubbleText: option.userText,
        botReplyText: `اختر الدرس في **${SUBJECT_META[subj].name}** لاستعراض أسئلته الصعبة وتفسيراتها:`,
      };
    }

    if (current.step === 'improve_subject_pick') {
      if (current.improveActionId === 'practice') {
        const pool =
          payload === 'any'
            ? ALL_QUESTIONS
            : ALL_QUESTIONS.filter((q) => q.subject === (payload as SubjectKey));
        if (payload !== 'any' && pool.length === 0) {
          const subjName = SUBJECT_META[payload as SubjectKey]?.name || payload;
          return {
            nextState: state,
            userBubbleText: option.userText,
            botReplyText: `لا توجد أسئلة معتمدة مضافة لمادة **${subjName}** حتى الآن للتدريب عليها. يمكنك اختيار مادة أخرى أو اختيار «🎲 سؤال متنوع من جميع المواد».`,
          };
        }
        const safePool = pool.length > 0 ? pool : ALL_QUESTIONS;
        const poolKey = `quiz_${payload}`;
        const { index, nextLastMap } = pickNonRepeatingIndex(poolKey, safePool.length, lastVariantByKey);
        const chosenQ = safePool[index];
        return {
          nextState: pushNext(
            {
              step: 'improve_quiz',
              subject: payload === 'any' ? undefined : (payload as SubjectKey),
              improveActionId: 'practice',
              quizQuestionId: chosenQ.id,
              quizSourceStep: 'improve_subject_pick',
            },
            nextLastMap,
          ),
          userBubbleText: option.userText,
          botReplyText: formatPracticeQuestionPrompt(chosenQ),
          questionId: chosenQ.id,
          ...(chosenQ.media ? { questionMedia: chosenQ.media } : {}),
        };
      }

      const subj = payload as SubjectKey;
      const { text, nextLastMap } = buildSubjectImprovementMessage(subj, lastVariantByKey);
      return {
        nextState: pushNext(
          {
            step: 'improve_result',
            subject: subj,
            improveActionId: 'by_subject',
          },
          nextLastMap,
        ),
        userBubbleText: option.userText,
        botReplyText: text,
      };
    }

    if (current.step === 'glossary_subject') {
      const subj = payload as SubjectKey;
      const count = GLOSSARY_TERMS.filter((t) => t.subject === subj).length;
      return {
        nextState: pushNext({ step: 'glossary_list', subject: subj }),
        userBubbleText: option.userText,
        botReplyText: `تضم مادة **${SUBJECT_META[subj].name}** **${count}** مصطلحاً معتمداً في قاموس المنصة. اختر المصطلح الذي تريد شرحه:`,
      };
    }
  }

  if (option.actionType === 'select_period') {
    const subj = current.subject || 'biology';
    const periodKey = option.payload || 'period1';
    const lessons = getLessonsForSubjectAndPeriod(subj, periodKey).filter((l) => l.questions.length > 0);
    if (lessons.length === 0) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: `لا توجد دروس أو أسئلة معتمدة متاحة حالياً في هذا القسم لمادة **${SUBJECT_META[subj].name}**؛ فور إضافة أوراق العمل المعتمدة ستظهر هنا مباشرة.`,
      };
    }
    return {
      nextState: pushNext({ step: 'review_lesson', subject: subj, periodKey }),
      userBubbleText: option.userText,
      botReplyText: `اختر الدرس الذي تريد مراجعته (${lessons.length} دروس متاحة):`,
    };
  }

  if (option.actionType === 'select_lesson') {
    const lessonId = option.payload;
    const lesson = LESSONS_DATA.find((l) => l.id === lessonId);
    if (!lesson) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'تعذر العثور على بيانات هذا الدرس في المنهج الحالي. يرجى اختيار درس آخر.',
      };
    }

    if (current.step === 'review_lesson') {
      const { text } = formatLessonReviewText(lesson, 0);
      return {
        nextState: pushNext({
          step: 'review_detail',
          subject: lesson.subject,
          periodKey: current.periodKey,
          lessonId: lesson.id,
          lessonPointsOffset: 0,
        }),
        userBubbleText: option.userText,
        botReplyText: text,
      };
    }

    if (current.step === 'hard_q_lesson') {
      return {
        nextState: pushNext({
          step: 'hard_q_list',
          subject: lesson.subject,
          lessonId: lesson.id,
        }),
        userBubbleText: option.userText,
        botReplyText: `اختر السؤال من **${lesson.title}** لعرض تلميحه وتفسيره (الأسئلة الصعبة 🔴 مرتبة أولاً):`,
      };
    }
  }

  if (option.actionType === 'more_lesson_points') {
    const lesson = LESSONS_DATA.find((l) => l.id === (option.payload || current.lessonId));
    if (!lesson) {
      return { nextState: state, botReplyText: 'لا تتوفر نقاط إضافية لهذا الدرس.' };
    }
    const nextOffset = (current.lessonPointsOffset || 0) + 4;
    const wrappedOffset = nextOffset >= lesson.questions.length ? 0 : nextOffset;
    const { text } = formatLessonReviewText(lesson, wrappedOffset);
    return {
      nextState: {
        ...state,
        current: { ...current, lessonPointsOffset: wrappedOffset },
      },
      userBubbleText: option.userText,
      botReplyText: text,
    };
  }

  if (option.actionType === 'start_lesson_quiz') {
    const lesson = LESSONS_DATA.find((l) => l.id === (option.payload || current.lessonId));
    if (!lesson || lesson.questions.length === 0) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'لا توجد أسئلة تدريبية مسجلة لهذا الدرس حالياً.',
      };
    }
    const { index, nextLastMap } = pickNonRepeatingIndex(
      `lesson_quiz_${lesson.id}`,
      lesson.questions.length,
      lastVariantByKey,
    );
    const chosenQ = lesson.questions[index];
    return {
      nextState: pushNext(
        {
          step: 'review_quiz',
          subject: lesson.subject,
          periodKey: current.periodKey,
          lessonId: lesson.id,
          quizQuestionId: chosenQ.id,
          quizSourceStep: 'review_detail',
        },
        nextLastMap,
      ),
      userBubbleText: option.userText,
      botReplyText: formatPracticeQuestionPrompt(chosenQ, `📝 سؤال تدريبي من ${lesson.title}`),
      questionId: chosenQ.id,
      ...(chosenQ.media ? { questionMedia: chosenQ.media } : {}),
    };
  }

  if (option.actionType === 'answer_quiz_option') {
    const q = ALL_QUESTIONS.find((item) => item.id === current.quizQuestionId);
    const chosenIdx = Number(option.payload);
    if (!q || Number.isNaN(chosenIdx)) {
      return { nextState: state, botReplyText: 'تعذر التحقق من بيانات هذا السؤال.' };
    }
    const isCorrect = chosenIdx === q.answer;
    const correctLetter = ARABIC_LETTERS[q.answer] || String(q.answer + 1);
    const correctText = q.options[q.answer];

    const lines: string[] = [];
    lines.push(isCorrect ? '### ✅ أحسنت! إجابة صحيحة.' : '### ❌ إجابة غير صحيحة.');
    lines.push(`**الإجابة الصحيحة:** ${correctLetter}) ${correctText}`);
    lines.push('');
    lines.push(`**👨‍🏫 الشرح المعتمد:** ${q.explanation}`);
    if (q.trap) {
      lines.push('');
      lines.push(`**⚠️ تنبيه مهم:** ${q.trap}`);
    }

    // Pick a next question automatically if they want to continue, or step back
    const sameScopePool =
      current.step === 'review_quiz' && current.lessonId
        ? ALL_QUESTIONS.filter((item) => item.lessonId === current.lessonId)
        : current.subject
          ? ALL_QUESTIONS.filter((item) => item.subject === current.subject)
          : ALL_QUESTIONS;
    const withoutCurrent = sameScopePool.filter((item) => item.id !== q.id);
    const poolToUse = withoutCurrent.length > 0 ? withoutCurrent : sameScopePool.length > 0 ? sameScopePool : ALL_QUESTIONS;
    const { index, nextLastMap } = pickNonRepeatingIndex(
      `after_ans_${current.lessonId || current.subject || 'all'}`,
      poolToUse.length,
      lastVariantByKey,
    );
    const nextQ = poolToUse[index];

    if (sameScopePool.length > 1 && nextQ) {
      lines.push('');
      lines.push('---');
      lines.push(formatPracticeQuestionPrompt(nextQ, '🔁 سؤال تدريبي تالٍ'));
      return {
        nextState: {
          ...state,
          current: {
            ...current,
            quizQuestionId: nextQ.id,
          },
          lastVariantByKey: nextLastMap,
        },
        userBubbleText: option.userText,
        botReplyText: lines.join('\n'),
        questionId: nextQ.id,
        ...(nextQ.media ? { questionMedia: nextQ.media } : {}),
      };
    }

    const backSnapshot = history[history.length - 1] || { step: 'root' };
    return {
      nextState: {
        current: backSnapshot,
        history: history.slice(0, -1),
        lastVariantByKey,
      },
      userBubbleText: option.userText,
      botReplyText: lines.join('\n'),
    };
  }

  if (option.actionType === 'select_tip_topic' || option.actionType === 'another_tip') {
    const rawKey = option.payload || current.tipTopicId || '';

    if (rawKey === 'simple_plan') {
      const { index, nextLastMap } = pickNonRepeatingIndex('simple_plan', SIMPLE_REVIEW_PLANS.length, lastVariantByKey);
      return {
        nextState: {
          ...state,
          current: { ...current, improveActionId: 'simple_plan' },
          lastVariantByKey: nextLastMap,
        },
        userBubbleText: option.userText,
        botReplyText: SIMPLE_REVIEW_PLANS[index],
      };
    }

    if (rawKey === 'by_subject' && current.subject) {
      const { text, nextLastMap } = buildSubjectImprovementMessage(current.subject, lastVariantByKey);
      return {
        nextState: {
          ...state,
          lastVariantByKey: nextLastMap,
        },
        userBubbleText: option.userText,
        botReplyText: text,
      };
    }

    const [group, topicId] = rawKey.split(':');
    const topics = group === 'study' ? STUDY_TIPS_TOPICS : EXAM_TIPS_TOPICS;
    const topic = topics.find((t) => t.id === topicId);
    if (!topic || topic.responses.length === 0) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'لم يتم العثور على نصائح مسجلة لهذا الخيار حالياً.',
      };
    }

    const poolKey = `${group}:${topic.id}`;
    const { index, nextLastMap } = pickNonRepeatingIndex(poolKey, topic.responses.length, lastVariantByKey);
    const targetStep = group === 'study' ? 'study_tips_detail' : 'exam_tips_detail';

    const nextState =
      option.actionType === 'another_tip'
        ? { ...state, lastVariantByKey: nextLastMap }
        : pushNext({ step: targetStep, tipTopicId: poolKey }, nextLastMap);

    return {
      nextState,
      userBubbleText: option.userText,
      botReplyText: topic.responses[index],
    };
  }

  if (option.actionType === 'pick_saved_questions') {
    const saved = getSavedQuestions();
    if (saved.length === 0) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'لا توجد أسئلة محفوظة في متصفحك حالياً. يمكنك حفظ أي سؤال أثناء الاختبار بالضغط على زر «🔖 حفظ».',
      };
    }
    return {
      nextState: pushNext({ step: 'hard_q_subject' }),
      userBubbleText: option.userText,
      botReplyText: `لديك **${saved.length}** سؤالاً محفوظاً. اختر السؤال الذي تريد فهمه ومراجعته:`,
    };
  }

  if (option.actionType === 'select_saved_question') {
    const saved = getSavedQuestions();
    const item = saved.find((s) => s.id === option.payload);
    if (!item) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'تعذر العثور على هذا السؤال المحفوظ.',
      };
    }
    const matched = resolveQuestionRecord({ q: item.q, questionId: item.id }, item.id);
    const resolvedMedia = item.media || matched?.media;
    const resolvedQId = matched?.id || item.id;
    const ctx: AssistantContextQuestion = {
      q: item.q,
      options: matched?.options,
      correctOption: item.correctOption,
      lessonTitle: item.lessonTitle,
      subjectName: item.subjectName,
      explanation: item.explanation || matched?.explanation,
      hint: matched?.hint,
      trap: matched?.trap,
      lessonId: matched?.lessonId,
      questionId: resolvedQId,
      subject: item.subject,
      ...(resolvedMedia ? { media: resolvedMedia } : {}),
    };

    return {
      nextState: pushNext({
        step: 'hard_q_detail',
        subject: item.subject,
        lessonId: matched?.lessonId,
        questionId: matched?.id,
        savedQuestionId: item.id,
        activeContextQuestion: ctx,
      }),
      userBubbleText: option.userText,
      botReplyText: formatQuestionIntroText(item.q, matched?.options, item.subjectName, item.lessonTitle),
      questionId: resolvedQId,
      ...(resolvedMedia ? { questionMedia: resolvedMedia } : {}),
    };
  }

  if (option.actionType === 'select_question') {
    const q = ALL_QUESTIONS.find((item) => item.id === option.payload);
    if (!q) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'تعذر العثور على بيانات هذا السؤال.',
      };
    }
    const subjName = SUBJECT_META[q.subject].name;
    const ctx: AssistantContextQuestion = {
      q: q.q,
      options: q.options,
      correctOption: q.options[q.answer],
      lessonTitle: q.lessonTitle,
      subjectName: subjName,
      explanation: q.explanation,
      hint: q.hint,
      trap: q.trap,
      lessonId: q.lessonId,
      questionId: q.id,
      subject: q.subject,
      ...(q.media ? { media: q.media } : {}),
    };
    return {
      nextState: pushNext({
        step: 'hard_q_detail',
        subject: q.subject,
        lessonId: q.lessonId,
        questionId: q.id,
        activeContextQuestion: ctx,
      }),
      userBubbleText: option.userText,
      botReplyText: formatQuestionIntroText(q.q, q.options, subjName, q.lessonTitle),
      questionId: q.id,
      ...(q.media ? { questionMedia: q.media } : {}),
    };
  }

  if (option.actionType === 'show_hint') {
    const qId = option.payload || current.questionId || current.quizQuestionId;
    const matched = resolveQuestionRecord(current.activeContextQuestion, qId);
    const hintText = current.activeContextQuestion?.hint || matched?.hint;
    return {
      nextState: state,
      userBubbleText: option.userText,
      botReplyText: hintText?.trim()
        ? `### 💡 تلميح يساعدك على الحل\n${hintText}`
        : 'لا يتوفر تلميح إضافي مسجل لهذا السؤال في قاعدة البيانات الحالية.',
    };
  }

  if (option.actionType === 'show_explanation') {
    const matched = resolveQuestionRecord(current.activeContextQuestion, current.questionId);
    const correctOption =
      current.activeContextQuestion?.correctOption ||
      (matched ? matched.options[matched.answer] : undefined);
    const explanation = current.activeContextQuestion?.explanation || matched?.explanation;

    if (!explanation?.trim() && !correctOption) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'لا تتوفر بيانات تفسير إضافية مسجلة لهذا السؤال حالياً.',
      };
    }

    const lines: string[] = ['### 👨‍🏫 تفسير الإجابة وسبب صحتها'];
    if (correctOption) {
      lines.push(`- **الإجابة الصحيحة:** ${correctOption}`);
    }
    if (explanation?.trim()) {
      lines.push(`- **الشرح المعتمد:** ${explanation}`);
    } else {
      lines.push('- لا يتوفر نص شرح مفصل مسجل لهذا السؤال حالياً.');
    }
    return {
      nextState: state,
      userBubbleText: option.userText,
      botReplyText: lines.join('\n'),
    };
  }

  if (option.actionType === 'show_trap') {
    const matched = resolveQuestionRecord(current.activeContextQuestion, current.questionId);
    const trapText = current.activeContextQuestion?.trap || matched?.trap;
    return {
      nextState: state,
      userBubbleText: option.userText,
      botReplyText: trapText?.trim()
        ? `### ⚠️ تنبيه مهم وفخ شائع\n${trapText}`
        : 'لا يوجد تنبيه أو فخ خاص مسجل لهذا السؤال؛ يمكنك الاعتماد على التلميح والتفسير المعتمدين.',
    };
  }

  if (option.actionType === 'next_quiz_question') {
    const target = option.payload;
    let pool: NormalizedQuestion[] = [];
    if (target && SUBJECT_ORDER.includes(target as SubjectKey)) {
      pool = ALL_QUESTIONS.filter((q) => q.subject === (target as SubjectKey));
      if (pool.length === 0) {
        return {
          nextState: state,
          userBubbleText: option.userText,
          botReplyText: `لا توجد أسئلة معتمدة مضافة لمادة **${SUBJECT_META[target as SubjectKey].name}** حتى الآن.`,
        };
      }
    } else if (target) {
      pool = ALL_QUESTIONS.filter((q) => q.lessonId === target);
    }
    if (pool.length === 0) pool = ALL_QUESTIONS;

    const { index, nextLastMap } = pickNonRepeatingIndex(
      `next_q_${target || 'all'}`,
      pool.length,
      lastVariantByKey,
    );
    const chosenQ = pool[index];
    const nextStep = current.step === 'improve_result' ? 'improve_quiz' : 'hard_q_quiz';
    return {
      nextState: pushNext(
        {
          step: nextStep,
          subject: chosenQ.subject,
          lessonId: chosenQ.lessonId,
          improveActionId: current.improveActionId,
          quizQuestionId: chosenQ.id,
        },
        nextLastMap,
      ),
      userBubbleText: option.userText,
      botReplyText: formatPracticeQuestionPrompt(chosenQ),
      questionId: chosenQ.id,
      ...(chosenQ.media ? { questionMedia: chosenQ.media } : {}),
    };
  }

  if (option.actionType === 'select_improve_option') {
    const act = option.payload;
    if (act === 'by_subject') {
      return {
        nextState: pushNext({ step: 'improve_subject_pick', improveActionId: 'by_subject' }),
        userBubbleText: option.userText,
        botReplyText: 'اختر المادة التي تريد رفع مستواك فيها:',
      };
    }
    if (act === 'practice') {
      return {
        nextState: pushNext({ step: 'improve_subject_pick', improveActionId: 'practice' }),
        userBubbleText: option.userText,
        botReplyText: 'اختر المادة للتدريب على سؤال مباشر، أو اختر سؤالاً متنوعاً من كل المواد:',
      };
    }
    if (act === 'what_to_review') {
      return {
        nextState: pushNext({ step: 'improve_result', improveActionId: 'what_to_review' }),
        userBubbleText: option.userText,
        botReplyText: buildLocalProgressDiagnosis(),
      };
    }
    if (act === 'simple_plan') {
      const { index, nextLastMap } = pickNonRepeatingIndex('simple_plan', SIMPLE_REVIEW_PLANS.length, lastVariantByKey);
      return {
        nextState: pushNext(
          { step: 'improve_result', improveActionId: 'simple_plan' },
          nextLastMap,
        ),
        userBubbleText: option.userText,
        botReplyText: SIMPLE_REVIEW_PLANS[index],
      };
    }
  }

  if (option.actionType === 'select_glossary_term' || option.actionType === 'random_glossary_term') {
    let term: GlossaryTerm | undefined;
    let nextLastMap = lastVariantByKey;

    if (option.actionType === 'random_glossary_term') {
      const subj = (option.payload as SubjectKey) || current.subject || 'biology';
      const subjTerms = GLOSSARY_TERMS.filter((t) => t.subject === subj);
      if (subjTerms.length === 0) {
        return {
          nextState: state,
          userBubbleText: option.userText,
          botReplyText: 'لا توجد مصطلحات مسجلة لهذه المادة في القاموس حالياً.',
        };
      }
      const picked = pickNonRepeatingIndex(`gl_rand_${subj}`, subjTerms.length, lastVariantByKey);
      nextLastMap = picked.nextLastMap;
      term = subjTerms[picked.index];
    } else {
      term = GLOSSARY_TERMS.find((t) => getGlossaryTermKey(t) === option.payload);
    }

    if (!term) {
      return {
        nextState: state,
        userBubbleText: option.userText,
        botReplyText: 'تعذر العثور على هذا المصطلح في قاموس المنصة.',
      };
    }

    const subjName = SUBJECT_META[term.subject].name;
    const text = [
      `### 📖 ${term.ar}`,
      `- **المقابل بالإنجليزية:** \`${term.en}\``,
      `- **المادة والنطاق:** ${subjName} — ${term.unit}`,
      `- **الدرس المرتبط:** ${term.lesson}`,
      '',
      `**التعريف المعتمد:** ${term.def}`,
    ].join('\n');

    const nextState =
      current.step === 'glossary_detail'
        ? {
            ...state,
            current: {
              ...current,
              subject: term.subject,
              glossaryTermKey: getGlossaryTermKey(term),
            },
            lastVariantByKey: nextLastMap,
          }
        : pushNext(
            {
              step: 'glossary_detail',
              subject: term.subject,
              glossaryTermKey: getGlossaryTermKey(term),
            },
            nextLastMap,
          );

    return {
      nextState,
      userBubbleText: option.userText,
      botReplyText: text,
    };
  }

  return {
    nextState: state,
    botReplyText: 'اختر أحد الخيارات المتاحة أدناه للمتابعة.',
  };
}
