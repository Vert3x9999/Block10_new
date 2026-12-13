import React from 'react';
import { SpecialCellType, StyleThemeId } from '../types';
import { Flame, Snowflake, Gem, Hourglass, Lock, Shield } from 'lucide-react';
import { getThemeClasses, isSanrioThemeId, mapThemeBlockColor, normalizeStyleTheme, shadeHex } from '../utils/themes';
import { getSanrioTileOverlayUrl } from '../utils/sanrioBlockIcons';

interface GridCellProps {
  row?: number;
  col?: number;
  color: string | null;
  special?: SpecialCellType;
  hp?: number;
  isGhost?: boolean;
  isHint?: boolean;
  isPlacement?: boolean;
  isClearing?: boolean;
  isValid?: boolean;
  willClear?: boolean;
  is25D?: boolean;
  styleTheme?: StyleThemeId;
  boardTheme?: StyleThemeId;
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
  const norm = normalizeStyleTheme(styleTheme);
  const key = `${norm}|${baseHex}|${is25D ? 1 : 0}`;
  const cached = blockMaterialCache.get(key);
  if (cached) return cached;

  const depthShadow = is25D
    ? ', inset 0 -4.5px 0 rgba(0,0,0,0.28), 0 2px 0 rgba(0,0,0,0.24)'
    : '';

  let style: React.CSSProperties;

