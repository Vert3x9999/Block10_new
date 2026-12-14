import React from 'react';
import { StyleThemeId } from '../types';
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

const MINI_BOARD_LAYOUT: (string | null)[][] = [
  ['#ef4444', '#ef4444', null, '#3b82f6'],
  [null, '#eab308', '#eab308', '#3b82f6'],
  ['#22c55e', null, '#eab308', null],
  ['#22c55e', '#22c55e', '#8b5cf6', '#ec4899'],
];

interface MiniBoardTilePreviewProps {
  boardTheme: StyleThemeId;
  blockTheme: StyleThemeId;
  uiMode?: 'light' | 'dark';
}

/**
 * Shared 4x4 miniature board preview supporting Classic materials, Nebula celestial stars,
 * single-character Sanrio blocks, and the All-8 Starlight Collector tiles.
 */
const MiniBoardTilePreview: React.FC<MiniBoardTilePreviewProps> = ({
  boardTheme,
  blockTheme,
  uiMode,
}) => {
  const bCls = getThemeClasses(normalizeStyleTheme(boardTheme), uiMode);
  const normBlock = normalizeStyleTheme(blockTheme);
  const isAllStars = isCollectorThemeId(normBlock);
  const sanrioBlock = isSanrioThemeId(normBlock) ? normBlock : null;
  const effMode: 'light' | 'dark' = uiMode ?? (bCls.isDark ? 'dark' : 'light');

  return (
    <div className={`p-2 rounded-2xl border-2 ${bCls.boardFrame}`}>
      <div className="grid grid-cols-4 gap-1 w-[84px] h-[84px]">
        {MINI_BOARD_LAYOUT.flatMap((row, r) =>
          row.map((raw, c) => {
            if (!raw) {
              return (
                <div
                  key={`${r}-${c}`}
                  className={`w-full h-full ${bCls.cellRadius} ${bCls.emptyCell}`}
                />
              );
            }

            if (isAllStars) {
              const charId = getAllStarsCharacterForColor(raw);
              const layers = getSanrioHeadTileLayers(charId);
              const delaySec = ((r * 5 + c * 9) % 11) * 0.41;
              return (
                <div
                  key={`${r}-${c}`}
                  className="relative w-full h-full sanrio-head-cell"
                  style={
                    {
                      backgroundImage: `url("${layers.eyes}"), url("${layers.base}")`,
                      '--tile-blink-url': `url("${layers.blink}")`,
                      '--tile-blink-delay': `-${delaySec.toFixed(2)}s`,
                    } as React.CSSProperties
                  }
                />
              );
            }

            if (sanrioBlock) {
              if (isSanrioHeadVariant(raw)) {
                const layers = getSanrioHeadTileLayers(sanrioBlock);
                const delaySec = ((r * 5 + c * 9) % 11) * 0.41;
                return (
                  <div
                    key={`${r}-${c}`}
                    className="relative w-full h-full sanrio-head-cell"
                    style={
                      {
                        backgroundImage: `url("${layers.eyes}"), url("${layers.base}")`,
                        '--tile-blink-url': `url("${layers.blink}")`,
                        '--tile-blink-delay': `-${delaySec.toFixed(2)}s`,
                      } as React.CSSProperties
                    }
                  />
                );
              }
              return (
                <div
                  key={`${r}-${c}`}
                  className="w-full h-full"
                  style={{
                    backgroundImage: `url("${getSanrioTileImageUrl(sanrioBlock, raw)}")`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              );
            }

            if (normBlock === 'nebula') {
              return (
                <div
                  key={`${r}-${c}`}
                  className="w-full h-full"
                  style={{
                    backgroundImage: `url("${getNebulaTileImageUrl(raw, effMode)}")`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              );
            }

            const col = mapThemeBlockColor(raw, normBlock) || raw;
            return (
              <div
                key={`${r}-${c}`}
                className={`w-full h-full ${bCls.cellRadius} border border-white/45`}
                style={{
                  backgroundImage: `linear-gradient(155deg, ${shadeHex(col, 0.16)} 0%, ${col} 62%, ${shadeHex(col, -0.16)} 100%)`,
                  backgroundSize: '100% 100%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  boxShadow:
                    'inset 0 1.5px 0 rgba(255,255,255,0.5), inset 0 -2px 0 rgba(0,0,0,0.2)',
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

export default React.memo(MiniBoardTilePreview);
