import React, { useEffect, useRef, useState } from 'react';
import { SanrioCharacterId } from '../types';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import { playPetChimeSound } from '../utils/soundEffects';

export interface PetReactionSignal {
  id: number;
  type: 'place' | 'clear' | 'combo' | 'fever' | 'perfect';
}

interface InteractiveCornerPetProps {
  petId: SanrioCharacterId | null;
  lang: 'zh' | 'en';
  reaction?: PetReactionSignal | null;
  gazeContainerRef?: React.RefObject<HTMLDivElement>;
  placement?: 'board-corner' | 'lobby-shelf';
  sizeClass?: string;
}

/**
 * Floating 3D Blender-sculpted Sanrio corner companion with personality motion,
 * zero-re-render pointer gaze follow (CSS vars --pet-lx/--pet-ly), and reactive dialogue!
 */
const InteractiveCornerPet: React.FC<InteractiveCornerPetProps> = ({
  petId,
  lang,
  reaction = null,
  gazeContainerRef,
  placement = 'board-corner',
  sizeClass,
}) => {
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [reactKey, setReactKey] = useState(0);
  const [isReacting, setIsReacting] = useState(false);
  const speechTimerRef = useRef<number | null>(null);
  const reactTimerRef = useRef<number | null>(null);
  const tapCountRef = useRef(0);

  const showBubble = (line: string, duration = 2600) => {
    setSpeechText(line);
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => {
      setSpeechText(null);
    }, duration);
  };

  const triggerJump = () => {
    setReactKey((k) => k + 1);
    setIsReacting(true);
    if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    reactTimerRef.current = window.setTimeout(() => {
      setIsReacting(false);
    }, 620);
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    };
  }, []);

  // React to board gameplay events
  useEffect(() => {
    if (!petId || !reaction) return;
    const meta = SANRIO_CHARACTER_META[petId];
    if (!meta) return;

    if (
      reaction.type === 'clear' ||
      reaction.type === 'combo' ||
      reaction.type === 'fever' ||
      reaction.type === 'perfect'
    ) {
      triggerJump();
      const lines = lang === 'zh' ? meta.clearLinesZh : meta.clearLinesEn;
      const picked = lines[reaction.id % lines.length];
      showBubble(picked, 2300);
    }
  }, [reaction, petId, lang]);

  if (!petId) return null;
  const meta = SANRIO_CHARACTER_META[petId];
  if (!meta) return null;

  const handleTapPet = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    playPetChimeSound(petId);
    triggerJump();
    tapCountRef.current += 1;
    const pool =
      tapCountRef.current % 3 === 0
        ? lang === 'zh'
          ? meta.speechStyleZh
          : meta.speechStyleEn
        : lang === 'zh'
        ? meta.tapLinesZh
        : meta.tapLinesEn;
    const line = pool[tapCountRef.current % pool.length];
    showBubble(line, 2800);
  };

  const wrapperPos =
    placement === 'board-corner'
      ? 'pointer-events-auto relative lg:absolute lg:-top-11 lg:-right-2 z-30 flex flex-col items-end'
      : 'pointer-events-auto relative z-20 flex flex-col items-center';

  const imgBox =
    sizeClass ||
    (placement === 'board-corner'
      ? 'w-[60px] h-[60px] sm:w-[74px] sm:h-[74px] lg:w-[88px] lg:h-[88px]'
      : 'w-[76px] h-[76px] sm:w-[88px] sm:h-[88px]');

  return (
    <div className={wrapperPos}>
      {/* Speech Bubble */}
      {speechText && (
        <div
          key={`bubble-${reactKey}`}
          className="animate-modal-enter pointer-events-none absolute -top-8 right-1 sm:right-2 z-40 px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-white/20 shadow-[0_6px_18px_rgba(15,23,42,0.18)] text-[11px] font-extrabold text-slate-800 dark:text-white whitespace-nowrap max-w-[180px] truncate"
          style={{ borderBottomColor: meta.accentHex }}
        >
          {speechText}
        </div>
      )}

      {/* Pointer Gaze Follow Transform Box (zero React re-renders via CSS vars) */}
      <button
        type="button"
        onClick={handleTapPet}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label={`${lang === 'zh' ? meta.nameZh : meta.nameEn} (${
          lang === 'zh' ? '點擊互動' : 'Tap to interact'
        })`}
        title={lang === 'zh' ? `${meta.nameZh}：點點我加油！` : `${meta.nameEn}: Tap to cheer!`}
        className="group relative flex flex-col items-center justify-end cursor-pointer select-none focus:outline-none active:scale-95 transition-transform"
      >
        {/* Soft 3D tabletop contact oval under mascot */}
        <div
          className="pointer-events-none absolute -bottom-1 w-[58%] h-2.5 rounded-full opacity-35"
          style={{
            background: `radial-gradient(ellipse at center, rgba(15,23,42,0.55) 0%, transparent 72%)`,
          }}
        />

        <div
          ref={gazeContainerRef}
          className="relative flex items-center justify-center transition-transform duration-150 ease-out"
          style={{
            transform:
              'translate3d(var(--pet-lx, 0px), var(--pet-ly, 0px), 0) rotate(var(--pet-rot, 0deg))',
          }}
        >
          <img
            key={isReacting ? `react-${reactKey}` : 'idle'}
            src={meta.petImg}
            alt={lang === 'zh' ? meta.nameZh : meta.nameEn}
            draggable={false}
            className={`${imgBox} object-contain select-none ${
              isReacting ? 'animate-pet-react-jump' : meta.motionClass
            }`}
          />
        </div>
      </button>
    </div>
  );
};

export default InteractiveCornerPet;
