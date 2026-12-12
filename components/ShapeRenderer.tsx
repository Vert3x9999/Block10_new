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
 * Renders 100% crisp polyomino tiles unified with the exact 6-Theme material system
 * of GridCell (Toybox ABS stud, Nebula crystal, Mecha titanium, Knight heraldic enamel,
 * Cinnacloud porcelain puff, Imperial jade lacquer).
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
    styleTheme === 'nebula'
      ? 0.24
      : styleTheme === 'mecha'
      ? 0.18
      : styleTheme === 'cinnacloud'
      ? 0.16
      : styleTheme === 'imperial' || styleTheme === 'knight'
      ? 0.14
      : 0.16
  );
  const bottomColor = shadeHex(
    themedColor,
    styleTheme === 'cinnacloud'
      ? -0.09
      : styleTheme === 'mecha'
      ? -0.26
      : styleTheme === 'knight' || styleTheme === 'imperial'
      ? -0.22
      : -0.16
  );
  const rx =
    styleTheme === 'mecha'
      ? 2.2
      : styleTheme === 'cinnacloud'
      ? 5.4
      : styleTheme === 'knight'
      ? 3.4
      : 4.4;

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
              <rect
                x={x}
                y={y}
                width="18"
                height="18"
                rx={rx}
                fill={`url(#blk-${uid})`}
                fillOpacity={styleTheme === 'nebula' ? 0.92 : 1}
                stroke={
                  styleTheme === 'nebula' || styleTheme === 'mecha'
                    ? 'rgba(255,255,255,0.48)'
                    : styleTheme === 'imperial' || styleTheme === 'knight'
                    ? 'rgba(253,224,71,0.58)'
                    : styleTheme === 'cinnacloud'
                    ? 'rgba(255,255,255,0.75)'
                    : 'rgba(0,0,0,0.16)'
                }
                strokeWidth="0.95"
              />
              {/* Bottom 3D lip */}
              <rect
                x={x + 1}
                y={y + 14.5}
                width="16"
                height="2.7"
                rx={styleTheme === 'mecha' ? '0.8' : '1.6'}
                fill={
                  styleTheme === 'cinnacloud'
                    ? 'rgba(30,64,120,0.16)'
                    : 'rgba(0,0,0,0.26)'
                }
              />
              {/* Theme-matched top highlight / signature detail */}
              {styleTheme === 'toybox' && (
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
                    fill="rgba(255,255,255,0.44)"
                  />
                </>
              )}
              {styleTheme === 'cinnacloud' && (
                <rect
                  x={x + 2.8}
                  y={y + 2.2}
                  width="10.2"
                  height="3.6"
                  rx="1.8"
                  fill="rgba(255,255,255,0.72)"
                />
              )}
              {styleTheme === 'nebula' && (
                <>
                  <polygon
                    points={`${x + 1.5},${y + 1.5} ${x + 16.5},${y + 1.5} ${x + 1.5},${y + 12}`}
                    fill="rgba(255,255,255,0.26)"
                  />
                  <circle cx={x + 14.2} cy={y + 13.5} r="1.1" fill="rgba(254,240,138,0.72)" />
                </>
              )}
              {styleTheme === 'mecha' && (
                <>
                  <line
                    x1={x + 2.2}
                    y1={y + 2.0}
                    x2={x + 15.8}
                    y2={y + 2.0}
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.2"
                  />
                  <circle cx={x + 3.4} cy={y + 14.4} r="0.85" fill="rgba(255,255,255,0.52)" />
                  <circle cx={x + 14.6} cy={y + 14.4} r="0.85" fill="rgba(255,255,255,0.52)" />
                </>
              )}
              {(styleTheme === 'knight' || styleTheme === 'imperial') && (
                <line
                  x1={x + 2.5}
                  y1={y + 2.0}
                  x2={x + 15.5}
                  y2={y + 2.0}
                  stroke="rgba(253,224,71,0.68)"
                  strokeWidth="1.25"
                  strokeLinecap="round"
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
