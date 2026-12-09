import React from 'react';
import { ShapeObj } from '../types';
import ShapeRenderer from './ShapeRenderer';
import { t } from '../utils/translations';

interface ShapeTrayProps {
  shapes: ShapeObj[];
  selectedIndex: number | null;
  draggingIndex: number | null;
  isCancelHover?: boolean;
  onSelectShape: (index: number) => void;
  onDragStart: (index: number, e: React.PointerEvent, cellSize: number) => void;
  trayRef?: React.RefObject<HTMLDivElement>;
}

const ShapeTray: React.FC<ShapeTrayProps> = ({
  shapes,
  selectedIndex,
  draggingIndex,
  isCancelHover,
  onSelectShape,
  onDragStart,
  trayRef,
}) => {
  return (
    <div
      ref={trayRef}
      className={`relative flex justify-center items-center gap-3 sm:gap-4 w-full h-[108px] px-3 touch-none select-none rounded-2xl transition-colors duration-150 ${
        isCancelHover
          ? 'bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-400/70'
          : ''
      }`}
    >
      {isCancelHover && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-rose-500/10 backdrop-blur-[1px]">
          <span className="text-xs font-semibold text-rose-600 dark:text-rose-300 whitespace-nowrap">
            {t('releaseToCancel')}
          </span>
        </div>
      )}

      {shapes.map((shape, idx) => {
        const isSelected = selectedIndex === idx;
        const isDragging = draggingIndex === idx;
        const maxDim = Math.max(shape.matrix.length, shape.matrix[0].length);
        const trayCellSize = maxDim >= 5 ? 14 : maxDim === 4 ? 16 : 18;

        return (
          <div
            key={`${shape.id}-${idx}`}
            onPointerDown={(e) => {
              e.preventDefault();
              onDragStart(idx, e, trayCellSize);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectShape(idx);
            }}
            className={`
              relative flex items-center justify-center
              w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-2xl transition-transform duration-150 cursor-grab active:cursor-grabbing border
              ${
                isSelected
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/50 ring-2 ring-indigo-500 border-indigo-400 dark:border-indigo-400 scale-105 shadow-md z-10'
                  : 'bg-slate-50 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800 hover:-translate-y-0.5'
              }
              ${isDragging ? 'opacity-20 scale-95' : 'opacity-100'}
            `}
          >
            <ShapeRenderer
              matrix={shape.matrix}
              color={shape.color}
              cellSize={trayCellSize}
            />
          </div>
        );
      })}

      {shapes.length === 0 && (
        <div className="text-slate-400 dark:text-slate-600 text-xs font-medium tracking-wider">
          ...
        </div>
      )}
    </div>
  );
};

export default React.memo(ShapeTray);