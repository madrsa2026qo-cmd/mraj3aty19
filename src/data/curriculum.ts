import { BIOLOGY_LESSONS } from './biology';
import { KIFAYAT_LESSONS } from './kifayat';
import { CHEMISTRY_LESSONS } from './chemistry';
import { ENGLISH_LESSONS } from './english';
import { CRITICAL_THINKING_LESSONS } from './critical_thinking';
import { QURAN_LESSONS } from './quran';
import { DIGITAL_TECH_LESSONS } from './digital_tech';
import { MATH_P1_LESSONS } from './math_p1';
import { MATH_CH2_LESSONS } from './math_ch2';
import { MATH_CH3_LESSONS } from './math_ch3';
import { MATH_CH4_LESSONS } from './math_ch4';
import {
  AchievementItem,
  GlossaryTerm,
  LessonData,
  NormalizedQuestion,
  RawLessonData,
  SubjectKey,
  SubjectMeta,
} from '../types';

export function buildBalancedLessonsData(rawLessons: RawLessonData[]): LessonData[] {
  // Balanced permutation patterns over [0, 1, 2, 3] so static bank answers
  // (used e.g. in daily question) are evenly distributed without predictable 0,1,2,3 repeats.
  const subjectCounters: Record<string, number> = {};
  const usedQuestionIds = new Set<string>();
  const patterns = [
    [0, 2, 1, 3],
    [1, 3, 0, 2],
    [2, 0, 3, 1],
    [3, 1, 2, 0],
    [1, 0, 3, 2],
    [2, 3, 0, 1],
  ];

  return rawLessons.map((lesson) => {
    // Separate fallback counter ensures inserting a question with an explicit `rawQ.id`
    // in the middle of a lesson never shifts existing legacy `${lesson.id}_q{n}` IDs.
    let fallbackSeq = 0;

    const normalizedQuestions: NormalizedQuestion[] = lesson.questions.map((rawQ, qIndex) => {
      const explicitId = typeof rawQ.id === 'string' ? rawQ.id.trim() : '';
      let resolvedId = explicitId;

      if (resolvedId) {
        if (usedQuestionIds.has(resolvedId)) {
          throw new Error(`Duplicate question id detected in curriculum bank: "${resolvedId}"`);
        }
      } else {
        do {
          fallbackSeq += 1;
          resolvedId = `${lesson.id}_q${fallbackSeq}`;
        } while (usedQuestionIds.has(resolvedId));
      }
      usedQuestionIds.add(resolvedId);

      let alignedMedia = rawQ.media;
      if (alignedMedia) {
        if (alignedMedia.questionId && alignedMedia.questionId !== resolvedId) {
          throw new Error(
            `Mismatched media.questionId "${alignedMedia.questionId}" for question "${resolvedId}"`,
          );
        }
        alignedMedia = {
          ...alignedMedia,
          questionId: resolvedId,
        };
      }

      const options = [...rawQ.options];
      let answer = rawQ.answer;
      const cycle = ['easy', 'medium', 'hard'] as const;
      const difficulty = rawQ.difficulty || cycle[qIndex % 3];

      if (Array.isArray(options) && options.length === 4 && answer >= 0 && answer < 4) {
        const idx = subjectCounters[lesson.subject] || 0;
        subjectCounters[lesson.subject] = idx + 1;

        const blockIdx = Math.floor(idx / 4) % patterns.length;
        const posInBlock = idx % 4;
        const targetIndex = patterns[blockIdx][posInBlock];

        const correctText = options[answer];
        const wrong = options.filter((_, oIdx) => oIdx !== answer);
        // Deterministic rotation of distractors so wrong choices aren't always in fixed slots
        const shift = (idx + qIndex) % 3;
        const rotatedWrong = [wrong[shift], wrong[(shift + 1) % 3], wrong[(shift + 2) % 3]];

        const reordered: string[] = [];
        let w = 0;
        for (let s = 0; s < 4; s++) {
          reordered.push(s === targetIndex ? correctText : rotatedWrong[w++]);
        }
        options.splice(0, 4, ...reordered);
        answer = targetIndex;
      }

      return {
        ...rawQ,
        ...(alignedMedia ? { media: alignedMedia } : {}),
        options,
        answer,
        difficulty,
        id: resolvedId,
        subject: lesson.subject,
        period: lesson.period,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        lessonNumber: lesson.lessonNumber,
      };
    });

    return {
      id: lesson.id,
      subject: lesson.subject,
      period: lesson.period,
      lessonNumber: lesson.lessonNumber,
      title: lesson.title,
      questions: normalizedQuestions,
    };
  });
}

export const LESSONS_DATA: LessonData[] = buildBalancedLessonsData([
  ...BIOLOGY_LESSONS,
  ...KIFAYAT_LESSONS,
  ...CHEMISTRY_LESSONS,
  ...ENGLISH_LESSONS,
  ...CRITICAL_THINKING_LESSONS,
  ...QURAN_LESSONS,
  ...DIGITAL_TECH_LESSONS,
  ...MATH_P1_LESSONS,
  ...MATH_CH2_LESSONS,
  ...MATH_CH3_LESSONS,
  ...MATH_CH4_LESSONS,
]);

