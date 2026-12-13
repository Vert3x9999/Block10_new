import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Ticket,
  Sparkles,
  Crown,
  Gift,
  Check,
  Info,
  Coins,
  CheckCircle2,
  CircleDot,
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
  getLiveSliceProbabilities,
  getNextSpinCost,
} from '../utils/sanrioGacha';
import { getThemeClasses } from '../utils/themes';
import { playGrandPrizeFanfare, playPetChimeSound, playWheelTickSound } from '../utils/soundEffects';
import GoldCoinIcon from './GoldCoinIcon';
import SanrioLive2DChar from './SanrioLive2DChar';

interface SanrioGachaModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'zh' | 'en';
  styleTheme: StyleThemeId;
  store: SanrioGachaStore;
  coins: number;
  isDeveloper: boolean;
  initialPool?: SanrioCharacterId;
  onSelectPool: (pool: SanrioCharacterId) => void;
  onSpinPool: (pool: SanrioCharacterId) => {
    sliceId: GachaSliceId;
    unlockedFinalPet: boolean;
  } | null;
  onClaimMission: (missionKey: 'login' | 'lines' | 'combo' | 'blocks') => void;
  onExchangeCoinTicket: () => void;
  onEquipCharacterSet: (pool: SanrioCharacterId) => void;
}

