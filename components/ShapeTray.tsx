import React from 'react';
import { ArrowLeftRight, Lock } from 'lucide-react';
import { ShapeObj, StyleThemeId } from '../types';
import ShapeRenderer from './ShapeRenderer';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';

interface ShapeTrayProps {
  shapes: ShapeObj[];
  selectedIndex: number | null;
  draggingIndex: number | null;
  isCancelHover?: boolean;
  isAnyDragging?: boolean;
  showHoldInTray?: boolean;
  styleTheme?: StyleThemeId;
  uiMode?: 'light' | 'dark';
  onSelectShape: (index: number) => void;
  onDragStart: (index: number, e: React.PointerEvent, cellSize: number) => void;
  trayRef?: React.RefObject<HTMLDivElement>;
  compactDesktop?: boolean;
  heldShape?: ShapeObj | null;
  holdUsed?: boolean;
  onHoldSwap?: () => void;
  holdLabel?: string;
}

const ShapeTray: React.FC<ShapeTrayProps> = ({
  shapes,
  selectedIndex,
  draggingIndex,
  isCancelHover,
  isAnyDragging = false,
  showHoldInTray = true,
  styleTheme = 'toybox',
  uiMode,
  onSelectShape,
  onDragStart,
  trayRef,
  compactDesktop = false,
  heldShape = null,
  holdUsed = false,
  onHoldSwap,
  holdLabel,
}) => {
  const themeCls = getThemeClasses(styleTheme, uiMode);

  const heldMaxDim = heldShape
    ? Math.max(heldShape.matrix.length, heldShape.matrix[0].length)
    : 1;
  const heldCellSize = heldMaxDim >= 5 ? 8 : heldMaxDim === 4 ? 10 : heldMaxDim === 3 ? 11.5 : 13;

  return (
    <div
      ref={trayRef}
      className={`relative flex justify-center items-center w-full px-1 sm:px-2 py-1 sm:py-2 touch-none select-none rounded-2xl transition-colors duration-150 ${
        showHoldInTray ? 'gap-1.5 sm:gap-2.5' : 'gap-2.5 sm:gap-3.5'
      } ${
        compactDesktop ? 'min-h-[102px]' : 'h-[94px] sm:h-[108px]'
      } ${isCancelHover ? 'bg-rose-500/15 ring-2 ring-rose-400/75' : ''}`}
    >
      {isCancelHover && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-rose-500/20">
          <span className="text-xs font-bold text-rose-500 dark:text-rose-300 whitespace-nowrap">
            {t('releaseToCancel')}
          </span>
        </div>
      )}

      {/* Tactical Hold Vault Slot (Rendered inside Tray on Desktop only; isolated to Power-Up row on Mobile to prevent accidental Hold!) */}
      {onHoldSwap && showHoldInTray && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onHoldSwap();
          }}
          disabled={holdUsed || isAnyDragging || (selectedIndex === null && !heldShape)}
          aria-label={holdLabel || t('holdAction')}
          title={holdUsed ? t('holdLocked') : t('holdHint')}
          className={`relative flex flex-col items-center justify-center w-[54px] sm:w-[68px] h-[74px] sm:h-[86px] shrink-0 rounded-xl border-2 transition-transform active:scale-95 ${
            isAnyDragging ? 'pointer-events-none' : ''
          } ${
            heldShape
              ? 'border-amber-400/75 dark:border-amber-400/55 bg-amber-500/10 dark:bg-amber-500/10'
              : 'border-dashed border-slate-300/90 dark:border-white/20 bg-slate-900/5 dark:bg-white/[0.04]'
          } ${
            holdUsed
              ? 'opacity-45 cursor-not-allowed'
              : selectedIndex !== null || heldShape
              ? 'cursor-pointer hover:border-amber-400'
              : 'opacity-70 cursor-default'
          }`}
        >
          <span className="absolute top-1 inset-x-1 text-center text-[9px] font-mono font-extrabold tracking-wider uppercase text-amber-600 dark:text-amber-300 flex items-center justify-center gap-0.5">
            {holdUsed && <Lock size={8} />}
            <span>{holdLabel || t('holdSlot')}</span>
          </span>
          <div className="mt-2.5 flex items-center justify-center">
            {heldShape ? (
              <ShapeRenderer
                matrix={heldShape.matrix}
                color={heldShape.color}
                cellSize={heldCellSize}
                styleTheme={styleTheme}
                uiMode={uiMode}
              />
            ) : (
              <ArrowLeftRight size={17} className="text-slate-400 dark:text-slate-500" />
            )}
          </div>
        </button>
      )}

      {shapes.map((shape, idx) => {
        const isSelected = selectedIndex === idx;
        const isDragging = draggingIndex === idx;
        const maxDim = Math.max(shape.matrix.length, shape.matrix[0].length);
        const trayCellSize = compactDesktop
          ? maxDim >= 5
            ? 12
            : maxDim === 4
            ? 14
            : 16
          : maxDim >= 5
          ? 16.5
          : maxDim === 4
          ? 20
          : maxDim === 3
          ? 23.5
          : maxDim === 2
          ? 27
          : 30;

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
              relative flex items-center justify-center flex-1 aspect-square
              ${showHoldInTray ? 'max-w-[96px]' : 'max-w-[106px]'}
              rounded-xl transition-transform duration-100 cursor-grab active:cursor-grabbing border
              ${isSelected ? themeCls.traySlotSelected : themeCls.traySlot}
              ${isDragging ? 'opacity-20 scale-95' : 'opacity-100'}
            `}
          >
            <ShapeRenderer
              matrix={shape.matrix}
              color={shape.color}
              cellSize={trayCellSize}
              styleTheme={styleTheme}
              uiMode={uiMode}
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
