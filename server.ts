import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { GLOSSARY_TERMS, LESSONS_DATA } from './src/data/curriculum';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AssistantSubject = 'all' | 'biology' | 'kifayat' | 'chemistry' | 'english' | 'critical_thinking';
type AssistantMode = 'tutor' | 'quiz' | 'explain' | 'site';

interface IncomingChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface ContextQuestionPayload {
  q?: string;
  options?: string[];
  correctOption?: string;
  lessonTitle?: string;
  subjectName?: string;
  explanation?: string;
}

interface ChatRequestBody {
  messages?: IncomingChatMessage[];
  subject?: AssistantSubject;
  mode?: AssistantMode;
  contextQuestion?: ContextQuestionPayload | null;
}

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedTtsClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGeminiClient;
}

function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  if (!cachedTtsClient) {
    // speechMetadata and speechConfig require v1beta
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
}

const ttsWavCache = new Map<string, Buffer>();

function prepareEnglishSpeechText(rawText: string): string {
  return rawText
    .replace(/_{2,}/g, ' blank ')
    .replace(/\bpp\.\s*/gi, 'pages ')
    .replace(/\bp\.\s*/gi, 'page ')
    .replace(/\s+/g, ' ')
    .trim();
}

const LESSON_SUMMARIES_BY_SUBJECT: Record<'biology' | 'kifayat' | 'chemistry' | 'english' | 'critical_thinking', string[]> = {
  biology: LESSONS_DATA.filter((l) => l.subject === 'biology').map((l) => l.title),
  kifayat: LESSONS_DATA.filter((l) => l.subject === 'kifayat').map((l) => l.title),
  chemistry: LESSONS_DATA.filter((l) => l.subject === 'chemistry').map((l) => l.title),
  english: LESSONS_DATA.filter((l) => l.subject === 'english').map((l) => l.title),
  critical_thinking: LESSONS_DATA.filter((l) => l.subject === 'critical_thinking').map((l) => l.title),
};

