import React from 'react';
import { SpecialCellType, StyleThemeId } from '../types';
import { Flame, Snowflake, Gem, Hourglass, Lock, Shield } from 'lucide-react';
import { getThemeClasses, mapThemeBlockColor, shadeHex } from '../utils/themes';

interface GridCellProps {
  row?: number;
  col?: number;
  color: string | null;
  special?: SpecialCellType;
  hp?: number;
  isGhost?: boolean;
  isPending?: boolean;
  isHint?: boolean;
  isPlacement?: boolean;
  isValid?: boolean;
  willClear?: boolean;
  styleTheme?: StyleThemeId;
  onCellClick?: (r: number, c: number) => void;
  onCellMouseEnter?: (r: number, c: number) => void;
  onClick?: () => void;
  onMouseEnter?: () => void;
}

/**
 * 100% Crisp Rounded-Square 3D Tile Component.
 * Adapts material, bevel, specular sheen, and special-mechanic styling uniformly across
 * Toybox Pop (glossy 3D Lego brick), Tactile Matte (machined ceramic polymer),
 * and Cyber-Glass Prism (faceted refractive crystal).
 */
const GridCell: React.FC<GridCellProps> = ({
  row,
  col,
  color,
  special,
  hp,
  isGhost,
  isPending,
  isHint,
  isPlacement,
  isValid,
  willClear,
  styleTheme = 'toybox',
  onCellClick,
  onCellMouseEnter,
  onClick,
  onMouseEnter,
}) => {
  const themeCls = getThemeClasses(styleTheme);
  const mappedColor = mapThemeBlockColor(color, styleTheme);

  let opacity = 'opacity-100';
  let animation = '';
  let cellStyle: React.CSSProperties = {};
  let tailwindBgClass = themeCls.emptyCell;

  if (isPlacement) {
    animation = 'animate-place';
  }

  const buildBlockMaterial = (baseHex: string): React.CSSProperties => {
    if (styleTheme === 'matte') {
      return {
        background: `linear-gradient(160deg, ${shadeHex(baseHex, 0.08)} 0%, ${baseHex} 70%, ${shadeHex(baseHex, -0.09)} 100%)`,
        boxShadow:
          'inset 0 1.5px 0 rgba(255,255,255,0.28), inset 0 -2.5px 0 rgba(0,0,0,0.20), 0 1px 2px rgba(0,0,0,0.14)',
      };
    }
    if (styleTheme === 'prism') {
      return {
        background: `linear-gradient(135deg, ${shadeHex(baseHex, 0.22)}e8 0%, ${baseHex}d8 52%, ${shadeHex(baseHex, -0.18)}eb 100%)`,
        boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.42), inset 0 2px 6px rgba(255,255,255,0.28), 0 0 12px ${baseHex}55`,
      };
    }
    // Toybox Pop — Plump Glossy 3D Square Lego Brick
    return {
      background: `linear-gradient(165deg, ${shadeHex(baseHex, 0.16)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow:
        'inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -3.5px 0 rgba(0,0,0,0.28), 0 2px 5px rgba(0,0,0,0.24)',
    };
  };

  // Empty special modifier wells (Prism 2x / Hourglass +2)
  if (!mappedColor && !isGhost && !isPending && !isHint) {
    if (special === 'prism') {
      tailwindBgClass =
        'bg-violet-100/80 dark:bg-violet-950/60 border-violet-400/70 dark:border-violet-400/55 shadow-[inset_0_0_12px_rgba(168,85,247,0.3)] animate-prism-shimmer';
    } else if (special === 'hourglass') {
      tailwindBgClass =
        'bg-amber-100/80 dark:bg-amber-950/55 border-amber-400/80 dark:border-amber-400/60 shadow-[inset_0_0_12px_rgba(245,158,11,0.28)]';
    }
  }

  const isFilledBlock = Boolean(mappedColor) && !isGhost && !isPending && !isHint && special !== 'stone';
  const isPresetGold = isFilledBlock && color?.toLowerCase() === '#eab308' && !special;

  if (isPending && mappedColor) {
    cellStyle = buildBlockMaterial(mappedColor);
    tailwindBgClass = 'ring-2 ring-amber-400 dark:ring-amber-300 border-white/80 z-10';
    opacity = 'opacity-90';
  } else if (isGhost) {
    if (isValid && mappedColor) {
      cellStyle = {
        backgroundColor: mappedColor,
        boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.75)',
      };
      opacity = 'opacity-65';
      tailwindBgClass = 'border-transparent';
    } else {
      tailwindBgClass = 'bg-rose-500/80 border-rose-400 ring-1 ring-rose-300/80';
      opacity = 'opacity-95';
    }
  } else if (isHint && mappedColor) {
    cellStyle = {
      ...buildBlockMaterial(mappedColor),
      boxShadow: 'inset 0 0 12px rgba(254,240,138,0.55), 0 0 10px rgba(251,191,36,0.55)',
    };
    animation = 'animate-pulse';
    opacity = 'opacity-85';
    tailwindBgClass = 'ring-2 ring-amber-400 border-amber-200/80';
  } else if (special === 'stone') {
    const stoneBase = styleTheme === 'matte' ? '#57534e' : styleTheme === 'prism' ? '#334155' : '#475569';
    cellStyle = {
      background: `linear-gradient(155deg, ${shadeHex(stoneBase, 0.14)} 0%, ${stoneBase} 60%, ${shadeHex(stoneBase, -0.22)} 100%)`,
      boxShadow:
        'inset 0 2px 0 rgba(255,255,255,0.24), inset 0 -3px 0 rgba(0,0,0,0.45), inset 0 0 0 1.5px rgba(148,163,184,0.35)',
    };
    tailwindBgClass = 'border-slate-500/80 dark:border-slate-400/35';
  } else if (special === 'void' && mappedColor) {
    cellStyle = {
      background: 'linear-gradient(145deg, #6d28d9 0%, #3b0764 70%, #1e1b4b 100%)',
      boxShadow:
        'inset 0 1.5px 0 rgba(233,213,255,0.45), inset 0 -3px 0 rgba(0,0,0,0.5), 0 0 10px rgba(139,92,246,0.45)',
    };
    tailwindBgClass = 'border-violet-400/75';
  } else if (special === 'bomb' && mappedColor) {
    cellStyle = {
      background: 'linear-gradient(145deg, #fb7185 0%, #dc2626 55%, #7f1d1d 100%)',
      boxShadow:
        'inset 0 2px 0 rgba(254,240,138,0.45), inset 0 -3.5px 0 rgba(0,0,0,0.42), 0 0 12px rgba(239,68,68,0.5)',
    };
    tailwindBgClass = 'border-amber-300/70';
  } else if (mappedColor) {
    cellStyle = buildBlockMaterial(mappedColor);
    tailwindBgClass =
      styleTheme === 'prism'
        ? 'border-white/30'
        : styleTheme === 'matte'
        ? 'border-black/10 dark:border-white/10'
        : 'border-black/10 dark:border-white/15';
  }

  // Luminous 24K Gold Line-Clear Anticipation Ring
  const clearPreviewRing = willClear
    ? 'ring-2 ring-amber-400 dark:ring-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.75)] brightness-115 z-10'
    : '';

  const renderGlossLayer = () => {
    if (!isFilledBlock) return null;

    if (styleTheme === 'toybox') {
      return (
        <>
          {/* Glossy top-left toy brick highlight */}
          <div className="pointer-events-none absolute top-[10%] left-[12%] right-[36%] h-[20%] rounded-full bg-white/40" />
          {/* Periodic metallic glint for preset gold tiles */}
          {isPresetGold && (
            <div className="pointer-events-none absolute inset-y-0 -left-4 w-5 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-gold-glint" />
          )}
        </>
      );
    }

    if (styleTheme === 'prism') {
      return (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 44%, transparent 45%, rgba(255,255,255,0.12) 100%)',
          }}
        />
      );
    }

    return null;
  };

  const renderSpecialOverlay = () => {
    if (isGhost && !isValid) {
      return (
        <span className="text-[11px] font-black text-white leading-none select-none drop-shadow">
          ×
        </span>
      );
    }

    if (special === 'stone') {
      return (
        <div className="relative flex items-center justify-center w-full h-full">
          {/* Carved corner brackets */}
          <span className="absolute top-[3px] left-[3px] w-1.5 h-1.5 border-t border-l border-slate-300/60" />
          <span className="absolute bottom-[3px] right-[3px] w-1.5 h-1.5 border-b border-r border-slate-300/60" />
          <Shield size={13} className="text-slate-200/95 drop-shadow-sm" strokeWidth={2.3} />
        </div>
      );
    }

    if (special === 'frost') {
      const cracked = (hp ?? 2) <= 1;
      return (
        <div
          className={`relative flex items-center justify-center w-full h-full ${themeCls.cellRadius} ${
            cracked
              ? 'bg-sky-100/20 border border-dashed border-white/85 animate-frost-shiver'
              : 'bg-gradient-to-br from-white/45 via-sky-200/25 to-cyan-400/25 border-2 border-white/90 shadow-[inset_0_0_8px_rgba(255,255,255,0.55)]'
          }`}
        >
          {cracked && (
            <svg
              viewBox="0 0 32 32"
              fill="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              <path
                d="M4 7L13 14L10 25M28 5L19 15L26 27M13 14L19 15"
                stroke="#FFFFFF"
                strokeOpacity="0.88"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <Snowflake
            size={cracked ? 11 : 13}
            className="text-white drop-shadow-[0_1px_3px_rgba(14,165,233,0.9)]"
            strokeWidth={2.4}
          />
        </div>
      );
    }

    if (special === 'prism') {
      return (
        <div className="flex flex-col items-center justify-center leading-none animate-prism-shimmer">
          <Gem
            size={mappedColor ? 13 : 12}
            className={
              mappedColor
                ? 'text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.9)]'
                : 'text-violet-600 dark:text-violet-300 drop-shadow-[0_0_4px_rgba(168,85,247,0.7)]'
            }
          />
          {!mappedColor && (
            <span className="text-[7px] font-mono font-extrabold text-violet-700 dark:text-violet-200 -mt-0.5">
              2×
            </span>
          )}
        </div>
      );
    }

    if (special === 'void') {
      return (
        <div className="relative flex items-center justify-center w-full h-full">
          <span className="pointer-events-none absolute w-[76%] h-[76%] rounded-full border border-dashed border-violet-300/75 animate-void-orbit" />
          <Lock size={11} className="text-violet-100 drop-shadow-[0_0_5px_rgba(196,181,253,0.9)]" />
        </div>
      );
    }

    if (special === 'hourglass') {
      return (
        <div className="flex flex-col items-center justify-center leading-none animate-hourglass-glow">
          <Hourglass
            size={mappedColor ? 13 : 12}
            className={
              mappedColor
                ? 'text-amber-100 drop-shadow-[0_0_5px_rgba(251,191,36,0.95)]'
                : 'text-amber-600 dark:text-amber-300 drop-shadow-[0_0_4px_rgba(245,158,11,0.7)]'
            }
          />
          {!mappedColor && (
            <span className="text-[7px] font-mono font-extrabold text-amber-700 dark:text-amber-200 -mt-0.5">
              +2
            </span>
          )}
        </div>
      );
    }

    if (special === 'bomb') {
      return (
        <div className="relative flex items-center justify-center w-full h-full">
          <span className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-amber-300/65" />
          <Flame
            size={14}
            className="text-amber-200 fill-yellow-300 animate-bomb-pulse"
            strokeWidth={2.2}
          />
        </div>
      );
    }

    return null;
  };

  const hasOverlay = Boolean(special || (isGhost && !isValid));

  const handleMouseEnter =
    onCellMouseEnter && row !== undefined && col !== undefined
      ? () => onCellMouseEnter(row, col)
      : onMouseEnter;

  const handleClick =
    onCellClick && row !== undefined && col !== undefined
      ? () => onCellClick(row, col)
      : onClick;

  return (
    <div
      className={`
        relative w-full h-full min-w-0 min-h-0 overflow-hidden ${themeCls.cellRadius} border
        flex items-center justify-center
        transition-opacity duration-100
        ${tailwindBgClass}
        ${clearPreviewRing}
        ${opacity}
        ${animation}
      `}
      style={cellStyle}
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
    >
      {renderGlossLayer()}
      {hasOverlay && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {renderSpecialOverlay()}
        </div>
      )}
    </div>
  );
};

export default React.memo(GridCell);
