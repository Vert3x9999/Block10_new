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
 * Museum-grade sculpted temple lacquered rosewood/sandalwood Mokugyo (紫檀鎏金木魚):
 * - Embroidered crimson-and-gold brocade silk cushion with side tassels
 * - Multi-stop hand-rubbed lacquer wood dome + concentric woodgrain lines + specular dome gloss
 * - Carved dorsal double-fish crest + 24K gold-leaf auspicious cloud (`祥雲`) & lotus relief
 * - Deep beveled acoustic resonance chamber + brass-rimmed fish-eye sound port
 * - Articulated rosewood mallet with woven crimson-gold silk tassel & golden strike spark
 */
export const WoodenFishSVG: React.FC<{ size?: number; striking?: boolean }> = ({
  size = 56,
  striking = false,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`transition-transform duration-100 select-none overflow-visible ${
        striking ? 'scale-[0.92]' : 'scale-100'
      }`}
    >
      <defs>
        {/* Multi-stop aged lacquered rosewood / sandalwood dome */}
        <radialGradient
          id={`wfWood-${uid}`}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(56 46) rotate(48) scale(76 66)"
        >
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="16%" stopColor="#F59E0B" />
          <stop offset="44%" stopColor="#B45309" />
          <stop offset="74%" stopColor="#6D240B" />
          <stop offset="100%" stopColor="#2B0B04" />
        </radialGradient>

        {/* Warm lacquer dorsal crest gradient */}
        <linearGradient id={`wfCrest-${uid}`} x1="34" y1="24" x2="72" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#5C1A09" />
        </linearGradient>

        {/* Brushed 24K gold leaf inlay */}
        <linearGradient id={`wfGold-${uid}`} x1="26" y1="28" x2="112" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="32%" stopColor="#FDE047" />
          <stop offset="68%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Embroidered Imperial Crimson Brocade Cushion */}
        <linearGradient id={`wfCushion-${uid}`} x1="24" y1="98" x2="116" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="48%" stopColor="#991B1B" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>

        {/* Rosewood Striker Handle */}
        <linearGradient id={`wfMallet-${uid}`} x1="126" y1="12" x2="78" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="42%" stopColor="#7C2D12" />
          <stop offset="100%" stopColor="#2E0D05" />
        </linearGradient>

        {/* Ivory-Gold Suede Mallet Head */}
        <radialGradient id={`wfHead-${uid}`} cx="0.35" cy="0.3" r="0.72">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>

        {/* Glossy lacquer specular top sheen */}
        <radialGradient id={`wfGloss-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.82" />
          <stop offset="58%" stopColor="#FDE68A" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft temple pedestal ground shadow */}
      <ellipse cx="70" cy="118" rx="48" ry="10.5" fill="#1C0903" opacity="0.46" />

      {/* Embroidered Imperial Crimson-Gold Brocade Cushion (織錦軟墊) */}
      <g>
        {/* Lower cushion bolster */}
        <path
          d="M24 107C24 99 44 95 70 95C96 95 116 99 116 107C116 115 97 120 70 120C43 120 24 115 24 107Z"
          fill={`url(#wfCushion-${uid})`}
          stroke={`url(#wfGold-${uid})`}
          strokeWidth="2.1"
        />
        {/* Brocade gold piping trim */}
        <path
          d="M30 107.5C42 113.5 98 113.5 110 107.5"
          stroke="#FDE68A"
          strokeOpacity="0.78"
          strokeWidth="1.5"
          strokeDasharray="3.5 2.5"
          strokeLinecap="round"
        />
        {/* Left & Right corner gold silk tassels */}
        <circle cx="24" cy="108" r="3.4" fill={`url(#wfGold-${uid})`} stroke="#78350F" strokeWidth="1" />
        <path d="M22.5 111.2L20.5 118.5M24.2 111.5L23.5 119.2M25.6 111.2L26.5 118.2" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="116" cy="108" r="3.4" fill={`url(#wfGold-${uid})`} stroke="#78350F" strokeWidth="1" />
        <path d="M114.4 111.2L113.5 118.2M115.8 111.5L116.5 119.2M117.5 111.2L119.5 118.5" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Carved Dorsal Double-Fish Fin Crest (背脊浮雕魚鰭) */}
      <path
        d="M36 44C39 30 53 23 68 25C62 29 59 33 58 37C50 38 43 40 36 44Z"
        fill={`url(#wfCrest-${uid})`}
        stroke={`url(#wfGold-${uid})`}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Main Sculpted Lacquered Sandalwood Body */}
      <path
        d="M23 76C23 47 43 29 71 29C99 29 117 47 117 73C117 95 98 108 69 108C41 108 23 96 23 76Z"
        fill={`url(#wfWood-${uid})`}
        stroke={`url(#wfGold-${uid})`}
        strokeWidth="2.8"
      />

      {/* Inner beveled gold filigree rim along outer contour */}
      <path
        d="M28.5 75.5C28.5 51 46 34.5 71 34.5C95 34.5 111.5 50.5 111.5 72.5C111.5 91.5 95 102.5 69 102.5C45 102.5 28.5 92 28.5 75.5Z"
        stroke="#FEF3C7"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />

      {/* Organic curved hardwood grain striations */}
      <path
        d="M35 55C48 44 72 41 94 49"
        stroke="#451A03"
        strokeOpacity="0.28"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M31 64C45 55 68 53 91 59"
        stroke="#451A03"
        strokeOpacity="0.22"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Specular curved hand-rubbed lacquer dome sheen */}
      <ellipse
        cx="58"
        cy="45"
        rx="23"
        ry="10"
        transform="rotate(-14 58 45)"
        fill={`url(#wfGloss-${uid})`}
      />

      {/* Carved 24K Gold-Leaf Auspicious Cloud Relief (祥雲雕紋) */}
      <path
        d="M37 52C42 46 51 45 56 49C60 45 69 44 75 48C79 46 86 47 89 51"
        stroke={`url(#wfGold-${uid})`}
        strokeOpacity="0.82"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M41 90C46 85 53 85 58 90C53 93.5 46 93.5 41 90Z"
        stroke="#FDE68A"
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      <path
        d="M61 91C67 85.5 76 85.5 82 91C76 94.8 67 94.8 61 91Z"
        stroke="#FDE68A"
        strokeOpacity="0.62"
        strokeWidth="1.5"
      />
      <path
        d="M84 89C89 85 95 85 99 88.5C95 92 89 92 84 89Z"
        stroke="#FDE68A"
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />

      {/* Deep Resonant Acoustic Mouth Slit + Brass-Rimmed Sound Chamber */}
      <path
        d="M37 74.5C54 69.5 76 69.5 96 76.5"
        stroke="#1E0802"
        strokeWidth="8.2"
        strokeLinecap="round"
      />
      <path
        d="M39 73.2C55 68.8 75 68.9 94 75.2"
        stroke="#F59E0B"
        strokeOpacity="0.48"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Carved circular fish-eye resonance port */}
      <circle cx="98.5" cy="76.5" r="7.5" fill="#1E0802" stroke={`url(#wfGold-${uid})`} strokeWidth="1.9" />
      <circle cx="98.5" cy="76.5" r="3.6" fill="#0C0301" stroke="#B45309" strokeOpacity="0.65" strokeWidth="1" />

      {/* Golden Strike Aura Flash right at Crown Contact Point */}
      {striking && (
        <g opacity="0.95">
          <circle cx="74" cy="31" r="9.5" fill="#FEF08A" opacity="0.5" />
          <path
            d="M74 16L74 22M62 21L66 25M86 21L82 25M57 31L63 31M91 31L85 31"
            stroke="#FEF08A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Articulated Lacquered Rosewood Mallet with Crimson-Gold Tassel */}
      <g
        style={{
          transformOrigin: '108px 25px',
          transform: striking ? 'rotate(-27deg) translate(-7px, 10px)' : 'rotate(10deg)',
          transition: 'transform 80ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Woven crimson silk tassel dangling from handle butt */}
        <path
          d="M126 15C129 21 130 27 128 33"
          stroke="#DC2626"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M126 15C125 22 124 27 125 32"
          stroke="#F59E0B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="126" cy="14.5" r="2.6" fill={`url(#wfGold-${uid})`} />

        {/* Rosewood tapered shaft */}
        <line
          x1="125"
          y1="14.5"
          x2="83"
          y2="37.5"
          stroke={`url(#wfMallet-${uid})`}
          strokeWidth="5.8"
          strokeLinecap="round"
        />
        {/* Golden ferrule collar */}
        <line x1="91.5" y1="32.8" x2="87.5" y2="35" stroke="#FDE047" strokeWidth="6.4" strokeLinecap="butt" />
        {/* Rounded ivory-gold mallet head */}
        <circle cx="79" cy="39" r="8.8" fill={`url(#wfHead-${uid})`} stroke="#5C1A09" strokeWidth="2.1" />
        <ellipse cx="76.5" cy="36.2" rx="3" ry="2" transform="rotate(-25 76.5 36.2)" fill="#FFFFFF" opacity="0.82" />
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
