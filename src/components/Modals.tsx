import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Home } from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import {
  AchievementItem,
  AssistantContextQuestion,
  AssistantMessage,
  AssistantMode,
  DailyState,
  ExamDifficultyChoice,
  NormalizedQuestion,
  SubjectKey,
} from '../types';
import { playAchievementSound } from '../utils/sound';
import { getSavedAssistantMessages, saveAssistantMessages } from '../utils/storage';
import { EnglishBadgeIcon } from './EnglishBadgeIcon';
import { EnglishQuestionAudio } from './EnglishQuestionAudio';

interface SiteAssistantModalProps {
  open: boolean;
  onClose: () => void;
  contextQuestion?: AssistantContextQuestion | null;
  onClearContextQuestion?: () => void;
}

const WELCOME_MESSAGE: AssistantMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'أهلاً بك في منصة «مراجعاتي | Mraj3aty» للمرحلة الثانوية! أنا المساعد الذكي التفاعلي؛ أستطيع شرح دروس الأحياء 1 والكفايات 1 والكيمياء 1 والإنجليزية والتفكير الناقد، وتبسيط المفاهيم، واختبارك بأسئلة سريعة، والإجابة عن كل ما يخص المنصة.',
};

const ASSISTANT_MODES: { key: AssistantMode; label: string; icon: string }[] = [
  { key: 'tutor', label: 'معلم ذكي', icon: '💡' },
  { key: 'quiz', label: 'اختبرني', icon: '📝' },
  { key: 'explain', label: 'لخّص لي', icon: '⚡' },
  { key: 'site', label: 'دليل الموقع', icon: '🧭' },
];

const ASSISTANT_SUBJECTS: { key: 'all' | SubjectKey; label: string; emoji?: string }[] = [
  { key: 'all', label: 'الكل والمنصة', emoji: '✨' },
  { key: 'biology', label: 'الأحياء 1', emoji: '🧬' },
  { key: 'kifayat', label: 'الكفايات', emoji: '📖' },
  { key: 'chemistry', label: 'الكيمياء 1', emoji: '🧪' },
  { key: 'english', label: 'الإنجليزية' },
  { key: 'critical_thinking', label: 'التفكير الناقد', emoji: '🧠' },
];

const SUBJECT_PROMPTS: Record<'all' | SubjectKey, { label: string; q: string }[]> = {
  all: [
    { label: 'خطة مراجعة ذكية', q: 'اقترح لي خطة مراجعة منظمة لاختبارات المواد الخمس في منصة مراجعاتي.' },
    { label: 'مزايا المنصة', q: 'كيف أستفيد من اختبار التحدي وسؤال اليوم وبطاقات قاموس المصطلحات؟' },
    { label: 'فريق الإعداد والمدرسة', q: 'من أعد الموقع وما اسم المدرسة؟' },
  ],
  biology: [
    { label: 'بدائيات وحقيقيات النوى', q: 'اشرح لي الفرق بين بدائيات النوى وحقيقيات النوى مع أمثلة من المنهج.' },
    { label: 'اختبرني في الأحياء', q: 'اطرح عليّ سؤالاً تدريبياً في الأحياء 1 مع 4 خيارات دون كشف الحل.' },
    { label: 'ملخص الفيروسات والبكتيريا', q: 'لخّص لي أبرز الفروق بين الفيروسات والبكتيريا وطرق تكاثرها في نقاط.' },
  ],
  kifayat: [
    { label: 'المبتدأ والخبر والنواسخ', q: 'ما الفرق في العمل بين كان وأخواتها وإن وأخواتها مع أمثلة معربة؟' },
    { label: 'همزة الوصل والقطع', q: 'لخّص لي مواضع همزة الوصل وهمزة القطع بطريقة سهلة الحفظ.' },
    { label: 'اختبرني في الكفايات', q: 'اختبرني بسؤال في النحو أو الإملاء من منهج الكفايات اللغوية 1.' },
  ],
  chemistry: [
    { label: 'التغير الفيزيائي والكيميائي', q: 'ما الفرق بين التغير الفيزيائي والكيميائي مع ذكر دلائل حدوث التفاعل الكيميائي؟' },
    { label: 'المول والكتلة المولية', q: 'اشرح لي ببساطة كيف أحول بين عدد الجسيمات والمولات والكتلة بالغرام.' },
    { label: 'اختبرني في الكيمياء 1', q: 'اطرح عليّ سؤالاً تدريبياً في الكيمياء 1 مع 4 خيارات.' },
  ],
  english: [
    { label: 'Present Simple vs Progressive', q: 'اشرح لي الفرق بين Present Simple و Present Progressive في Mega Goal 1 مع أمثلة.' },
    { label: 'قواعد Tag Questions و Used to', q: 'لخّص لي قاعدة Tag Questions و قاعدة Used to مع أمثلة واضحة.' },
    { label: 'Quick English Quiz', q: 'Give me one Mega Goal 1 grammar multiple-choice question without showing the answer yet.' },
  ],
  critical_thinking: [
    { label: 'المغالطات الصورية وغير الصورية', q: 'لخّص لي الفرق بين المغالطات الصورية وغير الصورية مع مثال لكل نوع من المنهج.' },
    { label: 'نموذج تولمان والقبعات الست', q: 'اشرح لي عناصر نموذج تولمان للحجاج أو دلالات القبعات الست للتفكير باختصار.' },
    { label: 'اختبرني في التفكير الناقد', q: 'اطرح عليّ سؤالاً تطبيقياً من منهج التفكير الناقد بأربعة خيارات دون كشف الإجابة.' },
  ],
};

