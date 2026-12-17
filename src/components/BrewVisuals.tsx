import React from 'react';

export const DripperIllustration: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M10 12h28l-10 18h-8L10 12z" />
    <line x1="16" y1="30" x2="32" y2="30" />
    <line x1="19" y1="15" x2="22" y2="27" opacity="0.45" />
    <line x1="24" y1="15" x2="24" y2="27" opacity="0.45" />
    <line x1="29" y1="15" x2="26" y2="27" opacity="0.45" />
  </svg>
);

export const BeanWeightIllustration: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="8" y="26" width="32" height="10" rx="2" />
    <line x1="12" y1="22" x2="36" y2="22" />
    <path d="M18 16c0-2.5 2-4.5 6-4.5s6 2 6 4.5" opacity="0.6" />
    <line x1="18" y1="31" x2="30" y2="31" stroke="var(--accent)" strokeWidth="1.8" />
  </svg>
);

export const WaterTempIllustration: React.FC<{
  tempC: number;
  className?: string;
}> = ({ tempC, className = 'w-10 h-10' }) => {
  const pct = Math.min(1, Math.max(0.15, (tempC - 70) / 30));
  const barH = Math.round(pct * 13);
  const barY = 28 - barH;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 14a4 4 0 0 1 8 0v14.8a6 6 0 1 1-8 0V14Z" />
      <line
        x1="24"
        y1={barY}
        x2="24"
        y2="34"
        stroke="var(--accent)"
        strokeWidth="2.2"
      />
      <circle cx="24" cy="34" r="2.6" fill="var(--accent)" stroke="none" />
    </svg>
  );
};