  if (norm === 'nebula' || norm === 'kuromi') {
    // Luminous faceted jewel crystal with cosmic shimmer (+ inlaid Kuromi head/skull motif!)
    const glint = norm === 'kuromi' ? 'rgba(244,114,182,0.22)' : 'rgba(253,224,71,0.16)';
    const motifLayer = norm === 'kuromi' ? `${getSanrioTileOverlayUrl('kuromi', baseHex)}, ` : '';
    const motifSizing =
      norm === 'kuromi'
        ? {
            backgroundSize: '78% 78%, 100% 100%, 100% 100%',
            backgroundPosition: 'center, center, center',
            backgroundRepeat: 'no-repeat',
          }
        : {};
    style = Object.freeze({
      backgroundImage: `${motifLayer}linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 44%, transparent 45%, ${glint} 100%), linear-gradient(145deg, ${shadeHex(baseHex, 0.22)} 0%, ${baseHex} 52%, ${shadeHex(baseHex, -0.22)} 100%)`,
      ...motifSizing,
      boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.45), inset 0 2px 4px rgba(255,255,255,0.26)${depthShadow}`,
    });
  } else if (norm === 'badtzmaru') {
    // Sleek dark obsidian bevel with neon top catchlight + inlaid Badtz-Maru head/XO star motif
    style = Object.freeze({
      backgroundImage: `${getSanrioTileOverlayUrl('badtzmaru', baseHex)}, linear-gradient(145deg, ${shadeHex(baseHex, 0.20)} 0%, ${baseHex} 56%, ${shadeHex(baseHex, -0.28)} 100%)`,
      backgroundSize: '78% 78%, 100% 100%',
      backgroundPosition: 'center, center',
      backgroundRepeat: 'no-repeat',
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.52), inset 0 0 0 1.2px rgba(250,204,21,0.38), inset 0 -3px 0 rgba(0,0,0,0.45)${depthShadow}`,
    });
  } else if (isSanrioThemeId(norm)) {
    // Sculpted ceramic / marshmallow porcelain glaze inlaid with official character head / signature item
    const rimShade =
      norm === 'pompompurin'
        ? 'rgba(120,53,15,0.20)'
        : norm === 'mymelody' || norm === 'hellokitty'
        ? 'rgba(190,24,93,0.16)'
        : norm === 'hangyodon'
        ? 'rgba(15,118,110,0.18)'
        : norm === 'pochacco'
        ? 'rgba(15,23,42,0.24)'
        : 'rgba(30,64,120,0.16)';
    const softDepth = is25D ? `, inset 0 -4px 0 ${rimShade}, 0 2px 0 rgba(15,23,42,0.12)` : '';
    style = Object.freeze({
      backgroundImage: `${getSanrioTileOverlayUrl(norm, baseHex)}, radial-gradient(66% 24% at 38% 17%, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.22) 66%, transparent 72%), linear-gradient(165deg, ${shadeHex(baseHex, 0.16)} 0%, ${baseHex} 60%, ${shadeHex(baseHex, -0.10)} 100%)`,
      backgroundSize: '78% 78%, 100% 100%, 100% 100%',
      backgroundPosition: 'center, center, center',
      backgroundRepeat: 'no-repeat',
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.82), inset 0 -2.5px 0 ${rimShade}${softDepth}`,
    });
  } else if (norm === 'nordic') {
    // Matte architectural pigment stone with subtle top rim highlight
    style = Object.freeze({
      background: `linear-gradient(170deg, ${shadeHex(baseHex, 0.12)} 0%, ${baseHex} 64%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.42), inset 0 -2.5px 0 rgba(15,23,42,0.2)${depthShadow}`,
    });
  } else if (norm === 'matcha') {
    // Warm ceramic wagashi glaze with delicate speckled highlight
    style = Object.freeze({
      background: `radial-gradient(58% 22% at 36% 18%, rgba(255,255,255,0.48) 0%, transparent 70%), linear-gradient(165deg, ${shadeHex(baseHex, 0.14)} 0%, ${baseHex} 60%, ${shadeHex(baseHex, -0.16)} 100%)`,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.52), inset 0 -2.5px 0 rgba(20,40,24,0.24)${depthShadow}`,
    });
  } else if (norm === 'sunset') {
    // Translucent sea-glass amber candy brick
    style = Object.freeze({
      background: `linear-gradient(135deg, rgba(255,255,255,0.42) 0%, transparent 48%), linear-gradient(160deg, ${shadeHex(baseHex, 0.18)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.16)} 100%)`,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.65), inset 0 -3px 0 rgba(124,45,18,0.24)${depthShadow}`,
    });
  } else {
    // Toybox Studio — molded glossy ABS interlocking brick with stud ring
    style = Object.freeze({
      background: `radial-gradient(40% 40% at 50% 48%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 55%, rgba(0,0,0,0.12) 70%, transparent 74%), radial-gradient(62% 22% at 38% 15%, rgba(255,255,255,0.46) 0%, transparent 72%), linear-gradient(165deg, ${shadeHex(baseHex, 0.16)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.48), inset 0 -3px 0 rgba(0,0,0,0.28)${depthShadow}`,
    });
  }

  blockMaterialCache.set(key, style);
  return style;
};

/**
 * Clean translucent landing slot projection (eliminates double-image drag ghost smudge!).
 */
const getGhostStyle = (styleTheme: StyleThemeId, baseHex: string): React.CSSProperties => {
  const norm = normalizeStyleTheme(styleTheme);
  const key = `${norm}|${baseHex}`;
  const cached = ghostStyleCache.get(key);
  if (cached) return cached;
  const style = Object.freeze({
    backgroundColor: `${baseHex}30`,
    borderColor: baseHex,
    boxShadow: `inset 0 0 0 1.5px ${baseHex}cc`,
  });
  ghostStyleCache.set(key, style);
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
  const norm = normalizeStyleTheme(styleTheme);
  const cached = stoneStyleCache.get(norm);
  if (cached) return cached;
  const stoneBase =
    norm === 'nebula'
      ? '#313a58'
      : norm === 'kuromi'
      ? '#3b2e52'
      : norm === 'badtzmaru'
      ? '#272a36'
      : norm === 'cinnamoroll'
      ? '#7c96b3'
      : norm === 'mymelody' || norm === 'hellokitty'
      ? '#9f8594'
      : norm === 'pompompurin'
      ? '#785a3c'
      : norm === 'matcha'
      ? '#556b52'
      : '#475569';
  const style = Object.freeze({
    background: `linear-gradient(155deg, ${shadeHex(stoneBase, 0.14)} 0%, ${stoneBase} 60%, ${shadeHex(stoneBase, -0.22)} 100%)`,
    boxShadow:
      'inset 0 2px 0 rgba(255,255,255,0.24), inset 0 -3px 0 rgba(0,0,0,0.42), inset 0 0 0 1.5px rgba(148,163,184,0.35)',
  });
  stoneStyleCache.set(norm, style);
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
  isHint,
  isPlacement,
  isClearing,
  isValid,
  willClear,
  is25D = false,
  styleTheme = 'toybox',
  boardTheme,
  onCellClick,
  onCellMouseEnter,
  onClick,
  onMouseEnter,
}) => {
  const activeBlockTheme = normalizeStyleTheme(styleTheme);
  const activeBoardTheme = normalizeStyleTheme(boardTheme ?? styleTheme);
  const blockThemeCls = getThemeClasses(activeBlockTheme);
  const boardThemeCls = getThemeClasses(activeBoardTheme);
  const mappedColor = mapThemeBlockColor(color, activeBlockTheme);

  let opacity = 'opacity-100';
  let animation = isClearing ? 'animate-clear z-10' : isPlacement ? 'animate-place' : '';
  let cellStyle: React.CSSProperties = EMPTY_STYLE;
  let tailwindBgClass = boardThemeCls.emptyCell;

  // Empty special modifier wells (Prism 2x / Hourglass +2)
  if (!mappedColor && !isGhost && !isHint) {
    if (special === 'prism') {
      tailwindBgClass =
        'bg-violet-100/80 dark:bg-violet-950/60 border-violet-400/70 dark:border-violet-400/55 animate-prism-shimmer';
    } else if (special === 'hourglass') {
      tailwindBgClass =
        'bg-amber-100/80 dark:bg-amber-950/55 border-amber-400/80 dark:border-amber-400/60';
    }
  }

  const isFilledBlock = Boolean(mappedColor) && !isGhost && !isHint && special !== 'stone';
  const isPresetGold =
    isFilledBlock && activeBlockTheme === 'toybox' && color?.toLowerCase() === '#eab308' && !special;
  const raised25DClass =
    is25D && (isFilledBlock || special === 'stone') && !isClearing ? 'cell-25d-raised' : '';

  if (isGhost) {
    if (isValid && mappedColor) {
      cellStyle = getGhostStyle(activeBlockTheme, mappedColor);
      opacity = 'opacity-100';
      tailwindBgClass = 'border z-10';
    } else {
      tailwindBgClass = 'bg-rose-500/20 border-2 border-dashed border-rose-500';
      opacity = 'opacity-100';
    }
  } else if (isHint && mappedColor) {
    cellStyle = getHintStyle(activeBlockTheme, mappedColor);
    if (!isClearing) animation = 'animate-pulse';
    opacity = 'opacity-85';
    tailwindBgClass = 'ring-2 ring-amber-400 border-amber-200/80';
  } else if (special === 'stone') {
    cellStyle = getStoneStyle(activeBoardTheme);
    tailwindBgClass = 'border-slate-500/80 dark:border-slate-400/35';
  } else if (special === 'void' && mappedColor) {
    cellStyle = VOID_STYLE;
    tailwindBgClass = 'border-violet-400/75';
  } else if (special === 'bomb' && mappedColor) {
    cellStyle = BOMB_STYLE;
    tailwindBgClass = 'border-amber-300/70';
  } else if (mappedColor) {
    cellStyle = getBlockMaterial(activeBlockTheme, mappedColor, is25D);
    tailwindBgClass =
      activeBlockTheme === 'nebula' || activeBlockTheme === 'kuromi'
        ? 'border-white/30'
        : activeBlockTheme === 'badtzmaru'
        ? 'border-yellow-300/40'
        : activeBlockTheme === 'cinnamoroll' ||
          activeBlockTheme === 'mymelody' ||
          activeBlockTheme === 'hellokitty' ||
          activeBlockTheme === 'hangyodon' ||
          activeBlockTheme === 'pompompurin'
        ? 'border-white/65'
        : 'border-black/15 dark:border-white/15';
  }

  const frostGlow =
    special === 'frost'
      ? 'ring-2 ring-cyan-300/90 shadow-[inset_0_0_8px_rgba(125,211,252,0.55)]'
      : '';

  const anticipatedGlow =
    willClear && !isGhost && !isHint
      ? 'ring-2 ring-amber-300 brightness-110 z-10 shadow-[0_0_14px_rgba(251,191,36,0.55)]'
      : '';

  const presetGoldHighlight = isPresetGold ? 'ring-1 ring-yellow-200/70' : '';

  const showSpecialIcon = Boolean(
    special && (!isGhost || special === 'prism' || special === 'hourglass')
  );

  const handleClick = () => {
    if (onCellClick && row !== undefined && col !== undefined) {
      onCellClick(row, col);
    } else if (onClick) {
      onClick();
    }
  };

  const handleMouseEnter = () => {
    if (onCellMouseEnter && row !== undefined && col !== undefined) {
      onCellMouseEnter(row, col);
    } else if (onMouseEnter) {
      onMouseEnter();
    }
  };

  const radiusClass = isFilledBlock ? blockThemeCls.cellRadius : boardThemeCls.cellRadius;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      style={cellStyle}
      className={`
        grid-cell-opt w-full h-full ${radiusClass} border select-none cursor-pointer relative overflow-hidden
        flex items-center justify-center transition-opacity duration-75
        ${tailwindBgClass}
        ${frostGlow}
        ${anticipatedGlow}
        ${presetGoldHighlight}
        ${raised25DClass}
        ${opacity}
        ${animation}
      `}
    >
      {/* Special Block Mechanic Overlays (only rendered for actual special cells) */}
      {showSpecialIcon && special === 'stone' && (
        <div className="relative z-10 flex items-center justify-center opacity-80">
          <Lock size={11} className="text-slate-200 drop-shadow" />
        </div>
      )}

      {showSpecialIcon && special === 'frost' && (
        <div className="relative z-10 flex items-center justify-center">
          <Snowflake size={12} className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
          {hp === 2 && (
            <Shield size={8} className="absolute -bottom-1 -right-1 text-cyan-200 fill-cyan-400/60" />
          )}
        </div>
      )}

      {showSpecialIcon && special === 'prism' && !mappedColor && (
        <div className="relative z-10 flex flex-col items-center justify-center leading-none">
          <Gem size={11} className="text-violet-500 dark:text-violet-300" />
          <span className="text-[7px] font-black text-violet-600 dark:text-violet-200 tracking-tighter">
            2X
          </span>
        </div>
      )}

      {showSpecialIcon && special === 'void' && (
        <div className="relative z-10 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full border-2 border-purple-200 bg-purple-950/90 shadow-[0_0_8px_rgba(192,132,252,0.9)] animate-pulse" />
        </div>
      )}

      {showSpecialIcon && special === 'hourglass' && !mappedColor && (
        <div className="relative z-10 flex flex-col items-center justify-center leading-none">
          <Hourglass size={11} className="text-amber-600 dark:text-amber-300" />
          <span className="text-[7px] font-black text-amber-700 dark:text-amber-200 tracking-tighter">
            +2
          </span>
        </div>
      )}

      {showSpecialIcon && special === 'bomb' && (
        <div className="relative z-10 flex flex-col items-center justify-center leading-none">
          <Flame size={12} className="text-amber-200 fill-amber-300 drop-shadow animate-pulse" />
          {hp !== undefined && (
            <span className="text-[8px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] leading-none">
              {hp}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default React.memo(GridCell);
