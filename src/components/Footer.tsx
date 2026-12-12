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
      <div className="text-base font-black text-slate-900 dark:text-slate-100 pt-1">
        ﴿رَبِّ اجْعَلْ هَٰذَا بَلَدًا آمِنًا﴾
      </div>
    </footer>
  );
};