const FOLLOWUP_CHIPS: { label: string; prompt: string }[] = [
  { label: 'أعطني مثالاً', prompt: 'أعطني مثالاً تطبيقياً واضحاً على ما شرحته الآن.' },
  { label: 'اختبرني فيها', prompt: 'اختبرني بسؤال اختيار من متعدد واحد بأربعة خيارات على هذه النقطة دون كشف الإجابة.' },
  { label: 'لخّصها في نقاط', prompt: 'لخّص لي هذه الفكرة في 3 نقاط قصيرة سهلة الحفظ.' },
];

function renderFormattedInline(line: string): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-black text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="auto"
          className="mx-0.5 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-teal-800 dark:text-teal-300 font-bold text-[0.92em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedMessage(text: string): React.ReactNode {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line === '---' || line === '***') {
          return <hr key={idx} className="border-slate-200 dark:border-slate-800 my-1.5" />;
        }

        const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <div key={idx} dir="auto" className="font-black text-emerald-800 dark:text-emerald-300 pt-1">
              {renderFormattedInline(headingMatch[1])}
            </div>
          );
        }

        const isBullet = line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ');
        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pr-1">
              <span className="text-emerald-600 dark:text-emerald-400 font-black mt-0.5 shrink-0">•</span>
              <span dir="auto" className="flex-1">
                {renderFormattedInline(line.slice(2))}
              </span>
            </div>
          );
        }

        const numberedMatch = line.match(/^([0-9]+|[٠-٩]+)[.)]\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pr-1">
              <span className="text-teal-700 dark:text-teal-300 font-black shrink-0 tabular-nums">
                {numberedMatch[1]}.
              </span>
              <span dir="auto" className="flex-1">
                {renderFormattedInline(numberedMatch[2])}
              </span>
            </div>
          );
        }

        return (
          <p key={idx} dir="auto">
            {renderFormattedInline(line)}
          </p>
        );
      })}
    </div>
  );
}