const SLICE_COUNT = GACHA_SLICES.length; // 6 slices -> 60 deg each
const SLICE_DEG = 360 / SLICE_COUNT;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSector(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

const SanrioGachaModal: React.FC<SanrioGachaModalProps> = ({
  isOpen,
  onClose,
  lang,
  styleTheme,
  store,
  coins,
  isDeveloper,
  initialPool,
  onSelectPool,
  onSpinPool,
  onClaimMission,
  onExchangeCoinTicket,
  onEquipCharacterSet,
}) => {
  const [activeTab, setActiveTab] = useState<'wheel' | 'missions'>('wheel');
  const [isSpinning, setIsSpinning] = useState(false);
  const [enableTransition, setEnableTransition] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [preSpinClaimed, setPreSpinClaimed] = useState<GachaSliceId[] | null>(null);
  const [justWonSlice, setJustWonSlice] = useState<GachaSliceId | null>(null);
  const [lastResult, setLastResult] = useState<{
    pool: SanrioCharacterId;
    sliceId: GachaSliceId;
    unlockedFinalPet: boolean;
  } | null>(null);
  const [showOdds, setShowOdds] = useState(true);
  const spinTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);

  const selectedPool = store.selectedPool;
  const poolProgress = store.pools[selectedPool] || { claimedSlices: [], finalPetClaimed: false };
  const charMeta = SANRIO_CHARACTER_META[selectedPool];
  const themeCls = getThemeClasses(styleTheme);

  const liveProbs = useMemo(
    () => getLiveSliceProbabilities(poolProgress.claimedSlices),
    [poolProgress.claimedSlices]
  );

  const spinCost = getNextSpinCost(poolProgress.claimedSlices.length);
  const effectiveTickets = isDeveloper ? 999 : store.tickets;
  const isPoolComplete = poolProgress.claimedSlices.length >= SLICE_COUNT;
  const canAffordSpin = spinCost !== null && effectiveTickets >= spinCost;
  const claimableMissions = countClaimableMissions(store.missions);

  useEffect(() => {
    if (isOpen && initialPool && initialPool !== store.selectedPool) {
      onSelectPool(initialPool);
    }
  }, [isOpen, initialPool, store.selectedPool, onSelectPool]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      tickTimersRef.current.forEach((id) => window.clearTimeout(id));
      tickTimersRef.current = [];
    };
  }, []);

  if (!isOpen) return null;

  const handleTriggerSpin = () => {
    if (isSpinning || isPoolComplete || !canAffordSpin) return;

    const snapshotBeforeSpin = [...poolProgress.claimedSlices];
    const outcome = onSpinPool(selectedPool);
    if (!outcome) return;

    setPreSpinClaimed(snapshotBeforeSpin);
    setJustWonSlice(null);
    setLastResult(null);
    setIsSpinning(true);
    setEnableTransition(true);

    const sliceIdx = GACHA_SLICES.findIndex((s) => s.id === outcome.sliceId);
    const sectorCenter = sliceIdx * SLICE_DEG + SLICE_DEG / 2;

    // Guarantee dead-center landing under the 12 o'clock pointer: (sectorCenter + nextAngle) % 360 === 0
    window.requestAnimationFrame(() => {
      setWheelAngle((prev) => {
        const currentMod = ((prev % 360) + 360) % 360;
        const desiredMod = (360 - sectorCenter + 360) % 360;
        const delta = (desiredMod - currentMod + 360) % 360;
        return prev + 5 * 360 + delta;
      });
    });

    // Subtle mechanical ticks synced with 2.4s deceleration curve
    tickTimersRef.current.forEach((id) => window.clearTimeout(id));
    tickTimersRef.current = [120, 260, 420, 620, 860, 1140, 1480, 1880, 2220].map((ms, idx) =>
      window.setTimeout(() => playWheelTickSound(idx), ms)
    );

    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      setPreSpinClaimed(null);
      setJustWonSlice(outcome.sliceId);
      setLastResult({ pool: selectedPool, ...outcome });
      if (outcome.sliceId === 'background' || outcome.unlockedFinalPet) {
        playGrandPrizeFanfare();
      } else {
        playPetChimeSound(selectedPool);
      }
    }, 2460);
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 md:backdrop-blur-md p-2.5 sm:p-4"
      onClick={() => !isSpinning && onClose()}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-3xl max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prominent Top-Right Close Button */}
        <button
          type="button"
          disabled={isSpinning}
          onClick={onClose}
          aria-label={lang === 'zh' ? '關閉星願轉盤' : 'Close Star Wheel'}
          className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-all disabled:opacity-40 ${themeCls.iconBtn}`}
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 pr-20 sm:pr-24 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-pink-500">
                <Sparkles size={13} />
                <span>{lang === 'zh' ? '三麗鷗家族精品抽獎' : 'Sanrio Boutique Wheel'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black flex items-center gap-2">
                <span>{lang === 'zh' ? '星願輪盤盲盒館' : 'Sanrio Star Wheel'}</span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-sm font-black ${themeCls.subSurface}`}>
                <Ticket size={16} className="text-pink-500" />
                <span>{isDeveloper ? '∞' : store.tickets}</span>
                <span className="text-[11px] opacity-70">{lang === 'zh' ? '星願券' : 'Tickets'}</span>
              </div>
              <div className={`hidden sm:flex px-3 py-1.5 rounded-xl items-center gap-1.5 text-sm font-black ${themeCls.subSurface}`}>
                <GoldCoinIcon size={16} />
                <span>{coins.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Sub-Tabs: Wheel vs Missions */}
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setActiveTab('wheel')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'wheel' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <Sparkles size={15} />
              <span>{lang === 'zh' ? '自選角色獎池' : 'Character Pools'}</span>
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setActiveTab('missions')}
              className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'missions' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <Ticket size={15} />
              <span>{lang === 'zh' ? '每日領券任務' : 'Ticket Missions'}</span>
              {claimableMissions > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black leading-none">
                  {claimableMissions}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto visible-scrollbar p-4 sm:p-6 space-y-4">
          {activeTab === 'wheel' ? (
            <>
              {/* 8 Selectable Character Pool Tabs */}
              <div>
                <div className="text-[11px] font-bold opacity-70 mb-2 flex items-center justify-between">
                  <span>
                    {lang === 'zh'
                      ? '步驟 1 · 選擇你想攻略的角色限定池（共 8 池，每池 6 抽必完抽送 Live2D 寵物！）'
                      : 'Step 1 · Pick a Character Pool (6 non-repeating draws = Guaranteed Live2D Pet!)'}
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto visible-scrollbar pb-2">
                  {SANRIO_CHARACTER_IDS.map((cid) => {
                    const meta = SANRIO_CHARACTER_META[cid];
                    const prog = store.pools[cid] || { claimedSlices: [], finalPetClaimed: false };
                    const isSelected = cid === selectedPool;
                    return (
                      <button
                        key={cid}
                        type="button"
                        disabled={isSpinning}
                        onClick={() => {
                          onSelectPool(cid);
                          setEnableTransition(false);
                          setWheelAngle(0);
                          setPreSpinClaimed(null);
                          setJustWonSlice(null);
                          setLastResult(null);
                        }}
                        className={`shrink-0 w-[86px] sm:w-[96px] p-2 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                          isSelected
                            ? 'border-pink-500 bg-pink-500/10 shadow-md scale-[1.02]'
                            : `${themeCls.card} opacity-85 hover:opacity-100`
                        }`}
                      >
                        <div className="relative">
                          <SanrioLive2DChar
                            charId={cid}
                            animated={isSelected}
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

              {/* Main Stage: Wheel Left + Escalating Info & Final Prize Right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                {/* Left: 6-Slice Roulette */}
                <div className="flex flex-col items-center">
                  <div className="relative w-[256px] h-[256px] sm:w-[290px] sm:h-[290px] flex items-center justify-center">
                    {/* Top Pointer Triangle */}
                    <div
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: '12px solid transparent',
                        borderRight: '12px solid transparent',
                        borderTop: `22px solid ${charMeta.accentHex}`,
                      }}
                    />

                    {/* Outer Bezel */}
                    <div
                      className="w-full h-full rounded-full p-2.5 shadow-xl border-4"
                      style={{
                        borderColor: charMeta.accentHex,
                        background: `linear-gradient(135deg, ${charMeta.accentHex}30, rgba(255,255,255,0.2))`,
                      }}
                    >
                      <div
                        className="w-full h-full rounded-full overflow-hidden shadow-inner"
                        style={{
                          transform: `rotate(${wheelAngle}deg)`,
                          transition: enableTransition
                            ? 'transform 2400ms cubic-bezier(0.12, 0.88, 0.18, 1)'
                            : 'none',
                          willChange: isSpinning ? 'transform' : 'auto',
                        }}
                      >
                        <svg viewBox="0 0 240 240" className="w-full h-full">
                          {GACHA_SLICES.map((slice, idx) => {
                            const startAngle = idx * SLICE_DEG;
                            const endAngle = startAngle + SLICE_DEG;
                            const midAngle = startAngle + SLICE_DEG / 2;
                            const visualClaimed = preSpinClaimed ?? poolProgress.claimedSlices;
                            const claimed = visualClaimed.includes(slice.id);
                            const isWinner = !isSpinning && justWonSlice === slice.id;
                            const textPos = polarToCartesian(120, 120, 74, midAngle);
                            const badgePos = polarToCartesian(120, 120, 99, midAngle);
                            return (
                              <g key={slice.id} opacity={isWinner ? 1 : claimed ? 0.52 : 1}>
                                <path
                                  d={describeSector(120, 120, 118, startAngle, endAngle)}
                                  fill={slice.color}
                                  stroke={isWinner ? '#FEF08A' : 'rgba(255,255,255,0.82)'}
                                  strokeWidth={isWinner ? '4' : '2'}
                                />
                                <text
                                  x={textPos.x}
                                  y={textPos.y}
                                  fill="#FFFFFF"
                                  fontSize="9.5"
                                  fontWeight="900"
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                                >
                                  {slice.isGrand
                                    ? lang === 'zh'
                                      ? '1% 頭獎'
                                      : '1% GRAND'
                                    : slice.id === 'board'
                                    ? lang === 'zh'
                                      ? '角色棋盤'
                                      : 'Board'
                                    : slice.id === 'blocks'
                                    ? lang === 'zh'
                                      ? '角色方塊'
                                      : 'Blocks'
                                    : slice.id === 'title'
                                    ? lang === 'zh'
                                      ? '專屬稱號'
                                      : 'Title'
                                    : slice.id === 'ticket_refund'
                                    ? '+1券·功德'
                                    : '+500金幣'}
                                </text>
                                {claimed && !isWinner && (
                                  <g transform={`translate(${badgePos.x}, ${badgePos.y})`}>
                                    <circle r="7" fill="rgba(16,185,129,0.95)" stroke="#fff" strokeWidth="1.2" />
                                    <text
                                      fill="#FFFFFF"
                                      fontSize="8.5"
                                      fontWeight="900"
                                      textAnchor="middle"
                                      dominantBaseline="middle"
                                    >
                                      ✓
                                    </text>
                                  </g>
                                )}
                                {slice.isGrand && !claimed && (
                                  <text
                                    x={badgePos.x}
                                    y={badgePos.y}
                                    fill="#FEF08A"
                                    fontSize="11"
                                    fontWeight="900"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                  >
                                    ★
                                  </text>
                                )}
                              </g>
                            );
                          })}
                          <circle cx="120" cy="120" r="117" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
                        </svg>
                      </div>
                    </div>

                    {/* Center Spin Hub */}
                    <button
                      type="button"
                      disabled={isSpinning || isPoolComplete || !canAffordSpin}
                      onClick={handleTriggerSpin}
                      className={`absolute z-10 w-[86px] h-[86px] rounded-full border-4 border-white shadow-xl flex flex-col items-center justify-center transition-all active:scale-95 disabled:cursor-not-allowed ${
                        isPoolComplete
                          ? 'bg-emerald-600 text-white'
                          : canAffordSpin
                          ? 'bg-slate-900 text-white hover:scale-105'
                          : 'bg-slate-400 text-white opacity-90'
                      }`}
                    >
                      {isPoolComplete ? (
                        <>
                          <Check size={22} strokeWidth={3} />
                          <span className="text-[10px] font-black">{lang === 'zh' ? '全制霸' : 'DONE'}</span>
                        </>
                      ) : isSpinning ? (
                        <span className="text-xs font-black">{lang === 'zh' ? '轉動中' : 'SPIN'}</span>
                      ) : (
                        <>
                          <span className="text-xs font-black tracking-tight">
                            {lang === 'zh' ? '立即抽獎' : 'SPIN'}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-300 mt-0.5">
                            <Ticket size={12} /> {spinCost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Escalating Cost Ladder */}
                  <div className="flex items-center gap-1.5 mt-3">
                    {GACHA_ESCALATING_COSTS.map((cost, idx) => {
                      const done = idx < poolProgress.claimedSlices.length;
                      const current = idx === poolProgress.claimedSlices.length;
                      return (
                        <div
                          key={idx}
                          className={`px-2 py-1 rounded-lg text-[10px] font-black border transition-all ${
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

                {/* Right: Final Prize + Result + Live Odds */}
                <div className="flex flex-col gap-3">
                  {/* Final Prize Showcase Card */}
                  <div className={`p-3.5 rounded-2xl border-2 flex items-center gap-3 ${themeCls.subSurface}`}>
                    <SanrioLive2DChar
                      charId={selectedPool}
                      mood={poolProgress.finalPetClaimed ? 'happy' : 'idle'}
                      animated
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                        <Crown size={11} />
                        <span>{lang === 'zh' ? '最終賞 · 全抽完必得 Live2D 原版寵物' : 'Final Prize · Complete All 6'}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black mt-1">
                        {lang === 'zh' ? `${charMeta.nameZh} Live2D 角落伴玩` : `${charMeta.nameEn} Live2D Pet`}
                      </h3>
                      <p className="text-[11px] opacity-80 leading-snug">
                        {poolProgress.finalPetClaimed
                          ? lang === 'zh'
                            ? '已解鎖！可至「主題風格衣櫃」換上，在棋盤角落伴玩與隨指尖互動！'
                            : 'Unlocked! Equip inside Wardrobe to play with your Live2D companion!'
                          : lang === 'zh'
                          ? `剩餘 ${SLICE_COUNT - poolProgress.claimedSlices.length} 格未抽 · 本格不重複抽完即送！`
                          : `${SLICE_COUNT - poolProgress.claimedSlices.length} draws remaining · zero duplicates!`}
                      </p>
                      {(isDeveloper ||
                        poolProgress.finalPetClaimed ||
                        poolProgress.claimedSlices.some(
                          (s) => s === 'background' || s === 'board' || s === 'blocks' || s === 'title'
                        )) && (
                        <button
                          type="button"
                          onClick={() => onEquipCharacterSet(selectedPool)}
                          className={`mt-2 px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${themeCls.primaryBtn}`}
                        >
                          <Sparkles size={13} />
                          <span>
                            {isDeveloper || poolProgress.finalPetClaimed
                              ? lang === 'zh'
                                ? `一鍵裝備「${charMeta.nameZh}」整套`
                                : 'Equip Full Set'
                              : lang === 'zh'
                              ? `一鍵套用「${charMeta.nameZh}」已擁有部件`
                              : 'Equip Owned Parts'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Latest Draw Celebration Result */}
                  {lastResult && resultDef && (
                    <div className="animate-modal-enter p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-pink-500/15 to-purple-500/15 border-2 border-pink-400/50 flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-black text-pink-600 dark:text-pink-300">
                        <Gift size={15} />
                        <span>
                          {resultDef.isGrand
                            ? lang === 'zh'
                              ? '✨ 恭喜中 1% 超級頭獎！！'
                              : '✨ 1% GRAND PRIZE!!'
                            : lang === 'zh'
                            ? '獲得獎勵！'
                            : 'Reward Unlocked!'}
                        </span>
                      </div>
                      <div className="text-sm font-black">
                        {lang === 'zh' ? resultDef.labelZh : resultDef.labelEn}
                        {lastResult.unlockedFinalPet && (
                          <span className="ml-2 text-amber-600 dark:text-amber-300">
                            + 👑 {lang === 'zh' ? `${charMeta.nameZh} Live2D 原版寵物！` : `${charMeta.nameEn} Live2D Pet!`}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Quick Spin or Insufficient Tickets Prompt */}
                  {!isPoolComplete && !canAffordSpin && (
                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/35 flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-rose-700 dark:text-rose-200">
                        {lang === 'zh'
                          ? `下次轉動需 ${spinCost} 張星願券（目前 ${store.tickets} 張）`
                          : `Need ${spinCost} tickets for next spin (have ${store.tickets})`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('missions')}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-500 text-white font-black text-xs hover:bg-rose-600"
                      >
                        {lang === 'zh' ? '去做任務領券' : 'Get Tickets'}
                      </button>
                    </div>
                  )}

                  {/* Transparent Probability Disclosure */}
                  <div className={`p-3.5 rounded-2xl border ${themeCls.card}`}>
                    <button
                      type="button"
                      onClick={() => setShowOdds((s) => !s)}
                      className="w-full flex items-center justify-between text-xs font-black"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Info size={14} className="text-sky-500" />
                        {lang === 'zh' ? '公平機率公示（抽走不放回 · 即時動態權重）' : 'Live Probability Disclosure (No Repeats)'}
                      </span>
                      <span className="opacity-60">{showOdds ? '▲' : '▼'}</span>
                    </button>

                    {showOdds && (
                      <div className="mt-2.5 space-y-1.5">
                        {liveProbs.map(({ slice, claimed, livePct }) => (
                          <div
                            key={slice.id}
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px] ${
                              claimed ? 'opacity-45 line-through' : ''
                            } ${themeCls.subSurface}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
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
          ) : (
            /* Daily Ticket Missions + Coin Exchange Tab */
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl ${themeCls.subSurface} flex items-start gap-3`}>
                <Ticket size={22} className="text-pink-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm sm:text-base font-black">
                    {lang === 'zh'
                      ? '親民配速任務 · 每日穩定拿券收集喜歡的角色'
                      : 'Paced Daily Missions · Earn Star Tickets Every Day'}
                  </h3>
                  <p className="text-xs opacity-80 mt-0.5">
                    {lang === 'zh'
                      ? '每日完成 4 項簡單遊戲目標最多領 4 張星願券，另開放每日限量金幣兌換 1 張，維持收集驚喜感又不肝！'
                      : 'Complete 4 chill daily tasks for up to 4 tickets plus 1 daily coin exchange.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {missionsList.map((m) => (
                  <div
                    key={m.key}
                    className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${themeCls.card}`}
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

              {/* Daily 1-time Coin Exchange */}
              <div className={`p-4 rounded-2xl border-2 border-amber-400/40 flex flex-wrap items-center justify-between gap-3 ${themeCls.card}`}>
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
                    disabled={coins < GACHA_COIN_TICKET_PRICE}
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
        </div>
      </div>
    </div>
  );
};

export default SanrioGachaModal;
