import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ticket,
  Sparkles,
  Crown,
  Gift,
  Check,
  Info,
  Coins,
  CheckCircle2,
  CircleDot,
  Calendar,
  Award,
  Layers,
} from 'lucide-react';
import {
  GachaSliceId,
  SanrioCharacterId,
  SanrioGachaStore,
  StyleThemeId,
} from '../types';
import {
  GACHA_COIN_TICKET_PRICE,
  GACHA_ESCALATING_COSTS,
  SANRIO_CHARACTER_IDS,
} from '../constants';
import {
  GACHA_SLICES,
  SANRIO_CHARACTER_META,
  countClaimableMissions,
  countCompletedSanrioPools,
  getLiveSliceProbabilities,
  getNextSpinCost,
  isAllSanrioPoolsComplete,
} from '../utils/sanrioGacha';
import { getThemeClasses } from '../utils/themes';
import {
  ALLSTARS_PREVIEW_HEAD_URLS,
  getSanrioAllTileUrls,
} from '../utils/sanrioBlockIcons';
import { retryImageOnError } from '../utils/sanrioPreloader';
import {
  playGrandPrizeFanfare,
  playPetChimeSound,
  playWheelTickSound,
} from '../utils/soundEffects';
import GoldCoinIcon from './GoldCoinIcon';
import SanrioLive2DChar from './SanrioLive2DChar';
import PlayerTitleBadge from './PlayerTitleBadge';

interface SanrioGachaViewProps {
  onBack: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  styleTheme: StyleThemeId;
  store: SanrioGachaStore;
  coins: number;
  isDeveloper: boolean;
  initialPool?: SanrioCharacterId;
  initialTab?: 'machine' | 'missions' | 'collector';
  onSelectPool: (pool: SanrioCharacterId) => void;
  onSpinPool: (pool: SanrioCharacterId) => {
    sliceId: GachaSliceId;
    unlockedFinalPet: boolean;
  } | null;
  onClaimMission: (missionKey: 'login' | 'lines' | 'combo' | 'blocks') => void;
  onExchangeCoinTicket: () => void;
  onEquipCharacterSet: (pool: SanrioCharacterId) => void;
  onEquipAllStarsSet: () => void;
  onOpenCalendar?: () => void;
}

type GachaAnimPhase = 'idle' | 'crank' | 'tumble' | 'drop' | 'crack';

const CAPSULE_POSITIONS: readonly { left: string; top: string; rot: number; anim: string }[] = [
  { left: '19%', top: '34%', rot: -18, anim: 'gacha-capsule-tumble-a' },
  { left: '49%', top: '26%', rot: 14, anim: 'gacha-capsule-tumble-b' },
  { left: '68%', top: '42%', rot: 26, anim: 'gacha-capsule-tumble-c' },
  { left: '26%', top: '60%', rot: -8, anim: 'gacha-capsule-tumble-b' },
  { left: '53%', top: '57%', rot: 19, anim: 'gacha-capsule-tumble-a' },
  { left: '70%', top: '66%', rot: -22, anim: 'gacha-capsule-tumble-c' },
];

const CapsuleBall: React.FC<{
  color: string;
  sizeClass?: string;
  className?: string;
  isGrand?: boolean;
}> = ({ color, sizeClass = 'w-11 h-11', className = '', isGrand = false }) => (
  <div
    className={`relative rounded-full shadow-[0_6px_14px_rgba(15,23,42,0.28)] border-2 border-white/85 overflow-hidden select-none ${sizeClass} ${className}`}
  >
    {/* Top colored dome */}
    <div
      className="absolute inset-x-0 top-0 h-1/2"
      style={{
        background: `linear-gradient(155deg, ${color}, ${color}dd)`,
      }}
    />
    {/* Bottom translucent pearl shell */}
    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-white/95 to-slate-100/95" />
    {/* Center seam */}
    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] bg-slate-900/20" />
    {/* Glossy specular highlight */}
    <div className="absolute top-1.5 left-2 w-[34%] h-[22%] rounded-full bg-white/75 -rotate-18" />
    {isGrand && (
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-amber-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
        ★
      </span>
    )}
  </div>
);