export const SiteAssistantModal: React.FC<SiteAssistantModalProps> = ({
  open,
  onClose,
  contextQuestion,
  onClearContextQuestion,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => {
    const saved = getSavedAssistantMessages();
    return saved.length > 0 ? saved : [WELCOME_MESSAGE];
  });
  const [inputVal, setInputVal] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<'all' | SubjectKey>('all');
  const [selectedMode, setSelectedMode] = useState<AssistantMode>('tutor');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const autoAskedContextRef = useRef<string | null>(null);

  useEffect(() => {
    saveAssistantMessages(messages);
  }, [messages]);

  useEffect(() => {
    const onCleared = () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      setMessages([WELCOME_MESSAGE]);
      setLastPrompt(null);
      autoAskedContextRef.current = null;
    };
    window.addEventListener('mraj3aty:assistant-cleared', onCleared);
    return () => window.removeEventListener('mraj3aty:assistant-cleared', onCleared);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, isStreaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [inputVal, open]);

  useEffect(() => {
    if (contextQuestion?.subject) {
      setSelectedSubject(contextQuestion.subject);
      setSelectedMode('tutor');
    }
  }, [contextQuestion]);

  const sendQuestion = async (
    text: string,
    overrideSubject?: 'all' | SubjectKey,
    overrideMode?: AssistantMode,
    overrideContext?: AssistantContextQuestion | null,
  ) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    const subjectToSend = overrideSubject ?? selectedSubject;
    const modeToSend = overrideMode ?? selectedMode;
    const contextToSend = overrideContext !== undefined ? overrideContext : contextQuestion;

    setLastPrompt(trimmed);
    setInputVal('');

    const userMsg: AssistantMessage = { id: `u_${Date.now()}`, sender: 'user', text: trimmed };
    const botMsgId = `b_${Date.now() + 1}`;
    const placeholderBotMsg: AssistantMessage = { id: botMsgId, sender: 'bot', text: '' };

    const historySnapshot = [...messages.filter((m) => m.id !== 'welcome' && !m.isError), userMsg];
    setMessages((prev) => [...prev.filter((m) => !m.isError), userMsg, placeholderBotMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historySnapshot.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'model',
            text: m.text,
          })),
          subject: subjectToSend,
          mode: modeToSend,
          contextQuestion: contextToSend || null,
        }),
      });

      if (!response.ok) {
        let errorMessage = 'تعذّر الاتصال بالمساعد الذكي حالياً.';
        try {
          const errJson = await response.json();
          if (errJson?.error) errorMessage = errJson.error;
        } catch {
          // ignore parse error
        }
        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error('لم يتم استلام استجابة من الخادم.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulated = '';

      const processEventBlock = (block: string) => {
        const lines = block.split(/\r?\n/);
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as { text?: string; error?: string; done?: boolean };
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.text) {
              accumulated += payload.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === botMsgId ? { ...m, text: accumulated } : m)),
              );
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && !parseErr.message.includes('JSON')) {
              throw parseErr;
            }
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || '';
        for (const evt of events) {
          processEventBlock(evt);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processEventBlock(buffer);
      }

      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? { ...m, text: 'لم يرد المساعد بنص واضح. جرّب إعادة صياغة السؤال.', isError: true }
              : m,
          ),
        );
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId && !m.text.trim()
              ? { ...m, text: 'تم إيقاف الرد بناءً على طلبك.' }
              : m,
          ),
        );
      } else {
        const msg = err instanceof Error ? err.message : 'تعذّر الاتصال بالمساعد الذكي. حاول مجدداً.';
        setMessages((prev) =>
          prev.map((m) => (m.id === botMsgId ? { ...m, text: msg, isError: true } : m)),
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (open && contextQuestion?.q && autoAskedContextRef.current !== contextQuestion.q) {
      autoAskedContextRef.current = contextQuestion.q;
      void sendQuestion(
        `اشرح لي فكرة هذا السؤال ولماذا كانت الإجابة الصحيحة هي الصحيحة بأسلوب مبسط:\n«${contextQuestion.q}»`,
        contextQuestion.subject || 'all',
        'tutor',
        contextQuestion,
      );
    }
    if (!contextQuestion) {
      autoAskedContextRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextQuestion]);

  if (!open) return null;

  const stopStreaming = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  };

  const resetConversation = () => {
    if (isStreaming) stopStreaming();
    setMessages([WELCOME_MESSAGE]);
    setLastPrompt(null);
    onClearContextQuestion?.();
  };

  const copyMessage = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1500);
  };

  const activePrompts = SUBJECT_PROMPTS[selectedSubject] || SUBJECT_PROMPTS.all;
  const lastMessageId = messages[messages.length - 1]?.id;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* الترويسة */}
        <div className="bg-gradient-to-l from-teal-700 via-emerald-700 to-slate-900 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-xl shrink-0">🤖</div>
            <div className="min-w-0">
              <div className="font-black text-sm sm:text-base truncate">المساعد الذكي · مراجعاتي</div>
              <div className="text-[11px] text-emerald-100 font-semibold truncate">
                معلمك الشخصي الفوري لمناهج المرحلة الثانوية
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetConversation}
              title="بدء محادثة جديدة"
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold transition"
            >
              محادثة جديدة ↺
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المساعد الذكي"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-sm flex items-center justify-center transition"
            >
              ✕
            </button>
          </div>
        </div>

        {/* شريط اختيار المادة والوضع */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ASSISTANT_SUBJECTS.map((subj) => {
              const active = selectedSubject === subj.key;
              return (
                <button
                  key={subj.key}
                  type="button"
                  onClick={() => setSelectedSubject(subj.key)}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {subj.key === 'english' ? (
                    <EnglishBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    subj.emoji && <span>{subj.emoji}</span>
                  )}
                  <span>{subj.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 ml-1 shrink-0">الوضع:</span>
            {ASSISTANT_MODES.map((m) => {
              const active = selectedMode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSelectedMode(m.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  <span>{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {contextQuestion?.q && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0 text-amber-950 dark:text-amber-200 font-bold truncate">
                📌 سياق مرتبط بالسؤال: {contextQuestion.q}
              </div>
              {onClearContextQuestion && (
                <button
                  type="button"
                  onClick={onClearContextQuestion}
                  className="text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 font-black text-xs shrink-0"
                >
                  إزالة ✕
                </button>
              )}
            </div>
          )}
        </div>

        {/* منطقة الرسائل */}
        <div ref={listRef} className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/70 dark:bg-slate-950/60">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isLoadingBubble = !isUser && !msg.text && isStreaming;
            const isLatestCompletedBotReply =
              !isUser && !msg.isError && msg.id !== 'welcome' && msg.id === lastMessageId && !isStreaming;

            return (
              <div key={msg.id} className={isUser ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    isUser
                      ? 'max-w-[88%] rounded-2xl rounded-tr-sm bg-emerald-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold leading-relaxed shadow-xs'
                      : msg.isError
                        ? 'max-w-[88%] rounded-2xl rounded-tl-sm bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 px-4 py-3 text-xs sm:text-sm font-bold leading-relaxed shadow-xs space-y-2'
                        : 'max-w-[90%] rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 px-4 py-3 text-xs sm:text-sm font-semibold leading-relaxed shadow-xs space-y-2'
                  }
                >
                  {isLoadingBubble ? (
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold py-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:120ms]" />
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:240ms]" />
                      <span className="text-xs">يكتب المساعد الإجابة...</span>
                    </div>
                  ) : isUser ? (
                    <div dir="auto" className="whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  ) : (
                    renderFormattedMessage(msg.text)
                  )}

                  {!isUser && msg.text && !msg.isError && msg.id !== 'welcome' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {isLatestCompletedBotReply ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {FOLLOWUP_CHIPS.map((chip) => (
                            <button
                              key={chip.label}
                              type="button"
                              onClick={() => void sendQuestion(chip.prompt)}
                              className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold transition"
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={() => copyMessage(msg.id, msg.text)}
                        className="px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-extrabold transition"
                      >
                        {copiedId === msg.id ? '✓ تم النسخ' : '📋 نسخ'}
                      </button>
                    </div>
                  )}

                  {msg.isError && lastPrompt && !isStreaming && (
                    <div>
                      <button
                        type="button"
                        onClick={() => void sendQuestion(lastPrompt)}
                        className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition"
                      >
                        🔄 إعادة المحاولة
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* اقتراحات سريعة حسب المادة */}
        <div className="px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
          {activePrompts.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isStreaming}
              onClick={() => void sendQuestion(preset.q)}
              className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 hover:text-emerald-800 dark:hover:text-emerald-300 text-[11px] font-bold transition disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* حقل الإدخال */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(inputVal);
          }}
          className="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!isStreaming && inputVal.trim()) {
                  void sendQuestion(inputVal);
                }
              }
            }}
            placeholder={
              selectedSubject === 'all'
                ? 'اسألني في الدروس، القواعد، الاختبارات، أو أي ميزة في الموقع...'
                : `اسألني في ${SUBJECT_META[selectedSubject].name} أو اطلب سؤالاً تدريبياً...`
            }
            className="flex-1 resize-none rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:border-teal-600 focus:outline-none px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 max-h-28"
            autoComplete="off"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stopStreaming}
              className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm transition shrink-0 whitespace-nowrap"
            >
              إيقاف ■
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="px-4 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-black text-sm transition shrink-0 whitespace-nowrap"
            >
              إرسال
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

interface DailyQuestionModalProps {
  open: boolean;
  dailyState: DailyState;
  solvedToday: boolean;
  dailyPeriod: 'period1' | 'period2' | 'custom';
  dailyDifficulty: ExamDifficultyChoice;
  question: NormalizedQuestion | null;
  selectedOption: number | null;
  onSelectPeriod: (p: 'period1' | 'period2' | 'custom') => void;
  onSelectDifficulty: (d: ExamDifficultyChoice) => void;
  onSelectOption: (idx: number) => void;
  onSubmitAnswer: () => void;
  onClose: () => void;
}

export const DailyQuestionModal: React.FC<DailyQuestionModalProps> = ({
  open,
  dailyState,
  solvedToday,
  dailyPeriod,
  dailyDifficulty,
  question,
  selectedOption,
  onSelectPeriod,
  onSelectDifficulty,
  onSelectOption,
  onSubmitAnswer,
  onClose,
}) => {
  if (!open || !question) return null;

  const subjName = (SUBJECT_META[question.subject] || SUBJECT_META.biology).name;
  const diffLabels = { easy: 'سهل 🟢', medium: 'متوسط 🟡', hard: 'صعب 🔴' };
  const periodNames = { period1: 'الفترة الأولى', period2: 'الفترة الثانية', custom: 'تحديد حر' };
  const letters = ['أ', 'ب', 'ج', 'د'];
  const isCorrect = solvedToday && selectedOption === question.answer;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-gradient-to-l from-amber-500 via-orange-500 to-rose-600 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-xl shrink-0">☀️</div>
            <div className="min-w-0">
              <div className="font-black text-sm sm:text-base truncate">سؤال اليوم (يتجدد كل 24 ساعة)</div>
              <div className="text-[11px] text-amber-50 font-semibold truncate">اختر الفترة واحفظ سلسلة دخولك</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1 rounded-full bg-white text-orange-700 text-xs font-black">
              🔥 الستريك: <span>{dailyState.streak || 0}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-sm flex items-center justify-center transition"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                حدد الفترة التي تريد سؤال اليوم منها:
              </label>
              {solvedToday && (
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-lg">
                  تم تحديد الفترة لهذا اليوم
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { key: 'period1', label: '📘 الفترة الأولى' },
                  { key: 'period2', label: '📗 الفترة الثانية' },
                  { key: 'custom', label: '🎯 تحديد حر' },
                ] as const
              ).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onSelectPeriod(p.key)}
                  className={`p-2.5 rounded-2xl border-2 text-xs font-extrabold transition ${
                    dailyPeriod === p.key
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">اختر مستوى السؤال اليومي:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: 'easy', label: '🟢 سهل' },
                  { key: 'medium', label: '🟡 متوسط' },
                  { key: 'hard', label: '🔴 صعب' },
                  { key: 'random', label: '🎲 تحديد عشوائي' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => onSelectDifficulty(lvl.key)}
                  className={`p-2 rounded-xl border-2 text-xs font-extrabold transition ${
                    dailyDifficulty === lvl.key
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span className="text-emerald-700 dark:text-emerald-400">
                {subjName} • {question.lessonTitle}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200">
                  {diffLabels[question.difficulty] || 'متوسط'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                  فترة: {periodNames[dailyPeriod]}
                </span>
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-relaxed">{question.q}</h3>

            {question.subject === 'english' && <EnglishQuestionAudio text={question.q} accent="amber" />}

            <div className="space-y-2.5">
              {question.options.map((optText, idx) => {
                let cls =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-500 text-slate-800 dark:text-slate-100';
                if (solvedToday) {
                  if (idx === question.answer)
                    cls =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-extrabold';
                  else if (idx === selectedOption)
                    cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 font-extrabold';
                  else
                    cls = 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-400 dark:text-slate-500';
                } else if (selectedOption === idx) {
                  cls =
                    'border-orange-600 bg-orange-50 dark:bg-orange-950/60 text-orange-950 dark:text-orange-100 font-extrabold';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={solvedToday}
                    onClick={() => onSelectOption(idx)}
                    className={`w-full text-right p-3.5 rounded-2xl border-2 flex items-center gap-3 text-xs sm:text-sm font-bold transition ${cls}`}
                  >
                    <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-black shrink-0">
                      {letters[idx]}
                    </span>
                    <span className="flex-1">{optText}</span>
                  </button>
                );
              })}
            </div>

            {!solvedToday ? (
              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={onSubmitAnswer}
                  className="px-6 py-2.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-black text-sm shadow-sm transition"
                >
                  ✓ إرسال إجابة اليوم
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className={`font-black text-sm ${isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {isCorrect
                    ? '✅ إجابة صحيحة! تم تحديث سلسلة الأيام المتواصلة.'
                    : '❌ إجابة غير صحيحة. حظاً أوفر في سؤال الغد!'}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{question.explanation}</p>
                <div className="text-[11px] font-bold text-orange-700 dark:text-orange-400 pt-1">
                  لا يمكن إعادة حل سؤال اليوم بعد إرساله، وسيتجدد بسؤال مختلف كل 24 ساعة.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface BackConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const BackConfirmModal: React.FC<BackConfirmModalProps> = ({ open, onCancel, onConfirm }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">↩️</span>
            <div className="font-black text-sm sm:text-base">تأكيد مغادرة الاختبار</div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>
        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
            هل أنت متأكد من أنك تريد مغادرة اختبار المادة؟ سيتم فقدان التقدم الحالي.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs sm:text-sm transition"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm transition"
            >
              نعم، مغادرة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ReturnHomeConfirmModalProps {
  open: boolean;
  isExamActive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ReturnHomeConfirmModal: React.FC<ReturnHomeConfirmModalProps> = ({
  open,
  isExamActive = false,
  onCancel,
  onConfirm,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(3);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const progressPct = ((3 - secondsLeft) / 3) * 100;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-l from-teal-700 via-emerald-700 to-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-black text-base">
            <Home className="w-5 h-5 text-emerald-200 shrink-0" />
            <span>تأكيد الرجوع للصفحة الرئيسية</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-xs flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-200 font-bold leading-relaxed">
            هل تريد مغادرة المرحلة الدراسية الحالية والرجوع إلى الصفحة الرئيسية؟
          </p>

          {isExamActive && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-800 dark:text-rose-200">
              تنبيه: لديك اختبار نشط حالياً، وسيؤدي الخروج إلى إنهاء الاختبار وفقدان التقدم غير المحفوظ.
            </div>
          )}

          {/* مؤقت 3 ثوانٍ */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{secondsLeft > 0 ? 'انتظر لحظة لتفعيل زر التأكيد' : 'يمكنك الآن تأكيد الرجوع'}</span>
              </span>
              <span className="text-emerald-700 dark:text-emerald-300 font-black tabular-nums">
                {secondsLeft > 0 ? `${secondsLeft} ث` : 'جاهز ✓'}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-700 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
            >
              البقاء هنا
            </button>
            <button
              type="button"
              disabled={secondsLeft > 0}
              onClick={onConfirm}
              className={`px-5 py-2.5 rounded-2xl font-black text-xs sm:text-sm transition whitespace-nowrap ${
                secondsLeft > 0
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
              }`}
            >
              {secondsLeft > 0 ? `تأكيد الرجوع (${secondsLeft})` : 'تأكيد الرجوع للصفحة الرئيسية'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface AchievementUnlockModalProps {
  badge: AchievementItem | null;
  remainingCount?: number;
  onClose: () => void;
  onViewAchievements: () => void;
}

const CELEBRATION_PARTICLES = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx / 12) * Math.PI * 2;
  const dist = idx % 2 === 0 ? 92 : 72;
  return {
    id: idx,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    symbol: idx % 3 === 0 ? '★' : idx % 3 === 1 ? '✦' : '✨',
    delay: idx * 0.025,
  };
});

export const AchievementUnlockModal: React.FC<AchievementUnlockModalProps> = ({
  badge,
  remainingCount = 0,
  onClose,
  onViewAchievements,
}) => {
  useEffect(() => {
    if (!badge) return;
    playAchievementSound(badge.tier);
  }, [badge]);

  if (!badge) return null;

  const tierMeta = {
    bronze: {
      label: 'برونزي • بداية التفوق',
      headerCls: 'from-amber-700 via-orange-700 to-amber-800',
      medalBg: 'bg-gradient-to-br from-amber-600 to-amber-800 text-white',
      haloCls: 'bg-amber-400/30',
      particleCls: 'text-amber-500',
      borderCls: 'border-amber-300',
    },
    silver: {
      label: 'فضي • مستوى متقدم',
      headerCls: 'from-slate-600 via-slate-700 to-slate-800',
      medalBg: 'bg-gradient-to-br from-slate-400 to-slate-700 text-white',
      haloCls: 'bg-sky-400/25',
      particleCls: 'text-sky-500',
      borderCls: 'border-slate-300',
    },
    gold: {
      label: 'ذهبي • مستوى احترافي',
      headerCls: 'from-amber-500 via-yellow-500 to-amber-600',
      medalBg: 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-amber-950',
      haloCls: 'bg-yellow-400/35',
      particleCls: 'text-amber-500',
      borderCls: 'border-amber-300',
    },
    legendary: {
      label: 'أسطوري • إنجاز نادر وصعب',
      headerCls: 'from-purple-700 via-indigo-700 to-violet-900',
      medalBg: 'bg-gradient-to-br from-purple-500 via-violet-600 to-indigo-700 text-white',
      haloCls: 'bg-purple-500/35',
      particleCls: 'text-purple-500',
      borderCls: 'border-purple-300',
    },
  };
  const subjNames = {
    biology: 'مادة الأحياء 1',
    kifayat: 'مادة الكفايات اللغوية 1',
    chemistry: 'مادة الكيمياء 1',
    english: 'مادة اللغة الإنجليزية (Mega Goal 1)',
    critical_thinking: 'مادة التفكير الناقد',
    general: 'إنجازات المنصة العامة',
  };

  const tm = tierMeta[badge.tier] || tierMeta.gold;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        key={badge.id}
        initial={{ opacity: 0, scale: 0.84, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className={`bg-white dark:bg-slate-900 rounded-3xl border-2 ${tm.borderCls} shadow-2xl w-full max-w-md overflow-hidden text-center relative`}
      >
        <div className={`bg-gradient-to-l ${tm.headerCls} text-white px-5 py-4 flex items-center justify-between gap-2`}>
          <span className="text-xs font-black px-3 py-1 rounded-full bg-white/20">{tm.label}</span>
          <div className="flex items-center gap-1.5">
            {remainingCount > 0 && (
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-white text-slate-900 tabular-nums">
                +{remainingCount} وسام قادم
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-xs flex items-center justify-center transition"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-center gap-2 text-xs font-black tracking-wide text-amber-700 dark:text-amber-400">
            <span>🎉 إنجاز جديد مفتوح!</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">+{badge.points} نقطة</span>
          </div>

          <div className="relative flex justify-center items-center py-4">
            {/* هالة دوّارة خلف الوسام */}
            <motion.div
              animate={{ scale: [0.95, 1.12, 0.98], rotate: [0, 180, 360] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
              className={`absolute w-32 h-32 rounded-full blur-md ${tm.haloCls}`}
            />

            {/* شرارات الاحتفال المتطايرة */}
            {CELEBRATION_PARTICLES.map((p) => (
              <motion.span
                key={`${badge.id}_${p.id}`}
                initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  scale: [0.4, 1.25, 1, 0.6],
                  x: p.x,
                  y: p.y,
                }}
                transition={{ duration: 0.95, delay: p.delay, ease: 'easeOut' }}
                className={`absolute text-sm font-black pointer-events-none select-none ${tm.particleCls}`}
              >
                {p.symbol}
              </motion.span>
            ))}

            {/* أيقونة الوسام */}
            <motion.div
              initial={{ scale: 0.4, rotate: -14 }}
              animate={{ scale: [0.4, 1.14, 1], rotate: [-14, 5, 0] }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className={`relative z-10 w-24 h-24 rounded-3xl flex items-center justify-center text-5xl shadow-xl ring-4 ring-white dark:ring-slate-900 ${tm.medalBg}`}
            >
              {badge.icon}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.35 }}
            className="space-y-1.5"
          >
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{badge.title}</h2>
            <div className="inline-block px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold">
              {subjNames[badge.subject] || 'مراجعاتي'}
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.35 }}
            className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold leading-relaxed bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-3.5 border border-slate-200/80 dark:border-slate-700"
          >
            {badge.desc}
          </motion.p>

          <div className="pt-1 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewAchievements();
              }}
              className="px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/70 text-amber-900 dark:text-amber-200 font-black text-xs sm:text-sm transition"
            >
              عرض إنجازاتي
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-2xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-black text-xs sm:text-sm transition"
            >
              {remainingCount > 0 ? 'الوسام التالي ←' : 'رائع! إغلاق'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
