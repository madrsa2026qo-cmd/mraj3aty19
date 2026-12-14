import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Bot,
  FolderOpen,
  Home,
  LogIn,
  Menu,
  MessageSquareHeart,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import { CurriculumRecord, ScreenId, UserRole } from '../types';

interface HeaderProps {
  currentScreen: ScreenId;
  menuOpen: boolean;
  setMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  achievementsUnlockedCount: number;
  achievementsTotalCount: number;
  savedQuestionsCount: number;
  savedExamsCount: number;
  glossaryCount: number;
  selectedCurriculum?: CurriculumRecord | null;
  isAuthenticated?: boolean;
  accountDisplayLabel?: string | null;
  userRole?: UserRole;
  onOpenAccountModal?: () => void;
  onOpenCommunity?: () => void;
  onOpenStaffPortal?: () => void;
  onGoToSubjectsHub: () => void;
  onGoHome?: () => void;
  onGoBack: () => void;
  showBackButton?: boolean;
  showHomeButton?: boolean;
  showWorkspaceControls?: boolean;
  onOpenAchievements: () => void;
  onOpenSavedQuestions: () => void;
  onOpenSavedExams: () => void;
  onOpenGlossary: () => void;
  onOpenAssistant: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentScreen,
  menuOpen,
  setMenuOpen,
  achievementsUnlockedCount,
  achievementsTotalCount,
  savedQuestionsCount,
  savedExamsCount,
  glossaryCount,
  selectedCurriculum,
  isAuthenticated = false,
  accountDisplayLabel = null,
  userRole = 'student',
  onOpenAccountModal,
  onOpenCommunity,
  onOpenStaffPortal,
  onGoToSubjectsHub,
  onGoHome,
  onGoBack,
  showBackButton,
  showHomeButton = false,
  showWorkspaceControls = true,
  onOpenAchievements,
  onOpenSavedQuestions,
  onOpenSavedExams,
  onOpenGlossary,
  onOpenAssistant,
  onOpenSettings,
}) => {
  const canGoBack = showBackButton ?? currentScreen !== 'subjects-screen';
  const menuRef = useRef<HTMLDivElement>(null);
  const stageBadgeLabel = selectedCurriculum?.shortLabel || 'أولى ثانوي 1-1';

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, [menuOpen, setMenuOpen]);

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
        <div onClick={onGoHome || onGoToSubjectsHub} className="cursor-pointer flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/icon.page_e5fa0268.png"
            alt="شعار مراجعاتي"
            className="w-12 h-12 object-contain drop-shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="font-black text-base sm:text-lg text-slate-900 dark:text-slate-50 truncate flex items-center gap-2">
              <span>مراجعاتي</span>
              <span className="text-slate-300 dark:text-slate-600 font-bold">|</span>
              <span className="text-emerald-700 dark:text-emerald-400 tracking-wide" dir="ltr">
                Mraj3aty
              </span>
              {showWorkspaceControls && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs font-black whitespace-nowrap">
                  {stageBadgeLabel}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">
              {showWorkspaceControls ? (
                <>
                  <span className="sm:hidden text-emerald-700 dark:text-emerald-400 font-extrabold">
                    {stageBadgeLabel} ·{' '}
                  </span>
                  <span>إعداد الطلاب: نبراس قاسم-YE - عبدالغفار نضال-PS - إبراهيم محسن-YE</span>
                </>
              ) : (
                'إعداد الطلاب: نبراس قاسم-YE - عبدالغفار نضال-PS - إبراهيم محسن-YE'
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative" ref={menuRef}>
          {canGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              className="group px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 text-slate-700 dark:text-slate-100 font-bold text-xs sm:text-sm transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-emerald-700 dark:text-emerald-400 transition-transform group-hover:translate-x-0.5 shrink-0" />
              <span>رجوع</span>
            </button>
          )}
          {showHomeButton && onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className={`${
                canGoBack ? 'hidden md:inline-flex' : 'inline-flex'
              } items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/80 dark:bg-teal-950/50 hover:bg-teal-100/80 dark:hover:bg-teal-900/60 text-teal-900 dark:text-teal-200 font-bold text-xs sm:text-sm transition-all shadow-2xs whitespace-nowrap cursor-pointer`}
            >
              <Home className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
              <span>الصفحة الرئيسية</span>
            </button>
          )}
          {!showWorkspaceControls && onOpenCommunity && currentScreen !== 'community-screen' && (
            <button
              type="button"
              onClick={onOpenCommunity}
              aria-label="الإعلانات والدعم"
              className="hidden sm:inline-flex px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-emerald-300 text-slate-700 dark:text-slate-100 font-bold text-xs sm:text-sm transition-all shadow-2xs items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <MessageSquareHeart className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>الدعم والإعلانات</span>
            </button>
          )}
          {!showWorkspaceControls &&
            onOpenAccountModal &&
            (currentScreen !== 'portal-welcome-screen' || isAuthenticated) && (
              <button
                type="button"
                onClick={onOpenAccountModal}
                aria-label="الحساب السحابي"
                className={`px-3 sm:px-3.5 py-2 rounded-xl border font-bold text-xs sm:text-sm transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isAuthenticated
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:border-emerald-300 text-slate-700 dark:text-slate-100'
                }`}
              >
                {isAuthenticated ? (
                  <User className="w-4 h-4 shrink-0" />
                ) : (
                  <LogIn className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                )}
                <span className="max-w-[105px] truncate">
                  {isAuthenticated ? accountDisplayLabel || 'حسابي' : 'دخول'}
                </span>
              </button>
            )}
          {!showWorkspaceControls && currentScreen !== 'settings-screen' && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="الإعدادات العامة"
              className="px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 text-slate-700 dark:text-slate-100 font-bold text-xs sm:text-sm transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">الإعدادات</span>
            </button>
          )}
          {showWorkspaceControls && (
            <>
              <button
                type="button"
                onClick={onGoToSubjectsHub}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>المواد</span>
              </button>
              {onOpenAccountModal && (
                <button
                  type="button"
                  onClick={onOpenAccountModal}
                  aria-label="الحساب السحابي"
                  className={`hidden sm:inline-flex px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm transition items-center gap-1.5 cursor-pointer ${
                    isAuthenticated
                      ? 'border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {isAuthenticated ? <User className="w-4 h-4 shrink-0" /> : <LogIn className="w-4 h-4 text-emerald-600 shrink-0" />}
                  <span className="max-w-[100px] truncate">{isAuthenticated ? accountDisplayLabel || 'حسابي' : 'دخول'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
                className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-sm transition flex items-center justify-center cursor-pointer"
                title="القائمة"
                aria-label="القائمة"
                aria-expanded={menuOpen}
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute left-0 top-12 w-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50">
                  <button
                    type="button"
                    onClick={onOpenAchievements}
                    className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-amber-50 dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>إنجازاتي</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-black tabular-nums">
                      {achievementsUnlockedCount}/{achievementsTotalCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSavedQuestions}
                    className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                  >
                    <span className="flex items-center gap-2">
                      <Bookmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>الأسئلة المحفوظة</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-black tabular-nums">
                      {savedQuestionsCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSavedExams}
                    className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                  >
                    <span className="flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <span>الاختبارات المحفوظة</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 text-xs font-black tabular-nums">
                      {savedExamsCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenGlossary}
                    className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <span>قاموس المصطلحات</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-black tabular-nums">
                      {glossaryCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAssistant();
                    }}
                    className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                  >
                    <span className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <span>المساعد الذكي</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 text-[11px] font-black">
                      AI
                    </span>
                  </button>
                  {onOpenCommunity && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenCommunity();
                      }}
                      className={`w-full px-4 py-2.5 text-right text-sm font-bold flex items-center justify-between border-t border-slate-100 dark:border-slate-800 ${
                        currentScreen === 'community-screen'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <MessageSquareHeart className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>التذاكر والاقتراحات</span>
                      </span>
                      <span className="text-xs font-extrabold text-slate-400">دعم</span>
                    </button>
                  )}
                  {onOpenStaffPortal && userRole !== 'student' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenStaffPortal();
                      }}
                      className={`w-full px-4 py-2.5 text-right text-sm font-bold flex items-center justify-between border-t border-slate-100 dark:border-slate-800 ${
                        currentScreen === 'staff-screen'
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                          : 'text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>بوابة الإشراف والإدارة</span>
                      </span>
                      <span className="text-[11px] font-extrabold text-indigo-500">{userRole}</span>
                    </button>
                  )}
                  {onOpenAccountModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAccountModal();
                      }}
                      className="w-full px-4 py-2.5 text-right text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                    >
                      <span className="flex items-center gap-2">
                        {isAuthenticated ? <User className="w-4 h-4 text-emerald-600 shrink-0" /> : <LogIn className="w-4 h-4 text-emerald-600 shrink-0" />}
                        <span>{isAuthenticated ? 'حسابي السحابي' : 'تسجيل الدخول'}</span>
                      </span>
                      <span className="text-xs font-extrabold text-slate-400">
                        {isAuthenticated ? accountDisplayLabel || 'متصل' : 'Google'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings();
                    }}
                    className={`w-full px-4 py-2.5 text-right text-sm font-bold flex items-center justify-between border-t border-slate-100 dark:border-slate-800 ${
                      currentScreen === 'settings-screen'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
                      <span>الإعدادات</span>
                    </span>
                    <span className="text-xs font-extrabold text-slate-400 dark:text-slate-500">تخصيص</span>
                  </button>
                  {showHomeButton && onGoHome && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onGoHome();
                      }}
                      className="w-full px-4 py-2.5 text-right text-sm font-bold text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between border-t border-slate-100 dark:border-slate-800"
                    >
                      <span className="flex items-center gap-2">
                        <Home className="w-4 h-4 shrink-0" />
                        <span>الصفحة الرئيسية</span>
                      </span>
                      <span className="text-xs font-extrabold text-teal-600/80 dark:text-teal-400/80">المراحل</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
};

