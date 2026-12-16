import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  LogIn,
  LogOut,
  MessageSquareHeart,
  Shield,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  MigrationConflictState,
  PrivateUserIdentity,
  PublicUserProfile,
  UserRole,
} from '../types';
import {
  checkUsernameAvailable,
  validateDisplayNameInput,
  validateUsernameInput,
} from '../services/authService';
import { formatFirestoreUserError } from '../services/firestoreErrors';

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'طالب',
  moderator: 'مشرف دعم',
  admin: 'مسؤول المنصة',
  developer: 'مطور النظام',
};

interface AccountModalProps {
  open: boolean;
  isAuthenticated: boolean;
  profile: PublicUserProfile | null;
  privateIdentity: PrivateUserIdentity | null;
  role: UserRole;
  authBusy: boolean;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateDisplayName: (newName: string) => Promise<void>;
  onChangeUsername: (newUsername: string) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onOpenCommunity: () => void;
  onOpenStaffPortal: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  isAuthenticated,
  profile,
  privateIdentity,
  role,
  authBusy,
  onClose,
  onSignInGoogle,
  onSignOut,
  onUpdateDisplayName,
  onChangeUsername,
  onDeleteAccount,
  onOpenCommunity,
  onOpenStaffPortal,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (open && profile) {
      setNameInput(profile.displayName);
      setUsernameInput(profile.username);
      setEditingName(false);
      setEditingUsername(false);
      setConfirmDeleteOpen(false);
      setLocalError(null);
      setLocalSuccess(null);
    }
  }, [open, profile]);

  if (!open) return null;

  const isSuspended = profile?.accountStatus === 'suspended';

  const handleSaveName = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    const v = validateDisplayNameInput(nameInput);
    if (!v.valid) {
      setLocalError(v.error || 'الاسم غير صالح.');
      return;
    }
    setBusyAction(true);
    try {
      await onUpdateDisplayName(v.clean);
      setEditingName(false);
      setLocalSuccess('تم تحديث الاسم الظاهر بنجاح.');
    } catch (err) {
      setLocalError(formatFirestoreUserError(err, 'تعذّر تحديث الاسم.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveUsername = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    const v = validateUsernameInput(usernameInput);
    if (!v.valid) {
      setLocalError(v.error || 'اسم المستخدم غير صالح.');
      return;
    }
    setBusyAction(true);
    try {
      await onChangeUsername(usernameInput.trim());
      setEditingUsername(false);
      setLocalSuccess('تم تغيير اسم المستخدم بنجاح.');
    } catch (err) {
      setLocalError(formatFirestoreUserError(err, 'تعذّر تغيير اسم المستخدم.'));
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                {isAuthenticated ? 'حسابي السحابي' : 'تسجيل الدخول والمزامنة السحابية'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                {isAuthenticated
                  ? 'بياناتك محفوظة سحابياً ومتاحة عبر جميع أجهزتك'
                  : 'احفظ تقدمك وأوسمتك وتابع التذاكر والاقتراحات'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {localError && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
            {localError}
          </div>
        )}
        {localSuccess && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            {localSuccess}
          </div>
        )}

        {!isAuthenticated || !profile ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
              <div className="font-black text-slate-900 dark:text-white">مزايا التسجيل بحساب Google:</div>
              <ul className="list-disc pr-5 space-y-1">
                <li>مزامنة الأسئلة والاختبارات المحفوظة والأوسمة وسلسلة سؤال اليوم.</li>
                <li>تقديم تذاكر الدعم الفني والإبلاغ عن أي خطأ ومتابعة الردود مباشرة.</li>
                <li>إرسال اقتراحات التطوير الخاصة ومتابعة حالتها مع الإدارة.</li>
              </ul>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                ملاحظة: يظل التصفح والمذاكرة متاحَين بالكامل في «وضع الضيف» دون اشتراط تسجيل الدخول.
              </p>
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignInGoogle()}
              className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-sm shadow-sm flex items-center justify-center gap-2.5 transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'جارٍ فتح نافذة Google...' : 'متابعة باستخدام حساب Google'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {profile.accountStatus === 'suspended' && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 p-3.5 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>تم تقييد هذا الحساب مؤقتاً من قِبل الإدارة، ولا يمكن إرسال التذاكر أو الاقتراحات أو مزامنة التقدم حتى إعادة التفعيل.</span>
              </div>
            )}

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-black text-lg flex items-center justify-center shrink-0">
                    {profile.displayName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-base text-slate-900 dark:text-white truncate">
                      {profile.displayName}
                    </div>
                    <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400" dir="ltr">
                      @{profile.username}
                    </div>
                    {privateIdentity?.email && (
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                        {privateIdentity.email}
                      </div>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 shrink-0">
                  {ROLE_LABELS[role]}
                </span>
              </div>

              {/* Edit displayName */}
              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                {!editingName || isSuspended ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500 dark:text-slate-400">الاسم الظاهر</span>
                    {!isSuspended && (
                      <button
                        type="button"
                        onClick={() => setEditingName(true)}
                        className="font-black text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        تعديل الاسم
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      maxLength={30}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleSaveName()}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        setNameInput(profile.displayName);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}

                {/* Edit username */}
                {!editingUsername || isSuspended ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500 dark:text-slate-400">اسم المستخدم (@username)</span>
                    {!isSuspended && (
                      <button
                        type="button"
                        onClick={() => setEditingUsername(true)}
                        className="font-black text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        تغيير المعرّف
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2" dir="ltr">
                    <input
                      type="text"
                      value={usernameInput}
                      maxLength={20}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                      placeholder="new_username"
                    />
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleSaveUsername()}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                    >
                      حفظ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUsername(false);
                        setUsernameInput(profile.username);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCommunity();
                }}
                className="py-2.5 px-4 rounded-2xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <MessageSquareHeart className="w-4 h-4" />
                <span>التذاكر والاقتراحات</span>
              </button>

              {role !== 'student' && !isSuspended ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStaffPortal();
                  }}
                  className="py-2.5 px-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  <span>بوابة الإدارة والإشراف</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy || busyAction}
                  onClick={() => void onSignOut()}
                  className="py-2.5 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج</span>
                </button>
              )}
            </div>

            {role !== 'student' && !isSuspended && (
              <button
                type="button"
                disabled={authBusy || busyAction}
                onClick={() => void onSignOut()}
                className="w-full py-2.5 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج والعودة لوضع الضيف</span>
              </button>
            )}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>عند استخدام جهاز مشترك، احرص على تسجيل الخروج بعد الانتهاء.</span>
              {!isSuspended ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen((v) => !v)}
                  className="text-rose-600 dark:text-rose-400 font-extrabold hover:underline shrink-0 cursor-pointer"
                >
                  حذف الحساب
                </button>
              ) : (
                <span className="text-amber-700 dark:text-amber-400 font-bold shrink-0">
                  الحذف معطّل أثناء التقييد
                </span>
              )}
            </div>

            {!isSuspended && confirmDeleteOpen && (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 p-4 space-y-3">
                <div className="text-xs font-bold text-rose-800 dark:text-rose-200 leading-relaxed">
                  سيتم حذف حسابك السحابي وبياناتك المحفوظة نهائياً. سيُطلب منك تأكيد الدخول بحساب Google لإتمام الحذف.
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    تراجع
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      setBusyAction(true);
                      setLocalError(null);
                      try {
                        await onDeleteAccount();
                      } catch (err) {
                        setLocalError(formatFirestoreUserError(err, 'تعذّر حذف الحساب.'));
                      } finally {
                        setBusyAction(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>تأكيد الحذف النهائي</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface OnboardingUsernameModalProps {
  open: boolean;
  email: string | null;
  defaultDisplayName: string;
  busy: boolean;
  onSubmit: (params: { username: string; displayName: string }) => Promise<void>;
  onCancelSignOut: () => Promise<void>;
}

export const OnboardingUsernameModal: React.FC<OnboardingUsernameModalProps> = ({
  open,
  email,
  defaultDisplayName,
  busy,
  onSubmit,
  onCancelSignOut,
}) => {
  const [displayName, setDisplayName] = useState(defaultDisplayName.slice(0, 30) || 'طالب مراجعاتي');
  const [username, setUsername] = useState('');
  const [availability, setAvailability] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const clipped = (defaultDisplayName || '').trim().slice(0, 30);
      setDisplayName(clipped.length >= 2 ? clipped : 'طالب مراجعاتي');
      setUsername('');
      setAvailability('idle');
      setErrorMsg(null);
    }
  }, [open, defaultDisplayName]);

  useEffect(() => {
    if (!open || !username.trim()) {
      setAvailability('idle');
      return;
    }
    const check = validateUsernameInput(username);
    if (!check.valid) {
      setAvailability('invalid');
      setErrorMsg(check.error || null);
      return;
    }
    setErrorMsg(null);
    setAvailability('checking');
    let cancelled = false;
    const timer = window.setTimeout(() => {
      checkUsernameAvailable(username)
        .then((res) => {
          if (cancelled) return;
          if (res.available) {
            setAvailability('available');
            setErrorMsg(null);
          } else {
            setAvailability('taken');
            setErrorMsg(res.error || 'اسم المستخدم محجوز مسبقاً.');
          }
        })
        .catch(() => {
          if (!cancelled) setAvailability('idle');
        });
    }, 380);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, username]);

  if (!open) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const vU = validateUsernameInput(username);
    if (!vU.valid) {
      setErrorMsg(vU.error || 'اسم المستخدم غير صالح.');
      return;
    }
    const vD = validateDisplayNameInput(displayName);
    if (!vD.valid) {
      setErrorMsg(vD.error || 'الاسم الظاهر غير صالح.');
      return;
    }
    try {
      await onSubmit({ username: username.trim(), displayName: vD.clean });
    } catch (err) {
      setErrorMsg(formatFirestoreUserError(err, 'تعذّر إنشاء الحساب.'));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={(e) => void handleConfirm(e)}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            <UserCheck className="w-4 h-4" />
            <span>استكمال تفعيل الحساب السحابي</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">اختر اسم المستخدم الخاص بك</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            سيظهر اسم المستخدم في التذاكر والاقتراحات لحماية خصوصيتك دون إظهار بريدك الإلكتروني
            {email ? ` (${email})` : ''}.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="onboard-display-name" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
              الاسم الظاهر (عربي أو إنجليزي)
            </label>
            <input
              id="onboard-display-name"
              type="text"
              required
              minLength={2}
              maxLength={30}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="onboard-username" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
              اسم المستخدم الفريد (3–20 حرفاً إنجليزياً أو رقماً أو _)
            </label>
            <input
              id="onboard-username"
              type="text"
              required
              dir="ltr"
              minLength={3}
              maxLength={20}
              placeholder="student_2026"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
            />
            <div className="mt-1.5 text-[11px] font-bold min-h-[16px]">
              {availability === 'checking' && <span className="text-slate-500">جارٍ التحقق من التوفر...</span>}
              {availability === 'available' && (
                <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>اسم المستخدم متاح</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void onCancelSignOut()}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer"
          >
            البقاء كضيف
          </button>
          <button
            type="submit"
            disabled={busy || availability === 'checking' || availability === 'taken' || availability === 'invalid'}
            className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-black shadow-sm cursor-pointer"
          >
            {busy ? 'جارٍ إنشاء الحساب...' : 'حفظ وتفعيل الحساب'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface GuestMigrationModalProps {
  conflict: MigrationConflictState | null;
  busy: boolean;
  onMergeLocalIntoCloud: () => Promise<void>;
  onUseCloudOnly: () => Promise<void>;
}

export const GuestMigrationModal: React.FC<GuestMigrationModalProps> = ({
  conflict,
  busy,
  onMergeLocalIntoCloud,
  onUseCloudOnly,
}) => {
  if (!conflict) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            تم العثور على بيانات مذاكرة محلية على هذا الجهاز
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">هل ترغب بدمج بياناتك المحلية مع حسابك؟</h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            لحماية حسابك عند استخدام أجهزة مشتركة، يمكنك دمج محفوظات هذا المتصفح في حسابك السحابي أو الاكتفاء ببياناتك السحابية فقط.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 font-bold">الأسئلة المحفوظة: </span>
            <span className="font-black text-slate-900 dark:text-white tabular-nums">{conflict.localSavedQuestionsCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 font-bold">الاختبارات المحفوظة: </span>
            <span className="font-black text-slate-900 dark:text-white tabular-nums">{conflict.localSavedExamsCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 font-bold">الأوسمة المفتوحة: </span>
            <span className="font-black text-amber-700 dark:text-amber-400 tabular-nums">{conflict.localUnlockedCount}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400 font-bold">سلسلة سؤال اليوم: </span>
            <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{conflict.localDailyStreak}</span>
          </div>
          {(conflict.localPerformanceAttemptsCount || 0) > 0 && (
            <div className="col-span-2 p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <span className="text-slate-600 dark:text-slate-300 font-bold">محاولات الاختبار المسجلة في «أدائي»: </span>
              <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {conflict.localPerformanceAttemptsCount}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void onMergeLocalIntoCloud()}
            className="flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs sm:text-sm cursor-pointer"
          >
            {busy ? 'جارٍ الدمج...' : 'دمج المحفوظات في حسابي'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onUseCloudOnly()}
            className="flex-1 py-3 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            استخدام الحساب السحابي فقط
          </button>
        </div>
      </div>
    </div>
  );
};
