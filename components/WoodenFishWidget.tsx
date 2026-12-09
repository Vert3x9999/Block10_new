import React, { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Coins,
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
import { t } from '../utils/translations';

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
}

interface FloatingWord {
  id: number;
  text: string;
  offsetX: number;
}

const MERIT_PHRASES_ZH = [
  '功德 +1',
  '功德 +1',
  '功德 +1',
  '煩惱 -1',
  '手穩 +1',
  '連擊運 +1',
  '心態 +1',
];

const MERIT_PHRASES_EN = [
  'Merit +1',
  'Merit +1',
  'Merit +1',
  'Stress -1',
  'Focus +1',
  'Luck +1',
  'Zen +1',
];

const getMeritRankKey = (merit: number): string => {
  if (merit >= 1000) return 'rank4';
  if (merit >= 300) return 'rank3';
  if (merit >= 100) return 'rank2';
  if (merit >= 25) return 'rank1';
  return 'rank0';
};

const WoodenFishSVG: React.FC<{ size?: number; striking?: boolean }> = ({
  size = 56,
  striking = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`transition-transform duration-100 select-none ${
      striking ? 'scale-90' : 'scale-100'
    }`}
  >
    <ellipse cx="60" cy="98" rx="38" ry="10" fill="#78350F" opacity="0.35" />
    <path
      d="M24 68C24 44 40 28 63 28C86 28 100 43 100 66C100 84 85 95 62 95C39 95 24 85 24 68Z"
      fill="url(#woodGrad)"
      stroke="#92400E"
      strokeWidth="3.5"
    />
    <path
      d="M36 66C48 63 66 63 82 68"
      stroke="#451A03"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <circle cx="84" cy="68" r="5.5" fill="#451A03" />
    <path
      d="M44 46C52 41 64 40 74 44"
      stroke="#FDE68A"
      strokeWidth="2.5"
      strokeLinecap="round"
      opacity="0.55"
    />
    <path
      d="M36 55C41 52 46 51 52 52"
      stroke="#FDE68A"
      strokeWidth="2"
      strokeLinecap="round"
      opacity="0.4"
    />
    <g
      style={{
        transformOrigin: '92px 26px',
        transform: striking ? 'rotate(-24deg) translate(-6px, 8px)' : 'rotate(12deg)',
        transition: 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <line
        x1="106"
        y1="16"
        x2="72"
        y2="34"
        stroke="#B45309"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="69" cy="35" r="7" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
    </g>
    <defs>
      <radialGradient
        id="woodGrad"
        cx="0"
        cy="0"
        r="1"
        gradientUnits="userSpaceOnUse"
        gradientTransform="translate(54 46) rotate(45) scale(58)"
      >
        <stop stopColor="#F59E0B" />
        <stop offset="0.55" stopColor="#D97706" />
        <stop offset="1" stopColor="#92400E" />
      </radialGradient>
    </defs>
  </svg>
);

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
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [manualStriking, setManualStriking] = useState(false);
  const [floaters, setFloaters] = useState<FloatingWord[]>([]);
  const [dockSide, setDockSide] = useState<'right' | 'left'>(() => {
    try {
      return localStorage.getItem('blockfit-wf-dock-side') === 'left' ? 'left' : 'right';
    } catch {
      return 'right';
    }
  });
  const floaterIdRef = useRef(0);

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

  const knockFish = useCallback(() => {
    playWoodenFishSound();
    onAddMerit(1);
    setManualStriking(true);
    setTimeout(() => setManualStriking(false), 110);

    const phrases = lang === 'zh' ? MERIT_PHRASES_ZH : MERIT_PHRASES_EN;
    const text = phrases[Math.floor(Math.random() * phrases.length)];
    const id = ++floaterIdRef.current;
    const offsetX = Math.floor(Math.random() * 44) - 22;

    setFloaters((prev) => [...prev.slice(-6), { id, text, offsetX }]);
    setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  }, [lang, onAddMerit]);

  const handleConvertAll = () => {
    if (convertibleCoins <= 0) return;
    onConvertAllMerit();
    playLevelWinSound();
  };

  // Render pinned bottom-right / bottom-left corner dock directly on document.body
  // so scroll/overflow ancestors NEVER cause vertical jitter or displacement.
  const cornerDock =
    compactCorner && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`fixed z-30 flex items-center ${
              dockSide === 'left' ? 'left-4' : 'right-4'
            }`}
            style={{
              bottom: 'max(16px, env(safe-area-inset-bottom))',
              transform: 'translate3d(0, 0, 0)',
              willChange: 'transform',
            }}
          >
            <div className="relative flex items-center bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/15 rounded-2xl shadow-xl p-1.5 pr-2.5 gap-2">
              <div className="pointer-events-none absolute -top-7 left-2 right-0 flex justify-center overflow-visible">
                {floaters.slice(-2).map((f) => (
                  <span
                    key={f.id}
                    className="animate-merit-float absolute text-xs font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap drop-shadow-sm"
                    style={{ transform: `translateX(${f.offsetX / 2}px)` }}
                  >
                    {f.text}
                  </span>
                ))}
                {justEarnedCoin && (
                  <span className="animate-merit-float absolute text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap drop-shadow-sm">
                    +1 {t('coins', lang)}
                  </span>
                )}
              </div>

              <button
                onClick={knockFish}
                aria-label={t('woodenFishTitle', lang)}
                className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 active:scale-95 transition-transform"
              >
                <WoodenFishSVG size={36} striking={striking} />
              </button>

              <button
                onClick={() => setIsOpen(true)}
                className="flex flex-col items-start text-left pr-1 min-h-[44px] justify-center group"
              >
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 whitespace-nowrap">
                  {!isSignedIn
                    ? t('guestMeritBadge', lang)
                    : effectiveAutoTap
                    ? isOnlineActive
                      ? t('bgAutoTapRunning', lang)
                      : t('bgAutoTapPaused', lang)
                    : t('merit', lang)}
                  <Maximize2 size={10} className="opacity-60 group-hover:opacity-100" />
                </span>
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 leading-tight flex items-center gap-1">
                  {merit.toLocaleString()}
                  {autoConvert && <Coins size={11} className="text-amber-500" />}
                </span>
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {cornerDock}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-sm bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {t('woodenFishTitle', lang)}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t(getMeritRankKey(merit), lang)} · {t('meritTotal', lang)}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={t('close', lang)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="text-4xl font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {merit.toLocaleString()}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <Coins size={12} className="text-amber-500" />
                <span>
                  {progressToNextCoin} / {MERIT_PER_COIN} → +1 {t('coins', lang)}
                </span>
              </div>
            </div>

            <div className="relative flex items-center justify-center w-52 h-40">
              <div
                className={`pointer-events-none absolute w-36 h-36 rounded-full border-2 border-amber-400/50 transition-all duration-200 ${
                  striking ? 'scale-125 opacity-80' : 'scale-95 opacity-0'
                }`}
              />

              <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center overflow-visible">
                {floaters.map((f) => (
                  <span
                    key={f.id}
                    className="animate-merit-float absolute text-sm font-bold text-amber-600 dark:text-amber-300 whitespace-nowrap"
                    style={{ left: `calc(50% + ${f.offsetX}px)`, transform: 'translateX(-50%)' }}
                  >
                    {f.text}
                  </span>
                ))}
              </div>

              <button
                onClick={knockFish}
                className="w-36 h-36 rounded-full bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center hover:bg-amber-100/70 dark:hover:bg-amber-950/50 active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <WoodenFishSVG size={104} striking={striking} />
              </button>
            </div>

            <p className="text-xs text-center text-slate-500 dark:text-slate-400 leading-relaxed">
              {isSignedIn ? t('bgAutoTapHint', lang) : t('guestWoodenFishNote', lang)}
            </p>

            <div className="w-full flex flex-col gap-2.5 pt-1">
              {/* Row 1: Background Auto-Accumulate (Account-Only!) + Sound Mute */}
              {isSignedIn ? (
                <div className="flex gap-2">
                  <button
                    onClick={onToggleAutoTap}
                    className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                      autoTap
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Repeat size={16} />
                    {autoTap ? t('autoTapOn', lang) : t('autoTapOff', lang)}
                  </button>
                  <button
                    onClick={onToggleBgSound}
                    className="w-12 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors shrink-0"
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
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Lock size={15} />
                  {t('guestAutoTapLocked', lang)}
                </button>
              )}

              {/* Row 2: Auto-Convert Merit -> Coins Toggle */}
              <button
                onClick={onToggleAutoConvert}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  autoConvert
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Sparkles size={16} />
                {autoConvert ? t('autoConvertOn', lang) : t('autoConvertOff', lang)}
              </button>

              {/* Row 3: One-Click Convert All Remaining Merit (when manual mode is selected) */}
              {!autoConvert && (
                <button
                  onClick={handleConvertAll}
                  disabled={convertibleCoins <= 0}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Coins size={16} />
                  {convertibleCoins > 0
                    ? `${t('exchangeMerit', lang)} (+${convertibleCoins.toLocaleString()} ${t('coins', lang)})`
                    : t('meritNotEnough', lang)}
                </button>
              )}

              {/* Row 4: Stable Corner Dock Side Switcher (Bottom-Left vs Bottom-Right) */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('dockPositionLabel', lang)}
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setDockSide('left')}
                    className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                      dockSide === 'left'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <PanelLeft size={13} />
                    {t('dockCornerLeft', lang)}
                  </button>
                  <button
                    onClick={() => setDockSide('right')}
                    className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                      dockSide === 'right'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <PanelRight size={13} />
                    {t('dockCornerRight', lang)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default WoodenFishWidget;
