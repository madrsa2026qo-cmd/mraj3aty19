import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Dices,
  Flame,
  Home,
  Pin,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { ASSISTANT_WELCOME_TEXT } from '../data/assistantContent';
import { SUBJECT_META } from '../data/curriculum';
import {
  AchievementItem,
  AssistantActionOption,
  AssistantContextQuestion,
  AssistantMessage,
  DailyState,
  ExamDifficultyChoice,
  NormalizedQuestion,
} from '../types';
import {
  AssistantEngineState,
  createInitialAssistantEngineState,
  enterAssistantWithContextQuestion,
  getActiveAssistantMediaQuestion,
  getAssistantBreadcrumb,
  getOptionsForState,
  processAssistantAction,
} from '../utils/assistantEngine';
import { playAchievementSound } from '../utils/sound';
import { getSavedAssistantMessages, saveAssistantMessages } from '../utils/storage';
import { EnglishQuestionAudio } from './EnglishQuestionAudio';
import { QuestionMediaFigure } from './QuestionMediaFigure';

interface SiteAssistantModalProps {
  open: boolean;
  onClose: () => void;
  contextQuestion?: AssistantContextQuestion | null;
  onClearContextQuestion?: () => void;
  initialEngineState?: AssistantEngineState;
  questionsPool?: NormalizedQuestion[];
}

