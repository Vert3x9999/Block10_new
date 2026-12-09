import React from 'react';
import { SpecialCellType } from '../types';
import { Flame, Snowflake, Gem, Hourglass, Lock, Shield } from 'lucide-react';

interface GridCellProps {
  color: string | null;
  special?: SpecialCellType;
  hp?: number;
  isGhost?: boolean;
  isPending?: boolean;
  isHint?: boolean;
  isPlacement?: boolean;
  isValid?: boolean;
  willClear?: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
}

const GridCell: React.FC<GridCellProps> = ({
  color,
  special,
  hp,
  isGhost,
  isPending,
  isHint,
  isPlacement,
  isValid,
  willClear,
  onClick,
  onMouseEnter,
}) => {
  let opacity = 'opacity-100';
  let animation = '';
  let styleBackgroundColor: string | undefined = undefined;
  let tailwindBgClass =
    'bg-slate-100/90 dark:bg-slate-900/90 border-slate-200/90 dark:border-slate-800/90';

  if (isPlacement) {
    animation = 'animate-place';
  }

  // Empty special modifiers (Prism / Hourglass) when unfilled
  if (!color && !isGhost && !isPending && !isHint) {
    if (special === 'prism') {
      tailwindBgClass =
        'bg-purple-50 dark:bg-purple-950/50 border-purple-300 dark:border-purple-600/60';
    } else if (special === 'hourglass') {
      tailwindBgClass =
        'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-600/60';
    }
  }

  if (isPending) {
    styleBackgroundColor = color || undefined;
    tailwindBgClass =
      'ring-2 ring-amber-400 dark:ring-amber-300 border-white/80 shadow-md z-10';
    opacity = 'opacity-90';
  } else if (isGhost) {
    if (isValid) {
      styleBackgroundColor = color || undefined;
      opacity = 'opacity-65';
      tailwindBgClass =
        'ring-2 ring-white/90 dark:ring-white/80 border-transparent shadow-sm';
    } else {
      styleBackgroundColor = undefined;
      tailwindBgClass =
        'bg-rose-500/80 border-rose-600 ring-1 ring-rose-300';
      opacity = 'opacity-95';
    }
  } else if (isHint) {
    styleBackgroundColor = color || undefined;
    animation = 'animate-pulse';
    opacity = 'opacity-75';
    tailwindBgClass = 'ring-2 ring-amber-400 border-transparent';
  } else if (special === 'stone') {
    styleBackgroundColor = '#475569';
    tailwindBgClass =
      'border-slate-500/80 dark:border-slate-600 shadow-inner ring-1 ring-inset ring-white/15';
  } else if (color) {
    styleBackgroundColor = color;
    tailwindBgClass =
      'border-black/10 dark:border-white/15 shadow-sm ring-1 ring-inset ring-white/25 dark:ring-white/15';
  }

  // Line-clear anticipation glow!
  const clearPreviewRing = willClear
    ? 'ring-2 ring-amber-400 dark:ring-amber-300 brightness-110 z-10'
    : '';

  const renderSpecialOverlay = () => {
    if (isGhost && !isValid) {
      return (
        <span className="text-[10px] font-black text-white leading-none select-none">
          ×
        </span>
      );
    }

    if (special === 'stone') {
      return <Shield size={12} className="text-slate-200/90 drop-shadow-sm" />;
    }
    if (special === 'frost') {
      const cracked = (hp ?? 2) <= 1;
      return (
        <div
          className={`flex items-center justify-center w-full h-full rounded-[4px] ${
            cracked
              ? 'bg-sky-200/20 border border-dashed border-white/70'
              : 'bg-sky-100/35 border-2 border-white/80'
          }`}
        >
          <Snowflake size={12} className="text-white drop-shadow" />
        </div>
      );
    }
    if (special === 'prism') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <Gem
            size={12}
            className={
              color
                ? 'text-white drop-shadow'
                : 'text-purple-600 dark:text-purple-300'
            }
          />
          {!color && (
            <span className="text-[7px] font-bold text-purple-700 dark:text-purple-300 -mt-0.5">
              2×
            </span>
          )}
        </div>
      );
    }
    if (special === 'void') {
      return (
        <div className="flex items-center justify-center">
          <Lock size={11} className="text-violet-100 drop-shadow" />
        </div>
      );
    }
    if (special === 'hourglass') {
      return (
        <div className="flex items-center justify-center">
          <Hourglass
            size={12}
            className={
              color
                ? 'text-white drop-shadow'
                : 'text-amber-600 dark:text-amber-300'
            }
          />
        </div>
      );
    }
    if (special === 'bomb') {
      return (
        <div className="flex items-center justify-center">
          <Flame size={13} className="text-yellow-200 fill-yellow-300 drop-shadow" />
        </div>
      );
    }
    return null;
  };

  return (
    <div
      className={`
        relative w-full h-full min-w-0 min-h-0 overflow-hidden rounded-[5px] border
        flex items-center justify-center
        transition-all duration-150
        ${tailwindBgClass}
        ${clearPreviewRing}
        ${opacity}
        ${animation}
      `}
      style={{
        backgroundColor: styleBackgroundColor,
      }}
      onMouseEnter={onMouseEnter}
      onClick={onClick}
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {renderSpecialOverlay()}
      </div>
    </div>
  );
};

export default React.memo(GridCell);