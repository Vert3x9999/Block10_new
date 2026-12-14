import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  RotateCw,
  Image as ImageIcon,
  LayoutGrid,
} from 'lucide-react';
import {
  GachaSliceId,
  PetSkinMode,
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
  GachaRarity,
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
  onOpenCompanionStudio?: (charId?: SanrioCharacterId, skin?: PetSkinMode) => void;
}

type GachaAnimPhase = 'idle' | 'crank' | 'tumble' | 'drop' | 'crack';

interface TankCapsuleBody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  omega: number;
  r: number;
  color: string;
  isGrand: boolean;
  rarity: GachaRarity;
  sliceId: GachaSliceId;
}

const TANK_W = 248;
const TANK_H = 194;
const CAPSULE_RADIUS = 29;

const RARITY_BADGE_STYLE: Record<GachaRarity, string> = {
  LR: 'bg-gradient-to-r from-amber-400 via-pink-500 to-rose-500 text-white shadow-sm ring-1 ring-amber-200/80',
  UR: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm',
  SSR: 'bg-gradient-to-r from-violet-500 to-sky-500 text-white shadow-sm',
  SR: 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white',
  R: 'bg-emerald-500 text-white',
  N: 'bg-slate-500 text-white',
};

/**
 * Photorealistic 2-Tone Split Japanese Gachapon Polycarbonate Capsule (6 Big Prize Spheres Only!)
 */
