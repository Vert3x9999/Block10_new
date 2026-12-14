import React, { useEffect, useRef, useState } from 'react';
import { PetSkinMode, SanrioCharacterId } from '../types';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import { playPetChimeSound } from '../utils/soundEffects';
import SanrioLive2DChar from './SanrioLive2DChar';

export interface PetReactionSignal {
  id: number;
  type: 'place' | 'clear' | 'combo' | 'fever' | 'perfect' | 'skill';
  skillToast?: string;
}

interface InteractiveCornerPetProps {
  petId: SanrioCharacterId | null;
  petSkin?: PetSkinMode;
  lang: 'zh' | 'en';
  reaction?: PetReactionSignal | null;
  gazeContainerRef?: React.RefObject<HTMLDivElement>;
  placement?: 'board-corner' | 'lobby-shelf' | 'mobile-perch' | 'desktop-stage';
  sizeClass?: string;
  showSkillBadge?: boolean;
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
  petSkin = 'classic',
  lang,
  reaction = null,
  gazeContainerRef,
  placement = 'board-corner',
  sizeClass,
  showSkillBadge = false,
}) => {
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [reactKey, setReactKey] = useState(0);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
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

    if (reaction.type === 'skill' && reaction.skillToast) {
      triggerJump();
      showBubble(reaction.skillToast, 2200);
      return;
    }

    if (
      reaction.type === 'clear' ||
      reaction.type === 'combo' ||
      reaction.type === 'fever' ||
      reaction.type === 'perfect'
    ) {
      triggerJump();
      const lines = lang === 'zh' ? meta.clearLinesZh : meta.clearLinesEn;
      const picked = reaction.skillToast || lines[reaction.id % lines.length];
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
    setHeartBurstKey((k) => k + 1);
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
      ? 'pointer-events-auto relative z-20 w-full flex flex-col items-center justify-center gap-1'
      : placement === 'board-corner'
      ? 'pointer-events-auto relative z-20 flex flex-col items-end'
      : 'pointer-events-auto relative z-20 flex flex-col items-end';

  const imgBox =
    sizeClass ||
    (placement === 'desktop-stage'
      ? 'w-[136px] h-[136px] xl:w-[148px] xl:h-[148px]'
      : placement === 'mobile-perch'
      ? 'w-[88px] h-[88px] sm:w-[100px] sm:h-[100px]'
      : placement === 'lobby-shelf'
      ? 'w-[82px] h-[82px] sm:w-[92px] sm:h-[92px]'
      : 'w-[88px] h-[88px] sm:w-[100px] sm:h-[100px] lg:w-[120px] lg:h-[120px]');

  const isInlineBubble = placement === 'desktop-stage';
  // Non-clipping right-aligned bubbles for lobby-shelf & mobile-perch!
  const floatingBubblePos =
    placement === 'mobile-perch'
      ? 'bottom-6 right-[92px] sm:right-[106px]'
      : '-top-11 right-0';

  return (
    <div className={wrapperPos}>
      {/* Dedicated Non-Overlapping Inline Bubble Slot for Desktop Stage */}
      {isInlineBubble && (
        <div className="min-h-[30px] w-full flex items-center justify-center px-1">
          {speechText ? (
            <div
              key={`bubble-${reactKey}`}
              className="animate-modal-enter pointer-events-none px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-white/25 shadow-[0_6px_16px_rgba(15,23,42,0.16)] text-[11px] font-extrabold text-slate-800 dark:text-white text-center leading-tight max-w-full truncate"
              style={{ borderBottomColor: meta.accentHex }}
            >
              {speechText}
            </div>
          ) : (
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
              {lang === 'zh' ? meta.nameZh : meta.nameEn}
            </span>
          )}
        </div>
      )}

      {/* Floating Right-Anchored Bubble for Lobby Shelf & Mobile Perch (Zero Card Clipping!) */}
      {!isInlineBubble && speechText && (
        <div
          key={`bubble-${reactKey}`}
          className={`animate-modal-enter pointer-events-none absolute ${floatingBubblePos} z-40 px-2.5 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border-2 border-slate-200 dark:border-white/25 shadow-[0_8px_20px_rgba(15,23,42,0.2)] text-[11px] font-extrabold text-slate-800 dark:text-white whitespace-nowrap max-w-[205px] truncate`}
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

        {/* Delightful Affection Heart/Star Burst on Petting! */}
        {heartBurstKey > 0 && (
          <div key={`hb-${heartBurstKey}`} className="pointer-events-none absolute -top-2 inset-x-0 flex justify-center z-30">
            {[
              { hx: '-14px', delay: '0ms' },
              { hx: '0px', delay: '60ms' },
              { hx: '14px', delay: '120ms' },
            ].map((p, i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                className="animate-pet-heart-pop w-3.5 h-3.5 absolute"
                style={{ '--hx': p.hx, animationDelay: p.delay } as React.CSSProperties}
              >
                <path
                  d="M12 21s-7-4.5-9.2-9C1 8.4 3.5 5 7 5c2 0 3.7 1.1 5 2.8C13.3 6.1 15 5 17 5c3.5 0 6 3.4 4.2 7-2.2 4.5-9.2 9-9.2 9z"
                  fill={i === 1 ? '#F472B6' : meta.accentHex}
                />
              </svg>
            ))}
          </div>
        )}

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
          {petSkin === 'collector' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1.5 -right-1 z-20 px-1.5 py-[2px] rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-[8px] font-black text-white shadow-sm ring-1 ring-white/80 leading-none"
            >
              ★2026
            </span>
          )}
          <SanrioLive2DChar
            charId={petId}
            skin={petSkin}
            mood={isReacting ? 'happy' : speechText ? 'talking' : 'idle'}
            animated
            interactive={false}
            className={imgBox}
          />
        </div>
      </button>

      {/* Clean Passive Companion Skill Pill */}
      {showSkillBadge && (
        <div
          className="mt-1 w-full px-2.5 py-1.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-center"
          style={{ borderLeftWidth: 3, borderLeftColor: meta.accentHex }}
        >
          <div className="text-[11px] font-black text-slate-800 dark:text-white leading-tight">
            ✦ {lang === 'zh' ? meta.skillNameZh : meta.skillNameEn}
          </div>
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
            {lang === 'zh' ? meta.skillDescZh : meta.skillDescEn}
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(InteractiveCornerPet);