function normalizeSearchToken(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

function buildCurriculumGrounding(
  subject: AssistantSubject,
  latestUserText: string,
): string {
  const normalizedQuery = normalizeSearchToken(latestUserText);
  const tokens = normalizedQuery
    .split(/[\s،؟?!.,:;()[\]"'«»-]+/)
    .filter((t) => t.length >= 2)
    .slice(0, 10);

  const lines: string[] = [];

  if (subject !== 'all') {
    const titles = LESSON_SUMMARIES_BY_SUBJECT[subject] || [];
    if (titles.length > 0) {
      lines.push(`عناوين الدروس المعتمدة في هذه المادة: ${titles.join(' | ')}`);
    }
  }

  if (tokens.length > 0) {
    const scopedLessons =
      subject === 'all' ? LESSONS_DATA : LESSONS_DATA.filter((l) => l.subject === subject);

    const scoredLessons = scopedLessons
      .map((lesson) => {
        const hay = normalizeSearchToken(
          `${lesson.title} ${lesson.questions.map((q) => `${q.q} ${q.explanation}`).join(' ')}`,
        );
        let score = 0;
        for (const tok of tokens) {
          if (normalizeSearchToken(lesson.title).includes(tok)) score += 3;
          else if (hay.includes(tok)) score += 1;
        }
        return { lesson, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    if (scoredLessons.length > 0) {
      const lessonNotes = scoredLessons.map(({ lesson }) => {
        const samplePoints = lesson.questions
          .slice(0, 2)
          .map((q) => q.explanation)
          .filter(Boolean)
          .join(' — ');
        return `• درس «${lesson.title}»: ${samplePoints}`;
      });
      lines.push(`نقاط مرتبطة من بنك المنهج:\n${lessonNotes.join('\n')}`);
    }

    const scopedTerms =
      subject === 'all' ? GLOSSARY_TERMS : GLOSSARY_TERMS.filter((t) => t.subject === subject);
    const matchedTerms = scopedTerms
      .filter((term) => {
        const hay = normalizeSearchToken(`${term.ar} ${term.en} ${term.def}`);
        return tokens.some((tok) => hay.includes(tok));
      })
      .slice(0, 4);

    if (matchedTerms.length > 0) {
      lines.push(
        `مصطلحات مرتبطة من القاموس:\n${matchedTerms
          .map((t) => `• ${t.ar} (${t.en}): ${t.def}`)
          .join('\n')}`,
      );
    }
  }

  return lines.join('\n\n');
}

function buildSystemInstruction(
  subject: AssistantSubject,
  mode: AssistantMode,
  latestUserText: string,
  contextQuestion?: ContextQuestionPayload | null,
): string {
  const subjectNames: Record<AssistantSubject, string> = {
    all: 'جميع مواد الصف الأول الثانوي ودليل منصة مراجعاتي',
    biology: 'الأحياء 1 (الفترة الأولى د 1–11، الفترة الثانية د 12–21، والنهائية الشاملة للفترتين + التحديد النهائي د 1–23)',
    kifayat: 'الكفايات اللغوية 1 (الفترة الأولى ص 1–5، الفترة الثانية ص 6–14، والنهائية الشاملة للفترتين + تطبيقات النهائي)',
    chemistry: 'الكيمياء 1 (الفترة الأولى ص 1–16، الفترة الثانية ص 17–26، والنهائية الشاملة للفترتين + التحديد النهائي)',
    english: 'اللغة الإنجليزية Mega Goal 1 (الفترة الأولى ص 6–48، الفترة الثانية ص 54–96، والنهائية الشاملة للفترتين + محتوى النهائي والتوسع)',
    critical_thinking: 'التفكير الناقد (الوحدة الأولى: حل المشكلات واتخاذ القرار والعمل الجماعي والحوار والحجاج والمناظرة والإبداع والفكر الضال؛ الوحدة الثانية: وجاهة الشواهد والمغالطات الصورية وغير الصورية والمنهج الرياضي والتجريبي والذكاء الاصطناعي والحقيقة العلمية — الفترة الشاملة والتحديد الحر)',
  };

  const modeDirectives: Record<AssistantMode, string> = {
    tutor:
      'وضع المعلم الذكي: اشرح المفاهيم التعليمية بوضوح وبأسلوب مدرسي مشجع ومنظم، واربطها بأمثلة تطبيقية واضحة دون إطالة مملة.',
    quiz:
      'وضع التدريب السريع (اختبرني): اطرح على الطالب سؤال اختيار من متعدد واحد فقط في كل رسالة (بأربعة خيارات: أ، ب، ج، د) مناسب لمستوى الأول الثانوي في المادة المحددة، وانتظر إجابته قبل عرض الحل والتعليل. إذا أجاب الطالب على سؤال سابق فصحّح له إجابته بإيجاز ثم اعرض له سؤالاً جديداً إذا رغب.',
    explain:
      'وضع التلخيص والمقارنة: قدّم ملخصاً مركزاً على هيئة نقاط واضحة أو مقارنة مختصرة تسهل الحفظ والمراجعة السريعة قبل الاختبار.',
    site:
      'وضع دليل المنصة: ركّز على إرشاد الطالب حول كيفية استخدام مزايا منصة مراجعاتي للمرحلة الثانوية وخصائصها بدقة.',
  };

  let prompt = `أنت «المساعد الذكي» الرسمي في منصة «مراجعاتي | Mraj3aty» التعليمية الخاصة بطلاب المرحلة الثانوية في «ثانوية الشيخ محمد بن إبراهيم - إدارة تعليم الرياض» (إعداد الطلاب: نبراس قاسم - عبدالغفار نضال - إبراهيم محسن).

تفاصيل المنصة التي يجب معرفتها بدقة:
- نطاق المنصة الحالي: المرحلة الثانوية (الصف الأول الثانوي متاح ومفعّل للفصل الدراسي الأول، والصفان الثاني والثالث الثانوي والفصل الثاني قيد الإعداد قريباً).
- المواد المتوفرة (5 مواد):
  1) الأحياء 1: الفترة الأولى (د 1–11)، الفترة الثانية (د 12–21)، والفترة النهائية الشاملة (د 1–23).
  2) الكفايات اللغوية 1: الفترة الأولى (ص 1–5)، الفترة الثانية (ص 6–14)، والفترة النهائية الشاملة (النحو والإملاء والقراءة والتواصل الكتابي).
  3) الكيمياء 1: الفترة الأولى (ص 1–16)، الفترة الثانية (ص 17–26)، والفترة النهائية الشاملة مع التحديد النهائي المعتمد.
  4) اللغة الإنجليزية (Mega Goal 1): الفترة الأولى (ص 6–48)، الفترة الثانية (ص 54–96)، والفترة النهائية الشاملة (ص 2–96).
  5) التفكير الناقد: يعتمد نظام الوضعين فقط («الفترة الشاملة» لكامل المنهج تلقائياً و«التحديد الحر» للدروس، دون فترات أولى/ثانية/نهائية) ويغطي 16 درساً عبر الوحدتين الأولى والثانية.
- أدوات المنصة:
  • اختبارات المواد: اختيار الفترة أو التحديد الحر والمستوى (سهل/متوسط/صعب/عشوائي) وعدد الأسئلة والوقت، مع تلميح ومساعدة حذف خيارين 50:50 وحفظ الأسئلة وقراءة أسئلة الإنجليزية صوتياً.
  • سؤال اليوم: سؤال متجدد كل 24 ساعة مع عدّاد سلسلة الأيام.
  • اختبار التحدي: اختبار من 100 درجة عبر الفترات ومستويات الصعوبة مع تصحيح تفصيلي.
  • قاموس المصطلحات: ${GLOSSARY_TERMS.length} مصطلحاً علمياً ولغوياً للمواد الخمس مع بحث فوري ونطق إنجليزي وبطاقات استذكار تفاعلية ومفضلة.
  • القائمة العلوية ☰: الإنجازات والأوسمة، الأسئلة المحفوظة، الاختبارات المحفوظة، قاموس المصطلحات، المساعد الذكي، والإعدادات (المظهر الداكن/الفاتح، حجم الخط، إعدادات الاختبار الافتراضية، النسخ الاحتياطي).
  • مشغل القرآن الكريم أسفل يمين الشاشة (114 سورة كاملة بصوت الشيخ محمد اللحيدان والشيخ ياسر الدوسري).

المجال المختار حالياً من الطالب: ${subjectNames[subject] || subjectNames.all}
${modeDirectives[mode] || modeDirectives.tutor}

أسلوب الإجابة المطلوب:
- التزم باللغة العربية السليمة الواضحة المناسبة لطالب المرحلة الثانوية (وإذا كان السؤال عن مادة الإنجليزية فاكتب المصطلحات والأمثلة الإنجليزية بدقة مع شرحها بالعربية).
- اجعل إجابتك مركزة ومباشرة (بين 3 و8 أسطر غالباً، إلا إذا طلب الطالب شرحاً مفصلاً أو مراجعة شاملة).
- استخدم تنسيقاً نظيفاً (عناوين قصيرة بـ **النص الغامق**، نقاط موجزة بالشرطة أو الأرقام، مع وضع المصطلحات والأمثلة الإنجليزية بوضوح).
- إذا سألك الطالب خارج الدراسة والمنصة بشكل تام، أجب بلباقة ووجّهه بلطف للعودة إلى المذاكرة أو استخدام المنصة.`;

  const grounding = buildCurriculumGrounding(subject, latestUserText);
  if (grounding) {
    prompt += `\n\nمرجع سريع من منهج المنصة:\n${grounding}`;
  }

  if (contextQuestion?.q) {
    prompt += `\n\nسياق السؤال الحالي الذي يستفسر عنه الطالب من داخل اختباره:
- المادة/الدرس: ${contextQuestion.subjectName || ''} ${contextQuestion.lessonTitle ? `— ${contextQuestion.lessonTitle}` : ''}
- نص السؤال: ${contextQuestion.q}`;
    if (Array.isArray(contextQuestion.options) && contextQuestion.options.length > 0) {
      prompt += `\n- الخيارات: ${contextQuestion.options.join(' | ')}`;
    }
    if (contextQuestion.correctOption) {
      prompt += `\n- الإجابة الصحيحة: ${contextQuestion.correctOption}`;
    }
    if (contextQuestion.explanation) {
      prompt += `\n- شرح المنصة المختصر: ${contextQuestion.explanation}`;
    }
  }

  return prompt;
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number') {
    return (err as { status: number }).status;
  }
  return 0;
}

function mapGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || '');
  const numericStatus = getErrorStatus(err);

  if (raw.includes('MISSING_GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'مفتاح Gemini API غير مفعّل حالياً. يرجى إضافته في إعدادات الأسرار (Settings > Secrets) لتشغيل المساعد الذكي.',
    };
  }
  if (numericStatus === 403 || numericStatus === 401 || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'تعذّر التحقق من صلاحية مفتاح Gemini API. يرجى مراجعة المفتاح في لوحة الإعدادات (Settings > Secrets).',
    };
  }
  if (numericStatus === 429 || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'يشهد المساعد الذكي ضغطاً كبيراً الآن. يرجى الانتظار بضع ثوانٍ ثم إعادة الإرسال.',
    };
  }
  if (numericStatus === 503 || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'يشهد المساعد الذكي ضغطاً مؤقتاً حالياً. يرجى المحاولة مرة أخرى بعد بضع ثوانٍ.',
    };
  }
  if (numericStatus === 404 || raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'النموذج المحدد غير متاح حالياً. يرجى المحاولة لاحقاً.',
    };
  }
  if (numericStatus === 400 || raw.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message: 'تعذّر معالجة الطلب من نموذج الذكاء الاصطناعي. جرّب إعادة صياغة السؤال.',
    };
  }
  return {
    status: 500,
    message: 'حدث خطأ أثناء الاتصال بالمساعد الذكي. يرجى المحاولة مجدداً بعد قليل.',
  };
}

