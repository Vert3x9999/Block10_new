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

/**
 * Sculpted artisan lacquered sandalwood & brushed-gold lotus Wooden Fish SVG.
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
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`transition-transform duration-100 select-none ${
        striking ? 'scale-[0.91]' : 'scale-100'
      }`}
    >
      <defs>
        <radialGradient
          id={`wfWood-${uid}`}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(50 44) rotate(48) scale(64)"
        >
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="28%" stopColor="#D97706" />
          <stop offset="68%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </radialGradient>
        <linearGradient id={`wfGold-${uid}`} x1="25" y1="30" x2="95" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`wfMallet-${uid}`} x1="106" y1="14" x2="66" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>

      {/* Velvet brocade cushion base */}
      <ellipse cx="60" cy="99" rx="40" ry="9" fill="#451A03" opacity="0.45" />
      <ellipse cx="60" cy="96" rx="33" ry="6.5" fill="#78350F" stroke={`url(#wfGold-${uid})`} strokeWidth="1.4" opacity="0.85" />

      {/* Main carved sandalwood body */}
      <path
        d="M22 69C22 43 39 27 63 27C87 27 102 43 102 66C102 85 86 96 61 96C37 96 22 86 22 69Z"
        fill={`url(#wfWood-${uid})`}
        stroke={`url(#wfGold-${uid})`}
        strokeWidth="2.8"
      />

      {/* Carved gold-inlaid lotus & cloud relief */}
      <path
        d="M37 45C46 37 64 36 77 42"
        stroke="#FEF3C7"
        strokeOpacity="0.65"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M32 54C39 48 48 47 56 49"
        stroke="#FDE68A"
        strokeOpacity="0.4"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Delicate gold lotus carving on cheek */}
      <path
        d="M42 79C46 74 52 74 56 79C52 82 46 82 42 79Z"
        stroke="#FDE68A"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <path
        d="M59 80C64 75 72 75 76 80C72 83 64 83 59 80Z"
        stroke="#FDE68A"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />

      {/* Deep resonant acoustic mouth slit + carved eye */}
      <path
        d="M35 67C49 63 67 63 83 69"
        stroke="#290F02"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M37 66.5C50 63.2 66 63.4 81 68.5"
        stroke="#F59E0B"
        strokeOpacity="0.38"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="85" cy="69" r="5.8" fill="#290F02" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.4" />

      {/* Lacquered Rosewood Striker Mallet */}
      <g
        style={{
          transformOrigin: '94px 24px',
          transform: striking ? 'rotate(-26deg) translate(-6px, 9px)' : 'rotate(10deg)',
          transition: 'transform 85ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <line
          x1="108"
          y1="14"
          x2="72"
          y2="34"
          stroke={`url(#wfMallet-${uid})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <circle cx="69" cy="35" r="7.5" fill={`url(#wfGold-${uid})`} stroke="#451A03" strokeWidth="2.2" />
        <circle cx="67" cy="33" r="2.2" fill="#FFFBEB" opacity="0.75" />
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
  const floaterTimersRef = useRef<Set<number>>(new Set());
  const themeCls = getThemeClasses(styleTheme);

  useEffect(() => {
    const timers = floaterTimersRef.current;
    return () => {
      if (strikeTimerRef.current !== null) window.clearTimeout(strikeTimerRef.current);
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

    const phrases = lang === 'zh' ? MERIT_PHRASES_ZH : MERIT_PHRASES_EN;
    const text = phrases[Math.floor(Math.random() * phrases.length)];
    const id = ++floaterIdRef.current;
    const offsetX = Math.floor(Math.random() * 44) - 22;

    setFloaters((prev) => [...prev.slice(-6), { id, text, offsetX }]);
    const timerId = window.setTimeout(() => {
      floaterTimersRef.current.delete(timerId);
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 850);
    floaterTimersRef.current.add(timerId);
  }, [lang, onAddMerit]);

  const handleConvertAll = () => {
    if (convertibleCoins <= 0) return;
    onConvertAllMerit();
    playLevelWinSound();
  };

  const dockShellClasses =
    styleTheme === 'matte'
      ? 'bg-[#FAF8F4]/95 dark:bg-[#1E1C1A]/95 border border-[#D8C5A0]/70 dark:border-[#C59B38]/35 shadow-[0_12px_30px_rgba(28,30,33,0.16)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.6)]'
      : styleTheme === 'prism'
      ? 'bg-white/90 dark:bg-[#13182B]/90 md:backdrop-blur-lg border border-amber-400/45 shadow-[0_12px_32px_rgba(0,0,0,0.45),0_0_20px_rgba(245,158,11,0.18)]'
      : styleTheme === 'sakura'
      ? 'bg-[#FFF9FA]/95 dark:bg-[#231520]/95 border border-rose-300/60 dark:border-rose-300/25 shadow-[0_12px_30px_rgba(217,78,114,0.16)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.6)]'
      : styleTheme === 'cyber'
      ? 'bg-slate-50/95 dark:bg-[#0B1122]/95 border border-cyan-400/45 shadow-[0_12px_30px_rgba(0,229,255,0.16)]'
      : styleTheme === 'imperial'
      ? 'bg-[#FAF5EB]/95 dark:bg-[#18120B]/95 border border-amber-500/50 shadow-[0_12px_32px_rgba(180,120,20,0.22)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.7)]'
      : styleTheme === 'pixel'
      ? 'bg-[#F8FAFC] dark:bg-[#1A2036] border-2 border-slate-500 border-b-[4px] border-b-slate-700'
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
          className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200/70 dark:from-amber-950/70 dark:to-amber-900/35 border border-amber-400/40 hover:brightness-105 active:scale-95 transition-all shrink-0"
        >
          {rippleKey > 0 && (
            <span
              key={rippleKey}
              className="pointer-events-none absolute inset-0 rounded-xl border-2 border-amber-400/80 animate-zen-ripple"
            />
          )}
          <WoodenFishSVG size={42} striking={striking} />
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

            {/* Sculpted Zen Wooden Fish Pedestal Stage */}
            <div className="relative flex items-center justify-center w-56 h-44">
              {rippleKey > 0 && (
                <div
                  key={`m-rip-${rippleKey}`}
                  className="pointer-events-none absolute w-36 h-36 rounded-full border-2 border-amber-400/70 animate-zen-ripple"
                />
              )}
              <div
                className={`pointer-events-none absolute w-40 h-40 rounded-full border border-amber-400/30 transition-all duration-200 ${
                  striking ? 'scale-110 opacity-80' : 'scale-95 opacity-30'
                }`}
              />

              <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center overflow-visible">
                {floaters.map((f) => (
                  <span
                    key={f.id}
                    className="animate-merit-float absolute text-sm font-extrabold text-amber-600 dark:text-amber-300 whitespace-nowrap drop-shadow"
                    style={{ left: `calc(50% + ${f.offsetX}px)`, transform: 'translateX(-50%)' }}
                  >
                    {f.text}
                  </span>
                ))}
              </div>

              <button
                onClick={knockFish}
                className="relative w-36 h-36 rounded-full bg-gradient-to-b from-amber-100/90 to-amber-200/50 dark:from-amber-950/60 dark:to-[#1A120B] border-2 border-amber-400/45 shadow-[0_14px_34px_rgba(180,83,9,0.28),inset_0_2px_0_rgba(255,255,255,0.45)] flex items-center justify-center hover:brightness-105 active:scale-95 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <WoodenFishSVG size={108} striking={striking} />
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
