import React from 'react';

interface EnglishBadgeIconProps {
  className?: string;
}

export const EnglishBadgeIcon: React.FC<EnglishBadgeIconProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      aria-hidden="true"
      role="img"
    >
      <defs>
        <clipPath id="eng-flag-clip">
          <rect x="1" y="5" width="34" height="26" rx="6" />
        </clipPath>
      </defs>
      <g clipPath="url(#eng-flag-clip)">
        <rect x="1" y="5" width="34" height="26" fill="#012169" />
        <path d="M1 5 L35 31 M35 5 L1 31" stroke="#FFFFFF" strokeWidth="5.5" />
        <path d="M1 5 L35 31 M35 5 L1 31" stroke="#C8102E" strokeWidth="2.4" />
        <path d="M18 5 V31 M1 18 H35" stroke="#FFFFFF" strokeWidth="8.5" />
        <path d="M18 5 V31 M1 18 H35" stroke="#C8102E" strokeWidth="4.8" />
      </g>
      <rect
        x="1"
        y="5"
        width="34"
        height="26"
        rx="6"
        fill="none"
        stroke="rgba(15, 23, 42, 0.12)"
        strokeWidth="1"
      />
    </svg>
  );
};