const SanrioGachaView: React.FC<SanrioGachaViewProps> = ({
  onBack,
  lang,
  uiMode,
  styleTheme,
  store,
  coins,
  isDeveloper,
  initialPool,
  initialTab = 'machine',
  onSelectPool,
  onSpinPool,
  onClaimMission,
  onExchangeCoinTicket,
  onEquipCharacterSet,
  onEquipAllStarsSet,
  onOpenCalendar,
}) => {
  const [activeTab, setActiveTab] = useState<'machine' | 'missions' | 'collector'>(initialTab);
  const [animPhase, setAnimPhase] = useState<GachaAnimPhase>('idle');
  const [dispensingColor, setDispensingColor] = useState<string>('#F59E0B');
  const [pendingSlice, setPendingSlice] = useState<{
    pool: SanrioCharacterId;
    sliceId: GachaSliceId;
    unlockedFinalPet: boolean;
  } | null>(null);
  const [lastResult, setLastResult] = useState<{
    pool: SanrioCharacterId;
    sliceId: GachaSliceId;
    unlockedFinalPet: boolean;
  } | null>(null);
  const [showOdds, setShowOdds] = useState(true);
  const timersRef = useRef<number[]>([]);

  const selectedPool = store.selectedPool;
  const poolProgress = store.pools[selectedPool] || { claimedSlices: [], finalPetClaimed: false };
  const charMeta = SANRIO_CHARACTER_META[selectedPool];
  const themeCls = getThemeClasses(styleTheme, uiMode);

  const liveProbs = useMemo(
    () => getLiveSliceProbabilities(poolProgress.claimedSlices),
    [poolProgress.claimedSlices]
  );

  const completedPoolsCount = useMemo(
    () => (isDeveloper ? 8 : countCompletedSanrioPools(store)),
    [store, isDeveloper]
  );
  const allEightComplete = isDeveloper || isAllSanrioPoolsComplete(store);

  const spinCost = getNextSpinCost(poolProgress.claimedSlices.length);
  const effectiveTickets = isDeveloper ? 999 : store.tickets;
  const isPoolComplete = poolProgress.claimedSlices.length >= GACHA_SLICES.length;
  const isDispensing = animPhase !== 'idle';
  const canAffordSpin = spinCost !== null && effectiveTickets >= spinCost;
  const claimableMissions = countClaimableMissions(store.missions);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (initialPool && initialPool !== store.selectedPool) {
      onSelectPool(initialPool);
    }
  }, [initialPool, store.selectedPool, onSelectPool]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => () => clearTimers(), []);

  // Remaining capsules shown visually inside the crystal dome!
  const remainingDomeSlices = useMemo(() => {
    const claimedSet = new Set(poolProgress.claimedSlices);
    // While actively dispensing before crack reveal, keep the winning capsule visually in transit
    return GACHA_SLICES.map((s, idx) => ({
      slice: s,
      pos: CAPSULE_POSITIONS[idx % CAPSULE_POSITIONS.length],
      present:
        !claimedSet.has(s.id) ||
        (isDispensing && pendingSlice?.sliceId === s.id && animPhase === 'crank'),
    }));
  }, [poolProgress.claimedSlices, isDispensing, pendingSlice, animPhase]);

  const handleTurnCrank = () => {
    if (isDispensing || isPoolComplete || !canAffordSpin) return;
    const outcome = onSpinPool(selectedPool);
    if (!outcome) return;

    const def = GACHA_SLICES.find((s) => s.id === outcome.sliceId);
    setDispensingColor(def?.color ?? '#EC4899');
    setPendingSlice({ pool: selectedPool, ...outcome });
    setLastResult(null);
    clearTimers();

    // 4-phase mechanical capsule machine sequence (~2.25s total)
    setAnimPhase('crank');
    const tickTimes = [60, 220, 420, 620, 820, 1020, 1260];
    tickTimes.forEach((ms, i) => {
      timersRef.current.push(window.setTimeout(() => playWheelTickSound(i), ms));
    });

    timersRef.current.push(
      window.setTimeout(() => setAnimPhase('tumble'), 320),
      window.setTimeout(() => setAnimPhase('drop'), 1280),
      window.setTimeout(() => {
        setAnimPhase('crack');
        if (outcome.sliceId === 'background' || outcome.unlockedFinalPet) {
          playGrandPrizeFanfare();
        } else {
          playPetChimeSound(selectedPool);
        }
        setLastResult({ pool: selectedPool, ...outcome });
      }, 1780),
      window.setTimeout(() => {
        setAnimPhase('idle');
        setPendingSlice(null);
      }, 2450)
    );
  };

  const resultDef = lastResult
    ? GACHA_SLICES.find((s) => s.id === lastResult.sliceId)
    : null;

  const missionsList = [
    {
      key: 'login' as const,
      title: lang === 'zh' ? '每日登入報到禮' : 'Daily Check-In Gift',
      progressText: '1 / 1',
      done: true,
      claimed: store.missions.loginClaimed,
    },
    {
      key: 'lines' as const,
      title: lang === 'zh' ? '今日累積消除 3 條行列' : 'Clear 3 Lines Today',
      progressText: `${Math.min(3, store.missions.linesClearedToday)} / 3`,
      done: store.missions.linesClearedToday >= 3,
      claimed: store.missions.linesMissionClaimed,
    },
    {
      key: 'combo' as const,
      title: lang === 'zh' ? '達成一次連擊 (Combo ×2+) 或每日挑戰' : 'Hit Combo 2+ or Play Daily',
      progressText: store.missions.comboOrDailyDone ? '1 / 1' : '0 / 1',
      done: store.missions.comboOrDailyDone,
      claimed: store.missions.comboMissionClaimed,
    },
    {
      key: 'blocks' as const,
      title: lang === 'zh' ? '今日穩健放置 15 組方塊' : 'Place 15 Shapes Today',
      progressText: `${Math.min(15, store.missions.blocksPlacedToday)} / 15`,
      done: store.missions.blocksPlacedToday >= 15,
      claimed: store.missions.blocksMissionClaimed,
    },
  ];

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {/* Dedicated Celebratory All-8 Sanrio Gacha Hall Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
        style={{
          background:
            'linear-gradient(160deg, #D5F2FF 0%, #FFFDF7 48%, #FFE3F1 84%, #EDE9FE 100%)',
        }}
      >
        <img
          src="/themes/gacha-machine-bg.webp"
          alt=""
          decoding="async"
          className="hidden md:block absolute inset-0 w-full h-full object-cover object-center opacity-95"
        />
        <div
          className="md:hidden absolute inset-x-0 bottom-0 h-[56dvh] flex items-end justify-center overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 34%, black 68%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 34%, black 68%)',
          }}
        >
          <img
            src="/themes/gacha-machine-bg.webp"
            alt=""
            decoding="async"
            className="w-[120%] max-w-none h-auto object-contain object-bottom opacity-95"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background: themeCls.isDark
              ? 'radial-gradient(circle at 50% 45%, rgba(15,23,42,0.55), rgba(9,13,28,0.78))'
              : 'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.42), rgba(255,248,252,0.18))',
          }}
        />
      </div>

      {/* Foreground Content Workspace */}
      <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 flex flex-col gap-4 sm:gap-5">
        {/* Top Pavilion Header */}
        <header className={`rounded-3xl p-3.5 sm:p-5 flex flex-col gap-3 ${themeCls.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                disabled={isDispensing}
                onClick={onBack}
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 disabled:opacity-45 ${themeCls.iconBtn}`}
                aria-label={lang === 'zh' ? '返回主畫面' : 'Back to Home'}
              >
                <ArrowLeft size={20} />
              </button>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-pink-500">
                  <Sparkles size={13} />
                  <span>{lang === 'zh' ? '官方三麗鷗聯名轉蛋館' : 'Sanrio Official Gacha Pavilion'}</span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black truncate">
                  {lang === 'zh' ? '三麗鷗星願轉蛋機' : 'Sanrio Star Capsule Machine'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveTab('collector')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-black border transition-all ${
                  allEightComplete
                    ? 'bg-gradient-to-r from-amber-300/30 via-pink-400/25 to-sky-400/25 border-pink-400 text-rose-700 dark:text-pink-200'
                    : themeCls.subSurface
                }`}
              >
                <Crown size={15} className="text-amber-500 fill-amber-400" />
                <span>
                  {completedPoolsCount}/8 {lang === 'zh' ? '全制霸' : 'Collected'}
                </span>
              </button>

              <div className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-black ${themeCls.subSurface}`}>
                <Ticket size={16} className="text-pink-500" />
                <span>{isDeveloper ? '∞' : store.tickets}</span>
                <span className="hidden sm:inline text-[11px] opacity-70">
                  {lang === 'zh' ? '星願券' : 'Tickets'}
                </span>
              </div>

              <div className={`hidden sm:flex px-3 py-1.5 rounded-xl items-center gap-1.5 text-sm font-black ${themeCls.subSurface}`}>
                <GoldCoinIcon size={16} />
                <span>{coins.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* 3 Sub-Tabs */}
          <div className="flex gap-2 overflow-x-auto visible-scrollbar pb-0.5">
            <button
              type="button"
              disabled={isDispensing}
              onClick={() => setActiveTab('machine')}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'machine' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <Sparkles size={15} />
              <span>{lang === 'zh' ? '轉蛋機台 (8 池)' : 'Capsule Machine'}</span>
            </button>

            <button
              type="button"
              disabled={isDispensing}
              onClick={() => setActiveTab('missions')}
              className={`shrink-0 relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'missions' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <Ticket size={15} />
              <span>{lang === 'zh' ? '領取星願券' : 'Star Tickets'}</span>
              {claimableMissions > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black leading-none">
                  {claimableMissions}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isDispensing}
              onClick={() => setActiveTab('collector')}
              className={`shrink-0 relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'collector'
                  ? 'bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white shadow-md'
                  : themeCls.iconBtn
              }`}
            >
              <Crown size={15} />
              <span>{lang === 'zh' ? '全系列典藏賞 (8/8)' : 'All-8 Grand Reward'}</span>
            </button>
          </div>
        </header>

        {activeTab === 'machine' && (
          <>
            {/* 8 Selectable Character Pool Ribbon */}
            <div className={`rounded-3xl p-3.5 sm:p-4 ${themeCls.card}`}>
              <div className="text-[11px] font-extrabold opacity-75 mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {lang === 'zh'
                    ? '選擇限定角色轉蛋機（不重複抽選・每台 6 抽完抽必贈該角色 Live2D 寵物！）'
                    : 'Choose a Character Capsule Machine (6 non-repeating capsules = Guaranteed Live2D Pet!)'}
                </span>
                <span className="text-pink-600 dark:text-pink-300 font-black">
                  {lang === 'zh'
                    ? `集齊 8 台解鎖「三麗鷗星耀全明星」全套典藏！（目前 ${completedPoolsCount}/8）`
                    : `Finish all 8 pools for All-Stars Grand Set (${completedPoolsCount}/8)`}
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto visible-scrollbar pb-1.5">
                {SANRIO_CHARACTER_IDS.map((cid) => {
                  const meta = SANRIO_CHARACTER_META[cid];
                  const prog = store.pools[cid] || { claimedSlices: [], finalPetClaimed: false };
                  const isSelected = cid === selectedPool;
                  return (
                    <button
                      key={cid}
                      type="button"
                      disabled={isDispensing}
                      onClick={() => {
                        onSelectPool(cid);
                        setLastResult(null);
                      }}
                      className={`shrink-0 w-[86px] sm:w-[98px] p-2 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                        isSelected
                          ? 'border-pink-500 bg-pink-500/10 shadow-md scale-[1.02]'
                          : `${themeCls.subSurface} opacity-85 hover:opacity-100`
                      }`}
                    >
                      <div className="relative">
                        <SanrioLive2DChar
                          charId={cid}
                          animated={isSelected}
                          mood={prog.finalPetClaimed ? 'happy' : 'idle'}
                          className="w-12 h-12"
                        />
                        {prog.finalPetClaimed && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center shadow">
                            <Crown size={11} />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-black truncate w-full text-center">
                        {lang === 'zh' ? meta.nameZh : meta.nameEn}
                      </span>
                      <span
                        className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-none"
                        style={{
                          backgroundColor: `${meta.accentHex}22`,
                          color: meta.accentHex,
                        }}
                      >
                        {prog.claimedSlices.length}/6
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Showcase Grid: 2.5D Capsule Machine Left + Prizes & Live Odds Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
              {/* LEFT: 2.5D Boutique Capsule Machine Stage */}
              <div className={`lg:col-span-6 rounded-3xl p-4 sm:p-6 flex flex-col items-center ${themeCls.card}`}>
                {/* Machine Cabinet Banner */}
                <div
                  className="px-4 py-1.5 rounded-full text-xs font-black text-white shadow-sm mb-3 flex items-center gap-1.5"
                  style={{
                    background: `linear-gradient(120deg, ${charMeta.accentHex}, ${charMeta.secondaryHex})`,
                  }}
                >
                  <Sparkles size={13} />
                  <span>
                    {lang === 'zh'
                      ? `${charMeta.nameZh}．限定精品轉蛋機`
                      : `${charMeta.nameEn} Capsule Machine`}
                  </span>
                </div>

                {/* 2.5D Gacha Capsule Machine Graphic */}
                <div className="relative w-full max-w-[320px] flex flex-col items-center select-none">
                  {/* Perched Live2D Companion on Top Crown of Machine */}
                  <div className="relative z-20 -mb-5">
                    <SanrioLive2DChar
                      charId={selectedPool}
                      mood={animPhase === 'crack' || isPoolComplete ? 'happy' : 'idle'}
                      animated
                      className="w-20 h-20 drop-shadow-md"
                    />
                  </div>

                  {/* Crystal Glass Dome holding remaining capsules */}
                  <div
                    className="relative w-[228px] h-[228px] sm:w-[248px] sm:h-[248px] rounded-full border-[5px] overflow-hidden shadow-[inset_0_-18px_32px_rgba(255,255,255,0.65),0_14px_32px_rgba(15,23,42,0.16)]"
                    style={{
                      borderColor: charMeta.accentHex,
                      background: `radial-gradient(circle at 35% 28%, rgba(255,255,255,0.92), ${charMeta.secondaryHex}55 62%, ${charMeta.accentHex}35 100%)`,
                    }}
                  >
                    {/* Glass Specular Curved Glint */}
                    <div className="pointer-events-none absolute top-4 left-6 w-16 h-8 rounded-full bg-white/75 -rotate-25 z-20" />
                    <div className="pointer-events-none absolute bottom-3 inset-x-6 h-5 rounded-full bg-white/35 z-10" />

                    {/* Capsules inside dome */}
                    {isPoolComplete && !isDispensing ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5">
                        <Crown size={38} className="text-amber-400 fill-amber-400 mb-1.5 drop-shadow" />
                        <span className="text-sm font-black text-amber-700 dark:text-amber-200">
                          {lang === 'zh' ? '全數扭出完畢！' : 'All 6 Capsules Drawn!'}
                        </span>
                        <span className="text-[11px] opacity-75 mt-0.5">
                          {lang === 'zh' ? '已領取全部外觀與寵物' : 'Full set unlocked'}
                        </span>
                      </div>
                    ) : (
                      remainingDomeSlices.map(
                        ({ slice, pos, present }) =>
                          present && (
                            <div
                              key={slice.id}
                              className={`absolute ${
                                animPhase === 'tumble' || animPhase === 'crank' ? pos.anim : ''
                              }`}
                              style={{
                                left: pos.left,
                                top: pos.top,
                                transform: `rotate(${pos.rot}deg)`,
                              }}
                            >
                              <CapsuleBall
                                color={slice.color}
                                sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                                isGrand={slice.isGrand}
                              />
                            </div>
                          )
                      )
                    )}
                  </div>

                  {/* Pastel Arcade Cabinet Neck + Chrome Crank Rotary Knob + Dispenser Tray */}
                  <div
                    className="relative -mt-4 z-10 w-[248px] sm:w-[270px] rounded-3xl p-4 border-4 shadow-[0_14px_28px_rgba(15,23,42,0.22),0_6px_0_rgba(15,23,42,0.18)] flex flex-col items-center gap-3"
                    style={{
                      borderColor: charMeta.accentHex,
                      background: `linear-gradient(170deg, #FFFFFF 0%, ${charMeta.secondaryHex}55 100%)`,
                    }}
                  >
                    <div className="w-full flex items-center justify-between gap-3">
                      {/* Chrome Rotary Crank Dial */}
                      <button
                        type="button"
                        disabled={isDispensing || isPoolComplete || !canAffordSpin}
                        onClick={handleTurnCrank}
                        className={`relative w-16 h-16 rounded-full border-4 border-white shadow-lg flex items-center justify-center transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed ${
                          isDispensing ? 'gacha-crank-spin' : 'hover:scale-105'
                        }`}
                        style={{
                          background:
                            'radial-gradient(circle at 35% 30%, #F8FAFC, #CBD5E1 65%, #94A3B8 100%)',
                        }}
                        aria-label={lang === 'zh' ? '轉動轉蛋旋鈕' : 'Turn Capsule Crank'}
                      >
                        <div className="w-11 h-3 rounded-full bg-gradient-to-b from-slate-700 to-slate-900 border border-white/60 shadow-inner" />
                        <div className="absolute w-3.5 h-3.5 rounded-full bg-white shadow" />
                      </button>

                      {/* Primary Dispense CTA */}
                      <button
                        type="button"
                        disabled={isDispensing || isPoolComplete || !canAffordSpin}
                        onClick={handleTurnCrank}
                        className={`flex-1 min-h-[54px] px-3 py-2 rounded-2xl font-black text-sm flex flex-col items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                          isPoolComplete
                            ? 'bg-emerald-600 text-white'
                            : canAffordSpin
                            ? 'text-white border-b-4 border-black/25 hover:brightness-110'
                            : 'bg-slate-400 text-white'
                        }`}
                        style={
                          !isPoolComplete && canAffordSpin
                            ? { background: `linear-gradient(135deg, ${charMeta.accentHex}, #EC4899)` }
                            : undefined
                        }
                      >
                        {isPoolComplete ? (
                          <span className="inline-flex items-center gap-1">
                            <Check size={16} strokeWidth={3} />
                            {lang === 'zh' ? '本台已制霸' : 'Completed'}
                          </span>
                        ) : isDispensing ? (
                          <span>
                            {animPhase === 'crank'
                              ? lang === 'zh'
                                ? '旋轉扭出中…'
                                : 'Turning…'
                              : animPhase === 'tumble'
                              ? lang === 'zh'
                                ? '轉蛋滾動中…'
                                : 'Tumbling…'
                              : animPhase === 'drop'
                              ? lang === 'zh'
                                ? '掉落取物口…'
                                : 'Dropping…'
                              : lang === 'zh'
                              ? '開獎揭曉！'
                              : 'Opening!'}
                          </span>
                        ) : (
                          <>
                            <span>{lang === 'zh' ? '扭一顆轉蛋！' : 'TURN CRANK!'}</span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-black/20 px-2 py-0.5 rounded-full mt-0.5">
                              <Ticket size={11} /> {spinCost}{' '}
                              {lang === 'zh' ? '星願券' : 'Tickets'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Capsule Catch Chute & Crack Reveal Tray */}
                    <div className="w-full h-[64px] rounded-2xl bg-slate-900/88 border-2 border-slate-700/80 shadow-inner relative flex items-center justify-center overflow-visible">
                      {animPhase === 'drop' && (
                        <div className="gacha-capsule-drop">
                          <CapsuleBall
                            color={dispensingColor}
                            sizeClass="w-12 h-12"
                            isGrand={pendingSlice?.sliceId === 'background'}
                          />
                        </div>
                      )}
                      {animPhase === 'crack' && (
                        <div className="relative flex items-center justify-center">
                          {/* Starburst */}
                          <div className="gacha-starburst-pop absolute -inset-4 rounded-full bg-gradient-to-r from-amber-300/75 via-pink-400/75 to-sky-300/75 blur-[1px]" />
                          {/* Split Capsule Halves */}
                          <div className="relative w-12 h-12">
                            <div
                              className="gacha-capsule-crack-top absolute inset-x-0 top-0 h-1/2 rounded-t-full border-2 border-white"
                              style={{ backgroundColor: dispensingColor }}
                            />
                            <div className="gacha-capsule-crack-bottom absolute inset-x-0 bottom-0 h-1/2 rounded-b-full bg-white border-2 border-slate-200" />
                            <Sparkles
                              size={20}
                              className="gacha-starburst-pop absolute inset-0 m-auto text-amber-300 drop-shadow"
                            />
                          </div>
                        </div>
                      )}
                      {animPhase === 'idle' && (
                        <span className="text-[11px] font-bold text-slate-400 tracking-wide">
                          {lang === 'zh' ? '▼ 轉蛋掉出口 ▼' : '▼ DISPENSER TRAY ▼'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Escalating Cost Ladder */}
                <div className="flex items-center gap-1.5 mt-4 flex-wrap justify-center">
                  {GACHA_ESCALATING_COSTS.map((cost, idx) => {
                    const done = idx < poolProgress.claimedSlices.length;
                    const current = idx === poolProgress.claimedSlices.length;
                    return (
                      <div
                        key={idx}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-black border transition-all ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-300 line-through opacity-75'
                            : current
                            ? 'bg-pink-500 text-white border-pink-600 shadow-sm scale-105'
                            : `${themeCls.subSurface} opacity-65`
                        }`}
                      >
                        {cost}
                        {lang === 'zh' ? '券' : 'T'}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT: Final Prize + Celebration Result + Probability Disclosure */}
              <div className="lg:col-span-6 flex flex-col gap-3.5">
                {/* Latest Draw Celebration Card */}
                {lastResult && resultDef && (
                  <div className="animate-modal-enter rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-amber-500/18 via-pink-500/18 to-sky-500/18 border-2 border-pink-400/65 shadow-lg flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-pink-600 dark:text-pink-300">
                      <Gift size={16} />
                      <span>
                        {resultDef.isGrand
                          ? lang === 'zh'
                            ? '✨ 恭喜扭出 1% 超級頭獎！！'
                            : '✨ 1% GRAND PRIZE CAPSULE!!'
                          : lang === 'zh'
                          ? '🎉 轉蛋開獎成功！'
                          : '🎉 Capsule Unlocked!'}
                      </span>
                    </div>
                    <div className="text-base sm:text-lg font-black flex flex-wrap items-center gap-2">
                      <span>{lang === 'zh' ? resultDef.labelZh : resultDef.labelEn}</span>
                      {lastResult.sliceId === 'title' && (
                        <PlayerTitleBadge titleId={lastResult.pool} lang={lang} size="md" />
                      )}
                      {lastResult.unlockedFinalPet && (
                        <span className="text-amber-600 dark:text-amber-300">
                          + 👑 {lang === 'zh' ? `${charMeta.nameZh} Live2D 原版寵物！` : `${charMeta.nameEn} Live2D Pet!`}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Final Prize Showcase + Character Framed Title Preview */}
                <div className={`rounded-3xl p-4 sm:p-5 flex flex-col gap-3 ${themeCls.card}`}>
                  <div className="flex items-center gap-3.5">
                    <SanrioLive2DChar
                      charId={selectedPool}
                      mood={poolProgress.finalPetClaimed ? 'happy' : 'idle'}
                      animated
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/25 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                        <Crown size={11} />
                        <span>
                          {lang === 'zh'
                            ? '最終賞 · 完抽 6 顆必贈 Live2D 原版寵物'
                            : 'Final Prize · Complete All 6 Capsules'}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black mt-1">
                        {lang === 'zh'
                          ? `${charMeta.nameZh} Live2D 伴玩寵物 (${charMeta.skillNameZh})`
                          : `${charMeta.nameEn} Live2D Pet (${charMeta.skillNameEn})`}
                      </h3>
                      <p className="text-[11px] opacity-80 leading-snug">
                        {lang === 'zh' ? charMeta.skillDescZh : charMeta.skillDescEn}
                      </p>
                    </div>
                  </div>

                  {/* Character Ornate Framed Title Preview inside the Pool! */}
                  <div className={`p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2 ${themeCls.subSurface}`}>
                    <span className="text-xs font-extrabold opacity-80">
                      {lang === 'zh' ? '池內含角色外框稱號：' : 'Framed Title Included:'}
                    </span>
                    <PlayerTitleBadge titleId={selectedPool} lang={lang} size="sm" />
                  </div>

                  {(isDeveloper ||
                    poolProgress.finalPetClaimed ||
                    poolProgress.claimedSlices.some(
                      (s) => s === 'background' || s === 'board' || s === 'blocks'
                    )) && (
                    <button
                      type="button"
                      onClick={() => onEquipCharacterSet(selectedPool)}
                      className={`w-full min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-black inline-flex items-center justify-center gap-1.5 ${themeCls.primaryBtn}`}
                    >
                      <Sparkles size={14} />
                      <span>
                        {isDeveloper || poolProgress.finalPetClaimed
                          ? lang === 'zh'
                            ? `一鍵套用「${charMeta.nameZh}」整套外觀`
                            : `Equip Full ${charMeta.nameEn} Look`
                          : lang === 'zh'
                          ? `一鍵套用「${charMeta.nameZh}」已擁有外觀部件`
                          : `Equip Owned ${charMeta.nameEn} Parts`}
                      </span>
                    </button>
                  )}
                </div>

                {/* Insufficient Tickets Prompt */}
                {!isPoolComplete && !canAffordSpin && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/12 border-2 border-rose-400/40 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-rose-700 dark:text-rose-200">
                      {lang === 'zh'
                        ? `本顆轉蛋需 ${spinCost} 張星願券（目前 ${store.tickets} 張）`
                        : `Need ${spinCost} tickets for next capsule (have ${store.tickets})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('missions')}
                      className="shrink-0 px-3.5 py-2 rounded-xl bg-rose-500 text-white font-black text-xs hover:bg-rose-600"
                    >
                      {lang === 'zh' ? '前往領券' : 'Get Tickets'}
                    </button>
                  </div>
                )}

                {/* Transparent Probability Disclosure */}
                <div className={`p-4 rounded-3xl ${themeCls.card}`}>
                  <button
                    type="button"
                    onClick={() => setShowOdds((s) => !s)}
                    className="w-full flex items-center justify-between text-xs font-black"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Info size={14} className="text-sky-500" />
                      {lang === 'zh'
                        ? '轉蛋機公平機率公示（抽走不放回 · 即時權重）'
                        : 'Live Capsule Probability (No Repeats)'}
                    </span>
                    <span className="opacity-60">{showOdds ? '▲' : '▼'}</span>
                  </button>

                  {showOdds && (
                    <div className="mt-2.5 space-y-1.5">
                      {liveProbs.map(({ slice, claimed, livePct }) => (
                        <div
                          key={slice.id}
                          className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-[11px] ${
                            claimed ? 'opacity-45 line-through' : ''
                          } ${themeCls.subSurface}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-white/60"
                              style={{ backgroundColor: slice.color }}
                            />
                            <span className="font-extrabold truncate">
                              {lang === 'zh' ? slice.labelZh : slice.labelEn}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono font-bold">
                            <span className="opacity-60">
                              {lang === 'zh' ? `原${slice.baseWeight}%` : `Base ${slice.baseWeight}%`}
                            </span>
                            <span className="text-pink-600 dark:text-pink-300 font-black min-w-[46px] text-right">
                              {claimed ? '✓' : `${livePct}%`}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'missions' && (
          <div className={`rounded-3xl p-4 sm:p-6 space-y-4 ${themeCls.card}`}>
            <div className={`p-4 rounded-2xl ${themeCls.subSurface} flex flex-wrap items-center justify-between gap-3`}>
              <div className="flex items-start gap-3">
                <Ticket size={22} className="text-pink-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm sm:text-base font-black">
                    {lang === 'zh'
                      ? '星願券入手途徑 · 每日任務 ＋ 簽到月領 5 張'
                      : 'Earn Star Wish Tickets · Daily Missions & Monthly Check-In'}
                  </h3>
                  <p className="text-xs opacity-80 mt-0.5">
                    {lang === 'zh'
                      ? '完成 4 項日常任務最高每日領 4 張，日常簽到每月平均分配贈 5 張（第 6 / 12 / 18 / 24 / 30 次），亦可每日金幣限換 1 張！'
                      : 'Complete 4 daily tasks + earn 5 evenly spaced tickets/month in Daily Check-In + 1 daily coin exchange.'}
                  </p>
                </div>
              </div>
              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1.5 shrink-0"
                >
                  <Calendar size={14} />
                  <span>{lang === 'zh' ? '開啟簽到曆' : 'Check-In'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {missionsList.map((m) => (
                <div
                  key={m.key}
                  className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${themeCls.subSurface}`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-black truncate">{m.title}</div>
                    <div className="text-xs font-mono opacity-75 mt-1">
                      {lang === 'zh' ? '進度' : 'Progress'}: {m.progressText}
                    </div>
                  </div>
                  {m.claimed ? (
                    <span className="shrink-0 px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-black inline-flex items-center gap-1">
                      <CheckCircle2 size={14} /> {lang === 'zh' ? '已領取' : 'Claimed'}
                    </span>
                  ) : m.done ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(m.key)}
                      className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1 ${themeCls.primaryBtn}`}
                    >
                      <Ticket size={13} /> +1
                    </button>
                  ) : (
                    <span className="shrink-0 px-3 py-2 rounded-xl bg-slate-500/10 text-xs font-bold opacity-60 inline-flex items-center gap-1">
                      <CircleDot size={13} /> {lang === 'zh' ? '進行中' : 'In Progress'}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Daily Coin Exchange */}
            <div className={`p-4 rounded-2xl border-2 border-amber-400/45 flex flex-wrap items-center justify-between gap-3 ${themeCls.subSurface}`}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/20 flex items-center justify-center shrink-0">
                  <Coins size={22} className="text-amber-500" />
                </div>
                <div>
                  <div className="text-sm font-black">
                    {lang === 'zh' ? '每日金幣特惠兌換（限 1 次）' : 'Daily Coin Ticket Exchange (1/Day)'}
                  </div>
                  <div className="text-xs opacity-75">
                    {lang === 'zh'
                      ? `花費 ${GACHA_COIN_TICKET_PRICE} 金幣換取 1 張星願券`
                      : `Trade ${GACHA_COIN_TICKET_PRICE} Coins for 1 Star Ticket`}
                  </div>
                </div>
              </div>
              {store.missions.coinExchangeBought ? (
                <span className="px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-black">
                  {lang === 'zh' ? '今日已兌換 ✓' : 'Exchanged Today ✓'}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!isDeveloper && coins < GACHA_COIN_TICKET_PRICE}
                  onClick={onExchangeCoinTicket}
                  className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-45 ${themeCls.primaryBtn}`}
                >
                  <GoldCoinIcon size={14} />
                  <span>{GACHA_COIN_TICKET_PRICE}</span>
                  <span>→ +1</span>
                  <Ticket size={13} />
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'collector' && (
          <div className={`rounded-3xl p-4 sm:p-6 space-y-5 ${themeCls.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-400/20 via-pink-400/25 to-amber-400/20 border border-pink-400/45 text-[11px] font-black text-rose-600 dark:text-pink-300">
                  <Crown size={12} />
                  <span>{lang === 'zh' ? '全系列 8 角色集齊賞 · 終極典藏' : 'ALL-8 GRAND COLLECTOR REWARD'}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black mt-1">
                  {lang === 'zh'
                    ? '三麗鷗．星耀全明星典藏套組'
                    : 'Sanrio Starlight All-Stars Collector Set'}
                </h2>
                <p className="text-xs sm:text-sm opacity-80 mt-0.5">
                  {lang === 'zh'
                    ? '完成全 8 台角色轉蛋機（共 48 抽完抽）即自動永久解鎖：集結 8 位官方明星的典藏背景、珍珠金耀棋盤、8 角色動態眨眼方塊，以及虹彩外框典藏稱號！'
                    : 'Complete all 8 Sanrio capsule machines to unlock the All-Stars celebration backdrop, pearl-gold board, 8 blinking hero tiles & prismatic collector title!'}
                </p>
              </div>

              {allEightComplete && (
                <button
                  type="button"
                  onClick={onEquipAllStarsSet}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all inline-flex items-center gap-2 shrink-0"
                >
                  <Sparkles size={16} />
                  <span>{lang === 'zh' ? '一鍵套用全明星外觀' : 'Equip All-Stars Look'}</span>
                </button>
              )}
            </div>

            {/* 4 Collector Rewards Preview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Framed Collector Title */}
              <div className={`p-4 rounded-2xl flex flex-col gap-2.5 ${themeCls.subSurface}`}>
                <div className="flex items-center gap-1.5 text-xs font-black opacity-80">
                  <Award size={15} className="text-pink-500" />
                  <span>{lang === 'zh' ? '1. 虹彩星耀全明星典藏稱號（個人檔案裝備）' : '1. Prismatic Collector Title'}</span>
                </div>
                <div className="py-1">
                  <PlayerTitleBadge titleId="sanrio_allstars" lang={lang} size="md" />
                </div>
                <p className="text-[11px] opacity-75">
                  {lang === 'zh'
                    ? '專屬動態虹彩流光外框，點綴 8 位三麗鷗明星代表寶石徽記！'
                    : 'Animated prismatic frame featuring gem accents for all 8 Sanrio icons.'}
                </p>
              </div>

              {/* 2. All-8 Character Blocks */}
              <div className={`p-4 rounded-2xl flex flex-col gap-2.5 ${themeCls.subSurface}`}>
                <div className="flex items-center gap-1.5 text-xs font-black opacity-80">
                  <Layers size={15} className="text-sky-500" />
                  <span>{lang === 'zh' ? '2. 集結 8 位角色動態方塊 ＆ 珍珠金框棋盤' : '2. All-8 Blinking Hero Blocks & Pearl-Gold Board'}</span>
                </div>
                <div className="flex items-center justify-between gap-1 bg-white/75 dark:bg-slate-900/65 p-2 rounded-xl border border-pink-200/70">
                  {ALLSTARS_PREVIEW_HEAD_URLS.map((url) => (
                    <img
                      key={url}
                      src={url}
                      alt=""
                      className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
                      onError={retryImageOnError}
                    />
                  ))}
                </div>
                <p className="text-[11px] opacity-75">
                  {lang === 'zh'
                    ? '盤面 8 種幾何色塊完美對應 8 位官方角色大頭方塊，還會自然眨眼與微笑！'
                    : 'Every block shape hue maps 1-to-1 to an official blinking Sanrio hero tile!'}
                </p>
              </div>
            </div>

            {/* 3. Celebration Backdrop Preview + 8-Pool Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-5 rounded-2xl overflow-hidden border-2 border-amber-300/75 shadow-md">
                <img
                  src="/themes/sanrio_allstars-bg.webp"
                  alt="Sanrio Starlight All-Stars Backdrop"
                  className="w-full aspect-video object-cover"
                />
              </div>

              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-black">
                  <span>{lang === 'zh' ? '8 大轉蛋池集齊進度' : '8-Machine Collection Progress'}</span>
                  <span className="font-mono text-pink-600 dark:text-pink-300">
                    {completedPoolsCount} / 8
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SANRIO_CHARACTER_IDS.map((cid) => {
                    const meta = SANRIO_CHARACTER_META[cid];
                    const prog = store.pools[cid] || { claimedSlices: [], finalPetClaimed: false };
                    const done = isDeveloper || prog.finalPetClaimed || prog.claimedSlices.length >= 6;
                    return (
                      <button
                        key={`check-${cid}`}
                        type="button"
                        onClick={() => {
                          onSelectPool(cid);
                          setActiveTab('machine');
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                          done
                            ? 'border-emerald-400 bg-emerald-500/12'
                            : `${themeCls.subSurface} hover:border-pink-400/60`
                        }`}
                      >
                        <img
                          src={getSanrioAllTileUrls(cid)[0]}
                          alt={meta.nameZh}
                          className="w-8 h-8 object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-black truncate">
                            {lang === 'zh' ? meta.nameZh : meta.nameEn}
                          </div>
                          <div className="text-[10px] font-mono font-bold opacity-75">
                            {done ? (lang === 'zh' ? '✓ 完成' : '✓ Done') : `${prog.claimedSlices.length}/6`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SanrioGachaView;
