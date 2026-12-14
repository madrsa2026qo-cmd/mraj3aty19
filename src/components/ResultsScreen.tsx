import React from 'react';
import { Check, CheckCircle2, Printer, Save, SkipForward, XCircle } from 'lucide-react';
import { SchoolRecord, ShuffledQuestion } from '../types';
import { QuestionMediaFigure } from './QuestionMediaFigure';

interface ResultsScreenProps {
  examQuestions: ShuffledQuestion[];
  userAnswers: (number | null)[];
  isExamSaved: boolean;
  selectedSchool?: SchoolRecord | null;
  onSaveExam: () => void;
  onNewExam: () => void;
  onGoToSubjectsHub: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  examQuestions,
  userAnswers,
  isExamSaved,
  selectedSchool,
  onSaveExam,
  onNewExam,
  onGoToSubjectsHub,
}) => {
  const total = examQuestions.length;
  let correct = 0;

  const lessonStats: Record<string, { title: string; correct: number; total: number }> = {};
  examQuestions.forEach((q, idx) => {
    const userChoice = userAnswers[idx];
    const isCorrect = userChoice !== null && userChoice === q.shuffledAnswerIndex;
    if (isCorrect) correct++;

    if (!lessonStats[q.lessonId]) {
      lessonStats[q.lessonId] = { title: q.lessonTitle, correct: 0, total: 0 };
    }
    lessonStats[q.lessonId].total++;
    if (isCorrect) lessonStats[q.lessonId].correct++;
  });

  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 mb-1">
              تقرير الأداء • مراجعاتي | Mraj3aty{selectedSchool ? ` — ${selectedSchool.name}` : ''}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">نتيجة الاختبار</h1>
          </div>
          <div className="text-left">
            <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{percentage}%</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {correct} من {total} إجابة صحيحة
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Object.entries(lessonStats).map(([lessonId, st]) => {
            const pct = Math.round((st.correct / st.total) * 100);
            return (
              <div key={lessonId} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 line-clamp-1">{st.title}</div>
                <div className="flex items-center justify-between text-xs font-black tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {st.correct} / {st.total}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={isExamSaved}
              onClick={onSaveExam}
              className={`px-5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition flex items-center gap-1.5 ${
                isExamSaved ? 'opacity-60' : ''
              }`}
            >
              {isExamSaved ? <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Save className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{isExamSaved ? 'تم الحفظ' : 'حفظ الاختبار'}</span>
            </button>
            <button
              type="button"
              onClick={onNewExam}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition"
            >
              اختبار جديد
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm transition inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>طباعة التقرير</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onGoToSubjectsHub}
            className="px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-sm transition"
          >
            العودة للمواد
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">مراجعة تفصيلية للأسئلة</h2>
        <div className="space-y-4">
          {examQuestions.map((q, idx) => {
            const userChoice = userAnswers[idx];
            const isUnanswered = userChoice === null;
            const isCorrect = !isUnanswered && userChoice === q.shuffledAnswerIndex;
            const userText = !isUnanswered ? q.shuffledOptions[userChoice] : 'لم يتم الإجابة (تم تجاوز السؤال)';
            const correctText = q.shuffledOptions[q.shuffledAnswerIndex];

            const borderCls = isUnanswered
              ? 'border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/30'
              : isCorrect
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/30'
                : 'border-rose-200 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/30';

            const userTextCls = isUnanswered
              ? 'text-amber-800 dark:text-amber-300'
              : isCorrect
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400';

            return (
              <div key={q.id + idx} className={`p-5 rounded-2xl border-2 space-y-2.5 ${borderCls}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-black">
                  <span className="text-slate-600 dark:text-slate-300">
                    سؤال {idx + 1} • {q.lessonTitle}
                  </span>
                  {isUnanswered ? (
                    <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
                      <SkipForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>غير مجاب</span>
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>صحيحة</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                      <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>خاطئة</span>
                    </span>
                  )}
                </div>
                <div className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-100">{q.q}</div>
                <QuestionMediaFigure question={q} compact />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  إجابتك: <span className={userTextCls}>{userText}</span>
                </div>
                {!isCorrect && (
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-400">الإجابة الصحيحة: {correctText}</div>
                )}
                <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 leading-relaxed">
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">الشرح: </span>
                  {q.explanation}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