const CapsuleBall: React.FC<{
  color: string;
  sizePx?: number;
  className?: string;
  isGrand?: boolean;
  rarity?: GachaRarity;
}> = ({ color, sizePx = 58, className = '', isGrand = false, rarity }) => (
  <div
    className={`relative rounded-full select-none overflow-hidden ${className}`}
    style={{
      width: `${sizePx}px`,
      height: `${sizePx}px`,
      boxShadow: isGrand
        ? '0 6px 16px rgba(245, 158, 11, 0.58), inset 0 -4px 7px rgba(15, 23, 42, 0.28), 0 0 0 2.5px #FDE047'
        : '0 5px 12px rgba(15, 23, 42, 0.24), inset 0 -4px 7px rgba(15, 23, 42, 0.2), 0 0 0 2px rgba(255,255,255,0.9)',
    }}
  >
    {/* Top Translucent Polycarbonate Colored Shell */}
    <div
      className="absolute inset-x-0 top-0 h-[52%]"
      style={{
        background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.72) 0%, ${color}ee 42%, ${color} 100%)`,
      }}
    />
    {/* Bottom Pearl Frosted Translucent Hemisphere with Soft Enclosed Prize Silhouette */}
    <div
      className="absolute inset-x-0 bottom-0 h-[48%]"
      style={{
        background:
          'radial-gradient(circle at 50% 62%, #FFFFFF 0%, #F1F5F9 58%, #CBD5E1 100%)',
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[44%] h-[44%] rounded-full opacity-25"
        style={{ backgroundColor: color }}
      />
    </div>
    {/* Brushed Equator Clasp Rim & Micro Seam */}
    <div
      className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[4px]"
      style={{
        background: isGrand
          ? 'linear-gradient(90deg, #F59E0B, #FEF08A, #D97706)'
          : 'linear-gradient(90deg, rgba(148,163,184,0.35), rgba(255,255,255,0.9), rgba(148,163,184,0.45))',
        boxShadow: 'inset 0 1px 0 rgba(0,0,0,0.22)',
      }}
    />
    {/* Dual Curved Studio Glass Specular Glints */}
    <div
      className="pointer-events-none absolute top-[11%] left-[15%] w-[36%] h-[20%] rounded-full bg-white/80"
      style={{ transform: 'rotate(-22deg)' }}
    />
    <div
      className="pointer-events-none absolute top-[28%] right-[16%] w-[14%] h-[11%] rounded-full bg-white/55"
    />
    {rarity && (
      <span
        className={`absolute inset-x-0 bottom-[13%] text-center text-[9.5px] font-black tracking-tight leading-none ${
          isGrand ? 'text-amber-600' : 'text-slate-600/85'
        }`}
      >
        {isGrand ? '★LR' : rarity}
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
  onOpenCompanionStudio,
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

  // --- Real-Time 60fps 2D Physics Tank Simulation (Up to 6 Big Prize Capsules, Zero Filler Clutter) ---
  const remainingCount = GACHA_SLICES.length - poolProgress.claimedSlices.length;
  const tankDescriptors = useMemo(() => {
    const claimedSet = new Set(poolProgress.claimedSlices);
    const activePrizeSlices = GACHA_SLICES.filter(
      (s) =>
        !claimedSet.has(s.id) ||
        (isDispensing &&
          pendingSlice?.sliceId === s.id &&
          (animPhase === 'crank' || animPhase === 'tumble'))
    );
    return activePrizeSlices.map((s) => ({
      id: `prize-${s.id}`,
      color: s.color,
      isGrand: Boolean(s.isGrand),
      rarity: s.rarity,
      sliceId: s.id,
    }));
  }, [poolProgress.claimedSlices, isDispensing, pendingSlice, animPhase]);

  const physicsBodiesRef = useRef<TankCapsuleBody[]>([]);
  const capsuleDomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const agitatingRef = useRef<boolean>(false);
  const settledFramesRef = useRef<number>(0);

  const syncDomTransforms = useCallback(() => {
    const bodies = physicsBodiesRef.current;
    for (let i = 0; i < bodies.length; i++) {
      const el = capsuleDomRefs.current[i];
      if (!el) continue;
      const b = bodies[i];
      const tx = b.x - b.r;
      const ty = b.y - b.r;
      el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg)`;
    }
  }, []);

  const stepPhysicsFrame = useCallback(
    (dt: number) => {
      const bodies = physicsBodiesRef.current;
      const n = bodies.length;
      if (n === 0) return false;

      const agitating = agitatingRef.current;
      const cx = TANK_W * 0.5;
      const cy = TANK_H * 0.52;
      const gravity = agitating ? 560 : 980;

      for (let i = 0; i < n; i++) {
        const b = bodies[i];
        b.vy += gravity * dt;

        if (agitating) {
          // 1. Swirling orbital vortex + centrifugal mixing
          const dx = b.x - cx;
          const dy = b.y - cy;
          const dist = Math.hypot(dx, dy) + 1;
          const tx = -dy / dist;
          const ty = dx / dist;
          b.vx += tx * 1120 * dt;
          b.vy += ty * 920 * dt;

          // 2. Bottom central mechanical agitator paddle upward kick!
          if (b.y > TANK_H - b.r - 48 && Math.abs(b.x - cx) < 88) {
            b.vy -= (950 + Math.random() * 520) * dt;
            b.vx += (Math.random() - 0.5) * 480 * dt;
            b.omega += (Math.random() - 0.5) * 320 * dt;
          }

          // Subtle random turbulence so capsules tumble naturally past one another
          b.vx += (Math.random() - 0.5) * 190 * dt;
          b.omega += (tx * 45 + (Math.random() - 0.5) * 90) * dt;
        }

        b.vx *= agitating ? 0.992 : 0.985;
        b.vy *= agitating ? 0.992 : 0.985;
        b.omega *= agitating ? 0.985 : 0.94;

        // Clamp velocities cleanly to avoid tunneling
        const maxV = 640;
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > maxV) {
          const s = maxV / speed;
          b.vx *= s;
          b.vy *= s;
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.omega * dt;

        // Tank acrylic walls with rounded lower bevel corners
        const padX = b.r + 3;
        const padTop = b.r + 4;
        const padBottom = TANK_H - b.r - 4;
        if (b.x < padX) {
          b.x = padX;
          b.vx = Math.abs(b.vx) * 0.62;
          b.omega -= b.vy * 0.14;
        } else if (b.x > TANK_W - padX) {
          b.x = TANK_W - padX;
          b.vx = -Math.abs(b.vx) * 0.62;
          b.omega += b.vy * 0.14;
        }

        if (b.y < padTop) {
          b.y = padTop;
          b.vy = Math.abs(b.vy) * 0.55;
        } else if (b.y > padBottom) {
          b.y = padBottom;
          b.vy = -Math.abs(b.vy) * (agitating ? 0.68 : 0.38);
          b.vx *= agitating ? 0.95 : 0.86;
          b.omega = b.vx * 2.2;
        }
      }

      // Pairwise elastic circle-circle capsule collisions (2 solver iterations for firm non-overlap stacking)
      const restitution = agitating ? 0.72 : 0.44;
      for (let iter = 0; iter < 2; iter++) {
        for (let i = 0; i < n; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < n; j++) {
            const b = bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minD = a.r + b.r;
            const dSq = dx * dx + dy * dy;
            if (dSq < minD * minD) {
              const d = Math.sqrt(dSq) || 0.01;
              const nx = dx / d;
              const ny = dy / d;
              const overlap = (minD - d) * 0.52;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const jImp = (-(1 + restitution) * velAlongNormal) * 0.5;
                const ix = jImp * nx;
                const iy = jImp * ny;
                a.vx -= ix;
                a.vy -= iy;
                b.vx += ix;
                b.vy += iy;

                // Tangential spin exchange when capsules graze
                const tang = rvx * -ny + rvy * nx;
                a.omega -= tang * 0.28;
                b.omega += tang * 0.28;
              }
            }
          }
        }
      }

      let kinetic = 0;
      for (let i = 0; i < n; i++) {
        kinetic += Math.abs(bodies[i].vx) + Math.abs(bodies[i].vy);
      }
      return kinetic > 7.5 || agitating;
    },
    []
  );

  const wakePhysics = useCallback(() => {
    settledFramesRef.current = 0;
    if (rafRef.current !== null) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.026, Math.max(0.008, (now - last) / 1000));
      last = now;
      const active = stepPhysicsFrame(dt);
      syncDomTransforms();
      if (active) {
        settledFramesRef.current = 0;
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        settledFramesRef.current += 1;
        if (settledFramesRef.current < 16) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [stepPhysicsFrame, syncDomTransforms]);

  // Initialize / Re-pack 6 big prize capsules cleanly whenever pool or descriptors change
  useEffect(() => {
    const prevById = new Map(physicsBodiesRef.current.map((b) => [b.id, b]));
    physicsBodiesRef.current = tankDescriptors.map((desc, idx) => {
      const existing = prevById.get(desc.id);
      if (existing) {
        return {
          ...existing,
          color: desc.color,
          isGrand: desc.isGrand,
          rarity: desc.rarity,
          r: CAPSULE_RADIUS,
          vy: existing.vy - 35,
        };
      }
      const cols = 3;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        id: desc.id,
        x: (row % 2 === 1 ? 58 : 48) + col * 72 + (Math.random() - 0.5) * 6,
        y: TANK_H - 36 - row * 62,
        vx: (Math.random() - 0.5) * 60,
        vy: -30 - Math.random() * 60,
        rot: (Math.random() - 0.5) * 45,
        omega: (Math.random() - 0.5) * 70,
        r: CAPSULE_RADIUS,
        color: desc.color,
        isGrand: desc.isGrand,
        rarity: desc.rarity,
        sliceId: desc.sliceId,
      };
    });
    syncDomTransforms();
    wakePhysics();
  }, [tankDescriptors, selectedPool, syncDomTransforms, wakePhysics]);

  // Toggle agitation loop based on mechanical dispense phase
  useEffect(() => {
    agitatingRef.current = animPhase === 'crank' || animPhase === 'tumble';
    if (agitatingRef.current || animPhase === 'drop') {
      if (animPhase === 'crank') {
        physicsBodiesRef.current.forEach((b, i) => {
          b.vy -= 220 + (i % 3) * 90;
          b.vx += (i % 2 === 0 ? 1 : -1) * 140;
          b.omega += (i % 2 === 0 ? 1 : -1) * 180;
        });
      }
      wakePhysics();
    }
  }, [animPhase, wakePhysics]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handleTurnCrank = () => {
    if (isDispensing || isPoolComplete || !canAffordSpin) return;
    const outcome = onSpinPool(selectedPool);
    if (!outcome) return;

    const def = GACHA_SLICES.find((s) => s.id === outcome.sliceId);
    setDispensingColor(def?.color ?? '#EC4899');
    setPendingSlice({ pool: selectedPool, ...outcome });
    setLastResult(null);
    clearTimers();

    // 4-phase mechanical Japanese Gachapon sequence (~2.7s total)
    setAnimPhase('crank');
    const tickTimes = [70, 250, 460, 680, 900, 1140, 1390, 1620];
    tickTimes.forEach((ms, i) => {
      timersRef.current.push(window.setTimeout(() => playWheelTickSound(i), ms));
    });

    timersRef.current.push(
      window.setTimeout(() => setAnimPhase('tumble'), 420),
      window.setTimeout(() => setAnimPhase('drop'), 1650),
      window.setTimeout(() => {
        setAnimPhase('crack');
        if (outcome.sliceId === 'background' || outcome.unlockedFinalPet) {
          playGrandPrizeFanfare();
        } else {
          playPetChimeSound(selectedPool);
        }
        setLastResult({ pool: selectedPool, ...outcome });
      }, 2220),
      window.setTimeout(() => {
        setAnimPhase('idle');
        setPendingSlice(null);
      }, 2880)
    );
  };

  const resultDef = lastResult
    ? GACHA_SLICES.find((s) => s.id === lastResult.sliceId)
    : null;

  const renderSliceThumbnail = (sliceId: GachaSliceId) => {
    if (sliceId === 'background') {
      return (
        <img
          src={`/themes/${selectedPool}-bg.webp`}
          alt=""
          className="w-8 h-8 rounded-lg object-cover border border-amber-300/80 shadow-sm shrink-0"
          onError={retryImageOnError}
        />
      );
    }
    if (sliceId === 'board') {
      return (
        <div
          className="w-8 h-8 rounded-lg border-2 flex items-center justify-center shrink-0 shadow-sm"
          style={{
            borderColor: charMeta.accentHex,
            backgroundColor: `${charMeta.secondaryHex}55`,
          }}
        >
          <LayoutGrid size={15} style={{ color: charMeta.accentHex }} />
        </div>
      );
    }
    if (sliceId === 'blocks') {
      return (
        <img
          src={getSanrioAllTileUrls(selectedPool)[0]}
          alt=""
          className="w-8 h-8 object-contain shrink-0 drop-shadow-sm"
          onError={retryImageOnError}
        />
      );
    }
    if (sliceId === 'title') {
      return (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/20 to-pink-500/20 border border-violet-400/50 flex items-center justify-center shrink-0">
          <Award size={15} className="text-violet-500" />
        </div>
      );
    }
    if (sliceId === 'ticket_refund') {
      return (
        <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/45 flex items-center justify-center shrink-0">
          <Ticket size={15} className="text-sky-500" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/45 flex items-center justify-center shrink-0">
        <Gift size={15} className="text-amber-500" />
      </div>
    );
  };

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
          className="hidden md:block absolute inset-0 w-full h-full object-cover object-center opacity-95 animate-backdrop-drift-slow"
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
            className="w-[120%] max-w-none h-auto object-contain object-bottom opacity-95 animate-backdrop-mobile-breathe"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background: themeCls.isDark
              ? 'radial-gradient(circle at 50% 45%, rgba(15,23,42,0.58), rgba(9,13,28,0.82))'
              : 'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.44), rgba(255,248,252,0.20))',
          }}
        />
        {/* Celebratory Festive Starlight Sparkles for Gachapon Hall */}
        <svg viewBox="0 0 24 24" className="animate-backdrop-twinkle absolute top-[10%] left-[8%] w-5 h-5 opacity-80">
          <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill="#F472B6" />
        </svg>
        <svg viewBox="0 0 24 24" className="animate-backdrop-twinkle absolute top-[14%] right-[10%] w-4 h-4 opacity-85" style={{ animationDelay: '1.1s' }}>
          <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill="#FACC15" />
        </svg>
        <svg viewBox="0 0 24 24" className="animate-backdrop-float-up absolute bottom-[22%] left-[7%] w-5 h-5 opacity-75">
          <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill="#38BDF8" />
        </svg>
        <svg viewBox="0 0 24 24" className="animate-backdrop-twinkle absolute top-[28%] left-[18%] w-3.5 h-3.5 opacity-70" style={{ animationDelay: '2.1s' }}>
          <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill="#A855F7" />
        </svg>
        <svg viewBox="0 0 24 24" className="animate-backdrop-float-up absolute bottom-[24%] right-[8%] w-5 h-5 opacity-75" style={{ animationDelay: '1.6s' }}>
          <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill="#F9A8D4" />
        </svg>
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
                  <span>{lang === 'zh' ? '官方三麗鷗旗艦轉蛋百貨' : 'Sanrio Flagship Gachapon Hall'}</span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black truncate">
                  {lang === 'zh' ? '三麗鷗星願精品扭蛋機' : 'Sanrio Star Gachapon Atelier'}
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
              <span>{lang === 'zh' ? '實境扭蛋機台 (8 池)' : 'Gachapon Cabinet'}</span>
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
                    ? '選擇限定角色扭蛋機（不重複抽選・每台 6 抽完抽必贈該角色 Live2D 寵物！）'
                    : 'Choose a Character Gachapon Machine (6 unique prizes = Guaranteed Live2D Pet!)'}
                </span>
                <span className="text-pink-600 dark:text-pink-300 font-black">
                  {lang === 'zh'
                    ? `集齊 8 台解鎖「三麗鷗星耀全明星」全套典藏！（目前 ${completedPoolsCount}/8）`
                    : `Finish all 8 machines for All-Stars Collector Set (${completedPoolsCount}/8)`}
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

            {/* Main Showcase Grid: Luxury 4-Tier Japanese Gachapon Cabinet Left + Prizes & Live Odds Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
              {/* LEFT: Realistic Architectural 4-Tier Boutique Gachapon Cabinet */}
              <div className={`lg:col-span-6 rounded-3xl p-4 sm:p-5 flex flex-col items-center ${themeCls.card}`}>
                {/* Physical Architectural Machine Frame (Scales cleanly on compact phones!) */}
                <div className="w-full flex justify-center overflow-hidden">
                  <div className="relative w-[308px] origin-top max-sm:scale-[0.91] max-sm:-mb-10 flex flex-col items-center select-none">
                  {/* TIER 1: Crown Marquee Roof + Warm Chasing Bulbs + Perched Live2D Display */}
                  <div
                    className="relative w-[308px] rounded-t-[26px] rounded-b-lg px-3.5 pt-2.5 pb-2.5 border-[3px] shadow-[0_8px_22px_rgba(15,23,42,0.18)] flex flex-col gap-2 z-20"
                    style={{
                      borderColor: charMeta.accentHex,
                      background: `linear-gradient(155deg, ${charMeta.accentHex} 0%, ${charMeta.secondaryHex} 65%, #FFFFFF 140%)`,
                    }}
                  >
                    {/* Top Marquee Chase LED Row */}
                    <div className="flex items-center justify-between px-4">
                      {[0, 1, 2, 3, 4, 5, 6].map((bulbIdx) => (
                        <span
                          key={`led-${bulbIdx}`}
                          className="gacha-led-chase w-2 h-2 rounded-full bg-amber-200 border border-amber-500/70"
                          style={{ animationDelay: `${(bulbIdx % 3) * 0.45}s` }}
                        />
                      ))}
                    </div>

                    {/* Marquee Display Window: Live2D Mascot + Featured 1% SSR Card */}
                    <div className="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-white/80 p-2 flex items-center gap-2.5 shadow-inner">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: `${charMeta.secondaryHex}30`,
                          borderColor: `${charMeta.accentHex}45`,
                        }}
                      >
                        <SanrioLive2DChar
                          charId={selectedPool}
                          mood={animPhase === 'crack' || isPoolComplete ? 'happy' : 'idle'}
                          animated
                          className="w-11 h-11"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 text-[10px] font-black text-rose-500 uppercase tracking-wide">
                          <Crown size={11} className="text-amber-500 fill-amber-400" />
                          <span>{lang === 'zh' ? '1% LR 動態典藏池' : '1% LR COLLECTION'}</span>
                        </div>
                        <div className="text-xs sm:text-sm font-black truncate text-slate-900 dark:text-white">
                          {lang === 'zh'
                            ? `${charMeta.nameZh}．限定轉蛋櫥窗`
                            : `${charMeta.nameEn} Capsule Box`}
                        </div>
                      </div>

                      <div className="shrink-0 w-10 h-10 rounded-xl overflow-hidden border border-amber-300/80 shadow-sm relative">
                        <img
                          src={`/themes/${selectedPool}-bg.webp`}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={retryImageOnError}
                        />
                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-[8px] font-black text-amber-300 text-center leading-tight py-0.5">
                          LR
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* TIER 2: Panoramic Brushed-Aluminum Showcase Tank + Real 60fps 14-Capsule Physics */}
                  <div
                    className="relative w-[294px] px-[20px] pt-2.5 pb-2.5 -mt-1 z-10 border-x-[3px] shadow-[inset_0_0_18px_rgba(15,23,42,0.16)]"
                    style={{
                      borderColor: charMeta.accentHex,
                      background:
                        'linear-gradient(90deg, #E2E8F0 0%, #F8FAFC 8%, #CBD5E1 16%, #F1F5F9 84%, #CBD5E1 92%, #E2E8F0 100%)',
                    }}
                  >
                    {/* Brushed Metal Side Pillar Rivets */}
                    <span className="absolute top-3 left-2 w-2 h-2 rounded-full bg-slate-400 border border-white/80 shadow-inner" />
                    <span className="absolute top-3 right-2 w-2 h-2 rounded-full bg-slate-400 border border-white/80 shadow-inner" />
                    <span className="absolute bottom-3 left-2 w-2 h-2 rounded-full bg-slate-400 border border-white/80 shadow-inner" />
                    <span className="absolute bottom-3 right-2 w-2 h-2 rounded-full bg-slate-400 border border-white/80 shadow-inner" />

                    {/* Acrylic Display Chamber */}
                    <div
                      className="relative overflow-hidden rounded-2xl border-[3px] shadow-[inset_0_10px_28px_rgba(15,23,42,0.22),inset_0_-12px_20px_rgba(255,255,255,0.6)]"
                      style={{
                        width: `${TANK_W}px`,
                        height: `${TANK_H}px`,
                        borderColor: '#94A3B8',
                        background: `radial-gradient(circle at 50% 24%, rgba(255,255,255,0.96) 0%, ${charMeta.secondaryHex}38 62%, ${charMeta.accentHex}28 100%)`,
                      }}
                    >
                      {/* Faint Interior Character Watermark Seal */}
                      <img
                        src={getSanrioAllTileUrls(selectedPool)[0]}
                        alt=""
                        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 object-contain opacity-[0.12] select-none"
                        onError={retryImageOnError}
                      />

                      {/* Rotating Mechanical 6-Blade Stirring Agitator Drum at Base */}
                      <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 w-24 h-24 opacity-45">
                        <div
                          className={`w-full h-full rounded-full border-4 border-slate-400/70 bg-slate-200/50 flex items-center justify-center ${
                            animPhase === 'crank' || animPhase === 'tumble'
                              ? 'gacha-agitator-spin'
                              : ''
                          }`}
                        >
                          <div className="w-full h-2 bg-slate-400/75 rounded-full" />
                          <div className="absolute w-2 h-full bg-slate-400/75 rounded-full" />
                          <div className="absolute w-7 h-7 rounded-full bg-slate-300 border-2 border-white shadow" />
                        </div>
                      </div>

                      {/* Big Prize-Only Physics Capsules (Direct rAF DOM transforms -> 0 React re-renders) */}
                      {tankDescriptors.map((desc, idx) => (
                        <div
                          key={desc.id}
                          ref={(el) => {
                            capsuleDomRefs.current[idx] = el;
                          }}
                          className="absolute left-0 top-0 will-change-transform"
                        >
                          <CapsuleBall
                            color={desc.color}
                            sizePx={CAPSULE_RADIUS * 2}
                            isGrand={desc.isGrand}
                            rarity={desc.rarity}
                          />
                        </div>
                      ))}

                      {/* Completed Machine Plaque Overlay */}
                      {isPoolComplete && !isDispensing && (
                        <div className="absolute inset-0 bg-white/75 dark:bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-5 z-20">
                          <Crown size={36} className="text-amber-400 fill-amber-400 mb-1 drop-shadow" />
                          <span className="text-sm font-black text-amber-800 dark:text-amber-200">
                            {lang === 'zh' ? '6 大獎勵全數制霸！' : 'All 6 Prizes Collected!'}
                          </span>
                          <span className="text-[11px] opacity-80 mt-0.5 text-slate-700 dark:text-slate-300">
                            {lang === 'zh' ? 'Live2D 寵物與專屬外觀已全數解鎖' : 'Full set + Live2D Pet unlocked'}
                          </span>
                        </div>
                      )}

                      {/* Studio Polycarbonate Curved Specular Glass Sheen */}
                      <div className="pointer-events-none absolute -top-6 -left-6 w-28 h-[140%] bg-gradient-to-r from-white/55 via-white/15 to-transparent rotate-12 z-20" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-slate-900/15 to-transparent z-20" />
                    </div>
                  </div>

                  {/* TIER 3: Glossy Enamel Fascia Control Console (Ticket Slot + 3D Wing Crank + LED Gauge + Draw Button) */}
                  <div
                    className="relative w-[308px] -mt-1 z-20 px-3.5 py-3.5 border-[3px] shadow-[0_12px_26px_rgba(15,23,42,0.2)] flex flex-col gap-3"
                    style={{
                      borderColor: charMeta.accentHex,
                      background: `linear-gradient(175deg, #FFFFFF 0%, #F8FAFC 55%, ${charMeta.secondaryHex}44 100%)`,
                    }}
                  >
                    {/* Console Top Strip: Chrome Ticket Insertion Slot + 6-Dot Stock Meter */}
                    <div className="flex items-center justify-between gap-2 px-1">
                      {/* Illuminated Chrome Ticket Slot */}
                      <div className="flex items-center gap-2">
                        <div className="relative w-8 h-10 rounded-xl bg-gradient-to-b from-slate-300 via-slate-100 to-slate-400 border-2 border-white shadow-md flex items-center justify-center overflow-hidden">
                          <div className="w-1.5 h-6 rounded-full bg-slate-950 shadow-inner" />
                          {animPhase === 'crank' && (
                            <div className="gacha-ticket-slide absolute inset-x-1 bottom-0 flex justify-center pointer-events-none">
                              <Ticket size={15} className="text-pink-500 drop-shadow" />
                            </div>
                          )}
                        </div>
                        <div className="leading-tight">
                          <div className="text-[9px] font-black tracking-wider text-slate-400 uppercase">
                            TICKET SLOT
                          </div>
                          <div className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-mono text-[10px] font-black tracking-wide inline-block mt-0.5">
                            {isPoolComplete
                              ? 'SOLD OUT'
                              : `NEED ${String(spinCost ?? 0).padStart(2, '0')} 券`}
                          </div>
                        </div>
                      </div>

                      {/* 6-Capsule Remaining LED Stock Meter */}
                      <div className="flex flex-col items-end">
                        <span className="text-[9px] font-black uppercase text-slate-400 mb-1">
                          {lang === 'zh' ? `剩餘獎球 ${remainingCount}/6` : `STOCK ${remainingCount}/6`}
                        </span>
                        <div className="flex items-center gap-1">
                          {GACHA_SLICES.map((s) => {
                            const drawn = poolProgress.claimedSlices.includes(s.id);
                            return (
                              <span
                                key={`stock-${s.id}`}
                                title={lang === 'zh' ? s.labelZh : s.labelEn}
                                className="w-2.5 h-2.5 rounded-full border transition-all"
                                style={{
                                  backgroundColor: drawn ? 'transparent' : s.color,
                                  borderColor: drawn ? '#CBD5E1' : '#FFFFFF',
                                  boxShadow: drawn ? 'none' : `0 0 6px ${s.color}aa`,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Console Main Control: Single Unified Interactive 3D Rotary Crank + Status Readout */}
                    <div className="flex items-center gap-3.5 px-1">
                      {/* Sculpted Chrome Dual-Wing Rotary Crank (Sole Spin Trigger!) */}
                      <button
                        type="button"
                        disabled={isDispensing || isPoolComplete || !canAffordSpin}
                        onClick={handleTurnCrank}
                        className={`relative w-[88px] h-[88px] rounded-full shrink-0 p-1.5 border-2 shadow-[0_7px_16px_rgba(15,23,42,0.24),inset_0_2px_4px_rgba(255,255,255,0.92)] flex items-center justify-center transition-all hover:scale-105 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed ${
                          canAffordSpin && !isDispensing && !isPoolComplete
                            ? 'ring-4 ring-pink-400/45 border-pink-300'
                            : 'border-slate-300'
                        }`}
                        style={{
                          background:
                            'conic-gradient(from 0deg, #E2E8F0, #FFFFFF, #94A3B8, #F8FAFC, #CBD5E1, #E2E8F0)',
                        }}
                        aria-label={lang === 'zh' ? '旋轉旋鈕轉蛋' : 'Turn Gachapon Crank'}
                      >
                        <div className="relative w-full h-full rounded-full bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-500/40 shadow-inner flex items-center justify-center">
                          <div
                            className={`relative w-full h-6 flex items-center justify-center ${
                              animPhase === 'crank' || animPhase === 'tumble'
                                ? 'gacha-crank-spin'
                                : ''
                            }`}
                          >
                            <div className="w-[72px] h-4.5 rounded-full bg-gradient-to-b from-white via-slate-200 to-slate-500 border border-slate-500/60 shadow-[0_3px_5px_rgba(15,23,42,0.35)]" />
                            <div
                              className="absolute w-7 h-7 rounded-full border-2 border-white shadow-md flex items-center justify-center text-white"
                              style={{ backgroundColor: charMeta.accentHex }}
                            >
                              <RotateCw size={13} strokeWidth={3} />
                            </div>
                          </div>
                        </div>
                      </button>

                      {/* Non-Interactive Mechanical Status Readout Panel */}
                      <div className="flex-1 min-w-0 rounded-2xl px-3.5 py-2.5 bg-slate-900/92 text-white border border-white/15 shadow-inner flex flex-col justify-center gap-1">
                        {isPoolComplete ? (
                          <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
                            <Check size={15} strokeWidth={3} />
                            <span>{lang === 'zh' ? '本台 6 獎已全制霸' : 'All 6 Completed'}</span>
                          </div>
                        ) : isDispensing ? (
                          <div className="text-xs font-black text-amber-300 animate-pulse">
                            {animPhase === 'crank'
                              ? lang === 'zh'
                                ? '投幣咬合搖桿中…'
                                : 'Engaging Gears…'
                              : animPhase === 'tumble'
                              ? lang === 'zh'
                                ? '大獎球高速滾動中…'
                                : 'Capsules Rolling…'
                              : animPhase === 'drop'
                              ? lang === 'zh'
                                ? '轉蛋掉入取物口！'
                                : 'Dropping Down Chute!'
                              : lang === 'zh'
                              ? '閃耀開殼揭曉！！'
                              : 'Capsule Opening!!'}
                          </div>
                        ) : canAffordSpin ? (
                          <>
                            <div className="text-xs font-black text-pink-300 flex items-center gap-1">
                              <span>{lang === 'zh' ? '← 點擊旋鈕轉蛋' : '← Turn Crank'}</span>
                            </div>
                            <div className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-amber-300">
                              <Ticket size={12} />
                              <span>
                                {spinCost} {lang === 'zh' ? '星願券開轉' : 'Tickets / Spin'}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-xs font-black text-rose-300">
                              {lang === 'zh' ? '星願券不足' : 'Low Star Tickets'}
                            </div>
                            <div className="text-[11px] font-mono text-slate-300">
                              {lang === 'zh'
                                ? `本次需 ${spinCost} 張（持有 ${store.tickets}）`
                                : `Need ${spinCost} (Have ${store.tickets})`}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* TIER 4: Recessed Take-Out Dispenser Pocket + Hinged Smoked Acrylic PUSH Flap + Base Stand */}
                  <div
                    className="relative w-[308px] -mt-1 rounded-b-[26px] px-4 pt-3 pb-4 border-[3px] shadow-[0_18px_30px_rgba(15,23,42,0.24)]"
                    style={{
                      borderColor: charMeta.accentHex,
                      background: `linear-gradient(180deg, ${charMeta.secondaryHex}55 0%, ${charMeta.accentHex}cc 100%)`,
                    }}
                  >
                    {/* Deep Shadowed Dispenser Recess */}
                    <div
                      className="relative w-full h-[84px] rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 border-2 border-slate-700/90 shadow-[inset_0_10px_20px_rgba(0,0,0,0.75)] flex items-center justify-center overflow-visible"
                      style={{ perspective: '460px' }}
                    >
                      {/* Angled Chute Mouth Top Hint */}
                      <div className="pointer-events-none absolute top-0 inset-x-10 h-2.5 bg-black/50 rounded-b-lg" />

                      {/* Hinged Smoked-Acrylic PUSH Dispenser Flap Door */}
                      {animPhase !== 'crack' && (
                        <div
                          className={`pointer-events-none absolute inset-x-3 top-1.5 bottom-2 rounded-xl border border-white/25 bg-gradient-to-b from-white/20 via-slate-500/15 to-slate-950/35 backdrop-blur-[1px] flex items-end justify-center pb-1.5 z-20 ${
                            animPhase === 'drop' ? 'gacha-flap-swing' : ''
                          }`}
                        >
                          <span className="px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9px] font-black tracking-[0.22em] text-white/75 uppercase">
                            PUSH · 取物口
                          </span>
                        </div>
                      )}

                      {/* Idle Prompt underneath */}
                      {animPhase === 'idle' && (
                        <span className="text-[10px] font-bold text-slate-400/75 tracking-wide z-10">
                          {lang === 'zh' ? '等待掉出驚喜扭蛋' : 'Awaiting capsule'}
                        </span>
                      )}

                      {/* Dropping Capsule Rolling Out of Chute */}
                      {animPhase === 'drop' && (
                        <div className="gacha-capsule-drop z-10">
                          <CapsuleBall
                            color={dispensingColor}
                            sizePx={54}
                            isGrand={pendingSlice?.sliceId === 'background'}
                            rarity={
                              GACHA_SLICES.find((s) => s.id === pendingSlice?.sliceId)?.rarity
                            }
                          />
                        </div>
                      )}

                      {/* Dramatic Split-Shell Crack & Spotlight Starburst */}
                      {animPhase === 'crack' && (
                        <div className="relative flex items-center justify-center z-30">
                          <div className="gacha-starburst-pop absolute -inset-6 rounded-full bg-gradient-to-r from-amber-300/80 via-pink-400/80 to-sky-300/80 blur-[2px]" />
                          <div className="relative w-12 h-12">
                            <div
                              className="gacha-capsule-crack-top absolute inset-x-0 top-0 h-1/2 rounded-t-full border-2 border-white"
                              style={{ backgroundColor: dispensingColor }}
                            />
                            <div className="gacha-capsule-crack-bottom absolute inset-x-0 bottom-0 h-1/2 rounded-b-full bg-white border-2 border-slate-200" />
                            <Sparkles
                              size={24}
                              className="gacha-starburst-pop absolute inset-0 m-auto text-amber-200 drop-shadow-[0_2px_6px_rgba(245,158,11,0.9)]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Chrome Arcade Foot Stabilizers */}
                    <div className="flex justify-between px-4 -mb-6 mt-2">
                      <div className="w-10 h-3 rounded-b-lg bg-slate-800 border-x border-b border-slate-600 shadow" />
                      <div className="w-10 h-3 rounded-b-lg bg-slate-800 border-x border-b border-slate-600 shadow" />
                    </div>
                  </div>
                </div>
                </div>

                {/* Escalating Cost Ladder */}
                <div className="flex items-center gap-1.5 mt-6 flex-wrap justify-center">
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

              {/* RIGHT: Final Prize + Celebration Result + Illustrated Probability Disclosure */}
              <div className="lg:col-span-6 flex flex-col gap-3.5">
                {/* Latest Draw Celebration Card */}
                {lastResult && resultDef && (
                  <div className="animate-modal-enter rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-amber-500/18 via-pink-500/18 to-sky-500/18 border-2 border-pink-400/65 shadow-lg flex items-center gap-3.5">
                    {renderSliceThumbnail(lastResult.sliceId)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-black text-pink-600 dark:text-pink-300">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${RARITY_BADGE_STYLE[resultDef.rarity]}`}
                        >
                          {resultDef.rarity}
                        </span>
                        <Gift size={15} />
                        <span>
                          {resultDef.isGrand
                            ? lang === 'zh'
                              ? '✨ 恭喜扭出 1% LR 超級頭獎！！'
                              : '✨ 1% LR GRAND PRIZE CAPSULE!!'
                            : lang === 'zh'
                            ? '🎉 轉蛋開獎成功！'
                            : '🎉 Capsule Unlocked!'}
                        </span>
                      </div>
                      <div className="text-base sm:text-lg font-black flex flex-wrap items-center gap-2 mt-0.5">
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

                  {/* Character Ornate Framed Title Preview */}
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

                {/* Transparent Probability & Illustrated Capsule Contents Panel */}
                <div className={`p-4 rounded-3xl ${themeCls.card}`}>
                  <button
                    type="button"
                    onClick={() => setShowOdds((s) => !s)}
                    className="w-full flex items-center justify-between text-xs font-black"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Info size={14} className="text-sky-500" />
                      {lang === 'zh'
                        ? '轉蛋機獎品一覽＆公平機率公示（不重複抽出）'
                        : 'Capsule Contents & Live Odds (No Repeats)'}
                    </span>
                    <span className="opacity-60">{showOdds ? '▲' : '▼'}</span>
                  </button>

                  {showOdds && (
                    <div className="mt-3 space-y-2">
                      {liveProbs.map(({ slice, claimed, livePct }) => {
                        const rarityTag = slice.isGrand
                          ? `${slice.rarity} 1%`
                          : slice.rarity;
                        return (
                          <div
                            key={slice.id}
                            className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl text-xs transition-all ${
                              claimed ? 'opacity-45 line-through' : ''
                            } ${themeCls.subSurface}`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {renderSliceThumbnail(slice.id)}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-black shrink-0 ${RARITY_BADGE_STYLE[slice.rarity]}`}
                                  >
                                    {rarityTag}
                                  </span>
                                  <span className="font-extrabold truncate">
                                    {lang === 'zh' ? slice.labelZh : slice.labelEn}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 font-mono font-bold text-[11px]">
                              <span className="hidden sm:inline opacity-60">
                                {lang === 'zh' ? `原${slice.baseWeight}%` : `${slice.baseWeight}%`}
                              </span>
                              <span className="text-pink-600 dark:text-pink-300 font-black min-w-[44px] text-right">
                                {claimed ? '✓' : `${livePct}%`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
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
                    ? '完成全 8 台角色扭蛋機（共 48 抽完抽）即自動永久解鎖：集結 8 位官方明星的典藏背景、珍珠金耀棋盤、8 角色動態眨眼方塊，以及虹彩外框典藏稱號！'
                    : 'Complete all 8 Sanrio gachapon machines to unlock the All-Stars celebration backdrop, pearl-gold board, 8 blinking hero tiles & prismatic collector title!'}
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
                    ? '盤面 8 種幾何色塊完美對應 8 位官方角色大頭方塊，採嚴格均等 1/8 出線機率，還會自然眨眼與微笑！'
                    : 'Equal 1-in-8 block deal probability mapped 1-to-1 to all 8 blinking official Sanrio heads!'}
                </p>
              </div>
            </div>

            {/* 3. All-8 Collector Edition 2026 Companion Costumes Showcase */}
            <div className={`p-4 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-500/[0.06] via-pink-500/[0.06] to-sky-500/[0.06] ${themeCls.subSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <Crown size={15} className="text-amber-500 fill-amber-400" />
                  <span>
                    {lang === 'zh'
                      ? '3. 2026 肖像大賞．典藏陪伴寵物新造型（純外觀換裝，不影響寵物技能！）'
                      : '3. 2026 Ranking Collector Edition Companion Costumes (Visual Only, Same Skills)'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-800 dark:text-amber-200 text-[10px] font-black">
                    {lang === 'zh' ? '全 8 角色全新造型 + 單邊眨眼' : 'All 8 Animated Outfits'}
                  </span>
                  {onOpenCompanionStudio && (
                    <button
                      type="button"
                      onClick={() => onOpenCompanionStudio(undefined, 'collector')}
                      className="px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white text-[10px] font-black shadow-sm hover:brightness-110"
                    >
                      {lang === 'zh' ? '前往陪伴造型館試穿 →' : 'Open Companion Studio →'}
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {SANRIO_CHARACTER_IDS.map((cid) => (
                  <button
                    key={`col-pet-${cid}`}
                    type="button"
                    onClick={() => onOpenCompanionStudio?.(cid, 'collector')}
                    className="flex flex-col items-center gap-1 p-1.5 rounded-xl bg-white/75 dark:bg-slate-900/65 border border-white/60 hover:border-pink-400/70 transition-all active:scale-95"
                  >
                    <SanrioLive2DChar
                      charId={cid}
                      skin="collector"
                      animated
                      className="w-12 h-12 sm:w-14 sm:h-14"
                    />
                    <span className="text-[10px] font-extrabold truncate max-w-full">
                      {lang === 'zh'
                        ? SANRIO_CHARACTER_META[cid].nameZh
                        : SANRIO_CHARACTER_META[cid].nameEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Celebration Backdrop Preview + 8-Pool Checklist */}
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
                  <span className="inline-flex items-center gap-1">
                    <ImageIcon size={13} className="text-pink-500" />
                    {lang === 'zh' ? '8 大扭蛋機集齊進度' : '8-Machine Collection Progress'}
                  </span>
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
