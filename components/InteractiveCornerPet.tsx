import React, { useEffect, useRef, useState } from 'react';
import { SanrioCharacterId } from '../types';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import { playPetChimeSound } from '../utils/soundEffects';
import SanrioLive2DChar from './SanrioLive2DChar';

export interface PetReactionSignal {
  id: number;
  type: 'place' | 'clear' | 'combo' | 'fever' | 'perfect';
}

interface InteractiveCornerPetProps {
  petId: SanrioCharacterId | null;
  lang: 'zh' | 'en';
  reaction?: PetReactionSignal | null;
  gazeContainerRef?: React.RefObject<HTMLDivElement>;
  placement?: 'board-corner' | 'lobby-shelf' | 'mobile-perch' | 'desktop-stage';
  sizeClass?: string;
}

const AmbientPropAccent: React.FC<{ petId: SanrioCharacterId }> = ({ petId }) => {
  if (petId === 'cinnamoroll' || petId === 'pompompurin') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 animate-backdrop-twinkle">
        <path
          d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"
          fill={petId === 'cinnamoroll' ? '#38BDF8' : '#F59E0B'}
          fillOpacity="0.85"
        />
      </svg>
    );
  }
  if (petId === 'kuromi' || petId === 'badtzmaru') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 animate-backdrop-twinkle">
        <path
          d="M13 2L4 14h7l-1 8 10-12h-7z"
          fill={petId === 'kuromi' ? '#EC4899' : '#FACC15'}
          fillOpacity="0.9"
        />
      </svg>
    );
  }
  if (petId === 'hangyodon') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 animate-backdrop-float-up">
        <circle cx="12" cy="12" r="7" fill="#67E8F9" fillOpacity="0.35" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="9.5" cy="9.5" r="2" fill="#FFFFFF" fillOpacity="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 animate-backdrop-twinkle">
      <path
        d="M12 21s-7-4.5-9.2-9C1 8.4 3.5 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.5 0 6 3.4 4.2 7-2.2 4.5-9.2 9-9.2 9z"
        fill={petId === 'hellokitty' || petId === 'pochacco' ? '#EF4444' : '#F472B6'}
        fillOpacity="0.82"
      />
    </svg>
  );
};

/**
 * Floating Multi-Layer Articulated Vector Live2D Sanrio Companion (<SanrioLive2DChar />):
 * 100% crisp vector parts (head, body, ears, limbs/wings/paws, tails, accessories,
 * tracking eyes, smooth blinking eyelids, talking mouth/beak) with zero wave distortion
 * and zero-re-render 2D pointer gaze (--pet-lx/--pet-ly/--pet-rot).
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

  useEffect(() => {
    return () => {
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (reactTimerRef.current) window.clearTimeout(reactTimerRef.current);
    };
  }, []);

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
      showBubble(picked, 2400);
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
    placement === 'mobile-perch'
      ? 'pointer-events-auto relative z-20 flex flex-col items-end shrink-0'
      : placement === 'desktop-stage'
      ? 'pointer-events-auto relative z-20 flex flex-col items-center justify-center'
      : placement === 'board-corner'
      ? 'pointer-events-auto relative z-20 flex flex-col items-end'
      : 'pointer-events-auto relative z-20 flex flex-col items-center';

  const imgBox =
    sizeClass ||
    (placement === 'desktop-stage'
      ? 'w-[132px] h-[132px] xl:w-[148px] xl:h-[148px]'
      : placement === 'mobile-perch'
      ? 'w-[88px] h-[88px] sm:w-[100px] sm:h-[100px]'
      : placement === 'board-corner'
      ? 'w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] lg:w-[120px] lg:h-[120px]'
      : 'w-[84px] h-[84px] sm:w-[96px] sm:h-[96px]');

  const bubblePos =
    placement === 'mobile-perch'
      ? '-top-2 right-[92px] sm:right-[104px]'
      : '-top-9 left-1/2 -translate-x-1/2';

  return (
    <div className={wrapperPos}>
      {speechText && (
        <div
          key={`bubble-${reactKey}`}
          className={`animate-modal-enter pointer-events-none absolute ${bubblePos} z-40 px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-white/25 shadow-[0_8px_20px_rgba(15,23,42,0.2)] text-[11px] font-extrabold text-slate-800 dark:text-white whitespace-nowrap max-w-[190px] truncate`}
          style={{ borderBottomColor: meta.accentHex }}
        >
          {speechText}
        </div>
      )}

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
        {/* Subtle floating SVG ambient charm orbiting beside mascot */}
        <span className="pointer-events-none absolute -top-1 -left-1 z-20">
          <AmbientPropAccent petId={petId} />
        </span>

        {/* Grounded contact shadow under mascot */}
        <div
          className="pointer-events-none absolute -bottom-1 w-[62%] h-2.5 rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(15,23,42,0.55) 0%, transparent 72%)',
          }}
        />

        <div
          ref={gazeContainerRef}
          className={`relative flex items-center justify-center ${
            isReacting ? 'animate-pet-react-jump' : ''
          }`}
        >
          <SanrioLive2DChar
            charId={petId}
            mood={isReacting ? 'happy' : speechText ? 'talking' : 'idle'}
            animated
            interactive
            className={imgBox}
          />
        </div>
      </button>
    </div>
  );
};

export default InteractiveCornerPet;