const WELCOME_MESSAGE: AssistantMessage = {
  id: 'welcome',
  sender: 'bot',
  text: ASSISTANT_WELCOME_TEXT,
};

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
  initialEngineState,
  questionsPool,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => {
    const saved = getSavedAssistantMessages();
    return saved.length > 0 ? saved : [WELCOME_MESSAGE];
  });
  const [engineState, setEngineState] = useState<AssistantEngineState>(
    () => initialEngineState || createInitialAssistantEngineState(),
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const autoAskedContextRef = useRef<string | null>(null);

  useEffect(() => {
    saveAssistantMessages(messages);
  }, [messages]);

  useEffect(() => {
    const onCleared = () => {
      setMessages([WELCOME_MESSAGE]);
      setEngineState(createInitialAssistantEngineState());
      autoAskedContextRef.current = null;
    };
    window.addEventListener('mraj3aty:assistant-cleared', onCleared);
    return () => window.removeEventListener('mraj3aty:assistant-cleared', onCleared);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, engineState.current.step]);

  useEffect(() => {
    if (open && contextQuestion?.q && autoAskedContextRef.current !== contextQuestion.q) {
      autoAskedContextRef.current = contextQuestion.q;
      const result = enterAssistantWithContextQuestion(engineState, contextQuestion);
      setEngineState(result.nextState);
      const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setMessages((prev) => [
        ...prev,
        ...(result.userBubbleText
          ? [{ id: `u_${uid}`, sender: 'user' as const, text: result.userBubbleText }]
          : []),
        {
          id: `b_${uid}`,
          sender: 'bot' as const,
          text: result.botReplyText,
          ...(result.questionId ? { questionId: result.questionId } : {}),
          ...(result.questionMedia ? { media: result.questionMedia } : {}),
        },
      ]);
    }
    if (!contextQuestion) {
      autoAskedContextRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextQuestion]);

  if (!open) return null;

  const handleSelectOption = (option: AssistantActionOption) => {
    const result = processAssistantAction(engineState, option);
    setEngineState(result.nextState);
    const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [
      ...prev,
      ...(result.userBubbleText
        ? [{ id: `u_${uid}`, sender: 'user' as const, text: result.userBubbleText }]
        : []),
      {
        id: `b_${uid}`,
        sender: 'bot' as const,
        text: result.botReplyText,
        ...(result.questionId ? { questionId: result.questionId } : {}),
        ...(result.questionMedia ? { media: result.questionMedia } : {}),
      },
    ]);
  };

  const resetConversation = () => {
    setMessages([WELCOME_MESSAGE]);
    setEngineState(createInitialAssistantEngineState());
    autoAskedContextRef.current = null;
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

  const allOptions = getOptionsForState(engineState);
  const contentOptions = allOptions.filter((opt) => opt.variant !== 'secondary');
  const navOptions = allOptions.filter((opt) => opt.variant === 'secondary');
  const step = engineState.current.step;
  const breadcrumb = getAssistantBreadcrumb(engineState.current);

  const isRootStep = step === 'root';
  const isStackedListStep =
    step === 'hard_q_subject' ||
    step === 'hard_q_lesson' ||
    step === 'hard_q_list' ||
    step === 'review_lesson' ||
    step === 'review_quiz' ||
    step === 'hard_q_quiz' ||
    step === 'improve_quiz' ||
    step === 'glossary_list';

  const activeMediaQuestion = getActiveAssistantMediaQuestion(
    engineState.current,
    contextQuestion,
    questionsPool,
  );
  const lastBotMsg = [...messages].reverse().find((m) => m.sender === 'bot');
  const activeMediaAlreadyInLastBotMsg = Boolean(
    activeMediaQuestion?.media &&
      lastBotMsg?.media &&
      lastBotMsg.media.id === activeMediaQuestion.media.id &&
      lastBotMsg.questionId === activeMediaQuestion.id,
  );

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
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm sm:text-base truncate">المساعد الذكي · مراجعاتي</div>
              <div className="text-[11px] text-emerald-100 font-semibold truncate">
                مساعدك التعليمي التفاعلي لمناهج المرحلة الثانوية
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetConversation}
              title="بدء محادثة جديدة"
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold transition inline-flex items-center gap-1.5"
            >
              <span>محادثة جديدة</span>
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المساعد الذكي"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* شريط المسار الحالي وسياق السؤال */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 min-w-0">
              <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{breadcrumb}</span>
            </div>

            {step !== 'root' && (
              <div className="flex items-center gap-1.5 shrink-0">
                {engineState.history.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectOption({
                        id: 'top_nav_back',
                        label: 'رجوع',
                        actionType: 'go_back',
                        variant: 'secondary',
                      })
                    }
                    className="px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400 text-slate-700 dark:text-slate-200 text-[11px] font-extrabold transition inline-flex items-center gap-1"
                  >
                    <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>رجوع</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    handleSelectOption({
                      id: 'top_nav_root',
                      label: 'الرئيسية',
                      actionType: 'go_root',
                      variant: 'secondary',
                    })
                  }
                  className="px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-400 text-slate-700 dark:text-slate-200 text-[11px] font-extrabold transition inline-flex items-center gap-1"
                >
                  <Home className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>الرئيسية</span>
                </button>
              </div>
            )}
          </div>

          {contextQuestion?.q && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0 text-amber-950 dark:text-amber-200 font-bold truncate flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">سياق مرتبط بالسؤال: {contextQuestion.q}</span>
              </div>
              {onClearContextQuestion && (
                <button
                  type="button"
                  onClick={onClearContextQuestion}
                  className="text-amber-700 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 font-black text-xs shrink-0 inline-flex items-center gap-1"
                >
                  <span>إزالة</span>
                  <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* منطقة الرسائل */}
        <div ref={listRef} className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/70 dark:bg-slate-950/60">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';

            return (
              <div key={msg.id} className={isUser ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    isUser
                      ? 'max-w-[88%] rounded-2xl rounded-tr-sm bg-emerald-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold leading-relaxed shadow-xs'
                      : 'max-w-[90%] rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 px-4 py-3 text-xs sm:text-sm font-semibold leading-relaxed shadow-xs space-y-2'
                  }
                >
                  {isUser ? (
                    <div dir="auto" className="whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  ) : (
                    renderFormattedMessage(msg.text)
                  )}

                  {!isUser && msg.media && (
                    <QuestionMediaFigure
                      question={{ id: msg.questionId, media: msg.media }}
                      compact
                    />
                  )}

                  {!isUser && msg.text && msg.id !== 'welcome' && (
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => copyMessage(msg.id, msg.text)}
                        className="px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-extrabold transition inline-flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>نسخ</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {activeMediaQuestion?.media && !activeMediaAlreadyInLastBotMsg && (
            <div className="flex justify-end">
              <div className="max-w-[90%] w-full sm:w-[440px] rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-3 shadow-xs">
                <QuestionMediaFigure question={activeMediaQuestion} compact />
              </div>
            </div>
          )}
        </div>

        {/* لوحة الخيارات التفاعلية المتفرعة */}
        <div className="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
            {isRootStep ? 'اختر القسم الرئيسي المطلوب:' : 'اختر من الخيارات المتاحة:'}
          </div>

          {contentOptions.length > 0 && (
            <div
              className={`max-h-52 overflow-y-auto pr-0.5 ${
                isRootStep
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-2'
                  : isStackedListStep
                    ? 'grid grid-cols-1 gap-1.5'
                    : 'flex flex-wrap gap-1.5'
              }`}
            >
              {contentOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectOption(option)}
                  dir="auto"
                  className={`px-3 py-2 rounded-2xl border text-xs font-extrabold transition text-right leading-snug ${
                    isRootStep || isStackedListStep ? 'w-full' : ''
                  } ${
                    option.variant === 'accent'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {navOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              {navOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectOption(option)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-extrabold transition"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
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
  const diffLabels = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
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
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm sm:text-base truncate">سؤال اليوم (يتجدد كل 24 ساعة)</div>
              <div className="text-[11px] text-amber-50 font-semibold truncate">اختر الفترة واحفظ سلسلة دخولك</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-orange-700 text-xs font-black">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>الستريك: {dailyState.streak || 0}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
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
                  { key: 'period1', label: 'الفترة الأولى', Icon: BookOpen },
                  { key: 'period2', label: 'الفترة الثانية', Icon: BookOpen },
                  { key: 'custom', label: 'تحديد حر', Icon: Target },
                ] as const
              ).map((p) => {
                const PIcon = p.Icon;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => onSelectPeriod(p.key)}
                    className={`p-2.5 rounded-2xl border-2 text-xs font-extrabold transition inline-flex items-center justify-center gap-1.5 ${
                      dailyPeriod === p.key
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <PIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">اختر مستوى السؤال اليومي:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: 'easy', label: 'سهل', dotCls: 'bg-emerald-500' },
                  { key: 'medium', label: 'متوسط', dotCls: 'bg-amber-500' },
                  { key: 'hard', label: 'صعب', dotCls: 'bg-rose-500' },
                  { key: 'random', label: 'تحديد عشوائي', dotCls: '' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => onSelectDifficulty(lvl.key)}
                  className={`p-2 rounded-xl border-2 text-xs font-extrabold transition inline-flex items-center justify-center gap-1.5 ${
                    dailyDifficulty === lvl.key
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {lvl.dotCls ? (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${dailyDifficulty === lvl.key ? 'bg-white' : lvl.dotCls}`}
                      aria-hidden="true"
                    />
                  ) : (
                    <Dices className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{lvl.label}</span>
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

            {question.subject === 'english' && (
              <EnglishQuestionAudio text={question.q} options={question.options} accent="amber" />
            )}

            <QuestionMediaFigure question={question} />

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
                  className="px-6 py-2.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-black text-sm shadow-sm transition inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>إرسال إجابة اليوم</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className={`font-black text-sm flex items-center gap-1.5 ${isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> : <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  <span>
                    {isCorrect
                      ? 'إجابة صحيحة! تم تحديث سلسلة الأيام المتواصلة.'
                      : 'إجابة غير صحيحة. حظاً أوفر في سؤال الغد!'}
                  </span>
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
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div className="font-black text-sm sm:text-base">تأكيد مغادرة الاختبار</div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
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

interface FinishExamConfirmModalProps {
  open: boolean;
  answeredCount: number;
  totalCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const FinishExamConfirmModal: React.FC<FinishExamConfirmModalProps> = ({
  open,
  answeredCount,
  totalCount,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  const unansweredCount = Math.max(0, totalCount - answeredCount);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-l from-rose-700 via-rose-600 to-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-black text-sm sm:text-base">
            <AlertTriangle className="w-5 h-5 text-amber-200 shrink-0" />
            <span>تحذير: تأكيد إنهاء الاختبار</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
            هل أنت متأكد من رغبتك في إنهاء الاختبار الآن والانتقال إلى صفحة النتيجة؟
          </p>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between text-xs font-extrabold">
            <span className="text-slate-600 dark:text-slate-300">الأسئلة المُجاب عنها حتى الآن</span>
            <span className="text-slate-900 dark:text-white font-black tabular-nums">
              {answeredCount} من {totalCount}
            </span>
          </div>

          {unansweredCount > 0 ? (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-800 dark:text-rose-200 leading-relaxed flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                تنبيه: لا يزال لديك <span className="font-black tabular-nums">{unansweredCount}</span>{' '}
                {unansweredCount === 1 ? 'سؤال لم تُجب عنه' : 'أسئلة لم تُجب عنها'} بعد، وسيتم احتسابها كإجابات خاطئة عند إنهاء الاختبار.
              </span>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                تمت الإجابة عن جميع الأسئلة. عند التأكيد سيتم اعتماد نتيجتك النهائية ولن تتمكن من تعديل الإجابات.
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
            >
              متابعة الاختبار
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              نعم، إنهاء الاختبار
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
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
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
              <span className="text-emerald-700 dark:text-emerald-300 font-black tabular-nums inline-flex items-center gap-1">
                {secondsLeft > 0 ? (
                  `${secondsLeft} ث`
                ) : (
                  <>
                    <span>جاهز</span>
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </>
                )}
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
    symbol: idx % 3 === 0 ? '★' : idx % 3 === 1 ? '✦' : '◆',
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
    kifayat: 'مادة الكفايات اللغوية 1-1',
    chemistry: 'مادة الكيمياء 1',
    english: 'مادة اللغة الإنجليزية (Mega Goal 1)',
    critical_thinking: 'مادة التفكير الناقد',
    quran: 'مادة القرآن الكريم وتفسيره',
    digital_tech: 'مادة التقنية الرقمية 1',
    math: 'مادة الرياضيات 1-1',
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
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-center gap-2 text-xs font-black tracking-wide text-amber-700 dark:text-amber-400">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إنجاز جديد مفتوح!</span>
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

interface NoorConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const NoorConfirmModal: React.FC<NoorConfirmModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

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
            <span className="w-8 h-8 rounded-full bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/assets/aistudio/__________2026-12-13_153226_0b26d2f0.png"
                alt="نظام نور"
                className="w-full h-full object-contain"
              />
            </span>
            <span>تأكيد الانتقال إلى نظام نور</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-200 font-bold leading-relaxed">
            هل تريد الانتقال إلى بوابة نظام نور الرسمية وفتحها في تبويب جديد؟
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
            >
              إلغاء
            </button>
            <a
              href="https://noor.moe.gov.sa/Noor/Login.aspx?ref=noor"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onConfirm}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              تأكيد والانتقال لنظام نور
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

