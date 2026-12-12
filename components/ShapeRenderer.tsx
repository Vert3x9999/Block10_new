import React, { useId } from 'react';
import { ShapeDefinition, StyleThemeId } from '../types';
import { mapThemeBlockColor, shadeHex } from '../utils/themes';

interface ShapeRendererProps {
  matrix: ShapeDefinition;
  color: string;
  cellSize?: number;
  className?: string;
  styleTheme?: StyleThemeId;
}

/**
 * Renders 100% crisp rounded-square polyominoes with the EXACT same 3-Theme material
 * system (Toybox 3D glossy brick / Matte beveled polymer / Prism refractive crystal)
 * as GridCell so tray pieces, floating dragged pieces, and board tiles are 100% unified.
 */
const ShapeRenderer: React.FC<ShapeRendererProps> = ({
  matrix,
  color,
  cellSize = 20,
  className = '',
  styleTheme = 'toybox',
}) => {
  const uid = useId().replace(/:/g, '');
  const rows = matrix.length;
  const cols = matrix[0].length;
  const width = cols * cellSize;
  const height = rows * cellSize;

  const themedColor = mapThemeBlockColor(color, styleTheme) || color;
  const topColor = shadeHex(
    themedColor,
    styleTheme === 'prism' || styleTheme === 'cyber'
      ? 0.24
      : styleTheme === 'matte'
      ? 0.08
      : styleTheme === 'pixel'
      ? 0
      : 0.16
  );
  const bottomColor = shadeHex(
    themedColor,
    styleTheme === 'matte'
      ? -0.1
      : styleTheme === 'pixel'
      ? 0
      : styleTheme === 'cyber' || styleTheme === 'imperial'
      ? -0.24
      : -0.16
  );
  const rx =
    styleTheme === 'pixel'
      ? 1.5
      : styleTheme === 'matte'
      ? 3.2
      : styleTheme === 'cyber'
      ? 2.8
      : 4.2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${cols * 20} ${rows * 20}`}
      className={className}
      style={{ overflow: 'visible', pointerEvents: 'none' }}
    >
      <defs>
        <linearGradient id={`blk-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={topColor} />
          <stop offset="65%" stopColor={themedColor} />
          <stop offset="100%" stopColor={bottomColor} />
        </linearGradient>
      </defs>
      {matrix.map((row, r) =>
        row.map((cell, c) => {
          if (cell !== 1) return null;
          const x = c * 20 + 1;
          const y = r * 20 + 1;

          return (
            <g key={`${r}-${c}`}>
              {/* Base square block */}
              <rect
                x={x}
                y={y}
                width="18"
                height="18"
                rx={rx}
                fill={`url(#blk-${uid})`}
                fillOpacity={styleTheme === 'prism' ? 0.9 : 1}
                stroke={
                  styleTheme === 'prism' || styleTheme === 'cyber'
                    ? 'rgba(255,255,255,0.48)'
                    : styleTheme === 'imperial'
                    ? 'rgba(253,224,71,0.55)'
                    : styleTheme === 'pixel'
                    ? 'rgba(0,0,0,0.35)'
                    : 'rgba(0,0,0,0.16)'
                }
                strokeWidth="0.9"
              />
              {/* Bottom 3D lip shadow */}
              <rect
                x={x + 1}
                y={y + 14.5}
                width="16"
                height="2.8"
                rx={styleTheme === 'pixel' ? '0.5' : '1.4'}
                fill={styleTheme === 'pixel' ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.24)'}
              />
              {/* Theme-matched top edge / facet */}
              {(styleTheme === 'toybox' || styleTheme === 'sakura') && (
                <rect
                  x={x + 2.5}
                  y={y + 2}
                  width="9.5"
                  height="3.2"
                  rx="1.6"
                  fill={styleTheme === 'sakura' ? 'rgba(254,243,199,0.5)' : 'rgba(255,255,255,0.45)'}
                />
              )}
              {(styleTheme === 'matte' || styleTheme === 'imperial') && (
                <line
                  x1={x + 2.5}
                  y1={y + 1.8}
                  x2={x + 15.5}
                  y2={y + 1.8}
                  stroke={styleTheme === 'imperial' ? 'rgba(253,224,71,0.65)' : 'rgba(255,255,255,0.3)'}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              )}
              {(styleTheme === 'prism' || styleTheme === 'cyber') && (
                <polygon
                  points={`${x + 1.5},${y + 1.5} ${x + 16.5},${y + 1.5} ${x + 1.5},${y + 12}`}
                  fill="rgba(255,255,255,0.26)"
                />
              )}
              {styleTheme === 'pixel' && (
                <>
                  <rect x={x + 1.2} y={y + 1.2} width="15.6" height="2" fill="rgba(255,255,255,0.45)" />
                  <rect x={x + 1.2} y={y + 1.2} width="2" height="15.6" fill="rgba(255,255,255,0.35)" />
                </>
              )}
            </g>
          );
        })
      )}
    </svg>
  );
};

export default React.memo(ShapeRenderer);
