import React, { useId } from 'react';
import { ShapeDefinition, StyleThemeId } from '../types';
import { isSanrioThemeId, mapThemeBlockColor, normalizeStyleTheme, shadeHex } from '../utils/themes';
import {
  getSanrioHeadTileLayers,
  getSanrioTileImageUrl,
  isSanrioHeadVariant,
} from '../utils/sanrioBlockIcons';
import { retryImageOnError } from '../utils/sanrioPreloader';

interface ShapeRendererProps {
  matrix: ShapeDefinition;
  color: string;
  cellSize?: number;
  className?: string;
  styleTheme?: StyleThemeId;
}

/**
 * Renders 100% crisp polyomino tiles unified with GridCell's 13-Theme material system:
 * - Basic themes render precision sculpted SVG bricks/gems/ceramics.
 * - Sanrio collaboration themes render native eager HTML <img> die-cut heads & 2D items
 *   (ZERO <svg><image> rendering bugs!) — with live pointer-tracking & blinking eyes
 *   on character-head pieces right inside the tray and while dragging!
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
    const isHead = isSanrioHeadVariant(color);
    const layers = isHead ? getSanrioHeadTileLayers(id) : null;
    const itemUrl = isHead ? '' : getSanrioTileImageUrl(id, color);

    return (
      <div
        className={`grid select-none ${className}`}
        style={{
          width,
          height,
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
          pointerEvents: 'none',
        }}
      >
        {matrix.map((row, r) =>
          row.map((cell, c) => {
            if (cell !== 1) return <div key={`${r}-${c}`} />;
            if (layers) {
              const delaySec = ((r * 5 + c * 7) % 11) * 0.42;
              return (
                <div key={`${r}-${c}`} className="relative w-full h-full">
                  <img
                    src={layers.head}
                    alt=""
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    onError={retryImageOnError}
                    className="w-full h-full object-contain block select-none"
                  />
                  <img
                    src={layers.blink}
                    alt=""
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    onError={retryImageOnError}
                    style={{ animationDelay: `-${delaySec.toFixed(2)}s` }}
                    className="sanrio-tray-blink absolute inset-0 w-full h-full object-contain block select-none"
                  />
                </div>
              );
            }
            return (
              <img
                key={`${r}-${c}`}
                src={itemUrl}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                onError={retryImageOnError}
                className="w-full h-full object-contain block select-none"
              />
            );
          })
        )}
      </div>
    );
  }

  const themedColor = mapThemeBlockColor(color, id) || color;
  const topColor = shadeHex(themedColor, id === 'nebula' ? 0.3 : id === 'sunset' ? 0.26 : 0.18);
  const bottomColor = shadeHex(themedColor, id === 'nebula' ? -0.34 : -0.18);
  const rx =
    id === 'nordic'
      ? 1.8
      : id === 'nebula'
      ? 2.4
      : id === 'matcha'
      ? 6.4
      : id === 'sunset'
      ? 4.8
      : 3.8;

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
          <stop offset="60%" stopColor={themedColor} />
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
                fillOpacity={id === 'nebula' ? 0.96 : 1}
                stroke={
                  id === 'nebula'
                    ? shadeHex(themedColor, 0.48)
                    : id === 'matcha'
                    ? 'rgba(255,252,235,0.65)'
                    : id === 'sunset'
                    ? 'rgba(255,247,237,0.55)'
                    : 'rgba(0,0,0,0.16)'
                }
                strokeWidth={id === 'nebula' || id === 'matcha' ? '1.3' : '0.95'}
              />
              {/* Distinct Material Geometry per Native Theme */}
              {id === 'toybox' && (
                <>
                  {/* Chunky molded interlocking bottom lip + 3D circular LEGO stud */}
                  <rect x={x + 1} y={y + 14.5} width="16" height="2.7" rx="1.4" fill="rgba(0,0,0,0.28)" />
                  <circle
                    cx={x + 9}
                    cy={y + 9}
                    r="4.4"
                    fill={shadeHex(themedColor, 0.16)}
                    stroke="rgba(0,0,0,0.22)"
                    strokeWidth="0.9"
                  />
                  <path
                    d={`M ${x + 5.6} ${y + 7.2} A 4.1 4.1 0 0 1 ${x + 12.2} ${y + 6.8}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <rect x={x + 2.4} y={y + 1.9} width="9.5" height="2.6" rx="1.3" fill="rgba(255,255,255,0.5)" />
                </>
              )}
              {id === 'nordic' && (
                <>
                  {/* Sharp architectural recessed gallery frame + frost mist diagonal */}
                  <rect
                    x={x + 2.6}
                    y={y + 2.6}
                    width="12.8"
                    height="12.8"
                    rx="1"
                    fill="none"
                    stroke="rgba(255,255,255,0.48)"
                    strokeWidth="1.1"
                  />
                  <rect
                    x={x + 3.4}
                    y={y + 3.4}
                    width="11.2"
                    height="11.2"
                    rx="0.8"
                    fill="none"
                    stroke="rgba(15,23,42,0.16)"
                    strokeWidth="0.7"
                  />
                  <polygon
                    points={`${x + 1.2},${y + 1.2} ${x + 16.8},${y + 1.2} ${x + 1.2},${y + 11.5}`}
                    fill="rgba(255,255,255,0.18)"
                  />
                </>
              )}
              {id === 'matcha' && (
                <>
                  {/* Plump Kyoto glazed wagashi ceramic pebble + porcelain sheen droplet */}
                  <rect
                    x={x + 2.2}
                    y={y + 2.2}
                    width="13.6"
                    height="13.6"
                    rx="5"
                    fill="none"
                    stroke="rgba(255,253,242,0.38)"
                    strokeWidth="1.2"
                  />
                  <ellipse cx={x + 6.5} cy={y + 5.6} rx="2.6" ry="1.5" transform={`rotate(-24 ${x + 6.5} ${y + 5.6})`} fill="rgba(255,253,242,0.78)" />
                </>
              )}
              {id === 'sunset' && (
                <>
                  {/* Luminous Amalfi sea-glass prism diagonal sheen + amber sunset caustic */}
                  <polygon
                    points={`${x + 2},${y + 2} ${x + 12.5},${y + 2} ${x + 2},${y + 12.5}`}
                    fill="rgba(255,255,255,0.34)"
                  />
                  <rect x={x + 2.4} y={y + 14.3} width="13.2" height="2.2" rx="1.1" fill="rgba(254,240,138,0.52)" />
                  <circle cx={x + 5.5} cy={y + 5.2} r="1.4" fill="rgba(255,255,255,0.85)" />
                </>
              )}
              {id === 'nebula' && (
                <>
                  {/* Faceted obsidian-core starlight crystal + diamond facet + 4-pt star glint */}
                  <rect
                    x={x + 3.2}
                    y={y + 3.2}
                    width="11.6"
                    height="11.6"
                    rx="1.4"
                    fill={shadeHex(themedColor, -0.46)}
                    stroke="rgba(255,255,255,0.36)"
                    strokeWidth="0.7"
                  />
                  <polygon
                    points={`${x + 1.5},${y + 1.5} ${x + 16.5},${y + 1.5} ${x + 1.5},${y + 12.5}`}
                    fill="rgba(255,255,255,0.26)"
                  />
                  <path
                    d={`M ${x + 13.6} ${y + 11.2} L ${x + 14.3} ${y + 13} L ${x + 16.1} ${y + 13.7} L ${x + 14.3} ${y + 14.4} L ${x + 13.6} ${y + 16.2} L ${x + 12.9} ${y + 14.4} L ${x + 11.1} ${y + 13.7} L ${x + 12.9} ${y + 13} Z`}
                    fill="#FEF08A"
                  />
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
