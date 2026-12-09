import React, { useId } from 'react';

interface GoldCoinIconProps {
  size?: number;
  className?: string;
}

/**
 * Pure 24K metallic gold coin SVG (strictly lustrous gold/amber — never red).
 */
const GoldCoinIcon: React.FC<GoldCoinIconProps> = ({ size = 18, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`coinRim-${uid}`} x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id={`coinFace-${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(12 10) rotate(50) scale(18)">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="38%" stopColor="#FBBF24" />
          <stop offset="82%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
      </defs>
      {/* Outer beveled gold rim */}
      <circle cx="16" cy="16" r="14.5" fill={`url(#coinRim-${uid})`} />
      {/* Inner recessed coin face */}
      <circle cx="16" cy="16" r="11.5" fill={`url(#coinFace-${uid})`} stroke="#FEF08A" strokeOpacity="0.65" strokeWidth="1" />
      {/* Top-left metallic specular arc */}
      <path d="M8.5 11.5C10.2 8.4 13.6 6.8 17.5 7.2" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.7" strokeLinecap="round" />
      {/* Embossed geometric diamond-block emblem */}
      <rect x="12.6" y="12.6" width="6.8" height="6.8" rx="1.6" transform="rotate(45 16 16)" fill="#FFFBEB" fillOpacity="0.92" stroke="#B45309" strokeWidth="1.1" />
      <circle cx="16" cy="16" r="1.4" fill="#D97706" />
    </svg>
  );
};

export default React.memo(GoldCoinIcon);
