import React, { useId } from 'react';
import { ShapeDefinition, StyleThemeId } from '../types';
import { isSanrioThemeId, mapThemeBlockColor, normalizeStyleTheme, shadeHex } from '../utils/themes';
import { getSanrioTileImageUrl } from '../utils/sanrioBlockIcons';

interface ShapeRendererProps {
  matrix: ShapeDefinition;
  color: string;
  cellSize?: number;
  className?: string;
  styleTheme?: StyleThemeId;
}

/**
 * Renders 100% crisp polyomino tiles unified with GridCell's 13-Theme material system:
 * - Basic themes render precision sculpted bricks/gems/ceramics.
 * - Sanrio collaboration themes render pure non-square die-cut character heads & luxury charms
 *   directly without any generic square box around them!
 */
const ShapeRenderer: React.FC<ShapeRendererProps> = ({
  matrix,
  color,
  cellSize = 20,
  className = '',
  styleTheme = 'toybox',
}) => {
  const uid = useId().replace(/:/g, '');
  const id = normalizeStyleTheme(styleTheme);
  const rows = matrix.length;
  const cols = matrix[0].length;
  const width = cols * cellSize;
  const height = rows * cellSize;

  if (isSanrioThemeId(id)) {
    const tileUrl = getSanrioTileImageUrl(id, color);
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${cols * 20} ${rows * 20}`}
        className={className}
        style={{ overflow: 'visible', pointerEvents: 'none' }}
      >
        {matrix.map((row, r) =>
          row.map((cell, c) => {
            if (cell !== 1) return null;
            return (
              <image
                key={`${r}-${c}`}
                href={tileUrl}
                x={c * 20 + 0.25}
                y={r * 20 + 0.25}
                width="19.5"
                height="19.5"
                preserveAspectRatio="xMidYMid meet"
              />
            );
          })
        )}
      </svg>
    );
  }

  const themedColor = mapThemeBlockColor(color, id) || color;
  const topColor = shadeHex(themedColor, id === 'nebula' ? 0.24 : 0.15);
  const bottomColor = shadeHex(themedColor, id === 'nebula' ? -0.22 : -0.16);
  const rx = id === 'nordic' || id === 'nebula' ? 3.2 : 4.3;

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
          <stop offset="64%" stopColor={themedColor} />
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
              <rect
                x={x}
                y={y}
                width="18"
                height="18"
                rx={rx}
                fill={`url(#blk-${uid})`}
                fillOpacity={id === 'nebula' ? 0.94 : 1}
                stroke={id === 'nebula' ? 'rgba(255,255,255,0.48)' : 'rgba(0,0,0,0.16)'}
                strokeWidth="0.95"
              />
              {/* Bottom 3D lip */}
              <rect
                x={x + 1}
                y={y + 14.5}
                width="16"
                height="2.7"
                rx="1.5"
                fill="rgba(0,0,0,0.26)"
              />
              {/* Top Specular Gloss */}
              {id === 'toybox' && (
                <>
                  <circle
                    cx={x + 9}
                    cy={y + 9}
                    r="3.8"
                    fill="rgba(255,255,255,0.14)"
                    stroke="rgba(0,0,0,0.12)"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={x + 2.5}
                    y={y + 2}
                    width="9.5"
                    height="3.0"
                    rx="1.5"
                    fill="rgba(255,255,255,0.46)"
                  />
                </>
              )}
              {id === 'sunset' && (
                <rect
                  x={x + 2.8}
                  y={y + 2.0}
                  width="10.2"
                  height="3.1"
                  rx="1.55"
                  fill="rgba(255,255,255,0.68)"
                />
              )}
              {id === 'nebula' && (
                <>
                  <polygon
                    points={`${x + 1.5},${y + 1.5} ${x + 16.5},${y + 1.5} ${x + 1.5},${y + 12}`}
                    fill="rgba(255,255,255,0.24)"
                  />
                  <circle cx={x + 14.2} cy={y + 13.5} r="1.1" fill="rgba(254,240,138,0.78)" />
                </>
              )}
              {(id === 'nordic' || id === 'matcha') && (
                <rect
                  x={x + 2.6}
                  y={y + 2.1}
                  width="11"
                  height="2.4"
                  rx="1.2"
                  fill="rgba(255,255,255,0.42)"
                />
              )}
            </g>
          );
        })
      )}
    </svg>
  );
};

export default React.memo(ShapeRenderer);
