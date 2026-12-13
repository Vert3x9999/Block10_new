import React, { useState, useCallback, useRef, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Maximize2,
  Repeat,
  Volume2,
  VolumeX,
  Sparkles,
  Lock,
  PanelLeft,
  PanelRight,
} from 'lucide-react';
import { playWoodenFishSound, playLevelWinSound } from '../utils/soundEffects';
import { MERIT_PER_COIN } from '../constants';
import { StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';

interface WoodenFishWidgetProps {
  merit: number;
  unconvertedMerit: number;
  autoTap: boolean;
  autoConvert: boolean;
  bgSound: boolean;
  isOnlineActive: boolean;
  isSignedIn: boolean;
  lastAutoPulse: number;
  lastCoinPulse: number;
  onToggleAutoTap: () => void;
  onToggleAutoConvert: () => void;
  onToggleBgSound: () => void;
  onAddMerit: (amount: number) => void;
  onConvertAllMerit: () => void;
  onOpenAccount: () => void;
  lang: 'zh' | 'en';
  compactCorner?: boolean;
  styleTheme?: StyleThemeId;
  elevateOnMobile?: boolean;
  inlineCard?: boolean;
}

interface FloatingWord {
  id: number;
  text: string;
  offsetX: number;
  golden?: boolean;
}

const MERIT_PHRASES_ZH = [
  '功德 +1',
  '功德 +1',
  '功德 +1',
  '煩惱 -1',
  '手穩 +1',
  '連擊運 +1',
  '心靜 +1',
  '福緣 +1',
];

const MERIT_PHRASES_EN = [
  'Merit +1',
  'Merit +1',
  'Merit +1',
  'Stress -1',
  'Focus +1',
  'Luck +1',
  'Zen +1',
  'Serene +1',
];

const getMeritRankKey = (merit: number): string => {
  if (merit >= 1000) return 'rank4';
  if (merit >= 300) return 'rank3';
  if (merit >= 100) return 'rank2';
  if (merit >= 25) return 'rank1';
  return 'rank0';
};

/**
 * Authentic Iconic Sculpted Camphor-Wood Mokugyo (`木魚`):
 * - Matches the classic instantly-recognizable teardrop wooden fish silhouette with
 *   bottom-left carved tail handle and sweeping right-opening tapered acoustic cavity
 * - Hand-polished golden camphor hardwood radial shading, warm recessed acoustic hollow,
 *   delicate lacquer dome gloss, and clean wooden striker mallet with golden strike spark!
 */
export const WoodenFishSVG: React.FC<{ size?: number; striking?: boolean }> = ({
  size = 56,
  striking = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const fishPath =
    'M 111.2 58.1 Q 111.8 56.3 106.8 50.6 Q 101.7 44.9 95.4 41.8 Q 89.1 38.6 80.6 38.3 Q 72.1 38.0 63.2 41.1 Q 54.4 44.3 46.5 51.5 Q 38.7 58.8 30.5 75.8 Q 22.3 92.8 19.1 95.3 Q 16.0 97.9 17.2 104.8 Q 18.5 111.7 26.1 110.5 Q 33.6 109.2 45.6 113.3 Q 57.6 117.4 68.7 117.7 Q 79.7 118.0 91.3 114.2 Q 103.0 110.5 108.3 106.0 Q 113.7 101.6 116.2 96.2 Q 118.7 90.9 119.3 84.0 Q 120.0 77.1 117.5 70.4 Q 115.0 63.8 102.0 66.3 Q 89.1 68.9 69.5 80.2 Q 50.0 91.6 46.9 90.7 Q 43.7 89.7 43.1 86.6 Q 42.5 83.4 46.6 79.6 Q 50.7 75.8 80.6 67.9 Q 110.5 60.0 111.2 58.1 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`transition-transform duration-100 select-none overflow-visible ${
        striking ? 'scale-[0.91]' : 'scale-100'
      }`}
    >
      <defs>
        {/* Warm hand-turned golden camphor hardwood dome shading */}
        <radialGradient
          id={`wfWood-${uid}`}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(66 52) rotate(52) scale(78 62)"
        >
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="28%" stopColor="#FBBF24" />
          <stop offset="68%" stopColor="#E69235" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>

        {/* Subtle warm chestnut outline & depth stroke */}
        <linearGradient id={`wfEdge-${uid}`} x1="22" y1="38" x2="116" y2="118" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="45%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Clean natural hardwood mallet shaft */}
        <linearGradient id={`wfMallet-${uid}`} x1="126" y1="12" x2="78" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Rounded warm ivory-gold striker head */}
        <radialGradient id={`wfHead-${uid}`} cx="0.35" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>

      {/* Soft grounded shadow beneath the wooden fish */}
      <ellipse cx="70" cy="121" rx="44" ry="8.5" fill="#451A03" opacity="0.28" />
      <ellipse cx="70" cy="119" rx="34" ry="5" fill="#78350F" opacity="0.24" />

      {/* Deep hollow acoustic shadow tucked strictly inside the iconic mouth slit */}
      <path
        d="M 115.5 62.5 C 94 67.5 60 76 44 82 C 41 84.5 42 90 47.5 91.2 C 56 91.5 92 72 116.5 68 Z"
        fill="#2A1105"
        opacity="0.92"
      />

      {/* Iconic Carved Camphor-Wood Mokugyo Silhouette */}
      <path
        d={fishPath}
        fill={`url(#wfWood-${uid})`}
        stroke={`url(#wfEdge-${uid})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Soft lacquer dome highlight sweeping gracefully across the upper crown */}
      <path
        d="M 54 51 Q 74 42 96 48"
        stroke="#FFFBEB"
        strokeOpacity="0.72"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M 44 63 Q 56 54 70 51"
        stroke="#FEF3C7"
        strokeOpacity="0.38"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Subtle carved wood-grain contour along lower belly */}
      <path
        d="M 48 106 Q 76 112 104 99"
        stroke="#92400E"
        strokeOpacity="0.26"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Crisp Golden Strike Spark right at Upper Crown Contact Point */}
      {striking && (
        <g opacity="0.95">
          <circle cx="77" cy="39" r="8.5" fill="#FEF08A" opacity="0.55" />
          <path
            d="M 77 25 L 77 31 M 66 29 L 70 33 M 88 29 L 84 33 M 61 39 L 67 39 M 93 39 L 87 39"
            stroke="#FEF08A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Clean Traditional Hardwood Striker Mallet */}
      <g
        style={{
          transformOrigin: '112px 20px',
          transform: striking ? 'rotate(-24deg) translate(-6px, 9px)' : 'rotate(9deg)',
          transition: 'transform 80ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <line
          x1="126"
          y1="14"
          x2="84"
          y2="35"
          stroke={`url(#wfMallet-${uid})`}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <circle cx="80" cy="37" r="8.2" fill={`url(#wfHead-${uid})`} stroke="#78350F" strokeWidth="2" />
        <ellipse cx="77.5" cy="34.5" rx="2.8" ry="1.8" transform="rotate(-24 77.5 34.5)" fill="#FFFFFF" opacity="0.82" />
      </g>
    </svg>
  );
};

const WoodenFishWidget: React.FC<WoodenFishWidgetProps> = ({
  merit,
  unconvertedMerit,
  autoTap,
  autoConvert,
  bgSound,
  isOnlineActive,
  isSignedIn,
  lastAutoPulse,
  lastCoinPulse,
  onToggleAutoTap,
  onToggleAutoConvert,
  onToggleBgSound,
  onAddMerit,
  onConvertAllMerit,
  onOpenAccount,
  lang,
  compactCorner = true,
  styleTheme = 'toybox',
  elevateOnMobile = false,
  inlineCard = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [manualStriking, setManualStriking] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [tapCombo, setTapCombo] = useState(0);
  const [floaters, setFloaters] = useState<FloatingWord[]>([]);
  const [dockSide, setDockSide] = useState<'right' | 'left'>(() => {
    try {
      return localStorage.getItem('blockfit-wf-dock-side') === 'left' ? 'left' : 'right';
    } catch {
      return 'right';
    }
  });
  const floaterIdRef = useRef(0);
  const strikeTimerRef = useRef<number | null>(null);
  const comboTimerRef = useRef<number | null>(null);
  const lastTapAtRef = useRef(0);
  const floaterTimersRef = useRef<Set<number>>(new Set());
  const themeCls = getThemeClasses(styleTheme);

  useEffect(() => {
    const timers = floaterTimersRef.current;
    return () => {
      if (strikeTimerRef.current !== null) window.clearTimeout(strikeTimerRef.current);
      if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('blockfit-wf-dock-side', dockSide);
    } catch {
      // Ignore storage error
    }
  }, [dockSide]);

  const effectiveAutoTap = isSignedIn && autoTap;
  const isAutoPulseActive =
    effectiveAutoTap && isOnlineActive && Date.now() - lastAutoPulse < 150;
  const striking = manualStriking || isAutoPulseActive;
  const justEarnedCoin = Date.now() - lastCoinPulse < 900;
  const convertibleCoins = Math.floor(unconvertedMerit / MERIT_PER_COIN);
  const progressToNextCoin = unconvertedMerit % MERIT_PER_COIN;
  const progressPct = (progressToNextCoin / MERIT_PER_COIN) * 100;

  const knockFish = useCallback(() => {
    playWoodenFishSound();
    onAddMerit(1);
    setManualStriking(true);
    setRippleKey((k) => k + 1);
    if (strikeTimerRef.current !== null) window.clearTimeout(strikeTimerRef.current);
    strikeTimerRef.current = window.setTimeout(() => {
      strikeTimerRef.current = null;
      setManualStriking(false);
    }, 110);

    const now = Date.now();
    const isStreak = now - lastTapAtRef.current < 1450;
    lastTapAtRef.current = now;
    let nextCombo = 1;
    setTapCombo((prev) => {
      nextCombo = isStreak ? prev + 1 : 1;
      return nextCombo;
    });
    if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => {
      comboTimerRef.current = null;
      setTapCombo(0);
    }, 1600);

    const phrases = lang === 'zh' ? MERIT_PHRASES_ZH : MERIT_PHRASES_EN;
    const isMilestoneTap = nextCombo > 0 && nextCombo % 10 === 0;
    const text = isMilestoneTap
      ? lang === 'zh'
        ? `佛光普照 · 功德 +1`
        : `Golden Zen · +1`
      : phrases[Math.floor(Math.random() * phrases.length)];
    const id = ++floaterIdRef.current;
    const offsetX = Math.floor(Math.random() * 44) - 22;

    setFloaters((prev) => [...prev.slice(-6), { id, text, offsetX, golden: isMilestoneTap }]);
    const timerId = window.setTimeout(() => {
      floaterTimersRef.current.delete(timerId);
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 880);
    floaterTimersRef.current.add(timerId);
  }, [lang, onAddMerit]);

  const handleConvertAll = () => {
    if (convertibleCoins <= 0) return;
    onConvertAllMerit();
    playLevelWinSound();
  };

  const dockShellClasses =
    styleTheme === 'nebula' || styleTheme === 'kuromi' || styleTheme === 'badtzmaru'
      ? 'bg-white/95 dark:bg-[#0D1328]/95 md:backdrop-blur-lg border border-amber-300/45 shadow-[0_12px_32px_rgba(0,0,0,0.48),0_0_20px_rgba(129,140,248,0.22)]'
      : styleTheme === 'cinnamoroll' || styleTheme === 'hangyodon'
      ? 'bg-[#FFFDFB]/95 dark:bg-[#1A2A48]/95 border border-sky-200 dark:border-sky-300/30 shadow-[0_12px_30px_rgba(110,198,255,0.22)]'
      : styleTheme === 'mymelody' || styleTheme === 'hellokitty'
      ? 'bg-[#FFF8FB]/95 border border-pink-200 shadow-[0_12px_30px_rgba(244,114,182,0.2)]'
      : styleTheme === 'matcha' || styleTheme === 'nordic'
      ? 'bg-[#FAFDF6]/95 border border-emerald-200 shadow-[0_12px_28px_rgba(30,53,36,0.14)]'
      : 'bg-gradient-to-r from-[#FFFDF7] to-[#FEF7E6] dark:from-[#211812]/95 dark:to-[#16121C]/95 border border-amber-400/55 dark:border-amber-500/35 border-b-[3px] border-b-amber-500/60 dark:border-b-[#0A0806] shadow-[0_12px_30px_rgba(180,83,9,0.22)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.62)]';

  const renderDockContent = (fullWidth = false) => (
    <div
      className={`relative flex items-center rounded-2xl p-1.5 pr-3 gap-2.5 transition-all ${dockShellClasses} ${
        fullWidth ? 'w-full justify-between' : ''
      }`}
    >
      {/* Floating merit & 24K gold coin bursts */}
      <div className="pointer-events-none absolute -top-7 left-2 right-0 flex justify-center overflow-visible">
        {floaters.slice(-2).map((f) => (
          <span
            key={f.id}
            className="animate-merit-float absolute text-xs font-extrabold text-amber-600 dark:text-amber-300 whitespace-nowrap drop-shadow-sm"
            style={{ transform: `translateX(${f.offsetX / 2}px)` }}
          >
            {f.text}
          </span>
        ))}
        {justEarnedCoin && (
          <span className="animate-merit-float absolute text-xs font-extrabold text-amber-500 dark:text-amber-300 whitespace-nowrap drop-shadow-sm flex items-center gap-1">
            <GoldCoinIcon size={13} /> +1
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={knockFish}
          aria-label={t('woodenFishTitle', lang)}
          className="relative flex items-center justify-center w-[52px] h-[52px] p-0.5 rounded-xl bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/80 dark:from-[#321B11] dark:via-[#22120C] dark:to-[#160B07] border border-amber-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_12px_rgba(180,83,9,0.22)] hover:brightness-105 active:scale-95 transition-all shrink-0"
        >
          {rippleKey > 0 && (
            <span
              key={rippleKey}
              className="pointer-events-none absolute inset-0 rounded-xl border-2 border-amber-400/85 animate-zen-ripple"
            />
          )}
          <WoodenFishSVG size={46} striking={striking} />
        </button>

        <button
          onClick={() => setIsOpen(true)}
          className="flex flex-col items-start text-left pr-1 min-h-[44px] justify-center group min-w-0"
        >
          <span className="text-xs font-semibold text-amber-800/85 dark:text-amber-200/80 flex items-center gap-1 whitespace-nowrap">
            {!isSignedIn
              ? t('guestMeritBadge', lang)
              : effectiveAutoTap
              ? isOnlineActive
                ? t('bgAutoTapRunning', lang)
                : t('bgAutoTapPaused', lang)
              : t('woodenFishTitle', lang)}
            <Maximize2 size={11} className="opacity-65 group-hover:opacity-100" />
          </span>
          <span className="text-base font-mono font-extrabold tabular-nums text-amber-950 dark:text-amber-100 leading-tight flex items-center gap-1.5">
            <span>{merit.toLocaleString()}</span>
            {autoConvert && <GoldCoinIcon size={15} />}
          </span>
        </button>
      </div>

      {fullWidth && (
        <button
          onClick={knockFish}
          className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-400/35 active:scale-95 transition-all shrink-0"
        >
          +1
        </button>
      )}
    </div>
  );

  const cornerDock =
    compactCorner && !inlineCard && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`fixed z-30 flex items-center transition-all ${
              dockSide === 'left' ? 'left-3.5 sm:left-4' : 'right-3.5 sm:right-4'
            } ${elevateOnMobile ? 'bottom-[82px] md:bottom-4' : 'bottom-4'}`}
          >
            {renderDockContent(false)}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {inlineCard ? renderDockContent(true) : cornerDock}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className={`animate-modal-enter relative w-full max-w-sm rounded-3xl p-6 flex flex-col items-center gap-4 overflow-hidden ${themeCls.modal}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warm Zen Spotlight Halo (pure radial-gradient, zero GPU blur cost) */}
            <div
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(245,158,11,0.24) 0%, transparent 70%)',
              }}
            />

            <div className="relative w-full flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  {t('woodenFishTitle', lang)}
                </h2>
                <div className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                  <Sparkles size={11} />
                  {t(getMeritRankKey(merit), lang)}
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all ${themeCls.iconBtn}`}
                aria-label={t('close', lang)}
              >
                <X size={20} strokeWidth={2.4} />
              </button>
            </div>

            {/* Merit Counter & Gold Conversion Progress */}
            <div className="w-full flex flex-col items-center gap-1.5">
              <div className="text-4xl font-mono font-black tabular-nums bg-clip-text text-transparent bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700 dark:from-amber-200 dark:via-amber-400 dark:to-amber-600">
                {merit.toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                <GoldCoinIcon size={15} />
                <span>
                  {progressToNextCoin} / {MERIT_PER_COIN} → +1 {t('coins', lang)}
                </span>
              </div>
              <div className="w-48 h-2 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden mt-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Sculpted Luxury Temple Pedestal Stage with Dual-Ring Golden Soundwaves & Zen Rhythm Streak */}
            <div className="relative flex items-center justify-center w-60 h-48">
              {/* Zen Rhythm Combo Pill */}
              {tapCombo >= 3 && (
                <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 z-20 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-amber-950 text-[11px] font-black shadow-[0_4px_14px_rgba(245,158,11,0.45)] whitespace-nowrap">
                  {lang === 'zh'
                    ? tapCombo >= 20
                      ? `✦ 禪定圓滿 ×${tapCombo}`
                      : `✦ 心靜連叩 ×${tapCombo}`
                    : `✦ Zen Flow ×${tapCombo}`}
                </div>
              )}

              {/* Dual-ring expanding 24K golden acoustic Zen soundwaves */}
              {rippleKey > 0 && (
                <>
                  <div
                    key={`m-rip-a-${rippleKey}`}
                    className="pointer-events-none absolute w-40 h-40 rounded-full border-2 border-amber-400/80 animate-zen-ripple"
                  />
                  <div
                    key={`m-rip-b-${rippleKey}`}
                    className="pointer-events-none absolute w-32 h-32 rounded-full border border-yellow-200/85 animate-zen-ripple"
                    style={{ animationDelay: '70ms' }}
                  />
                </>
              )}

              {/* Temple carved gold halo ring */}
              <div
                className={`pointer-events-none absolute w-44 h-44 rounded-full border border-dashed border-amber-400/45 transition-all duration-200 ${
                  striking ? 'scale-110 opacity-95' : 'scale-95 opacity-45'
                }`}
              />
              <div
                className={`pointer-events-none absolute w-40 h-40 rounded-full transition-all duration-150 ${
                  striking ? 'scale-105 opacity-75' : 'scale-95 opacity-25'
                }`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(217,119,6,0.08) 58%, transparent 74%)',
                }}
              />

              <div className="pointer-events-none absolute inset-x-0 top-1 z-20 flex justify-center overflow-visible">
                {floaters.map((f) => (
                  <span
                    key={f.id}
                    className={`animate-merit-float absolute font-black whitespace-nowrap drop-shadow ${
                      f.golden
                        ? 'text-base text-yellow-500 dark:text-yellow-300'
                        : 'text-sm text-amber-600 dark:text-amber-300'
                    }`}
                    style={{ left: `calc(50% + ${f.offsetX}px)`, transform: 'translateX(-50%)' }}
                  >
                    {f.text}
                  </span>
                ))}
              </div>

              <button
                onClick={knockFish}
                className="relative w-40 h-40 rounded-full bg-gradient-to-b from-[#FFFDF5] via-[#FEF3C7] to-[#FDE68A]/75 dark:from-[#2C1810] dark:via-[#1F110B] dark:to-[#120A07] border-2 border-amber-400/65 shadow-[0_18px_40px_rgba(180,83,9,0.34),inset_0_2px_0_rgba(255,255,255,0.65),inset_0_-4px_12px_rgba(120,53,15,0.28)] flex items-center justify-center hover:brightness-105 active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <span className="pointer-events-none absolute inset-2 rounded-full border border-amber-500/25 dark:border-amber-300/20" />
                <WoodenFishSVG size={122} striking={striking} />
              </button>
            </div>

            <p className="text-xs text-center text-slate-600 dark:text-slate-400 leading-relaxed">
              {isSignedIn ? t('bgAutoTapHint', lang) : t('guestWoodenFishNote', lang)}
            </p>

            <div className="w-full flex flex-col gap-2.5 pt-1">
              {isSignedIn ? (
                <div className="flex gap-2">
                  <button
                    onClick={onToggleAutoTap}
                    className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                      autoTap
                        ? 'gold-btn'
                        : 'bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    <Repeat size={16} />
                    {autoTap ? t('autoTapOn', lang) : t('autoTapOff', lang)}
                  </button>
                  <button
                    onClick={onToggleBgSound}
                    className={`w-12 min-h-[44px] rounded-xl flex items-center justify-center transition-all shrink-0 ${themeCls.iconBtn}`}
                    title={bgSound ? t('bgSoundOn', lang) : t('bgSoundOff', lang)}
                    aria-label={bgSound ? t('bgSoundOn', lang) : t('bgSoundOff', lang)}
                  >
                    {bgSound ? <Volume2 size={17} /> : <VolumeX size={17} />}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onOpenAccount();
                  }}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${themeCls.primaryBtn}`}
                >
                  <Lock size={15} />
                  {t('guestAutoTapLocked', lang)}
                </button>
              )}

              <button
                onClick={onToggleAutoConvert}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  autoConvert
                    ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 border-b-[3px] border-b-emerald-800 text-white active:border-b-0 active:translate-y-[2px]'
                    : 'bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/[0.12]'
                }`}
              >
                <Sparkles size={16} />
                {autoConvert ? t('autoConvertOn', lang) : t('autoConvertOff', lang)}
              </button>

              {!autoConvert && (
                <button
                  onClick={handleConvertAll}
                  disabled={convertibleCoins <= 0}
                  className="gold-btn w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed transition-all whitespace-nowrap"
                >
                  <GoldCoinIcon size={17} />
                  {convertibleCoins > 0
                    ? `${t('exchangeMerit', lang)} (+${convertibleCoins.toLocaleString()} ${t('coins', lang)})`
                    : t('meritNotEnough', lang)}
                </button>
              )}

              {!inlineCard && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-white/10">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('dockPositionLabel', lang)}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setDockSide('left')}
                      className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                        dockSide === 'left'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <PanelLeft size={13} />
                      {t('dockCornerLeft', lang)}
                    </button>
                    <button
                      onClick={() => setDockSide('right')}
                      className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                        dockSide === 'right'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <PanelRight size={13} />
                      {t('dockCornerRight', lang)}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default React.memo(WoodenFishWidget);
