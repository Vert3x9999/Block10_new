import React from 'react';
import { SpecialCellType, StyleThemeId } from '../types';
import { Flame, Snowflake, Gem, Hourglass, Lock, Shield } from 'lucide-react';
import {
  getThemeClasses,
  isCollectorThemeId,
  isSanrioThemeId,
  mapThemeBlockColor,
  normalizeStyleTheme,
  shadeHex,
} from '../utils/themes';
import {
  getAllStarsCharacterForColor,
  getNebulaTileImageUrl,
  getSanrioHeadTileLayers,
  getSanrioTileImageUrl,
  isSanrioHeadVariant,
} from '../utils/sanrioBlockIcons';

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
  uiMode?: 'light' | 'dark';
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
  rawHex: string,
  is25D = false,
  isHappyHead = false,
  blinkDelaySec = 0,
  lookDelaySec = 0,
  uiMode: 'light' | 'dark' = 'dark'
): React.CSSProperties => {
  const norm = normalizeStyleTheme(styleTheme);
  const isAllStars = isCollectorThemeId(norm);
  const isSanrioHead =
    (isSanrioThemeId(norm) && isSanrioHeadVariant(rawHex)) || isAllStars;
  const delayBucket = isSanrioHead && !isHappyHead ? blinkDelaySec : 0;
  const lookBucket = isSanrioHead && !isHappyHead ? lookDelaySec : 0;
  const modeBucket = norm === 'nebula' ? uiMode : '';
  const key = `${norm}|${baseHex}|${rawHex}|${is25D ? 1 : 0}|${isHappyHead ? 1 : 0}|${delayBucket}|${lookBucket}|${modeBucket}`;
  const cached = blockMaterialCache.get(key);
  if (cached) return cached;

  const depthShadow = is25D
    ? ', inset 0 -4.5px 0 rgba(0,0,0,0.28), 0 2px 0 rgba(0,0,0,0.24)'
    : '';

  let style: React.CSSProperties;

  if (isAllStars) {
    const charId = getAllStarsCharacterForColor(rawHex);
    const layers = getSanrioHeadTileLayers(charId);
    if (isHappyHead) {
      style = Object.freeze({
        backgroundColor: 'transparent',
        backgroundImage: `url("${layers.happy}")`,
        backgroundSize: '98% 98%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      });
    } else {
      style = Object.freeze({
        backgroundColor: 'transparent',
        backgroundImage: `url("${layers.eyes}"), url("${layers.base}")`,
        '--tile-blink-url': `url("${layers.blink}")`,
        '--tile-blink-delay': `-${delayBucket.toFixed(2)}s`,
        '--tile-look-delay': `-${lookBucket.toFixed(2)}s`,
      } as React.CSSProperties);
    }
  } else if (isSanrioThemeId(norm)) {
    if (isSanrioHead) {
      const layers = getSanrioHeadTileLayers(norm);
      if (isHappyHead) {
        // Joyful smiling eyes (`◠ ◠`) + blush right before/during line clear!
        style = Object.freeze({
          backgroundColor: 'transparent',
          backgroundImage: `url("${layers.happy}")`,
          backgroundSize: '98% 98%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        });
      } else {
        // Autonomous cute staggered idle eye glancing + organic blinking (`::after`)!
        style = Object.freeze({
          backgroundColor: 'transparent',
          backgroundImage: `url("${layers.eyes}"), url("${layers.base}")`,
          '--tile-blink-url': `url("${layers.blink}")`,
          '--tile-blink-delay': `-${delayBucket.toFixed(2)}s`,
          '--tile-look-delay': `-${lookBucket.toFixed(2)}s`,
        } as React.CSSProperties);
      }
    } else {
      const tileUrl = getSanrioTileImageUrl(norm, rawHex);
      style = Object.freeze({
        backgroundColor: 'transparent',
        backgroundImage: `url("${tileUrl}")`,
        backgroundSize: '98% 98%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      });
    }
  } else if (norm === 'nebula') {
    // Unified Cosmic Faceted Stars + Light-Mode Sun / Dark-Mode Moon Easter Egg!
    const tileUrl = getNebulaTileImageUrl(rawHex, uiMode);
    style = Object.freeze({
      backgroundColor: 'transparent',
      backgroundImage: `url("${tileUrl}")`,
      backgroundSize: '98% 98%',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    });
  } else if (norm === 'nordic') {
    // Scandinavian Carved Frosted Architectural Slate: sharp crisp edges + recessed gallery inner frame + matte mist veil!
    style = Object.freeze({
      backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 48%, rgba(15,23,42,0.08) 100%), linear-gradient(180deg, ${shadeHex(baseHex, 0.16)} 0%, ${baseHex} 56%, ${shadeHex(baseHex, -0.14)} 100%)`,
      boxShadow: `inset 0 0 0 3px ${shadeHex(baseHex, 0.24)}, inset 0 0 0 4px rgba(15,23,42,0.14), inset 0 -2px 0 rgba(15,23,42,0.22)${depthShadow}`,
    });
  } else if (norm === 'matcha') {
    // Kyoto Hand-Glazed Raku Wagashi Pebble: soft rounded ceramic dome + warm ivory kiln-glaze rim + porcelain sheen dot!
    style = Object.freeze({
      backgroundImage: `radial-gradient(24% 18% at 32% 24%, rgba(255,253,242,0.82) 0%, transparent 72%), radial-gradient(78% 74% at 50% 54%, ${shadeHex(baseHex, 0.24)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.22)} 100%)`,
      boxShadow: `inset 0 0 0 2.2px rgba(255,252,235,0.48), inset 0 -3px 5px rgba(20,40,24,0.28), 0 1.5px 3px rgba(20,40,24,0.18)${depthShadow}`,
    });
  } else if (norm === 'sunset') {
    // Amalfi Iridescent Sun-Glass Gem: golden-hour diagonal prism band + luminous amber caustic bounce!
    style = Object.freeze({
      backgroundImage: `linear-gradient(125deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.16) 28%, transparent 30%, transparent 62%, rgba(254,240,138,0.42) 78%, rgba(255,255,255,0.28) 100%), linear-gradient(155deg, ${shadeHex(baseHex, 0.28)} 0%, ${baseHex} 50%, ${shadeHex(baseHex, -0.18)} 100%)`,
      boxShadow: `inset 0 1.5px 0 rgba(255,251,235,0.88), inset 0 -3px 6px rgba(251,191,36,0.34), inset 0 0 0 1px rgba(255,237,213,0.45)${depthShadow}`,
    });
  } else {
    // Toybox Atelier — iconic molded glossy LEGO-stud brick with sculpted circular stud & crisp enamel lip
    style = Object.freeze({
      backgroundImage: `radial-gradient(36% 36% at 50% 48%, ${shadeHex(baseHex, 0.26)} 0%, ${shadeHex(baseHex, 0.14)} 52%, rgba(0,0,0,0.24) 68%, rgba(255,255,255,0.42) 73%, transparent 78%), radial-gradient(62% 20% at 38% 14%, rgba(255,255,255,0.58) 0%, transparent 72%), linear-gradient(165deg, ${shadeHex(baseHex, 0.18)} 0%, ${baseHex} 58%, ${shadeHex(baseHex, -0.16)} 100%)`,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.56), inset 0 -3.5px 0 rgba(0,0,0,0.30)${depthShadow}`,
    });
  }

  blockMaterialCache.set(key, style);
  return style;
};

/**
 * Clean translucent landing slot projection (projects exact die-cut charm for Sanrio themes!).
 */
const getGhostStyle = (
  styleTheme: StyleThemeId,
  baseHex: string,
  rawHex: string,
  uiMode: 'light' | 'dark' = 'dark'
): React.CSSProperties => {
  const norm = normalizeStyleTheme(styleTheme);
  const key = `${norm}|${baseHex}|${rawHex}|${norm === 'nebula' ? uiMode : ''}`;
  const cached = ghostStyleCache.get(key);
  if (cached) return cached;

  const dieCutUrl = isCollectorThemeId(norm)
    ? getSanrioHeadTileLayers(getAllStarsCharacterForColor(rawHex)).head
    : isSanrioThemeId(norm)
    ? getSanrioTileImageUrl(norm, rawHex)
    : norm === 'nebula'
    ? getNebulaTileImageUrl(rawHex, uiMode)
    : null;

  const style = dieCutUrl
    ? Object.freeze({
        backgroundColor: `${baseHex}1c`,
        borderColor: `${baseHex}bb`,
        backgroundImage: `url("${dieCutUrl}")`,
        backgroundSize: '92% 92%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      })
    : Object.freeze({
        backgroundColor: `${baseHex}30`,
        borderColor: baseHex,
        boxShadow: `inset 0 0 0 1.5px ${baseHex}cc`,
      });
  ghostStyleCache.set(key, style);
  return style;
};

const getHintStyle = (
  styleTheme: StyleThemeId,
  baseHex: string,
  rawHex: string,
  uiMode: 'light' | 'dark' = 'dark'
): React.CSSProperties => {
  const norm = normalizeStyleTheme(styleTheme);
  const key = `${norm}|${baseHex}|${rawHex}|${norm === 'nebula' ? uiMode : ''}`;
  const cached = hintStyleCache.get(key);
  if (cached) return cached;

  const dieCutUrl = isCollectorThemeId(norm)
    ? getSanrioHeadTileLayers(getAllStarsCharacterForColor(rawHex)).head
    : isSanrioThemeId(norm)
    ? getSanrioTileImageUrl(norm, rawHex)
    : norm === 'nebula'
    ? getNebulaTileImageUrl(rawHex, uiMode)
    : null;

  const style = dieCutUrl
    ? Object.freeze({
        backgroundColor: 'rgba(254, 240, 138, 0.22)',
        backgroundImage: `url("${dieCutUrl}")`,
        backgroundSize: '96% 96%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      })
    : Object.freeze({
        ...getBlockMaterial(norm, baseHex, rawHex),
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
      : norm === 'sanrio_allstars'
      ? '#9d89a8'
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
 * 100% Crisp Single-DOM-Node Tile Component.
 * Sanrio character-head tiles feature real-time pointer eye tracking (`--tile-lx`, `--tile-ly`),
 * organic staggered CSS blinking (`::after`), and happy smiling eyes (`◠ ◠`) on imminent line clears
 * — all strictly inside 1 DOM node per cell!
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
  uiMode,
  onCellClick,
  onCellMouseEnter,
  onClick,
  onMouseEnter,
}) => {
  const activeBlockTheme = normalizeStyleTheme(styleTheme);
  const activeBoardTheme = normalizeStyleTheme(boardTheme ?? styleTheme);
  const blockThemeCls = getThemeClasses(activeBlockTheme, uiMode);
  const boardThemeCls = getThemeClasses(activeBoardTheme, uiMode);
  const effectiveUiMode: 'light' | 'dark' = uiMode ?? (boardThemeCls.isDark ? 'dark' : 'light');
  const mappedColor = mapThemeBlockColor(color, activeBlockTheme);
  const rawColor = color || mappedColor || '#3b82f6';
  const isAllStarsBlock = isCollectorThemeId(activeBlockTheme);
  const isSanrioBlock = isSanrioThemeId(activeBlockTheme);
  const isDieCutIconBlock = isSanrioBlock || isAllStarsBlock || activeBlockTheme === 'nebula';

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
  const isNormalSanrioHead =
    isFilledBlock &&
    special !== 'void' &&
    special !== 'bomb' &&
    (isAllStarsBlock || (isSanrioBlock && isSanrioHeadVariant(rawColor)));
  const isHappyHead = isNormalSanrioHead && Boolean(willClear || isClearing);
  const blinkDelaySec = (((row ?? 0) * 7 + (col ?? 0) * 11) % 13) * 0.37;
  const lookDelaySec = (((row ?? 0) * 5 + (col ?? 0) * 3) % 9) * 0.78;
  const lookRhythmIdx = ((row ?? 0) * 3 + (col ?? 0)) % 3;
  const lookRhythmClass =
    lookRhythmIdx === 0 ? 'sanrio-look-a' : lookRhythmIdx === 1 ? 'sanrio-look-b' : 'sanrio-look-c';

  const isPresetGold =
    isFilledBlock && activeBlockTheme === 'toybox' && color?.toLowerCase() === '#eab308' && !special;
  const raised25DClass =
    is25D && !isDieCutIconBlock && (isFilledBlock || special === 'stone') && !isClearing
      ? 'cell-25d-raised'
      : '';

  if (isGhost) {
    if (isValid && mappedColor) {
      cellStyle = getGhostStyle(activeBlockTheme, mappedColor, rawColor, effectiveUiMode);
      opacity = isDieCutIconBlock ? 'opacity-65' : 'opacity-100';
      tailwindBgClass = isDieCutIconBlock ? 'border-2 border-dashed z-10' : 'border z-10';
    } else {
      tailwindBgClass = 'bg-rose-500/20 border-2 border-dashed border-rose-500';
      opacity = 'opacity-100';
    }
  } else if (isHint && mappedColor) {
    cellStyle = getHintStyle(activeBlockTheme, mappedColor, rawColor, effectiveUiMode);
    if (!isClearing) animation = 'animate-pulse';
    opacity = 'opacity-90';
    tailwindBgClass = isDieCutIconBlock
      ? 'border-2 border-dashed border-amber-400/90'
      : 'ring-2 ring-amber-400 border-amber-200/80';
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
    cellStyle = getBlockMaterial(
      activeBlockTheme,
      mappedColor,
      rawColor,
      is25D,
      isHappyHead,
      blinkDelaySec,
      lookDelaySec,
      effectiveUiMode
    );
    tailwindBgClass = isDieCutIconBlock
      ? 'border-transparent'
      : 'border-black/15 dark:border-white/15';
  }

  const sanrioHeadAnimClass = isNormalSanrioHead
    ? isHappyHead
      ? 'sanrio-head-cell-happy'
      : isPlacement || isClearing
      ? 'sanrio-head-cell'
      : `sanrio-head-cell ${lookRhythmClass}`
    : '';

  const frostGlow =
    special === 'frost'
      ? 'ring-2 ring-cyan-300/90 shadow-[inset_0_0_8px_rgba(125,211,252,0.55)]'
      : '';

  const anticipatedGlow =
    willClear && !isGhost && !isHint
      ? isDieCutIconBlock
        ? 'brightness-110 scale-[1.06] z-10 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
        : 'ring-2 ring-amber-300 brightness-110 z-10 shadow-[0_0_14px_rgba(251,191,36,0.55)]'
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
  const overflowCls = isDieCutIconBlock && isFilledBlock && !special ? 'overflow-visible' : 'overflow-hidden';

  return (
    <div
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      style={cellStyle}
      className={`
        grid-cell-opt w-full h-full ${radiusClass} border select-none cursor-pointer relative ${overflowCls}
        flex items-center justify-center transition-opacity duration-75
        ${tailwindBgClass}
        ${sanrioHeadAnimClass}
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
