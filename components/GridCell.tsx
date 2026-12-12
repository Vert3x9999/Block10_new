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
  isClearing?: boolean;
  isValid?: boolean;
  willClear?: boolean;
  is25D?: boolean;
  styleTheme?: StyleThemeId;
  onCellClick?: (r: number, c: number) => void;
  onCellMouseEnter?: (r: number, c: number) => void;
  onClick?: () => void;
  onMouseEnter?: () => void;
}

const EMPTY_STYLE: React.CSSProperties = Object.freeze({});
const VOID_STYLE: React.CSSProperties = Object.freeze({
  background: 'linear-gradient(145deg, #6d28d9 0%, #3b0764 70%, #1e1b4b 100%)',
  boxShadow: 'inset 0 1.5px 0 rgba(233,213,255,0.45), inset 0 -2.5px 0 rgba(0,0,0,0.5)',
});
const BOMB_STYLE: React.CSSProperties = Object.freeze({
  background: 'linear-gradient(145deg, #fb7185 0%, #dc2626 55%, #7f1d1d 100%)',
  boxShadow: 'inset 0 1.5px 0 rgba(254,240,138,0.45), inset 0 -3px 0 rgba(0,0,0,0.42)',
});

const blockMaterialCache = new Map<string, React.CSSProperties>();
const ghostStyleCache = new Map<string, React.CSSProperties>();
const hintStyleCache = new Map<string, React.CSSProperties>();
const stoneStyleCache = new Map<StyleThemeId, React.CSSProperties>();