function isRetryableError(err: unknown, allowModelFallback = false): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  const numericStatus = getErrorStatus(err);
  if (
    numericStatus === 429 ||
    numericStatus === 503 ||
    numericStatus === 500 ||
    numericStatus === 502 ||
    numericStatus === 504 ||
    numericStatus === 408 ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('429') ||
    raw.includes('503') ||
    raw.includes('ETIMEDOUT') ||
    raw.includes('ECONNRESET') ||
    raw.includes('fetch failed')
  ) {
    return true;
  }
  if (allowModelFallback && (numericStatus === 404 || raw.includes('NOT_FOUND'))) {
    return true;
  }
  return false;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function openAssistantStreamWithFirstChunk(
  ai: GoogleGenAI,
  contents: { role: 'user' | 'model'; parts: { text: string }[] }[],
  systemInstruction: string,
  mode: AssistantMode,
) {
  // Prefer ultra-fast gemini-3.5-flash-lite (MINIMAL thinking ~390ms TTFT) with automatic fallback
  // across gemini-4-hydrogen and retry delays if a model encounters transient 429/503 spikes.
  const attempts: { model: string; thinkingLevel: ThinkingLevel; delayBeforeMs: number }[] =
    mode === 'quiz' || mode === 'tutor'
      ? [
          { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 0 },
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 120 },
          { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 450 },
          { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 900 },
        ]
      : [
          { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 0 },
          { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayBeforeMs: 120 },
          { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayBeforeMs: 600 },
        ];

  let lastError: unknown = null;
  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await waitMs(attempt.delayBeforeMs);
    }
    try {
      const stream = await ai.models.generateContentStream({
        model: attempt.model,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
        },
      });

      const iterator = stream[Symbol.asyncIterator]();
      let firstText = '';
      let streamDoneImmediately = false;

      // Wait for first non-empty text chunk before committing HTTP SSE headers,
      // so mid-handshake 429/503 errors still trigger clean model fallback.
      while (!firstText) {
        const nextStep = await iterator.next();
        if (nextStep.done) {
          streamDoneImmediately = true;
          break;
        }
        const t = nextStep.value?.text || '';
        if (t) {
          firstText = t;
          break;
        }
      }

      return { firstText, streamDoneImmediately, iterator };
    } catch (err) {
      lastError = err;
      if (!isRetryableError(err, true)) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    let streamStarted = false;
    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    try {
      const body = (req.body || {}) as ChatRequestBody;
      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const cleanedMessages = rawMessages
        .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
        .slice(-14)
        .map((m) => ({
          role: m.role,
          parts: [{ text: m.text.trim().slice(0, 3000) }],
        }));

      if (cleanedMessages.length === 0) {
        res.status(400).json({ error: 'يرجى كتابة سؤالك أولاً قبل الإرسال.' });
        return;
      }

      const subject: AssistantSubject =
        body.subject === 'biology' ||
        body.subject === 'kifayat' ||
        body.subject === 'chemistry' ||
        body.subject === 'english' ||
        body.subject === 'critical_thinking'
          ? body.subject
          : 'all';

      const mode: AssistantMode =
        body.mode === 'quiz' || body.mode === 'explain' || body.mode === 'site' ? body.mode : 'tutor';

      const latestUserMessage =
        [...cleanedMessages].reverse().find((m) => m.role === 'user')?.parts[0]?.text || '';

      const ai = getGeminiClient();
      const systemInstruction = buildSystemInstruction(subject, mode, latestUserMessage, body.contextQuestion);

      const { firstText, streamDoneImmediately, iterator } = await openAssistantStreamWithFirstChunk(
        ai,
        cleanedMessages,
        systemInstruction,
        mode,
      );

      if (clientDisconnected || res.writableEnded) return;

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      streamStarted = true;

      if (firstText) {
        res.write(`data: ${JSON.stringify({ text: firstText })}\n\n`);
      }

      if (!streamDoneImmediately) {
        while (!clientDisconnected && !res.writableEnded) {
          const step = await iterator.next();
          if (step.done) break;
          const textChunk = step.value?.text || '';
          if (textChunk) {
            res.write(`data: ${JSON.stringify({ text: textChunk })}\n\n`);
          }
        }
      }

      if (!clientDisconnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      if (clientDisconnected) return;
      console.error('[api/assistant/chat] Error:', err instanceof Error ? err.message : err);
      const mapped = mapGeminiErrorMessage(err);
      if (!streamStarted && !res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message });
      } else if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/tts/english', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as { text?: unknown; voice?: unknown };
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'النص المطلوب قراءته غير موجود.' });
        return;
      }

      const speechText = prepareEnglishSpeechText(rawText.slice(0, 1200));
      const voiceName = body.voice === 'Puck' || body.voice === 'Zephyr' ? body.voice : 'Kore';
      const cacheKey = `${voiceName}::${speechText}`;

      const cached = ttsWavCache.get(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.send(cached);
        return;
      }

      const ttsAi = getTtsGeminiClient();
      let response;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) await waitMs(attempt * 500);
        try {
          response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: speechText,
                    speechMetadata: {
                      style: 'Clear, articulate English teacher reading an exam question distinctly at a steady pace',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (!isRetryableError(err)) throw err;
        }
      }

      if (lastErr) throw lastErr;

      const base64Audio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'لم يتم توليد الملف الصوتي للسؤال. حاول مرة أخرى.' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      if (ttsWavCache.size >= 150) {
        const oldestKey = ttsWavCache.keys().next().value;
        if (oldestKey) ttsWavCache.delete(oldestKey);
      }
      ttsWavCache.set(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.send(wavBuffer);
    } catch (err) {
      console.error('[api/tts/english] Error:', err instanceof Error ? err.message : err);
      const mapped = mapGeminiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mraj3aty server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
