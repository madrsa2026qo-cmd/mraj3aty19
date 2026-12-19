import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Bot,
  Check,
  CheckCircle2,
  Flag,
  GraduationCap,
  Infinity as InfinityIcon,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Scissors,
  Timer,
  XCircle,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { ShuffledQuestion } from '../types';
import { EnglishQuestionAudio } from './EnglishQuestionAudio';
import { QuestionMediaFigure } from './QuestionMediaFigure';

interface ExamScreenProps {
  examQuestions: ShuffledQuestion[];
  currentIndex: number;
  userAnswers: (number | null)[];
  pendingSelection: number | null;
  instantFeedback: boolean;
  noTimer: boolean;
  timerSecondsRemaining: number;
  fiftyFiftyUsed: boolean;
  eliminatedOptionsMap: Record<number, number[]>;
  isCurrentQuestionSaved: boolean;
  showDifficultyBadge?: boolean;
  requireAnswerConfirmation?: boolean;
  onSelectOption: (optIdx: number) => void;
  onConfirmAnswer: () => void;
  onUseFiftyFifty: () => void;
  onToggleBookmark: () => void;
  onNavigateQuestion: (delta: number) => void;
  onJumpToQuestion: (index: number) => void;
  onFinishExam: () => void;
  onAskAssistant?: (question: ShuffledQuestion) => void;
}