const getBlockMaterial = (
  styleTheme: StyleThemeId,
  baseHex: string,
  is25D = false
): React.CSSProperties => {
  const key = `${styleTheme}|${baseHex}|${is25D ? 1 : 0}`;
  const cached = blockMaterialCache.get(key);
  if (cached) return cached;

  const depthShadow = is25D
    ? ', inset 0 -4.5px 0 rgba(0,0,0,0.34), 0 2px 0 rgba(0,0,0,0.30)'
    : '';

  let style: React.CSSProperties;
  if (styleTheme === 'matte') {
    style = Object.freeze({
      background: `linear-gradient(160deg, ${shadeHex(baseHex, 0.08)} 0%, ${baseHex} 70%, ${shadeHex(baseHex, -0.09)} 100%)`,
      boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.28), inset 0 -2.5px 0 rgba(0,0,0,0.22)${depthShadow}`,
    });
  } else if (styleTheme === 'prism') {
    style = Object.freeze({
      background: `linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 44%, transparent 45%, rgba(255,255,255,0.12) 100%), linear-gradient(135deg, ${shadeHex(baseHex, 0.22)}e8 0%, ${baseHex}d8 52%, ${shadeHex(baseHex, -0.18)}eb 100%)`,
      boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.42), inset 0 2px 5px rgba(255,255,255,0.25)${depthShadow}`,
    });
  } else if (styleTheme === 'sakura') {
    // Kyoto Silk Lacquer + delicate gold-leaf upper rim
    style = Object.freeze({
      background: `radial-gradient(65% 26% at 38% 16%, rgba(254,243,199,0.45) 0%, transparent 72%), linear-gradient(165deg, ${shadeHex(baseHex, 0.14)} 0%, ${baseHex} 62%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow: `inset 0 1.5px 0 rgba(254,243,199,0.58), inset 0 -3px 0 rgba(80,20,40,0.26)${depthShadow}`,
    });
  } else if (styleTheme === 'cyber') {
    // Neon Wireframe Core + Diagonal Hologram Glint
    style = Object.freeze({
      background: `linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 46%), linear-gradient(160deg, ${shadeHex(baseHex, 0.18)} 0%, ${baseHex} 56%, ${shadeHex(baseHex, -0.26)} 100%)`,
      boxShadow: `inset 0 0 0 1.5px ${shadeHex(baseHex, 0.30)}, inset 0 -3px 0 rgba(0,0,0,0.45)${depthShadow}`,
    });
  } else if (styleTheme === 'imperial') {
    // Imperial Polished Jade / Cinnabar Lacquer + 24K Gold Bevel
    style = Object.freeze({
      background: `linear-gradient(160deg, ${shadeHex(baseHex, 0.12)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.22)} 100%)`,
      boxShadow: `inset 0 1.5px 0 rgba(253,224,71,0.58), inset 0 -3.5px 0 rgba(0,0,0,0.45)${depthShadow}`,
    });
  } else if (styleTheme === 'pixel') {
    // Classic 8-Bit Crisp Stepped Pixel Bevel (flat vibrant core)
    style = Object.freeze({
      background: baseHex,
      boxShadow: `inset 2px 2px 0 rgba(255,255,255,0.48), inset -2px -2px 0 rgba(0,0,0,0.36)${
        is25D ? ', 0 2px 0 rgba(0,0,0,0.35)' : ''
      }`,
    });
  } else {
    // Toybox Pop — Plump Glossy 3D Square Brick with specular highlight baked into CSS background (zero extra child DOM node!)
    style = Object.freeze({
      background: `radial-gradient(62% 24% at 38% 18%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 68%, transparent 72%), linear-gradient(165deg, ${shadeHex(baseHex, 0.16)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.48), inset 0 -3px 0 rgba(0,0,0,0.28)${depthShadow}`,
    });
  }

  blockMaterialCache.set(key, style);
  return style;
};

const getGhostStyle = (baseHex: string): React.CSSProperties => {
  const cached = ghostStyleCache.get(baseHex);
  if (cached) return cached;
  const style = Object.freeze({
    backgroundColor: baseHex,
    boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.75)',
  });
  ghostStyleCache.set(baseHex, style);
  return style;
};

const getHintStyle = (styleTheme: StyleThemeId, baseHex: string): React.CSSProperties => {
  const key = `${styleTheme}|${baseHex}`;
  const cached = hintStyleCache.get(key);
  if (cached) return cached;
  const style = Object.freeze({
    ...getBlockMaterial(styleTheme, baseHex),
    boxShadow: 'inset 0 0 10px rgba(254,240,138,0.55)',
  });
  hintStyleCache.set(key, style);
  return style;
};

const getStoneStyle = (styleTheme: StyleThemeId): React.CSSProperties => {
  const cached = stoneStyleCache.get(styleTheme);
  if (cached) return cached;
  const stoneBase =
    styleTheme === 'matte'
      ? '#57534e'
      : styleTheme === 'prism'
      ? '#334155'
      : styleTheme === 'sakura'
      ? '#4b4856'
      : styleTheme === 'cyber'
      ? '#273043'
      : styleTheme === 'imperial'
      ? '#33302c'
      : styleTheme === 'pixel'
      ? '#5a6378'
      : '#475569';
  const style = Object.freeze({
    background: `linear-gradient(155deg, ${shadeHex(stoneBase, 0.14)} 0%, ${stoneBase} 60%, ${shadeHex(stoneBase, -0.22)} 100%)`,
    boxShadow:
      'inset 0 2px 0 rgba(255,255,255,0.24), inset 0 -3px 0 rgba(0,0,0,0.45), inset 0 0 0 1.5px rgba(148,163,184,0.35)',
  });
  stoneStyleCache.set(styleTheme, style);
  return style;
};

/**
 * 100% Crisp Rounded-Square 3D Tile Component.
 * Ultra-light single-DOM-node default cells with cached frozen CSS materials & strict layout containment.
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
  isClearing,
  isValid,
  willClear,
  is25D = false,
  styleTheme = 'toybox',
  onCellClick,
  onCellMouseEnter,
  onClick,
  onMouseEnter,
}) => {
  const themeCls = getThemeClasses(styleTheme);
  const mappedColor = mapThemeBlockColor(color, styleTheme);

  let opacity = 'opacity-100';
  let animation = isClearing ? 'animate-clear z-10' : isPlacement ? 'animate-place' : '';
  let cellStyle: React.CSSProperties = EMPTY_STYLE;
  let tailwindBgClass = themeCls.emptyCell;

  // Empty special modifier wells (Prism 2x / Hourglass +2)
  if (!mappedColor && !isGhost && !isPending && !isHint) {
    if (special === 'prism') {
      tailwindBgClass =
        'bg-violet-100/80 dark:bg-violet-950/60 border-violet-400/70 dark:border-violet-400/55 animate-prism-shimmer';
    } else if (special === 'hourglass') {
      tailwindBgClass =
        'bg-amber-100/80 dark:bg-amber-950/55 border-amber-400/80 dark:border-amber-400/60';
    }
  }

  const isFilledBlock = Boolean(mappedColor) && !isGhost && !isPending && !isHint && special !== 'stone';
  const isPresetGold = isFilledBlock && styleTheme === 'toybox' && color?.toLowerCase() === '#eab308' && !special;
  const raised25DClass = is25D && (isFilledBlock || special === 'stone') && !isClearing ? 'cell-25d-raised' : '';

  if (isPending && mappedColor) {
    cellStyle = getBlockMaterial(styleTheme, mappedColor, is25D);
    tailwindBgClass = 'ring-2 ring-amber-400 dark:ring-amber-300 border-white/80 z-10';
    opacity = 'opacity-90';
  } else if (isGhost) {
    if (isValid && mappedColor) {
      cellStyle = getGhostStyle(mappedColor);
      opacity = 'opacity-65';
      tailwindBgClass = 'border-transparent';
    } else {
      tailwindBgClass = 'bg-rose-500/80 border-rose-400 ring-1 ring-rose-300/80';
      opacity = 'opacity-95';
    }
  } else if (isHint && mappedColor) {
    cellStyle = getHintStyle(styleTheme, mappedColor);
    if (!isClearing) animation = 'animate-pulse';
    opacity = 'opacity-85';
    tailwindBgClass = 'ring-2 ring-amber-400 border-amber-200/80';
  } else if (special === 'stone') {
    cellStyle = getStoneStyle(styleTheme);
    tailwindBgClass = 'border-slate-500/80 dark:border-slate-400/35';
  } else if (special === 'void' && mappedColor) {
    cellStyle = VOID_STYLE;
    tailwindBgClass = 'border-violet-400/75';
  } else if (special === 'bomb' && mappedColor) {
    cellStyle = BOMB_STYLE;
    tailwindBgClass = 'border-amber-300/70';
  } else if (mappedColor) {
    cellStyle = getBlockMaterial(styleTheme, mappedColor, is25D);
    tailwindBgClass =
      styleTheme === 'prism' || styleTheme === 'cyber'
        ? 'border-white/30'
        : styleTheme === 'imperial'
        ? 'border-amber-300/40'
        : styleTheme === 'pixel'
        ? 'border-black/25'
        : styleTheme === 'matte'
        ? 'border-black/10 dark:border-white/10'
        : 'border-black/10 dark:border-white/15';
  }

  // Luminous 24K Gold Line-Clear Anticipation Ring (compositor-friendly crisp ring, zero filter brightness)
  const clearPreviewRing = willClear
    ? 'ring-2 ring-amber-400 dark:ring-amber-300 z-10'
    : '';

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
        grid-cell-opt relative w-full h-full min-w-0 min-h-0 overflow-hidden ${themeCls.cellRadius} border
        flex items-center justify-center
        ${tailwindBgClass}
        ${clearPreviewRing}
        ${raised25DClass}
        ${opacity}
        ${animation}
      `}
      style={cellStyle}
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
    >
      {isPresetGold && (
        <div className="pointer-events-none absolute inset-y-0 -left-4 w-5 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-gold-glint" />
      )}
      {hasOverlay && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {renderSpecialOverlay()}
        </div>
      )}
    </div>
  );
};

export default React.memo(GridCell);
