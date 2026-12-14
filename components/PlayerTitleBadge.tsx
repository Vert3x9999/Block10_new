import React from 'react';
import { getPlayerTitleMeta } from '../utils/titles';

interface PlayerTitleBadgeProps {
  titleId: string | null | undefined;
  lang: 'zh' | 'en';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const ALLSTARS_GEMS = [
  '#38BDF8', // Cinnamoroll
  '#F472B6', // My Melody
  '#A855F7', // Kuromi
  '#FACC15', // Pompompurin
  '#22C55E', // Pochacco
  '#06B6D4', // Hangyodon
  '#EF4444', // Hello Kitty
  '#334155', // Badtz-Maru
] as const;

const PlayerTitleBadge: React.FC<PlayerTitleBadgeProps> = ({
  titleId,
  lang,
  size = 'sm',
  className = '',
}) => {
  const meta = getPlayerTitleMeta(titleId);
  if (!meta) return null;

  const label = lang === 'zh' ? meta.labelZh : meta.labelEn;

  const innerSizeCls =
    size === 'xs'
      ? 'px-1.5 py-[2px] text-[10px] gap-0.5'
      : size === 'md'
      ? 'px-3 py-1 text-xs gap-1.5'
      : 'px-2 py-0.5 text-[11px] gap-1';

  // 1. All-Stars Prismatic Framed Title (8 Sanrio Characters Grand Collector)
  if (meta.frameStyle === 'allstars-prismatic') {
    return (
      <span
        className={`title-prismatic-frame inline-flex items-center p-[1.5px] rounded-full shadow-[0_2px_10px_rgba(236,72,153,0.3)] shrink-0 ${className}`}
        title={label}
      >
        <span
          className={`relative overflow-hidden inline-flex items-center font-black rounded-full whitespace-nowrap leading-none ${innerSizeCls} ${meta.bgClass} ${meta.textClass}`}
        >
          <span aria-hidden="true" className="title-prismatic-sheen pointer-events-none" />
          <span aria-hidden="true" className="text-[1em] drop-shadow-sm">
            {meta.icon}
          </span>
          <span className="truncate max-w-[148px] relative z-10">{label}</span>
          {size !== 'xs' && (
            <span aria-hidden="true" className="hidden sm:inline-flex items-center gap-[2px] ml-0.5 relative z-10">
              {ALLSTARS_GEMS.map((hex, i) => (
                <span
                  key={i}
                  className="w-1 h-1 rounded-full border border-white/60"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          )}
        </span>
      </span>
    );
  }

  // 2. Royal Gold Laurel Frame (Top-10 Founding Pioneer)
  if (meta.frameStyle === 'pioneer-gold') {
    return (
      <span
        className={`inline-flex items-center p-[1.5px] rounded-full shadow-[0_2px_10px_rgba(245,158,11,0.35)] shrink-0 ${className}`}
        style={{
          background: 'linear-gradient(125deg, #FDE047 0%, #F59E0B 40%, #FFFBEB 65%, #D97706 100%)',
        }}
        title={label}
      >
        <span
          className={`relative overflow-hidden inline-flex items-center font-black rounded-full whitespace-nowrap leading-none border border-amber-300/60 ${innerSizeCls} ${meta.bgClass} ${meta.textClass}`}
        >
          <span aria-hidden="true" className="title-gold-sheen pointer-events-none" />
          <span aria-hidden="true" className="text-[0.95em] relative z-10">
            {meta.icon}
          </span>
          <span className="truncate max-w-[140px] relative z-10">{label}</span>
          {size !== 'xs' && (
            <span aria-hidden="true" className="text-[0.78em] text-amber-500 relative z-10">
              ✦
            </span>
          )}
        </span>
      </span>
    );
  }

  // 3. Ornate Character Frame (All 8 Sanrio Titles)
  if (meta.frameStyle === 'sanrio-ornate') {
    const sec = meta.secondaryHex ?? meta.accentHex;
    return (
      <span
        className={`inline-flex items-center p-[1.5px] rounded-full shadow-sm shrink-0 ${className}`}
        style={{
          background: `linear-gradient(120deg, ${meta.accentHex}, ${sec}, ${meta.accentHex})`,
          boxShadow: `0 2px 8px ${meta.accentHex}33`,
        }}
        title={label}
      >
        <span
          className={`inline-flex items-center font-black rounded-full whitespace-nowrap leading-none border border-white/60 dark:border-white/15 ${innerSizeCls} ${meta.bgClass} ${meta.textClass}`}
        >
          <span aria-hidden="true" className="text-[0.82em] opacity-85">
            ✦
          </span>
          <span aria-hidden="true" className="text-[0.95em]">
            {meta.icon}
          </span>
          <span className="truncate max-w-[138px]">{label}</span>
          {size !== 'xs' && (
            <span aria-hidden="true" className="text-[0.82em] opacity-85">
              ✦
            </span>
          )}
        </span>
      </span>
    );
  }

  // 4. Standard Milestone Pill
  return (
    <span
      className={`inline-flex items-center font-black rounded-full border whitespace-nowrap leading-none shadow-sm ${innerSizeCls} ${meta.bgClass} ${meta.textClass} ${meta.borderClass} ${className}`}
      title={label}
    >
      <span aria-hidden="true" className="text-[0.95em]">
        {meta.icon}
      </span>
      <span className="truncate max-w-[140px]">{label}</span>
    </span>
  );
};

export default React.memo(PlayerTitleBadge);