export const ExamScreen: React.FC<ExamScreenProps> = ({
  examQuestions,
  currentIndex,
  userAnswers,
  pendingSelection,
  instantFeedback,
  noTimer,
  timerSecondsRemaining,
  fiftyFiftyUsed,
  eliminatedOptionsMap,
  isCurrentQuestionSaved,
  showDifficultyBadge = true,
  requireAnswerConfirmation = true,
  onSelectOption,
  onConfirmAnswer,
  onUseFiftyFifty,
  onToggleBookmark,
  onNavigateQuestion,
  onJumpToQuestion,
  onFinishExam,
  onAskAssistant,
}) => {
  const [mapOpen, setMapOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  const q = examQuestions[currentIndex];
  if (!q) return null;

  const subjName = (SUBJECT_META[q.subject] || SUBJECT_META.biology).name;
  const alreadyAnswered = userAnswers[currentIndex] !== null;
  const eliminatedSet = new Set(eliminatedOptionsMap[currentIndex] || []);
  const letters = ['أ', 'ب', 'ج', 'د'];

  const mins = Math.max(0, Math.floor(timerSecondsRemaining / 60));
  const secs = Math.max(0, timerSecondsRemaining % 60);
  const timerNode = noTimer ? (
    <span className="inline-flex items-center gap-1">
      <span>مفتوح</span>
      <InfinityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
    </span>
  ) : (
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  );

  const isLowTime = !noTimer && timerSecondsRemaining <= 60;

  useEffect(() => {
    setHintOpen(false);
  }, [currentIndex]);

  const diffBadge =
    q.difficulty === 'easy'
      ? {
          text: 'المستوى: سهل',
          dotCls: 'bg-emerald-500',
          cls: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300',
        }
      : q.difficulty === 'hard'
        ? {
            text: 'المستوى: صعب',
            dotCls: 'bg-rose-500',
            cls: 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300',
          }
        : {
            text: 'المستوى: متوسط',
            dotCls: 'bg-amber-500',
            cls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300',
          };

  const handleNavigate = (delta: number) => {
    if (requireAnswerConfirmation && delta > 0 && !alreadyAnswered) {
      onNavigateQuestion(delta);
      return;
    }
    setHintOpen(false);
    onNavigateQuestion(delta);
  };

  const handleJump = (idx: number) => {
    const firstUnansweredIdx = userAnswers.findIndex((a) => a === null);
    if (requireAnswerConfirmation && firstUnansweredIdx !== -1 && idx > firstUnansweredIdx) {
      onJumpToQuestion(idx);
      return;
    }
    setHintOpen(false);
    onJumpToQuestion(idx);
  };

  const isRight = alreadyAnswered && userAnswers[currentIndex] === q.shuffledAnswerIndex;

  return (
    <section className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:px-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            {subjName} • {q.lessonTitle}
          </div>
          <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">
            السؤال <span>{currentIndex + 1}</span> من <span>{examQuestions.length}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMapOpen((prev) => !prev)}
            className="px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition"
          >
            <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>خريطة</span>
          </button>
          <div
            className={`px-4 py-2 rounded-2xl font-black text-sm flex items-center gap-2 tabular-nums ${
              noTimer
                ? 'bg-slate-800 text-white'
                : isLowTime
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-900 dark:bg-slate-800 text-white'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{timerNode}</span>
          </div>
          <button
            type="button"
            onClick={onFinishExam}
            className="px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm transition"
          >
            إنهاء الاختبار
          </button>
        </div>
      </div>

      {mapOpen && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-lg space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>خريطة الأسئلة (ملونة حسب إجابتك)</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> صحيح
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-rose-500 inline-block"></span> خطأ
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span> مُجاب
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-slate-200 dark:bg-slate-700 inline-block"></span> لم يُحل
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(() => {
              const firstUnansweredIdx = userAnswers.findIndex((a) => a === null);
              return examQuestions.map((mapQ, idx) => {
                const ans = userAnswers[idx];
                const isAheadLocked =
                  requireAnswerConfirmation && firstUnansweredIdx !== -1 && idx > firstUnansweredIdx;
                let btnCls =
                  'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700';
                if (ans !== null) {
                  if (instantFeedback) {
                    btnCls =
                      ans === mapQ.shuffledAnswerIndex
                        ? 'bg-emerald-500 text-white border-emerald-600'
                        : 'bg-rose-500 text-white border-rose-600';
                  } else {
                    btnCls = 'bg-blue-500 text-white border-blue-600';
                  }
                } else if (isAheadLocked) {
                  btnCls =
                    'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border-slate-200 dark:border-slate-700 opacity-50 cursor-not-allowed';
                }
                if (idx === currentIndex) {
                  btnCls += ' ring-2 ring-slate-900 dark:ring-emerald-400 ring-offset-1 dark:ring-offset-slate-900';
                }
                return (
                  <button
                    key={mapQ.id + idx}
                    type="button"
                    aria-disabled={isAheadLocked}
                    onClick={() => handleJump(idx)}
                    className={`w-9 h-9 rounded-xl border font-black text-xs transition ${btnCls}`}
                  >
                    {idx + 1}
                  </button>
                );
              });
            })()}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
        {showDifficultyBadge && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1.5 ${diffBadge.cls}`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${diffBadge.dotCls}`} aria-hidden="true" />
              <span>{diffBadge.text}</span>
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 leading-relaxed flex-1 min-w-[220px]">{q.q}</h2>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={fiftyFiftyUsed || alreadyAnswered}
              onClick={onUseFiftyFifty}
              className="px-3.5 py-2 rounded-2xl bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 dark:hover:bg-violet-900/60 text-violet-800 dark:text-violet-200 border border-violet-200 dark:border-violet-800 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed"
              title="حذف خيارين خاطئين مرة واحدة في الاختبار"
            >
              <Scissors className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{fiftyFiftyUsed ? 'تم استخدام 50:50' : 'حذف خيارين 50:50'}</span>
            </button>
            <button
              type="button"
              onClick={() => setHintOpen((prev) => !prev)}
              className="px-3.5 py-2 rounded-2xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition"
            >
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تلميح</span>
            </button>
            <button
              type="button"
              onClick={onToggleBookmark}
              className={
                isCurrentQuestionSaved
                  ? 'px-3.5 py-2 rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition'
                  : 'px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition'
              }
              title="حفظ السؤال"
            >
              <Bookmark className={`w-4 h-4 shrink-0 ${isCurrentQuestionSaved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{isCurrentQuestionSaved ? 'محفوظ' : 'حفظ'}</span>
            </button>
          </div>
        </div>

        {q.subject === 'english' && (
          <EnglishQuestionAudio text={q.q} options={q.shuffledOptions} accent="emerald" />
        )}

        <QuestionMediaFigure question={q} />

        {hintOpen && (
          <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-4 text-sm text-amber-950 dark:text-amber-100 font-semibold leading-relaxed flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-black">تلميح موضح: </span>
              <span>{q.hint || 'راجع المفاهيم الأساسية للدرس بدقة.'}</span>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {q.shuffledOptions.map((optText, optIdx) => {
            const isEliminated = eliminatedSet.has(optIdx);
            let styleCls =
              'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 text-slate-800 dark:text-slate-100';
            let badgeCls = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200';

            if (alreadyAnswered) {
              const userChoice = userAnswers[currentIndex];
              if (instantFeedback) {
                if (optIdx === q.shuffledAnswerIndex) {
                  styleCls =
                    'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-extrabold';
                  badgeCls = 'bg-emerald-600 text-white';
                } else if (optIdx === userChoice) {
                  styleCls =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 font-extrabold';
                  badgeCls = 'bg-rose-600 text-white';
                } else {
                  styleCls =
                    'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500';
                }
              } else if (optIdx === userChoice) {
                styleCls =
                  'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100 font-extrabold';
                badgeCls = 'bg-blue-600 text-white';
              }
            } else if (pendingSelection === optIdx) {
              styleCls =
                'border-slate-900 dark:border-emerald-400 bg-slate-900/5 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-50 font-extrabold ring-2 ring-slate-900/20 dark:ring-emerald-400/30';
              badgeCls = 'bg-slate-900 dark:bg-emerald-500 text-white';
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={isEliminated || (alreadyAnswered && (requireAnswerConfirmation || instantFeedback))}
                onClick={() => onSelectOption(optIdx)}
                className={`option-btn w-full text-right p-4 rounded-2xl border-2 flex items-center gap-3.5 text-sm sm:text-base font-bold ${styleCls} ${
                  isEliminated ? 'option-eliminated' : ''
                }`}
              >
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${badgeCls}`}>
                  {letters[optIdx] || optIdx + 1}
                </span>
                <span className="flex-1 leading-relaxed">{optText}</span>
              </button>
            );
          })}
        </div>

        {requireAnswerConfirmation && !alreadyAnswered && pendingSelection !== null && (
          <div className="pt-1 flex items-center justify-end">
            <button
              type="button"
              onClick={onConfirmAnswer}
              className="px-6 py-3 rounded-2xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-black text-sm shadow-sm transition flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تأكيد الإجابة</span>
            </button>
          </div>
        )}

        {alreadyAnswered && instantFeedback && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-5 space-y-2.5">
            <div className={`font-black text-sm flex items-center gap-1.5 ${isRight ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
              {isRight ? <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> : <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{isRight ? 'إجابة صحيحة! أحسنت.' : 'إجابة غير صحيحة.'}</span>
            </div>
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>شرح المعلم:</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{q.explanation}</p>
            {q.trap && (
              <p className="text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-3 py-2 rounded-xl flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>تنبيه مهم: {q.trap}</span>
              </p>
            )}
            {onAskAssistant && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onAskAssistant(q)}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 hover:border-teal-500 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-teal-800 dark:text-teal-300 text-xs font-extrabold transition flex items-center gap-1.5"
                >
                  <Bot className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>استوضح أكثر من المساعد الذكي</span>
                </button>
              </div>
            )}
          </div>
        )}

        {requireAnswerConfirmation && !alreadyAnswered && (
          <div className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 px-3.5 py-2 rounded-xl flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>يجب اختيار وتأكيد إجابة السؤال الحالي للانتقال إلى السؤال التالي.</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => handleNavigate(-1)}
            className="px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm transition disabled:opacity-40"
          >
            → السابق
          </button>
          <button
            type="button"
            aria-disabled={requireAnswerConfirmation && !alreadyAnswered}
            onClick={() => handleNavigate(1)}
            className={`px-6 py-2.5 rounded-2xl font-bold text-sm transition inline-flex items-center gap-1.5 ${
              alreadyAnswered || !requireAnswerConfirmation
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            {currentIndex === examQuestions.length - 1 ? (
              <>
                <span>إنهاء وعرض النتيجة</span>
                <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              </>
            ) : (
              <span>التالي ←</span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
