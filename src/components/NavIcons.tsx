import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Editorial hairline 24x24 Coffee Bean icon (strokeWidth=1.5)
 */
export const CoffeeBeanIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <g transform="rotate(32 12 12)">
      <ellipse cx="12" cy="12" rx="6.4" ry="8.8" />
      <path d="M12 3.4 C9.6 7.8 14.4 16.2 12 20.6" />
    </g>
  </svg>
);

/**
 * Editorial hairline 24x24 Gooseneck Pour-Over Kettle icon (strokeWidth=1.5)
 */
export const GooseneckKettleIcon: React.FC<IconProps> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M10.8 6.2h2.4" />
    <path d="M12 6.2V9" />
    <path d="M9.6 9h6.8l1.2 9.1a1.4 1.4 0 0 1-1.4 1.6H9.8a1.4 1.4 0 0 1-1.4-1.6L9.6 9Z" />
    <path d="M8.8 16.5C6.2 16.5 5.4 14.4 5.1 11.4 4.9 9.4 4.1 8.4 2.6 8" />
    <path d="M16.6 10.8h2.2a2.2 2.2 0 0 1 2.2 2.2v1.4a2.2 2.2 0 0 1-2.2 2.2h-1.6" />
  </svg>
);

/**
 * Editorial hairline 24x24 Sliders icon (strokeWidth=1.5)
 */
export const SlidersMinimalIcon: React.FC<IconProps> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 7h16M4 12h16M4 17h16" />
    <circle cx="9" cy="7" r="2" fill="var(--surface)" />
    <circle cx="15" cy="12" r="2" fill="var(--surface)" />
    <circle cx="10" cy="17" r="2" fill="var(--surface)" />
  </svg>
);
