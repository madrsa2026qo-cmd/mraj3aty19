import React from 'react';
import { SchoolRecord } from '../types';

interface FooterProps {
  selectedSchool?: SchoolRecord | null;
}

export const Footer: React.FC<FooterProps> = ({ selectedSchool }) => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-12 py-7 px-4 text-center space-y-2.5">
      <div className="text-sm font-black text-emerald-800 dark:text-emerald-400">
        مراجعاتي | <span dir="ltr">Mraj3aty</span>
      </div>
      <div className="text-xs text-slate-600 dark:text-slate-400 font-semibold max-w-2xl mx-auto">
        منصتك الذكية للمراجعة والاختبارات، طوّر مستواك، اختبر معرفتك، واجمع الإنجازات والأوسمة في رحلتك نحو التفوق.
      </div>
      <div className="text-sm font-black text-slate-800 dark:text-slate-200 pt-1">
        إعداد الطلاب: نبراس قاسم-YE - عبدالغفار نضال-PS - إبراهيم محسن-YE
      </div>
      <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-400">
        {selectedSchool
          ? `${selectedSchool.name} - ${selectedSchool.identitySubtitle}`
          : 'منصة تعليمية للمرحلة الثانوية · المملكة العربية السعودية'}
      </div>
      <div className="flex items-center justify-center pt-1">
        <a
          href="https://www.tiktok.com/@mraj3aty1"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="تيك توك مراجعاتي"
          title="تيك توك مراجعاتي"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-900 border border-slate-200 dark:border-slate-700 transition"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z" />
          </svg>
        </a>
      </div>
      <div className="text-base font-black text-slate-900 dark:text-slate-100 pt-1">
        ﴿رَبِّ اجْعَلْ هَٰذَا بَلَدًا آمِنًا﴾
      </div>
    </footer>
  );
};

