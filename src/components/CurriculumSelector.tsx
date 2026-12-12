import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  Lock,
  School,
  X,
} from 'lucide-react';
import {
  CURRICULUM_OPTIONS,
  getCurriculumById,
  normalizeSchoolCodeInput,
  SCHOOL_CODE_ERROR_MESSAGE,
  verifySchoolCode,
} from '../data/curricula';
import { CurriculumRecord, CurriculumSelectionState, SchoolRecord } from '../types';

interface CurriculumSelectorProps {
  selectedSchool: SchoolRecord | null;
  selectedCurriculum: CurriculumRecord | null;
  onConfirmSelection: (selection: CurriculumSelectionState) => void;
  onSelectGeneral?: () => void;
  onCancel?: () => void;
  actionLabel?: string;
  heading?: string;
  subHeading?: string;
  initialShowCodeForm?: boolean;
  compact?: boolean;
}

export const CurriculumSelector: React.FC<CurriculumSelectorProps> = ({
  selectedSchool,
  selectedCurriculum,
  onConfirmSelection,
  onSelectGeneral,
  onCancel,
  actionLabel = 'تأكيد والدخول إلى المنهج ←',
  heading = 'اختيار المنهج',
  subHeading = 'اختر المسار التعليمي المناسب للوصول إلى المواد والاختبارات',
  initialShowCodeForm = false,
  compact = false,
}) => {
  const [showCodeForm, setShowCodeForm] = useState<boolean>(initialShowCodeForm);
  const [codeInput, setCodeInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedSchool, setVerifiedSchool] = useState<SchoolRecord | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleOpenSchoolCode = () => {
    setShowCodeForm(true);
    setErrorMsg(null);
    setVerifiedSchool(null);
    setCodeInput('');
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = normalizeSchoolCodeInput(e.target.value);
    // تحديد الحد الأقصى بأربع خانات مع قبول الأرقام أو أي محرف للتحقق الصارم عند التأكيد
    setCodeInput(raw.slice(0, 4));
    if (errorMsg) setErrorMsg(null);
    if (verifiedSchool) setVerifiedSchool(null);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = verifySchoolCode(codeInput);
    if (!matched) {
      setVerifiedSchool(null);
      setErrorMsg(SCHOOL_CODE_ERROR_MESSAGE);
      return;
    }
    setErrorMsg(null);
    setVerifiedSchool(matched);
  };

  const handleConfirmVerified = () => {
    if (!verifiedSchool) return;
    onConfirmSelection({
      mode: 'school',
      schoolId: verifiedSchool.id,
      curriculumId: verifiedSchool.curriculumId,
      verifiedAt: new Date().toISOString(),
    });
  };

  const verifiedCurriculum = verifiedSchool ? getCurriculumById(verifiedSchool.curriculumId) : null;

  return (
    <div
      className={`rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">{heading}</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-semibold">{subHeading}</p>
        </div>

        <div className="flex items-center gap-2">
          {selectedSchool && selectedCurriculum && !showCodeForm && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold">
              <School className="w-3.5 h-3.5 shrink-0" />
              <span>المفعّل: {selectedSchool.name}</span>
            </span>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="إلغاء تغيير المنهج"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          )}
        </div>
      </div>

      {/* الخياران الرسميان: أولى ثانوي مسارات - عام (قريباً) + اختيار منهج مدرستك (نشط) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {CURRICULUM_OPTIONS.map((opt) => {
          if (!opt.available) {
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setShowCodeForm(false);
                  setErrorMsg(null);
                  setVerifiedSchool(null);
                  onSelectGeneral?.();
                }}
                className="text-right rounded-2xl border-2 border-amber-400/50 dark:border-amber-500/35 bg-white dark:bg-slate-900 hover:border-amber-500 hover:bg-amber-50/40 dark:hover:bg-amber-950/25 p-4 flex flex-col justify-between gap-3 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-black">
                    <Clock className="w-3 h-3" />
                    <span>{opt.statusLabel || 'قريبًا'}</span>
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    {opt.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                    {opt.subtitle}
                  </p>
                </div>
                <div className="text-xs font-black text-amber-700 dark:text-amber-400">
                  الدخول إلى المنهج العام ←
                </div>
              </button>
            );
          }

          const isActiveForm = showCodeForm;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={handleOpenSchoolCode}
              className={`text-right rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isActiveForm
                  ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-xs'
                  : 'border-emerald-500/45 dark:border-emerald-500/35 bg-white dark:bg-slate-900 hover:border-emerald-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <School className="w-4 h-4" />
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-black">
                  متاح الآن
                </span>
              </div>
              <div className="space-y-1">
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  {opt.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
                  {opt.subtitle}
                </p>
              </div>
              <div className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                {selectedSchool ? 'إدخال أو تغيير كود المدرسة ←' : 'اضغط لإدخال كود مدرستك ←'}
              </div>
            </button>
          );
        })}
      </div>

      {/* نافذة إدخال كود المدرسة */}
      {showCodeForm && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/80 bg-slate-50/80 dark:bg-slate-950/60 p-4 sm:p-5 space-y-4">
          <form onSubmit={handleVerifySubmit} className="space-y-3" noValidate>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="school-code-input"
                className="inline-flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white"
              >
                <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>أدخل كود مدرستك</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowCodeForm(false);
                  setErrorMsg(null);
                  setVerifiedSchool(null);
                  setCodeInput('');
                }}
                className="text-xs font-extrabold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold leading-relaxed">
              يُستخدم هذا الكود المكوّن من 4 أرقام لتحديد المدرسة والمنهج الدراسي المناسب فقط.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                ref={inputRef}
                id="school-code-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoComplete="off"
                dir="ltr"
                value={codeInput}
                onChange={handleCodeChange}
                placeholder="••••"
                aria-invalid={Boolean(errorMsg)}
                className={`flex-1 px-4 py-3 rounded-2xl border-2 bg-white dark:bg-slate-900 text-center text-lg font-black tracking-[0.45em] tabular-nums text-slate-900 dark:text-white placeholder:tracking-[0.4em] placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none transition ${
                  errorMsg
                    ? 'border-rose-400 dark:border-rose-600 focus:border-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:border-emerald-600'
                }`}
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-xs transition cursor-pointer whitespace-nowrap"
              >
                التحقق من الكود
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-extrabold text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}
          </form>

          {verifiedSchool && verifiedCurriculum && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/70 p-4 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                      تم التحقق من كود المدرسة بنجاح
                    </div>
                    <div className="text-base font-black text-slate-900 dark:text-white">
                      {verifiedSchool.name}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                      {verifiedSchool.identitySubtitle} · {verifiedCurriculum.title}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleConfirmVerified}
                  className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
                >
                  {actionLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
