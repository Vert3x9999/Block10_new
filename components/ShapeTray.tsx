import React from 'react';
import { ShapeObj, StyleThemeId } from '../types';
import ShapeRenderer from './ShapeRenderer';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';

interface ShapeTrayProps {
  shapes: ShapeObj[];
  selectedIndex: number | null;
  draggingIndex: number | null;
  isCancelHover?: boolean;
  styleTheme?: StyleThemeId;
  onSelectShape: (index: number) => void;
  onDragStart: (index: number, e: React.PointerEvent, cellSize: number) => void;
  trayRef?: React.RefObject<HTMLDivElement>;
  compactDesktop?: boolean;
}

const ShapeTray: React.FC<ShapeTrayProps> = ({
  shapes,
  selectedIndex,
  draggingIndex,
  isCancelHover,
  styleTheme = 'toybox',
  onSelectShape,
  onDragStart,
  trayRef,
  compactDesktop = false,
}) => {
  const themeCls = getThemeClasses(styleTheme);

  return (
    <div
      ref={trayRef}
      className={`relative flex justify-center items-center gap-2.5 sm:gap-3 w-full px-2.5 py-2.5 touch-none select-none rounded-2xl transition-colors duration-150 ${
        compactDesktop ? 'min-h-[108px]' : 'h-[108px] sm:h-[112px]'
      } ${
        isCancelHover
          ? 'bg-rose-500/15 ring-2 ring-rose-400/75'
          : ''
      }`}
    >
      {isCancelHover && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-rose-500/15 backdrop-blur-[2px]">
          <span className="text-xs font-bold text-rose-500 dark:text-rose-300 whitespace-nowrap">
            {t('releaseToCancel')}
          </span>
        </div>
      )}

      {shapes.map((shape, idx) => {
        const isSelected = selectedIndex === idx;
        const isDragging = draggingIndex === idx;
        const maxDim = Math.max(shape.matrix.length, shape.matrix[0].length);
        const trayCellSize = compactDesktop
          ? maxDim >= 5
            ? 13
            : maxDim === 4
            ? 15
            : 17
          : maxDim >= 5
          ? 14
          : maxDim === 4
          ? 16
          : 19;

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
              relative flex items-center justify-center flex-1 max-w-[104px] aspect-square
              rounded-xl transition-all duration-150 cursor-grab active:cursor-grabbing border
              ${isSelected ? themeCls.traySlotSelected : themeCls.traySlot}
              ${isDragging ? 'opacity-20 scale-95' : 'opacity-100'}
            `}
          >
            <ShapeRenderer
              matrix={shape.matrix}
              color={shape.color}
              cellSize={trayCellSize}
              styleTheme={styleTheme}
            />
          </div>
        );
      })}

      {shapes.length === 0 && (
        <div className="text-slate-400 dark:text-slate-600 text-xs font-mono font-semibold tracking-widest">
          ...
        </div>
      )}
    </div>
  );
};

export default React.memo(ShapeTray);
