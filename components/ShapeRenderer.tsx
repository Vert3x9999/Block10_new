import React, { useId } from 'react';
import { ShapeDefinition, StyleThemeId } from '../types';
import { isSanrioThemeId, mapThemeBlockColor, normalizeStyleTheme, shadeHex } from '../utils/themes';
import { getSanrioSvgMotifMarkup } from '../utils/sanrioBlockIcons';

interface ShapeRendererProps {
  matrix: ShapeDefinition;
  color: string;
  cellSize?: number;
  className?: string;
  styleTheme?: StyleThemeId;
}

const isSanrioGlaze = (id: StyleThemeId) =>
  id === 'cinnamoroll' ||
  id === 'mymelody' ||
  id === 'pompompurin' ||
  id === 'hangyodon' ||
  id === 'hellokitty' ||
  id === 'pochacco';

/**
 * Renders 100% crisp polyomino tiles unified with the exact 13-Theme material system
 * of GridCell — including official character-head & signature-item motifs inlaid on Sanrio tiles!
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

  const themedColor = mapThemeBlockColor(color, id) || color;
  const sanrioMotif = isSanrioThemeId(id) ? getSanrioSvgMotifMarkup(id, themedColor) : null;

  const topColor = shadeHex(
    themedColor,
    id === 'nebula' || id === 'kuromi'
      ? 0.24
      : id === 'badtzmaru'
      ? 0.20
      : isSanrioGlaze(id)
      ? 0.16
      : 0.15
  );
  const bottomColor = shadeHex(
    themedColor,
    isSanrioGlaze(id)
      ? -0.10
      : id === 'badtzmaru'
      ? -0.26
      : id === 'nebula' || id === 'kuromi'
      ? -0.22
      : -0.16
  );
  const rx =
    id === 'nordic' || id === 'nebula' || id === 'badtzmaru'
      ? 3.2
      : isSanrioGlaze(id)
      ? 5.2
      : 4.3;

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
                fillOpacity={id === 'nebula' || id === 'kuromi' ? 0.94 : 1}
                stroke={
                  id === 'nebula' || id === 'kuromi'
                    ? 'rgba(255,255,255,0.48)'
                    : id === 'badtzmaru'
                    ? 'rgba(250,204,21,0.52)'
                    : isSanrioGlaze(id)
                    ? 'rgba(255,255,255,0.78)'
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
                rx="1.5"
                fill={
                  isSanrioGlaze(id)
                    ? 'rgba(30,64,120,0.15)'
                    : 'rgba(0,0,0,0.26)'
                }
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
              {(isSanrioGlaze(id) || id === 'sunset') && (
                <rect
                  x={x + 2.8}
                  y={y + 2.0}
                  width="10.2"
                  height="3.1"
                  rx="1.55"
                  fill="rgba(255,255,255,0.68)"
                />
              )}
              {(id === 'nebula' || id === 'kuromi') && (
                <>
                  <polygon
                    points={`${x + 1.5},${y + 1.5} ${x + 16.5},${y + 1.5} ${x + 1.5},${y + 12}`}
                    fill="rgba(255,255,255,0.24)"
                  />
                  <circle
                    cx={x + 14.2}
                    cy={y + 13.5}
                    r="1.1"
                    fill={id === 'kuromi' ? 'rgba(244,114,182,0.85)' : 'rgba(254,240,138,0.78)'}
                  />
                </>
              )}
              {id === 'badtzmaru' && (
                <line
                  x1={x + 2.6}
                  y1={y + 2.1}
                  x2={x + 15.4}
                  y2={y + 2.1}
                  stroke="rgba(250,204,21,0.72)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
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
              {/* Character Head & Signature Item Inlaid Vector Emblem (Sanrio Collaboration Blocks!) */}
              {sanrioMotif && (
                <g
                  transform={`translate(${x + 2.1}, ${y + 2.1}) scale(0.57)`}
                  dangerouslySetInnerHTML={{ __html: sanrioMotif.markup }}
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