export const SUBJECT_META: Record<SubjectKey, SubjectMeta> = {
  biology: {
    name: 'الأحياء 1',
    badge: 'مادة الأحياء 1 (الفترات + الفترة النهائية المعتمدة)',
    hasFinalPeriod: true,
    p1Range: 'د 1 - 11',
    p1Sub: 'مدخل الأحياء إلى الطحالب والطلائعيات',
    p2Range: 'د 12 - 21',
    p2Sub: 'الفطريات والحيوانات والديدان والرخويات والحلقية',
    finalAvailable: true,
    finalBadge: 'شامل + النهائي (د 1 - 23)',
    finalSub: 'الفترة الأولى + الفترة الثانية + تحديد النهائي المعتمد',
    accent: 'emerald',
  },
  kifayat: {
    name: 'الكفايات اللغوية 1-1',
    badge: 'مادة الكفايات اللغوية 1-1 (الفترات + الفترة النهائية المعتمدة)',
    hasFinalPeriod: true,
    p1Range: 'ص 1 - 5',
    p1Sub: 'الكفاية النحوية وأسلوب الشرط',
    p2Range: 'ص 6 - 14',
    p2Sub: 'الإملاء والقراءة المركزة والكتابة',
    finalAvailable: true,
    finalBadge: 'شامل + النهائي (ص 1 - 14)',
    finalSub: 'الفترة الأولى + الفترة الثانية + تطبيقات النهائي المعتمدة',
    accent: 'sky',
  },
  chemistry: {
    name: 'الكيمياء 1',
    badge: 'مادة الكيمياء 1 (الفترات + الفترة النهائية المعتمدة)',
    hasFinalPeriod: true,
    p1Range: 'ص 1 - 16',
    p1Sub: 'مقدمة الكيمياء والمادة والذرة والتفاعلات',
    p2Range: 'ص 17 - 26',
    p2Sub: 'المحاليل المائية والمول والحسابات الكيميائية',
    finalAvailable: true,
    finalBadge: 'شامل + التحديد النهائي',
    finalSub: 'الفترة الأولى + الفترة الثانية + التحديد النهائي المعتمد',
    accent: 'violet',
  },
  english: {
    name: 'اللغة الإنجليزية (Mega Goal 1)',
    badge: 'مادة اللغة الإنجليزية • Mega Goal 1',
    hasFinalPeriod: true,
    p1Range: 'ص 6 - 48',
    p1Sub: 'الوحدات 1–3 (التغييرات، المهن، المستقبل)',
    p2Range: 'ص 54 - 96',
    p2Sub: 'الوحدات 4–6 (الإعلانات، الحوادث، النصائح)',
    finalAvailable: true,
    finalBadge: 'شامل + النهائي (ص 2 - 96)',
    finalSub: 'الفترة الأولى + الفترة الثانية + محتوى النهائي والتوسع',
    accent: 'rose',
  },
  critical_thinking: {
    name: 'التفكير الناقد',
    badge: 'مادة التفكير الناقد · المسار العام (الفترة الشاملة + التحديد الحر)',
    hasFinalPeriod: false,
    twoModeOnly: true,
    p1Range: 'الوحدة 1',
    p1Sub: 'حل المشكلات والعمل الجماعي والحوار والحجاج والإبداع',
    p2Range: 'الوحدة 2',
    p2Sub: 'وجاهة الشواهد والمغالطات والمنهج الرياضي والتجريبي والذكاء الاصطناعي',
    finalAvailable: false,
    finalBadge: '',
    finalSub: '',
    comprehensiveRange: '16 درساً (و 1–2)',
    comprehensiveSub: 'يشمل كامل منهج التفكير الناقد تلقائياً دون تحديد يدوي',
    accent: 'teal',
  },
  quran: {
    name: 'القرآن الكريم وتفسيره',
    badge: 'مادة القرآن الكريم وتفسيره · تقويم مستمر (بدون فترات)',
    hasFinalPeriod: false,
    twoModeOnly: false,
    continuousAssessment: true,
    p1Range: '',
    p1Sub: '',
    p2Range: '',
    p2Sub: '',
    finalAvailable: false,
    finalBadge: '',
    finalSub: '',
    comprehensiveRange: 'المنهج كاملاً',
    comprehensiveSub: 'مادة تقويم مستمر بدون فترات — يشمل كامل المنهج المعتمد تلقائياً',
    accent: 'amber',
  },
  digital_tech: {
    name: 'التقنية الرقمية 1',
    badge: 'مادة التقنية الرقمية 1 · تقويم مستمر (فترتان فقط بدون اختبار نهائي)',
    hasFinalPeriod: false,
    twoModeOnly: false,
    continuousAssessment: false,
    customRangeMode: 'lesson_range',
    p1Range: 'د 2 - 5',
    p1Sub: 'الدروس من 2 إلى 5',
    p2Range: 'د 6 - 12',
    p2Sub: 'الدروس من 6 إلى 12',
    finalAvailable: false,
    finalBadge: '',
    finalSub: '',
    comprehensiveRange: 'الدروس 2 - 12',
    comprehensiveSub: 'تقويم مستمر من فترتين (2–5 و 6–12) دون اختبار نهائي',
    accent: 'cyan',
  },
  math: {
    name: 'الرياضيات 1-1',
    badge: 'مادة الرياضيات 1-1 (الفترات + الاختبار النهائي الشامل)',
    hasFinalPeriod: true,
    twoModeOnly: false,
    p1Range: 'ص 12 - 73',
    p1Sub: 'الفصل 1: التبرير والبرهان (8 دروس)',
    p2Range: 'ص 86 - 262',
    p2Sub: 'الفصول 2–4: التوازي، المثلثات، العلاقات في المثلث (19 درساً)',
    finalAvailable: true,
    finalBadge: 'شامل + النهائي (ص 12 - 262)',
    finalSub: 'كامل منهج الرياضيات 1-1 (الفترتان الأولى والثانية)',
    comprehensiveRange: 'ص 12 - 262',
    comprehensiveSub: 'كامل منهج الرياضيات 1-1 عبر الفصول الأربعة (27 درساً)',
    accent: 'indigo',
  },
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  // الأحياء 1
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 1: مدخل إلى علم الأحياء', ar: 'علم الأحياء', en: 'Biology', def: 'العلم الذي يدرس أصل الحياة وتاريخها وتركيب المخلوقات الحية ووظائفها وتفاعلها مع البيئة.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 2: خصائص الحياة', ar: 'الاتزان الداخلي', en: 'Homeostasis', def: 'تنظيم الظروف الداخلية للمخلوق الحي للحفاظ على استقرار جسمه وبقائه حياً.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 2: خصائص الحياة', ar: 'التكيف', en: 'Adaptation', def: 'أي صفة موروثة ناتجة عن تغير في تركيب جسم المخلوق الحي لملاءمة الوظيفة التي يؤديها في بيئته.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 4: طرائق العلم', ar: 'الفرضية', en: 'Hypothesis', def: 'تفسير علمي منطقي قابل للاختبار والتجريب لحل مشكلة علمية.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 5: تاريخ التصنيف', ar: 'التسمية الثنائية', en: 'Binomial Nomenclature', def: 'نظام لينيوس لتسمية المخلوقات الحية باسمين لاتينيين: الجنس (بحرف كبير) والنوع (بحرف صغير).' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 6: التصنيف الحديث', ar: 'الكايتين', en: 'Chitin', def: 'مادة عديدة التسكر تدخل في تركيب الجدار الخلوي للفطريات والهيكل الخارجي للمفصليات.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 7: البكتيريا', ar: 'الانقسام الثنائي', en: 'Binary Fission', def: 'تكاثر لاجنسي تنقسم فيه الخلية البكتيرية إلى خليتين متطابقتين وراثياً.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 8: بقاء البكتيريا', ar: 'البوغ الداخلي', en: 'Endospore', def: 'خلية بكتيرية كامنة محاطة بغلاف سميك مقاومة للظروف البيئية القاسية كالحرارة والجفاف.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 9: الفيروسات والبريونات', ar: 'البريون', en: 'Prion', def: 'بروتين ممرض خالٍ من المادة الوراثية يسبب العدوى أو التلف الدماغي نتيجة تغير طيّ شكله.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 9: الفيروسات والبريونات', ar: 'آكل البكتيريا', en: 'Bacteriophage', def: 'فيروس يهاجم البكتيريا ويتكاثر داخلها عبر دورة التحلل أو الدورة الاندماجية.' },
  { subject: 'biology', unit: 'الفترة الأولى', lesson: 'الدرس 10: مدخل إلى الطلائعيات وتنوع الأوليات', ar: 'الأوليات', en: 'Protozoans', def: 'طلائعيات وحيدة الخلية شبيهة بالحيوانات غير ذاتية التغذية تتحرك بالأهداب أو الأسواط أو الأقدام الكاذبة.' },
  { subject: 'biology', unit: 'الفترة الثانية', lesson: 'الدرس 14: الأشنات والفطريات الجذرية', ar: 'الأشنات', en: 'Lichens', def: 'علاقة تكافلية تقايضية بين فطر (يوفر الماء والحماية) وطحلب أو بكتيريا خضراء مزرقة (توفر الغذاء).' },
  { subject: 'biology', unit: 'الفترة الثانية', lesson: 'الدرس 14: الأشنات والفطريات الجذرية', ar: 'الفطريات الجذرية', en: 'Mycorrhizae', def: 'علاقة تكافلية بين الفطريات وجذور النباتات تزيد من مساحة امتصاص الماء والأملاح المعدنية.' },
  { subject: 'biology', unit: 'الفترة النهائية', lesson: 'الدرس 22: المفصليات وخصائصها وتراكيبها', ar: 'الانسلاخ', en: 'Molting', def: 'عملية طرح المفصلي لهيكله الخارجي الكايتيني الصلب وتكوين هيكل جديد أكبر ليتمكن من النمو.' },
  { subject: 'biology', unit: 'الفترة النهائية', lesson: 'الدرس 22: المفصليات وخصائصها وتراكيبها', ar: 'أنابيب ملبيجي', en: 'Malpighian Tubules', def: 'تراكيب إخراجية في معظم المفصليات تستخلص الفضلات الأيضية من الدم وتحافظ على الاتزان المائي.' },
  { subject: 'biology', unit: 'الفترة النهائية', lesson: 'الدرس 23: تنوع المفصليات', ar: 'يرقة نوبليوس', en: 'Nauplius Larva', def: 'طور يرقي حر السباحة في القشريات غير مكتمل النمو يمتلك ثلاثة أزواج من الزوائد.' },

  // الكفايات اللغوية 1-1
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 1: علامات الإعراب', ar: 'الممنوع من الصرف', en: 'Diptote Noun', def: 'اسم معرب لا يقبل التنوين ويُرفع بالضمة ويُنصب ويُجر بالفتحة نيابة عن الكسرة ما لم يُضف أو يقترن بـ (أل).' },
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 2: نواسخ الجملة الاسمية', ar: 'الأفعال الناسخة', en: 'Kana & Sisters', def: 'أفعال تدخل على الجملة الاسمية فترفع المبتدأ ويُسمى اسمها وتنصب الخبر ويُسمى خبرها.' },
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 2: نواسخ الجملة الاسمية', ar: 'الحروف الناسخة', en: 'Inna & Sisters', def: 'حروف تدخل على الجملة الاسمية فتنصب المبتدأ ويُسمى اسمها وترفع الخبر ويُسمى خبرها.' },
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 3: إعراب الفعل المضارع', ar: 'الأفعال الخمسة', en: 'Five Verbs', def: 'كل فعل مضارع اتصلت به ألف الاثنين أو واو الجماعة أو ياء المخاطبة؛ يُرفع بثبوت النون ويُنصب ويُجزم بحذفها.' },
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 4: أسلوب الشرط', ar: 'أسلوب الشرط', en: 'Conditional Style', def: 'تركيب يربط بين جملتين بأداة شرط؛ فتجزم الأداة الجازمة فعل الشرط وجوابه وتعلّق حصول الثاني على الأول.' },
  { subject: 'kifayat', unit: 'الفترة الأولى', lesson: 'صفحة 5: الفاعل ونائب الفاعل', ar: 'نائب الفاعل', en: 'Deputy Subject', def: 'اسم مرفوع يحل محل الفاعل بعد حذفه وبناء الفعل لما لم يُسمَّ فاعله (المجهول).' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 6: علامات الترقيم', ar: 'الفاصلة المنقوطة', en: 'Semicolon (؛)', def: 'علامة ترقيم توضع بين جملتين بينهما علاقة سببية، بحيث تكون إحداهما سبباً للأخرى أو نتيجة لها.' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 6: علامات الترقيم', ar: 'الشرطتان', en: 'Dashes (- -)', def: 'علامة ترقيم يُحصر بينها الكلام المعترض (كجمل الدعاء أو التوضيح) الواقع بين طرفين مترابطين.' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 7: أعراف الكتابة', ar: 'أعراف الكتابة', en: 'Writing Conventions', def: 'تقاليد تنظيمية يلتزم بها الكتّاب لتسهيل القراءة والفهم مثل العناوين، التعداد، الفقرات، وإبراز الكلمات المهمة.' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 9: القراءة التمهيدية', ar: 'القراءة التمهيدية السريعة', en: 'Skimming Preview', def: 'تصفح أولي للكتاب عبر قراءة مطالع المقدمة والعناوين وفحص الجداول والرسوم لتكوين خريطة ذهنية شاملة.' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 10: القراءة المتعمقة', ar: 'القراءة المتعمقة', en: 'Deep Reading (SQ3R)', def: 'استراتيجية قراءة للاستذكار تمر بخمس خطوات متسلسلة: استطلع، اسأل، اقرأ، أجب، راجع.' },
  { subject: 'kifayat', unit: 'الفترة الثانية', lesson: 'صفحة 12: بناء الموضوع', ar: 'المذكرات الأدبية', en: 'Literary Memoirs', def: 'فن تعبيري نثري يسجل فيه الكاتب تجارب شخصية ومواقف عايشها في مرحلة من مراحل عمره بأسلوب أدبي.' },

  // الكيمياء 1
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 1-1: قصة مادتين', ar: 'المادة الكيميائية', en: 'Chemical Substance', def: 'المادة التي لها تركيب محدد وثابت ولا تتغير خصائصها النوعية بتغير المصدر.' },
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 1-1: قصة مادتين', ar: 'غاز الأوزون', en: 'Ozone (O3)', def: 'غاز يتكون من ثلاث ذرات أكسجين في طبقة الستراتوسفير ويحمي الأرض من أضرار الأشعة فوق البنفسجية UVB.' },
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 1-1: قصة مادتين', ar: 'الكلورو فلورو كربون', en: 'CFCs', def: 'مركبات صناعية مكونة من الكلور والفلور والكربون استُخدمت في التبريد والرذاذ وتسببت في استنزاف الأوزون.' },
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 2-2: تغيرات المادة', ar: 'قانون حفظ الكتلة', en: 'Law of Conservation of Mass', def: 'الكتلة لا تفنى ولا تستحدث أثناء التفاعل الكيميائي، ومجموع كتل النواتج يساوي مجموع كتل المتفاعلات.' },
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 3-3: كيف تختلف الذرات؟', ar: 'النظائر', en: 'Isotopes', def: 'ذرات العنصر نفسه التي تتساوى في عدد البروتونات (العدد الذري) وتختلف في عدد النيوترونات والكتلة.' },
  { subject: 'chemistry', unit: 'الفترة الأولى', lesson: 'الدرس 3-3: كيف تختلف الذرات؟', ar: 'العدد الذري', en: 'Atomic Number', def: 'عدد البروتونات الموجودة في نواة ذرة العنصر، ويساوي عدد الإلكترونات في الذرة المتعادلة.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 4-2: تصنيف التفاعلات', ar: 'سلسلة النشاط الكيميائي', en: 'Activity Series', def: 'ترتيب للعناصر من الأكثر نشاطاً إلى الأقل نشاطاً لتوقع حدوث تفاعلات الإحلال البسيط من عدمه.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 4-3: المحاليل المائية', ar: 'الأيونات المتفرجة', en: 'Spectator Ions', def: 'أيونات موجودة في المحلول المائي لا تشارك في التفاعل الكيميائي وتُحذف عند كتابة المعادلة الأيونية النهائية.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 4-3: المحاليل المائية', ar: 'المعادلة الأيونية النهائية', en: 'Net Ionic Equation', def: 'معادلة تشتمل فقط على الجسيمات والأيونات المشاركة فعلياً في التفاعل بعد حذف الأيونات المتفرجة.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 5-1: قياس المادة', ar: 'المول وعدد أفوجادرو', en: 'Mole & Avogadro Number', def: 'وحدة قياس كمية المادة في النظام الدولي (SI)، ويحتوي المول الواحد على 6.02 × 10^23 جسيماً.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 5-2: الكتلة والمول', ar: 'الكتلة المولية', en: 'Molar Mass', def: 'الكتلة بالجرامات لمول واحد من أي مادة نقية ووحدتها g/mol.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 5-4: الصيغة الأولية', ar: 'الصيغة الأولية والجزيئية', en: 'Empirical & Molecular Formula', def: 'الصيغة الأولية تبين أبسط نسبة عددية صحيحة للمولات، بينما الجزيئية تعطي العدد الفعلي للذرات في الجزيء.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 5-5: الأملاح المائية', ar: 'الملح المائي وماء التبلور', en: 'Hydrate', def: 'مركب أيوني صلب يحتجز جزيئات ماء محددة داخل شبكته البلورية وتُطرد بالتسخين للتحول إلى ملح لامائي.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 6-3: المادة المحددة', ar: 'المادة المحددة للتفاعل', en: 'Limiting Reactant', def: 'المادة المتفاعلة التي تُستهلك كلياً أولاً أثناء التفاعل الكيميائي وتحدد كمية الناتج المتكون.' },
  { subject: 'chemistry', unit: 'الفترة الثانية', lesson: 'الدرس 6-4: نسبة المردود المئوية', ar: 'نسبة المردود المئوية', en: 'Percent Yield', def: 'نسبة المردود الفعلي الناتج عملياً إلى المردود النظري المحسوب معادلياً مضروبة في 100.' },

  // اللغة الإنجليزية (Mega Goal 1)
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 1: Big Changes', ar: 'الأفعال التقريرية', en: 'Stative Verbs', def: 'أفعال تعبر عن حالة أو شعور أو إدراك (مثل understand, like, want, see) ولا تُستخدم غالباً في الأزمنة المستمرة.' },
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 1: Vision 2030', ar: 'تحوّل وتنويع الاقتصاد', en: 'Transform & Diversify', def: 'transforming تعني التغيير الشامل، وdiversify تعني تنويع مصادر الاقتصاد وعدم الاعتماد على مورد واحد.' },
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 1: Vision 2030', ar: 'مجتمع حيوي واقتصاد مزدهر', en: 'Vibrant & Thriving', def: 'vibrant تعني نشط وحيوي، وthriving تعني مزدهر وقوي، وambitious تعني طموح مصمم على النجاح.' },
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 2: Careers Grammar', ar: 'المضارع التام المستمر', en: 'Present Perfect Progressive', def: 'صيغة (has/have been + V-ing) تُستخدم لحدث بدأ في الماضي واستمر حتى الآن مع التركيز على المدة (since / for).' },
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 3: What Will Be', ar: 'الأسئلة الذيلية', en: 'Tag Questions', def: 'أسئلة قصيرة تأتي نهاية الجملة لتأكيد المعنى؛ الجملة المثبتة تأخذ ذيلاً منفياً والعكس مع نفس الفعل المساعد.' },
  { subject: 'english', unit: 'الفترة الأولى', lesson: 'Unit 3: Tulsa Time Capsule', ar: 'عفا عليه الزمن / قبو محصّن', en: 'Obsolete & Vault', def: 'obsolete تعني قديم غير مستعمل (outdated)، وvault تعني خزنة أو قبو محصّن لحفظ المقتنيات.' },
  { subject: 'english', unit: 'الفترة النهائية', lesson: 'Expansion Units 1-3', ar: 'مطهر / الجهاز المناعي', en: 'Disinfectant & Immune System', def: 'disinfectant مادة تدمر البكتيريا الضارة، والجهاز المناعي شبكة الجسم الدفاعية لمقاومة العدوى.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 4: Advertising Grammar', ar: 'المبني للمجهول', en: 'Passive Voice', def: 'تركيب (be + V3) يُبرز الحدث أو المفعول به بدلاً من الفاعل مع إمكانية ذكر الفاعل بعد by.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 4: World of Plastic', ar: 'يُحدث ثورة / رمز مكانة', en: 'Revolutionize & Status Symbol', def: 'revolutionize تعني إحداث تغيير جذري كبير، وstatus symbol تعني علامة تدل على المكانة الاجتماعية الرفيعة.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 5: Did You Hurt Yourself?', ar: 'الضمائر الانعكاسية', en: 'Reflexive Pronouns', def: 'ضمائر (myself, herself, themselves...) تُستخدم عندما يعود الفاعل والمفعول به على الشخص نفسه.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 5: Did You Hurt Yourself?', ar: 'التوافق بـ So و Neither', en: 'So / Neither Agreement', def: 'تُستخدم So + aux + I لموافقة جملة مثبتة، وNeither + aux + I لموافقة جملة منفية بنفس الفعل المساعد.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 5: Directions & Style', ar: 'ظروف الحال', en: 'Adverbs of Manner', def: 'كلمات تصف كيفية وقوع الفعل مثل carefully وwell وfast وhard (انتبه لبقاء fast وhard دون إضافة -ly).' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 6: Take My Advice', ar: 'أفعال النصيحة الإلزامية', en: 'Had Better & Ought To', def: 'صيغ لتقديم النصيحة تتدرج قوتها من might/could ثم should ثم ought to وصولاً إلى التحذير القوي had better.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 6: Take My Advice', ar: 'الأفعال المركبة', en: 'Phrasal Verbs', def: 'أفعال تتكون من فعل وحرف جر أو أكثر (مثل give up, put off, put up with) ويتوسطها الضمير في القابلة للفصل.' },
  { subject: 'english', unit: 'الفترة الثانية', lesson: 'Unit 6: Health & Advice', ar: 'فقدان الشهية ومحددات الكمية', en: 'Anorexia & Quantifiers', def: 'anorexia اضطراب أكل بالامتناع عن الطعام؛ وmany/a few للمعدود الجمع بينما much/a little لغير المعدود.' },

  // التفكير الناقد
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 1: التفكير الناقد وحل المشكلات', ar: 'استراتيجية القبعات الست', en: 'Six Thinking Hats', def: 'أداة لتنظيم التفكير من ست زوايا: البيضاء للحقائق، والحمراء للمشاعر، والسوداء للمخاطر، والصفراء للفوائد، والخضراء للإبداع، والزرقاء للتنظيم.' },
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 2: التفكير الناقد واتخاذ القرار', ar: 'صنع القرار واتخاذ القرار', en: 'Decision Making vs Choice', def: 'صنع القرار عملية جمع المعلومات وتحليل البدائل وتقييمها، بينما اتخاذ القرار هو الاختيار النهائي والالتزام بالبديل الأنسب.' },
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 3: التفكير الناقد والعمل الجماعي', ar: 'مراحل بناء الفريق', en: 'Team Building Stages', def: 'خمس مراحل متتابعة لتكوين الفريق الفعال: التشكيل، ثم العاصفة، ثم المعايير، ثم الأداء، ثم الإنهاء.' },
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 5: التفكير الناقد والحجاج', ar: 'نموذج تولمان الحجاجي', en: 'Toulmin Model', def: 'نموذج لتحليل الحجة يتكوّن من الدعوى، والمعطيات الداعمة، والمبرر الرابط بينهما، والدعم، والحجة المضادة.' },
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 6: التفكير الناقد والمناظرة', ar: 'المناظرة', en: 'Debate', def: 'حوار منظم بين المدعي والمانع حول قضية محددة يهدف للوصول إلى الحقيقة بالحجج والأدلة وتنتهي بالإفحام أو الإلزام.' },
  { subject: 'critical_thinking', unit: 'الوحدة الأولى', lesson: 'الدرس 9: التفكير الناقد والفكر الضال', ar: 'الركود الثقافي', en: 'Cultural Stagnation', def: 'توقف التطور الثقافي والفكري ورفض التجديد والانفتاح، مما يفضي إلى جمود فكري يسهل معه انتشار الأفكار المتطرفة.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 1: وجاهة الشواهد', ar: 'الشواهد', en: 'Evidence & Claims', def: 'أدلة أو براهين قرآنية أو علمية أو تاريخية أو واقعية أو أدبية يعرضها المتحدث لدعم موثوقية رأيه بعيداً عن التحيز والحدس.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 2: المغالطات الصورية', ar: 'المغالطات المنطقية الصورية', en: 'Formal Fallacies', def: 'أخطاء في شكل الاستدلال وبنيته المنطقية مثل إنكار المقدم، وإثبات التالي، والفصل غير الحصري، والحد الأوسط غير المستغرق.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 3: المغالطات غير الصورية', en: 'Informal Fallacies', ar: 'المغالطات غير الصورية', def: 'مغالطات لغوية وسياقية كالشخصنة، وتسميم البئر، ورجل القش، والإحراج الزائف، والسؤال المشحون، والاحتكام للسلطة أو القِدَم أو الشفقة أو التهديد.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 5: المنهج التجريبي', ar: 'الاستقراء والاستنتاج', en: 'Induction & Deduction', def: 'الاستقراء انتقال من الجزئيات إلى الكليات اعتماداً على الملاحظة والتجربة، بينما الاستنتاج انتقال من الكليات إلى الجزئيات.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 6: الذكاء الاصطناعي', ar: 'الذكاء الاصطناعي والروبوت', en: 'Artificial Intelligence', def: 'فرع من علوم الحاسوب يبني أنظمة تحاكي التعلم والاستنتاج البشري، بينما ينفرد العقل البشري بالشعور بالذات والوعي والعواطف.' },
  { subject: 'critical_thinking', unit: 'الوحدة الثانية', lesson: 'الدرس 7: الحقيقة العلمية', ar: 'روح العلم والحقيقة العلمية', en: 'Scientific Spirit', def: 'روح العلم هي الشك المنهجي والموضوعية، وتنتج عنها حقيقة علمية دقيقة وموضوعية قابلة للتعديل والتصحيح مع ظهور أدلة جديدة.' },

  // القرآن الكريم وتفسيره
  { subject: 'quran', unit: 'الوحدة 1', lesson: 'الدرس 1: التعريف بعلم التفسير ونشأته', ar: 'التفسير بالمأثور والتفسير بالرأي', en: 'Tafsir Methods', def: 'التفسير بالمأثور هو تفسير القرآن بالقرآن أو بالسنة أو بأقوال الصحابة والتابعين، والتفسير بالرأي المحمود هو الاجتهاد الموافق للغة العربية وقواعد الشرع.' },
  { subject: 'quran', unit: 'الوحدة 1', lesson: 'الدرس 2: فضل التفسير وضوابطه', ar: 'ضوابط التفسير الصحيح', en: 'Rules of Tafsir', def: 'الالتزام بتفسير السلف، والعلم باللغة العربية وأسباب النزول، والابتعاد عن البدع والتقليد المذموم والقول على الله بغير علم.' },
  { subject: 'quran', unit: 'الوحدة 2', lesson: 'الدرس 5: تفسير سورة الفاتحة (1–7)', ar: 'المغضوب عليهم والضالون', en: 'Al-Fatihah 1-7', def: 'المغضوب عليهم هم من علموا الحق ولم يعملوا به كاليهود، والضالون هم من عبدوا الله على جهل وضلال كالنصارى، وهدانا الله الصراط المستقيم: الإسلام.' },
  { subject: 'quran', unit: 'الوحدة 3', lesson: 'الدرس 6: تفسير سورة يونس (3–10)', ar: 'الضياء والنور', en: 'Sun Light & Moon Light', def: 'الضياء نور ذاتي قوي مصحوب بحرارة وإشعاع كالشمس، بينما النور ضوء لطيف منعكس ومستفاد كالقمر في وصفه تعالى ﴿الشمس ضياءً والقمر نوراً﴾.' },
  { subject: 'quran', unit: 'الوحدة 3', lesson: 'الدرس 6: تفسير سورة يونس (3–10)', ar: 'الإظهار الحلقي', en: 'Izhar Halqi', def: 'إخراج النون الساكنة أو التنوين من مخرجهما بغير غنة زائدة إذا أتى بعدهما أحد حروف الحلق الستة: الهمزة والهاء والعين والحاء والغين والخاء.' },
  { subject: 'quran', unit: 'الوحدة 3', lesson: 'الدرس 7: تفسير سورة يونس (26–33)', ar: 'الحسنى والزيادة', en: 'Al-Husna & Ziyadah', def: 'الحسنى هي الجنة التي وعد الله بها المحسنين، والزيادة هي أعظم نعيمها وهو النظر إلى وجه الله الكريم يوم القيامة كما صح عن النبي ﷺ.' },
  { subject: 'quran', unit: 'الوحدة 3', lesson: 'الدرس 7–8: سورة يونس', ar: 'الإدغام بغنة وبغير غنة', en: 'Idgham Rules', def: 'إدخال النون الساكنة أو التنوين في أحد حروف «يرملون»؛ فيكون بغنة حركتين عند حروف «ينمو» وبغير غنة عند اللام والراء.' },
  { subject: 'quran', unit: 'الوحدة 4', lesson: 'الدرس 9: تفسير سورة هود (96–108)', ar: 'الإقلاب', en: 'Iqlab Rule', def: 'قلب النون الساكنة أو التنوين ميماً مخفاة عند ملاقاتها حرف الباء مع بقاء الغنة مقدار حركتين بتلامس لطيف للشفتين.' },
  { subject: 'quran', unit: 'الوحدة 4', lesson: 'الدرس 10: تفسير سورة هود (112–123)', ar: 'الإخفاء الحقيقي', en: 'Ikhfa Haqiqi', def: 'النطق بالنون الساكنة أو التنوين بصفة متوسطة بين الإظهار والإدغام مع بقاء الغنة عند الحروف الخمسة عشر المجموعة في أوائل بيت «صف ذا ثنا...».' },
  { subject: 'quran', unit: 'الوحدة 5–6', lesson: 'الدروس 11–13: أحكام الميم الساكنة', ar: 'أحكام الميم الساكنة', en: 'Meem Sakinah Rules', def: 'ثلاثة أحكام: الإخفاء الشفوي عند الباء، والإدغام الصغير عند الميم بغنة حركتين، والإظهار الشفوي عند سائر الحروف الستة والعشرين بلا غنة زائدة.' },
  { subject: 'quran', unit: 'الوحدة 6', lesson: 'الدرس 14: تفسير سورة الرعد (19–29)', ar: 'القلقلة', en: 'Qalqalah', def: 'اضطراب المخرج عند النطق بأحد حروف «قطب جد» (ق، ط، ب، ج، د) حال سكونه حتى يُسمع له نبرة قوية واضحة وصلاً ووقفاً.' },
  { subject: 'quran', unit: 'الوحدة 7–8', lesson: 'الدروس 16–18: تفخيم وترقيق الراء واللام', ar: 'أحكام الراء ولفظ الجلالة', en: 'Tafkhim & Tarqiq', def: 'تفخم الراء مفتوحة ومضمومة أو ساكنة بعد فتح أو ضم وترقق مكسورة أو ساكنة بعد كسر بلا استعلاء؛ وتفخم لام «الله» بعد فتح أو ضم وترقق بعد كسر.' },
  { subject: 'quran', unit: 'الوحدة 9', lesson: 'الدرس 19–20: سورة النحل', ar: 'المد المتصل والمد المنفصل', en: 'Madd Muttasil & Munfasil', def: 'المتصل واجب (4–5 حركات) لاجتماع المد والهمز في كلمة واحدة؛ والمنفصل جائز (2 أو 4 حركات في المنهج) لكون المد آخر كلمة والهمز أول الكلمة التالية.' },
  { subject: 'quran', unit: 'الوحدة 9', lesson: 'الدرس 21: تفسير سورة النحل (120–128)', ar: 'المد العارض للسكون والمعية', en: 'Madd Arid Lil-Sukoon', def: 'مد عارض للسكون يجوز فيه 2 أو 4 أو 6 حركات عند الوقف؛ ومعية الله الخاصة لأهل التقوى والإحسان بالنصر والتأييد مقابل المعية العامة بالعلم والإحاطة.' },
  { subject: 'quran', unit: 'الوحدة 10', lesson: 'الدرس 22–25: سورة الإسراء', ar: 'مد البدل والوحي المنجّم', en: 'Madd Badal', def: 'مد البدل حركتان لتقدم الهمز على حرف المد نحو ﴿آمنوا﴾ و﴿أوتوا﴾؛ ونزل القرآن مفرقاً على 23 سنة لتيسير تلاوته وتثبيت الفؤاد والتدرج بالتشريع.' },

  // التقنية الرقمية 1
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 2: تمثيل البيانات وبنية الحاسب', ar: 'البت والنظام الستة عشري', en: 'Bit & Hexadecimal', def: 'البت (Bit) أصغر خانة لتمثيل البيانات وتأخذ 0 أو 1؛ والنظام الستة عشري أساسه 16 ويستخدم الأرقام 0–9 والحروف A–F بحيث يمثل C القيمة 12.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 2: تمثيل البيانات وبنية الحاسب', ar: 'البوابات المنطقية', en: 'Logic Gates (NOT, AND, OR)', def: 'دوائر إلكترونية تُصنع من ترانزستور واحد أو أكثر؛ تعكس NOT المدخل الواحد، وتعطي AND مخرج 1 فقط عند تحقق كلا المدخلين 1.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 2: تمثيل البيانات وبنية الحاسب', ar: 'معمارية فون نيومان ووحدات المعالجة', en: 'Von Neumann & CPU / GPU', def: 'معمارية الحاسب الحديثة المعتمدة على وحدة الحساب والمنطق (ALU) ووحدة التحكم (CU) والذاكرة الرئيسة RAM المتطايرة مقابل ROM الدائمة، إضافة لـ GPU للرسومات.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 2: تمثيل البيانات وبنية الحاسب', ar: 'أزمنة القرص الصلب وترميز RGB / ASCII', en: 'Access Time & Encoding', def: 'وقت الوصول في HDD يساوي وقت البحث + وقت الانتظار؛ بينما يمثل ASCII النصوص ويخزن نظام RGB ثلاث قيم لونية لكل بكسل.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 3: أنظمة التشغيل', ar: 'تعددية البرامج والمخزن المؤقت', en: 'Multiprogramming & Buffer', def: 'تعددية البرامج تحفظ عدة برامج في RAM معاً، والمخزن المؤقت (Buffer) يعالج فارق السرعة بين المعالج والأجهزة الملحقة التي يتحكم بها Device Driver.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 4: أساسيات الشبكات', ar: 'نموذج OSI وبروتوكولا TCP / UDP', en: 'OSI Model & TCP/UDP', def: 'يتكون نموذج OSI من 7 طبقات؛ يضمن TCP وصول الحزم كاملاً ومرتباً بينما يفضل UDP السرعة في البث، وتنتقل الحزم عبر الموجهات بتبديل الحزم.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 4: أساسيات الشبكات', ar: 'نظام أسماء النطاقات وجدار الحماية', en: 'DNS & Firewall', def: 'يترجم DNS أسماء المضيفين إلى عناوين IPv4؛ ويفحص جدار الحماية من الجيل الثالث البيانات في طبقة التطبيقات لاكتشاف البرمجيات الضارة.' },
  { subject: 'digital_tech', unit: 'الفترة الأولى', lesson: 'الدرس 5: تقنية المعلومات والاتصالات والمجتمع', ar: 'الفجوة الرقمية وسلسلة الكتل', en: 'Digital Divide & Blockchain', def: 'الفجوة الرقمية تعني التفاوت في الوصول إلى التقنية وامتلاك مهاراتها؛ وتعتمد شبكة الدفع Ripple على سلسلة الكتل لتسوية المعاملات في ثوانٍ.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 6: المستندات والاجتماعات عبر الإنترنت', ar: 'الحوسبة السحابية والاجتماعات المرئية', en: 'Cloud Docs & Meetings', def: 'خدمات مثل OneDrive و Google Drive تحفظ الملفات تلقائياً وتتيح التحرير المتزامن، مع أدوات اجتماعات مثل Breakout Rooms في Zoom وتأثير Blur في Teams.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 7: بث العرض التقديمي عبر الإنترنت', ar: 'التقديم عبر الإنترنت', en: 'Present Online', def: 'ميزة في PowerPoint تبث العرض عبر المتصفح بحساب مايكروسوفت وتظهر الانتقالات كتلاشي (Fade) مع إمكانية الإيقاف المؤقت وتشغيل الفيديو.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 8: إدارة الملاحظات والخرائط الذهنية', ar: 'دفاتر الملاحظات والخرائط الذهنية', en: 'OneNote & Freeplane', def: 'يحفظ OneNote تلقائياً ويبحث في نصوص الصور؛ وفي Freeplane ننشئ العقدة الفرعية بـ Insert والشقيقة بـ Enter وخط الوصل بـ Ctrl+L.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 9: المراقبة والتحكم', ar: 'نظام التحكم المغلق والمفتوح والمستشعرات', en: 'Control Systems & Sensors', def: 'يعتمد التحكم المغلق (كالتكييف) على التغذية الراجعة، بخلاف المفتوح؛ وتشمل المستشعرات: التقارب، الإضاءة، الحركة، الضغط، والصوت.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 10–11: الذكاء الاصطناعي والتقنيات الناشئة', ar: 'الذكاء الاصطناعي والحوسبة الكمية والواقع الافتراضي', en: 'AI, Qubit, VR & AR', def: 'تبدأ دورة تعلم الآلة بالبيانات الخام وتصنف القيادة الذاتية إلى 3 مستويات؛ بينما تعتمد الحوسبة الكمية على الكيوبت، وVR يحجب الواقع بخلاف AR.' },
  { subject: 'digital_tech', unit: 'الفترة الثانية', lesson: 'الدرس 12: الصحة والبيئة', ar: 'النفايات الإلكترونية وقاعدة 20-20-20', en: 'E-Waste & Ergonomics', def: 'تنص قاعدة 20-20-20 على النظر لمسافة 6 أمتار كل 20 دقيقة؛ وتلوث بطارية ليثيوم أيون 60 ألف لتر مياه، فيما تدوير 42 هاتفاً يوفر طاقة منزل لعام، ويدير النفايات مركز موان.' },

  // الرياضيات 1-1 (الفصول 1–4)
  { subject: 'math', unit: 'الفصل 1: التبرير والبرهان', lesson: 'الدرس 1-1: التبرير الاستقرائي والتخمين', ar: 'التبرير الاستقرائي والمثال المضاد', en: 'Inductive Reasoning & Counterexample', def: 'استخلاص قاعدة عامة (تخمين) من أمثلة ومشاهدات متكررة؛ ويكفي مثال واحد يناقض التخمين (مثال مضاد) لإثبات خطئه.' },
  { subject: 'math', unit: 'الفصل 1: التبرير والبرهان', lesson: 'الدرس 1-3: العبارات الشرطية', ar: 'العبارة الشرطية ومعكوسها وعكسها', en: 'Conditional, Converse, Inverse & Contrapositive', def: 'العبارة (p → q) تكافئ المعاكس الإيجابي (∼q → ∼p) دائماً، بينما العكس (q → p) والمعكوس (∼p → ∼q) متكافئان منطقياً.' },
  { subject: 'math', unit: 'الفصل 1: التبرير والبرهان', lesson: 'الدرس 1-4: التبرير الاستنتاجي', ar: 'قانونا الفصل المنطقي والقياس المنطقي', en: 'Law of Detachment & Law of Syllogism', def: 'الفصل المنطقي يستنتج q إذا صدقت (p → q) و p؛ والقياس المنطقي يربط (p → q) و (q → r) لاستنتاج (p → r).' },
  { subject: 'math', unit: 'الفصل 2: التوازي والتعامد', lesson: 'الدرس 2-1: المستقيمان والقاطع', ar: 'المستقيمان المتخالفان والقاطع', en: 'Skew Lines & Transversal', def: 'المستقيمان المتخالفان لا يتقاطعان ولا يقعان في المستوى نفسه؛ والقاطع مستقيم يقطع مستقيمين أو أكثر في مستوى واحد مكوناً أزواج زوايا متبادلة ومتناظرة ومتحالفة.' },
  { subject: 'math', unit: 'الفصل 2: التوازي والتعامد', lesson: 'الدرس 2-4: ميل المستقيم', ar: 'ميل المستقيم والتوازي والتعامد', en: 'Slope, Parallel & Perpendicular Lines', def: 'الميل m = (y2 − y1)/(x2 − x1)؛ المستقيمان المتوازيان لهما الميل نفسه، والمتعامدان غير الرأسيين حاصل ضرب ميليهما يساوي −1.' },
  { subject: 'math', unit: 'الفصل 2: التوازي والتعامد', lesson: 'الدرس 2-6: الأعمدة والمسافة', ar: 'البعد بين نقطة ومستقيم', en: 'Distance from a Point to a Line', def: 'هو طول القطعة المستقيمة العمودية الساقطة من النقطة إلى المستقيم، ويمثل أقصر مسافة بينهما.' },
  { subject: 'math', unit: 'الفصل 3: المثلثات المتطابقة', lesson: 'الدرس 3-2: زوايا المثلثات', ar: 'نظرية مجموع قياسات زوايا المثلث', en: 'Triangle Angle-Sum Theorem', def: 'مجموع قياسات زوايا أي مثلث داخلية يساوي 180° (في كل مثلث توجد على الأقل زاويتان حادتان، وعلى الأكثر زاوية قائمة واحدة أو منفرجة واحدة).' },
  { subject: 'math', unit: 'الفصل 3: المثلثات المتطابقة', lesson: 'الدرس 3-2: زوايا المثلثات', ar: 'نظرية الزاوية الخارجية للمثلث', en: 'Exterior Angle Theorem', def: 'قياس الزاوية الخارجية في مثلث يساوي مجموع قياسَي الزاويتين الداخليتين البعيدتين غير المجاورتين لها.' },
  { subject: 'math', unit: 'الفصل 3: المثلثات المتطابقة', lesson: 'الدرس 3-2: زوايا المثلثات', ar: 'الزاويتان الحادتان في المثلث القائم', en: 'Acute Angles of Right Triangle (Corollary 3.1)', def: 'الزاويتان الحادتان في أي مثلث قائم الزاوية متتامتان؛ أي أن مجموع قياسيهما يساوي 90° دائماً.' },
  { subject: 'math', unit: 'الفصل 3: المثلثات المتطابقة', lesson: 'الدرس 3-6: المثلثات المتطابقة الضلعين والمثلثات المتطابقة الأضلاع', ar: 'المثلث متطابق الضلعين ومتطابق الأضلاع', en: 'Isosceles & Equilateral Triangles', def: 'إذا تطابق ضلعان في مثلث تطابقت الزاويتان المقابلتان لهما، والمثلث المتطابق الأضلاع يكون متطابق الزوايا قياس كل منها 60°.' },
  { subject: 'math', unit: 'الفصل 4: العلاقات في المثلث', lesson: 'الدرس 4-1: المنصّفات في المثلث', ar: 'العمود المنصّف ومنصّف الزاوية', en: 'Perpendicular Bisector & Angle Bisector', def: 'مركز الدائرة الخارجية (تلاقي الأعمدة المنصّفة) متساوي البعد عن الرؤوس، ومركز الدائرة الداخلية (تلاقي منصّفات الزوايا) متساوي البعد عن الأضلاع.' },
  { subject: 'math', unit: 'الفصل 4: العلاقات في المثلث', lesson: 'الدرس 4-2: القطع المتوسطة والارتفاعات في المثلث', ar: 'مركز المثلث وملتقى الارتفاعات', en: 'Centroid & Orthocenter', def: 'مركز المثلث نقطة تلاقي القطع المتوسطة ويبعد ثلثي القطعة عن كل رأس، بينما ملتقى الارتفاعات نقطة تلاقي المستقيمات الحاملة لارتفاعاته.' },
  { subject: 'math', unit: 'الفصل 4: العلاقات في المثلث', lesson: 'الدرس 4-4: البرهان غير المباشر', ar: 'البرهان غير المباشر', en: 'Indirect Proof', def: 'أسلوب برهاني يبدأ بافتراض نقيض النتيجة المطلوبة ثم الاستدلال منطقياً حتى الوصول إلى تناقض يثبت صحة العبارة الأصلية.' },
  { subject: 'math', unit: 'الفصل 4: العلاقات في المثلث', lesson: 'الدرس 4-5 و 4-6: المتباينات في المثلث', ar: 'متباينة المثلث ومتباينة SAS', en: 'Triangle Inequality & Hinge Theorem (SAS)', def: 'مجموع طولي أي ضلعين في مثلث أكبر من الثالث؛ وفي مثلثين يتطابق فيهما ضلعان، الزاوية المحصورة الكبرى تقابل الضلع الثالث الأطول.' },
];

export const ACHIEVEMENTS_CATALOG: AchievementItem[] = [
  // الأحياء 1
  { id: 'bio_first_step', subject: 'biology', tier: 'bronze', icon: '🧬', title: 'بداية عالم الأحياء', desc: 'أكمل اختباراً في الأحياء 1 (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'bio_high_score', subject: 'biology', tier: 'silver', icon: '🔬', title: 'باحث متميز في الأحياء', desc: 'حقق 80% أو أكثر في اختبار أحياء مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'bio_king', subject: 'biology', tier: 'gold', icon: '👑', title: 'ملك الأحياء', desc: 'حقق العلامة الكاملة 100% في اختبار أحياء مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'bio_challenge_legend', subject: 'biology', tier: 'legendary', icon: '🏆', title: 'أسطورة تحدي الأحياء', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي لمادة الأحياء (10 أسئلة على الأقل).', points: 200 },

  // الكفايات اللغوية 1-1
  { id: 'kif_first_step', subject: 'kifayat', tier: 'bronze', icon: '📖', title: 'طالب البيان', desc: 'أكمل اختباراً في الكفايات اللغوية 1-1 (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'kif_high_score', subject: 'kifayat', tier: 'silver', icon: '✍️', title: 'فصيح اللسان', desc: 'حقق 80% أو أكثر في اختبار كفايات مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'kif_master', subject: 'kifayat', tier: 'gold', icon: '📜', title: 'سيد الكفايات اللغوية', desc: 'حقق العلامة الكاملة 100% في اختبار كفايات مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'kif_challenge_legend', subject: 'kifayat', tier: 'legendary', icon: '🌟', title: 'أسطورة تحدي الكفايات', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي للكفايات اللغوية 1-1 (10 أسئلة على الأقل).', points: 200 },

  // الكيمياء 1
  { id: 'chem_first_step', subject: 'chemistry', tier: 'bronze', icon: '🧪', title: 'مكتشف المختبر', desc: 'أكمل اختباراً في الكيمياء 1 (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'chem_high_score', subject: 'chemistry', tier: 'silver', icon: '⚗️', title: 'كيميائي متقن', desc: 'حقق 80% أو أكثر في اختبار الكيمياء 1 مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'chem_master', subject: 'chemistry', tier: 'gold', icon: '💎', title: 'خبير الكيمياء 1', desc: 'حقق العلامة الكاملة 100% في اختبار الكيمياء 1 مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'chem_challenge_legend', subject: 'chemistry', tier: 'legendary', icon: '⚡', title: 'أسطورة تحدي الكيمياء 1', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي لمادة الكيمياء 1 (10 أسئلة على الأقل).', points: 200 },

  // اللغة الإنجليزية (Mega Goal 1)
  { id: 'eng_first_step', subject: 'english', tier: 'bronze', icon: '🔤', title: 'خطوة نحو الإتقان', desc: 'أكمل اختباراً في اللغة الإنجليزية (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'eng_high_score', subject: 'english', tier: 'silver', icon: '📚', title: 'متحدث واثق', desc: 'حقق 80% أو أكثر في اختبار إنجليزية مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'eng_master', subject: 'english', tier: 'gold', icon: '🎯', title: 'سيد Mega Goal', desc: 'حقق العلامة الكاملة 100% في اختبار إنجليزية مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'eng_challenge_legend', subject: 'english', tier: 'legendary', icon: '🏅', title: 'أسطورة تحدي الإنجليزية', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي للإنجليزية (10 أسئلة على الأقل).', points: 200 },

  // التفكير الناقد
  { id: 'ct_first_step', subject: 'critical_thinking', tier: 'bronze', icon: '🧠', title: 'بداية المفكر الناقد', desc: 'أكمل اختباراً في التفكير الناقد (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'ct_high_score', subject: 'critical_thinking', tier: 'silver', icon: '⚖️', title: 'محلل منطقي بارع', desc: 'حقق 80% أو أكثر في اختبار التفكير الناقد مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'ct_master', subject: 'critical_thinking', tier: 'gold', icon: '🦉', title: 'سيد التفكير الناقد', desc: 'حقق العلامة الكاملة 100% في اختبار التفكير الناقد مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'ct_challenge_legend', subject: 'critical_thinking', tier: 'legendary', icon: '💠', title: 'أسطورة تحدي التفكير الناقد', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي للتفكير الناقد (10 أسئلة على الأقل).', points: 200 },

  // القرآن الكريم وتفسيره
  { id: 'quran_first_step', subject: 'quran', tier: 'bronze', icon: '🕌', title: 'قارئ مثابر', desc: 'أكمل اختباراً في القرآن الكريم وتفسيره (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'quran_high_score', subject: 'quran', tier: 'silver', icon: '📖', title: 'متدبر الآيات', desc: 'حقق 80% أو أكثر في اختبار القرآن الكريم وتفسيره مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'quran_master', subject: 'quran', tier: 'gold', icon: '🌟', title: 'حافظ التفسير والتجويد', desc: 'حقق العلامة الكاملة 100% في اختبار القرآن الكريم وتفسيره مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'quran_challenge_legend', subject: 'quran', tier: 'legendary', icon: '🏆', title: 'أسطورة تحدي القرآن وتفسيره', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي لمادة القرآن الكريم وتفسيره (10 أسئلة على الأقل).', points: 200 },

  // التقنية الرقمية 1
  { id: 'dt_first_step', subject: 'digital_tech', tier: 'bronze', icon: '💻', title: 'مبتدئ التقنية الرقمية', desc: 'أكمل اختباراً في التقنية الرقمية 1 (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'dt_high_score', subject: 'digital_tech', tier: 'silver', icon: '🖥️', title: 'متقن المهارات الرقمية', desc: 'حقق 80% أو أكثر في اختبار التقنية الرقمية 1 مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'dt_master', subject: 'digital_tech', tier: 'gold', icon: '⚙️', title: 'خبير التقنية الرقمية 1', desc: 'حقق العلامة الكاملة 100% في اختبار التقنية الرقمية 1 مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'dt_challenge_legend', subject: 'digital_tech', tier: 'legendary', icon: '🚀', title: 'أسطورة تحدي التقنية الرقمية', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي لمادة التقنية الرقمية 1 (10 أسئلة على الأقل).', points: 200 },

  // الرياضيات 1-1
  { id: 'math_first_step', subject: 'math', tier: 'bronze', icon: '📐', title: 'منطلق في الرياضيات', desc: 'أكمل اختباراً في الرياضيات 1-1 (5 أسئلة فأكثر) بنسبة 50% على الأقل.', points: 25 },
  { id: 'math_high_score', subject: 'math', tier: 'silver', icon: '📏', title: 'بارع الهندسة والبرهان', desc: 'حقق 80% أو أكثر في اختبار رياضيات مكون من 8 أسئلة على الأقل.', points: 50 },
  { id: 'math_master', subject: 'math', tier: 'gold', icon: '🧮', title: 'أستاذ الرياضيات 1-1', desc: 'حقق العلامة الكاملة 100% في اختبار رياضيات مكون من 10 أسئلة على الأقل.', points: 100 },
  { id: 'math_challenge_legend', subject: 'math', tier: 'legendary', icon: '🏆', title: 'أسطورة تحدي الرياضيات', desc: 'حقق 90 من 100 فأكثر في اختبار التحدي لمادة الرياضيات 1-1 (10 أسئلة على الأقل).', points: 200 },

  // الإنجازات العامة والمهارات التراكمية
  { id: 'gen_daily_1', subject: 'general', tier: 'bronze', icon: '☀️', title: 'انطلاقة اليوم', desc: 'أجب إجابة صحيحة على سؤال اليوم.', points: 25 },
  { id: 'gen_answers_50', subject: 'general', tier: 'bronze', icon: '🎯', title: 'نصف مئة دقيقة', desc: 'اجمع 50 إجابة صحيحة تراكمية عبر اختبارات المواد والتحدي.', points: 25 },
  { id: 'gen_daily_3', subject: 'general', tier: 'silver', icon: '🔥', title: 'مثابرة 3 أيام', desc: 'حافظ على سلسلة إجابات صحيحة في سؤال اليوم لمدة 3 أيام متتالية.', points: 50 },
  { id: 'gen_glossary_10', subject: 'general', tier: 'silver', icon: '🗂️', title: 'حافظ المصطلحات', desc: 'أتقن 10 مصطلحات علمية ولغوية في بطاقات قاموس المصطلحات.', points: 50 },
  { id: 'gen_answers_150', subject: 'general', tier: 'silver', icon: '🚀', title: 'بنك التفوق', desc: 'اجمع 150 إجابة صحيحة تراكمية عبر اختباراتك وتحدياتك.', points: 75 },
  { id: 'gen_daily_7', subject: 'general', tier: 'gold', icon: '🥇', title: 'بطل الأسبوع المتواصل', desc: 'حافظ على سلسلة إجابات صحيحة في سؤال اليوم لمدة 7 أيام متتالية.', points: 100 },
  { id: 'gen_hard_conqueror', subject: 'general', tier: 'gold', icon: '🛡️', title: 'قاهر الصعاب', desc: 'اجتز اختباراً بمستوى «صعب» (8 أسئلة فأكثر) بنسبة 80% على الأقل.', points: 120 },
  { id: 'gen_polymath', subject: 'general', tier: 'legendary', icon: '🎓', title: 'المتفوق الشامل', desc: 'أكمل اختباراً ناجحاً واحداً على الأقل في جميع المواد المتاحة باختبارات في المنصة.', points: 200 },
];

export const QURAN_SURAHS: string[] = [
  'الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس',
  'هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه',
  'الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم',
  'لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر',
  'فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق',
  'الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة',
  'الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج',
  'نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس',
  'التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد',
  'الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات',
  'القارعة','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر',
  'المسد','الإخلاص','الفلق','الناس',
];
