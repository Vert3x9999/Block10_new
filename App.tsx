import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  GridType,
  ShapeObj,
  Position,
  GameState,
  LevelConfig,
  LevelProgress,
  Inventory,
  Souvenir,
  PlayerProfile,
  LocalScoreRecord,
  OnlineMilestoneConfig,
  PlacementSettings,
  MagneticSnapLevel,
  FriendRequest,
  Friendship,
} from './types';
import {
  BOARD_SIZE,
  CHAPTERS,
  WORLDS,
  SOUVENIRS,
  SHOP_PRICES,
  MAX_ONLINE_REWARD_SECONDS,
  MERIT_PER_COIN,
  DEFAULT_NEW_ACCOUNT_INVENTORY,
  DEVELOPER_INVENTORY,
  buildDeveloperFullProgress,
  ONLINE_REWARD_MILESTONES,
} from './constants';
import {
  createEmptyGrid,
  createLevelGrid,
  canPlaceShape,
  placeShapeOnGrid,
  findClearedLines,
  resolveClearedLines,
  checkGameOver,
  findBestMove,
  rotateShapeMatrix,
  generateSmartShapes,
} from './utils/gameLogic';
import {
  playPlaceSound,
  playLockPreviewSound,
  playClearSound,
  playBombSound,
  playBonusMoveSound,
  playGameOverSound,
  playShuffleSound,
  playLevelWinSound,
  playLevelFailSound,
  playWoodenFishSound,
  getMasterVolume,
  getSoundMuted,
  setMasterVolume,
  setSoundMuted,
} from './utils/soundEffects';
import {
  auth,
  isDeveloperUser,
  migrateDeveloperAccountToZero,
  signInWithGoogle,
  signOutPlayer,
  fetchPlayerProfile,
  createPlayerProfile,
  updatePlayerDisplay,
  syncPlayerStats,
  submitGlobalScore,
  loadUserCloudSave,
  saveUserCloudSave,
  fetchPlayerAvatar,
  savePlayerAvatar,
  deletePlayerAvatar,
  subscribeFriendships,
  subscribeIncomingFriendRequests,
  subscribeOutgoingFriendRequests,
} from './utils/firebase';
import { t } from './utils/translations';
import GridCell from './components/GridCell';
import ShapeTray from './components/ShapeTray';
import ShapeRenderer from './components/ShapeRenderer';
import WoodenFishWidget from './components/WoodenFishWidget';
import AccountModal from './components/AccountModal';
import LeaderboardView from './components/LeaderboardView';
import FriendsView from './components/FriendsView';
import PlayerAvatar from './components/PlayerAvatar';
import ChapterBriefingModal from './components/ChapterBriefingModal';
import SettingsModal from './components/SettingsModal';
import {
  Trophy,
  RefreshCw,
  AlertCircle,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Play,
  Home,
  ListOrdered,
  ArrowLeft,
  History,
  Calendar,
  Crown,
  Shuffle,
  Map as MapIcon,
  Star,
  Lock,
  CheckCircle2,
  Package,
  Gift,
  Hourglass,
  Box,
  Compass,
  Gem,
  Scroll,
  Key,
  Infinity as InfinityIcon,
  X,
  HelpCircle,
  Coins,
  ShoppingBag,
  HeartPulse,
  Backpack,
  Timer,
  Globe2,
  UserCircle2,
  ArrowRight,
  Sparkles,
  Check,
  Settings,
  Users,
} from 'lucide-react';

interface DragInfo {
  shapeIdx: number;
  gridCellSize: number;
  trayCellSize: number;
  touchOffset: number;
  pointerId: number;
  grabOffsetX: number;
  grabOffsetY: number;
  isTouch: boolean;
  startX: number;
  startY: number;
  hasDragged: boolean;
}

interface PointerSample {
  r: number;
  c: number;
  valid: boolean;
  time: number;
}

type ViewState =
  | 'home'
  | 'game'
  | 'leaderboard'
  | 'friends'
  | 'world-select'
  | 'chapter-select'
  | 'level-select'
  | 'souvenirs';
type GameMode = 'infinite' | 'level';

const IconMap: Record<string, React.ElementType> = {
  box: Box,
  compass: Compass,
  gem: Gem,
  scroll: Scroll,
  star: Star,
  key: Key,
  hourglass: Hourglass,
  trophy: Trophy,
  infinity: InfinityIcon,
  crown: Crown,
};

const DEFAULT_PLACEMENT_SETTINGS: PlacementSettings = {
  mode: 'direct',
  magneticSnap: 'normal',
  touchOffsetPx: 72,
  showClearPreview: true,
  hapticsEnabled: true,
};

const triggerHaptic = (ms: number) => {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore unsupported vibration
    }
  }
};

// Smart Magnetic Placement Resolver: checks exact rounded cell first, then smoothly snaps to nearest valid gap within radius
const findMagneticPlacement = (
  grid: GridType,
  shapeMatrix: number[][],
  rawR: number,
  rawC: number,
  snapLevel: MagneticSnapLevel
): { r: number; c: number; valid: boolean } => {
  const exactR = Math.round(rawR);
  const exactC = Math.round(rawC);

  if (canPlaceShape(grid, shapeMatrix, { r: exactR, c: exactC })) {
    return { r: exactR, c: exactC, valid: true };
  }

  if (snapLevel === 'off') {
    return { r: exactR, c: exactC, valid: false };
  }

  const maxDist = snapLevel === 'strong' ? 1.3 : 0.88;
  const searchSpan = snapLevel === 'strong' ? 2 : 1;
  let bestPos: Position | null = null;
  let bestDist = Infinity;

  for (let dr = -searchSpan; dr <= searchSpan; dr++) {
    for (let dc = -searchSpan; dc <= searchSpan; dc++) {
      if (dr === 0 && dc === 0) continue;
      const candR = exactR + dr;
      const candC = exactC + dc;
      const dist = Math.hypot(candR - rawR, candC - rawC);
      if (dist <= maxDist && dist < bestDist && canPlaceShape(grid, shapeMatrix, { r: candR, c: candC })) {
        bestDist = dist;
        bestPos = { r: candR, c: candC };
      }
    }
  }

  if (bestPos) {
    return { r: bestPos.r, c: bestPos.c, valid: true };
  }

  return { r: exactR, c: exactC, valid: false };
};

const getItemLabelKey = (item: 'hints' | 'undos' | 'refreshes' | 'rotators' | 'revives'): string => {
  switch (item) {
    case 'hints':
      return 'hint';
    case 'undos':
      return 'undo';
    case 'refreshes':
      return 'shuffle';
    case 'rotators':
      return 'rotate';
    case 'revives':
      return 'revive';
  }
};

const getItemIcon = (item: 'hints' | 'undos' | 'refreshes' | 'rotators' | 'revives') => {
  switch (item) {
    case 'hints':
      return Lightbulb;
    case 'undos':
      return RotateCcw;
    case 'refreshes':
      return Shuffle;
    case 'rotators':
      return RotateCw;
    case 'revives':
      return HeartPulse;
  }
};

const getItemColorClass = (item: 'hints' | 'undos' | 'refreshes' | 'rotators' | 'revives') => {
  switch (item) {
    case 'hints':
      return 'text-amber-500';
    case 'undos':
      return 'text-indigo-500';
    case 'refreshes':
      return 'text-emerald-500';
    case 'rotators':
      return 'text-purple-500';
    case 'revives':
      return 'text-rose-500';
  }
};

const App: React.FC = () => {
  // --- View & Settings ---
  const [view, setView] = useState<ViewState>('home');
  const [gameMode, setGameMode] = useState<GameMode>('infinite');

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('blockfit-theme') as 'dark' | 'light') || 'dark';
  });
  const [lang, setLang] = useState<'zh' | 'en'>(() => {
    return (localStorage.getItem('blockfit-lang') as 'zh' | 'en') || 'zh';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('blockfit-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('blockfit-lang', lang);
  }, [lang]);

  // --- Audio & Placement Settings ---
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [sfxVolume, setSfxVolume] = useState<number>(() => getMasterVolume());
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => getSoundMuted());
  const [placementSettings, setPlacementSettings] = useState<PlacementSettings>(() => {
    try {
      const saved = localStorage.getItem('blockfit-placement-settings');
      if (!saved) return { ...DEFAULT_PLACEMENT_SETTINGS };
      const parsed = JSON.parse(saved);
      return {
        mode: parsed.mode === 'confirm' ? 'confirm' : 'direct',
        magneticSnap:
          parsed.magneticSnap === 'off' || parsed.magneticSnap === 'strong'
            ? parsed.magneticSnap
            : 'normal',
        touchOffsetPx:
          typeof parsed.touchOffsetPx === 'number'
            ? Math.max(0, Math.min(120, parsed.touchOffsetPx))
            : DEFAULT_PLACEMENT_SETTINGS.touchOffsetPx,
        showClearPreview:
          typeof parsed.showClearPreview === 'boolean'
            ? parsed.showClearPreview
            : DEFAULT_PLACEMENT_SETTINGS.showClearPreview,
        hapticsEnabled:
          typeof parsed.hapticsEnabled === 'boolean'
            ? parsed.hapticsEnabled
            : DEFAULT_PLACEMENT_SETTINGS.hapticsEnabled,
      };
    } catch {
      return { ...DEFAULT_PLACEMENT_SETTINGS };
    }
  });

  const handleChangeVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      setSfxVolume(clamped);
      setMasterVolume(clamped);
      if (clamped > 0 && sfxMuted) {
        setSfxMuted(false);
        setSoundMuted(false);
      }
    },
    [sfxMuted]
  );

  const handleToggleMute = useCallback(() => {
    setSfxMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const handleUpdatePlacementSettings = useCallback((patch: Partial<PlacementSettings>) => {
    setPlacementSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('blockfit-placement-settings', JSON.stringify(next));
      return next;
    });
  }, []);

  const handleResetPlacementSettings = useCallback(() => {
    const reset = { ...DEFAULT_PLACEMENT_SETTINGS };
    setPlacementSettings(reset);
    localStorage.setItem('blockfit-placement-settings', JSON.stringify(reset));
  }, []);

  const vibrateIfEnabled = useCallback(
    (ms: number) => {
      if (placementSettings.hapticsEnabled) {
        triggerHaptic(ms);
      }
    },
    [placementSettings.hapticsEnabled]
  );

  // --- Firebase Auth & Player Profile ---
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null);
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequest[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<FriendRequest[]>([]);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [isOnboardingProfile, setIsOnboardingProfile] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Strictly scoped to the verified developer account (Henry80717630@gmail.com) only
  const isDeveloper = useMemo(() => isDeveloperUser(firebaseUser), [firebaseUser]);

  // --- Game Board State ---
  const [grid, setGrid] = useState<GridType>(createEmptyGrid());
  const [score, setScore] = useState<number>(0);
  const [linesClearedTotal, setLinesClearedTotal] = useState<number>(0);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);
  const [movesLeft, setMovesLeft] = useState<number>(0);
  const [specialToast, setSpecialToast] = useState<string | null>(null);

  // --- Campaign Level State ---
  const [currentWorldId, setCurrentWorldId] = useState<string>('world1');
  const [currentChapterId, setCurrentChapterId] = useState<string>('ch1');
  const [currentLevel, setCurrentLevel] = useState<LevelConfig | null>(null);
  const [briefingLevel, setBriefingLevel] = useState<LevelConfig | null>(null);
  const [showBriefingModal, setShowBriefingModal] = useState<boolean>(false);
  const [seenChapterBriefings, setSeenChapterBriefings] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-seen-briefings');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [levelProgress, setLevelProgress] = useState<LevelProgress>(() => {
    try {
      const saved = localStorage.getItem('blockfit-level-progress');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [levelResult, setLevelResult] = useState<{
    success: boolean;
    crowns: number;
    rewards?: string[];
    coinsEarned?: number;
    moveBonus?: number;
  } | null>(null);
  const [claimedLevelRewards, setClaimedLevelRewards] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-claimed-rewards');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // --- Meta State (Inventory: New accounts start with 3 of EVERY item!) ---
  const [inventory, setInventory] = useState<Inventory>(() => {
    try {
      const saved = localStorage.getItem('blockfit-inventory');
      if (!saved) return { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
      const parsed = JSON.parse(saved);
      return {
        hints: parsed.hints ?? DEFAULT_NEW_ACCOUNT_INVENTORY.hints,
        undos: parsed.undos ?? DEFAULT_NEW_ACCOUNT_INVENTORY.undos,
        refreshes: parsed.refreshes ?? DEFAULT_NEW_ACCOUNT_INVENTORY.refreshes,
        rotators: parsed.rotators ?? DEFAULT_NEW_ACCOUNT_INVENTORY.rotators,
        revives: parsed.revives ?? DEFAULT_NEW_ACCOUNT_INVENTORY.revives,
        coins: parsed.coins ?? DEFAULT_NEW_ACCOUNT_INVENTORY.coins,
      };
    } catch {
      return { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
    }
  });

  const [infiniteInventory, setInfiniteInventory] = useState<Inventory>({
    hints: 3,
    undos: 3,
    refreshes: 3,
    rotators: 3,
    coins: 0,
    revives: 0,
  });

  const [unlockedSouvenirs, setUnlockedSouvenirs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-souvenirs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [lastCheckIn, setLastCheckIn] = useState<string>(() => {
    return localStorage.getItem('blockfit-last-checkin') || '';
  });

  const [checkInHistory, setCheckInHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-checkin-history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // --- Wooden Fish Merit, Background Auto-Accumulation & Auto-Coin Conversion ---
  const [merit, setMerit] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blockfit-merit');
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const [unconvertedMerit, setUnconvertedMerit] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blockfit-wf-unconverted-merit');
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const [woodenFishAutoTap, setWoodenFishAutoTap] = useState<boolean>(() => {
    return localStorage.getItem('blockfit-wf-autotap') === 'true';
  });

  const [woodenFishAutoConvert, setWoodenFishAutoConvert] = useState<boolean>(() => {
    const saved = localStorage.getItem('blockfit-wf-autoconvert');
    return saved === null ? true : saved === 'true';
  });

  const [woodenFishBgSound, setWoodenFishBgSound] = useState<boolean>(() => {
    return localStorage.getItem('blockfit-wf-bgsound') === 'true';
  });

  const [lastAutoPulse, setLastAutoPulse] = useState<number>(0);
  const [lastCoinPulse, setLastCoinPulse] = useState<number>(0);

  useEffect(() => {
    localStorage.setItem('blockfit-wf-autotap', String(woodenFishAutoTap));
  }, [woodenFishAutoTap]);

  useEffect(() => {
    localStorage.setItem('blockfit-wf-autoconvert', String(woodenFishAutoConvert));
  }, [woodenFishAutoConvert]);

  useEffect(() => {
    localStorage.setItem('blockfit-wf-bgsound', String(woodenFishBgSound));
  }, [woodenFishBgSound]);

  // --- Active-Only 120-Min Online Item Rewards (Auto-Pauses Offline / Tab Hidden / Swiped Away) ---
  const [onlineRewardDate, setOnlineRewardDate] = useState<string>(() => {
    const today = new Date().toDateString();
    const savedDate = localStorage.getItem('blockfit-online-reward-date');
    if (savedDate !== today) {
      localStorage.setItem('blockfit-online-reward-date', today);
      localStorage.setItem('blockfit-online-active-seconds', '0');
      localStorage.setItem('blockfit-online-claimed-milestones', '[]');
      return today;
    }
    return savedDate;
  });

  const [onlineActiveSeconds, setOnlineActiveSeconds] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blockfit-online-active-seconds');
      const val = saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
      return Math.min(val, MAX_ONLINE_REWARD_SECONDS);
    } catch {
      return 0;
    }
  });

  const [onlineClaimedMilestones, setOnlineClaimedMilestones] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-online-claimed-milestones');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isOnlineActive, setIsOnlineActive] = useState<boolean>(() => {
    if (typeof document === 'undefined' || typeof navigator === 'undefined') return true;
    return document.visibilityState === 'visible' && navigator.onLine;
  });

  useEffect(() => {
    const syncPresence = () => {
      const active = document.visibilityState === 'visible' && navigator.onLine;
      setIsOnlineActive(active);
    };
    const handlePageHide = () => {
      setIsOnlineActive(false);
    };
    document.addEventListener('visibilitychange', syncPresence);
    window.addEventListener('online', syncPresence);
    window.addEventListener('offline', syncPresence);
    window.addEventListener('pageshow', syncPresence);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', syncPresence);
      window.removeEventListener('online', syncPresence);
      window.removeEventListener('offline', syncPresence);
      window.removeEventListener('pageshow', syncPresence);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  // 1-second active online timer (caps at 120m, resets cleanly on new day, pauses automatically offline/hidden)
  useEffect(() => {
    if (!isOnlineActive) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) {
        setIsOnlineActive(false);
        return;
      }
      const today = new Date().toDateString();
      if (today !== onlineRewardDate) {
        setOnlineRewardDate(today);
        setOnlineActiveSeconds(0);
        setOnlineClaimedMilestones([]);
        localStorage.setItem('blockfit-online-reward-date', today);
        localStorage.setItem('blockfit-online-active-seconds', '0');
        localStorage.setItem('blockfit-online-claimed-milestones', '[]');
        return;
      }
      setOnlineActiveSeconds((prev) => {
        if (prev >= MAX_ONLINE_REWARD_SECONDS) return prev;
        const next = Math.min(prev + 1, MAX_ONLINE_REWARD_SECONDS);
        localStorage.setItem('blockfit-online-active-seconds', String(next));
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOnlineActive, onlineRewardDate]);

  const handleAddMerit = useCallback(
    (amount: number) => {
      setMerit((prev) => {
        const next = prev + amount;
        localStorage.setItem('blockfit-merit', String(next));
        return next;
      });
      setUnconvertedMerit((prev) => {
        const total = prev + amount;
        if (woodenFishAutoConvert && total >= MERIT_PER_COIN) {
          const coinsEarned = Math.floor(total / MERIT_PER_COIN);
          const remainder = total % MERIT_PER_COIN;
          localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
          setInventory((inv) => {
            const nextInv = { ...inv, coins: inv.coins + coinsEarned };
            localStorage.setItem('blockfit-inventory', JSON.stringify(nextInv));
            return nextInv;
          });
          setLastCoinPulse(Date.now());
          return remainder;
        }
        localStorage.setItem('blockfit-wf-unconverted-merit', String(total));
        return total;
      });
    },
    [woodenFishAutoConvert]
  );

  // Immediately convert any backlog when Auto-Convert is turned ON
  useEffect(() => {
    if (!woodenFishAutoConvert || unconvertedMerit < MERIT_PER_COIN) return;
    const coinsEarned = Math.floor(unconvertedMerit / MERIT_PER_COIN);
    const remainder = unconvertedMerit % MERIT_PER_COIN;
    setUnconvertedMerit(remainder);
    localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
    setInventory((inv) => {
      const nextInv = { ...inv, coins: inv.coins + coinsEarned };
      localStorage.setItem('blockfit-inventory', JSON.stringify(nextInv));
      return nextInv;
    });
    setLastCoinPulse(Date.now());
  }, [woodenFishAutoConvert, unconvertedMerit]);

  // Background Auto-Tap Wooden Fish loop (signed-in accounts ONLY; runs while online & app visible; pauses offline/swiped away)
  useEffect(() => {
    if (!firebaseUser || !woodenFishAutoTap || !isOnlineActive) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) {
        setIsOnlineActive(false);
        return;
      }
      handleAddMerit(1);
      setLastAutoPulse(Date.now());
      if (woodenFishBgSound) {
        playWoodenFishSound();
      }
    }, 720);
    return () => window.clearInterval(id);
  }, [firebaseUser, woodenFishAutoTap, isOnlineActive, woodenFishBgSound, handleAddMerit]);

  const activeMinutes = Math.floor(onlineActiveSeconds / 60);
  const activeRemSeconds = onlineActiveSeconds % 60;
  const onlineProgressPercent = Math.min(
    (onlineActiveSeconds / MAX_ONLINE_REWARD_SECONDS) * 100,
    100
  );
  const formattedOnlineTimer = `${String(activeMinutes).padStart(2, '0')}:${String(
    activeRemSeconds
  ).padStart(2, '0')}`;
  const onlineSyncBucket = Math.floor(onlineActiveSeconds / 300); // Sync online seconds every 5 min

  // --- Modals & Local Leaderboard ---
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedSouvenir, setSelectedSouvenir] = useState<Souvenir | null>(null);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [dailyRewardItems, setDailyRewardItems] = useState<string[]>([]);
  const [showShop, setShowShop] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showRevivePrompt, setShowRevivePrompt] = useState(false);

  const [localLeaderboard, setLocalLeaderboard] = useState<LocalScoreRecord[]>(() => {
    try {
      const saved = localStorage.getItem('blockfit-leaderboard');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'number') {
        return parsed.map((s: number) => ({ score: s, timestamp: Date.now() }));
      }
      return parsed;
    } catch {
      return [];
    }
  });

  // --- Active Board Interaction State (Native Precision Placement) ---
  const [availableShapes, setAvailableShapes] = useState<ShapeObj[]>([]);
  const [selectedShapeIdx, setSelectedShapeIdx] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<Position | null>(null);
  const [tapPreviewPos, setTapPreviewPos] = useState<Position | null>(null);
  const [isCancelHover, setIsCancelHover] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [clearingLines, setClearingLines] = useState<{ rows: number[]; cols: number[] } | null>(
    null
  );
  const [placedAnimationCells, setPlacedAnimationCells] = useState<{ r: number; c: number }[]>([]);
  const [hint, setHint] = useState<{ shapeIdx: number; r: number; c: number } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [comboCount, setComboCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [history, setHistory] = useState<GameState[]>([]);

  const dragInfoRef = useRef<DragInfo | null>(null);
  const lockedCellRef = useRef<{ r: number; c: number; enteredAt: number } | null>(null);
  const pointerSamplesRef = useRef<PointerSample[]>([]);
  const lastDragEndTimeRef = useRef<number>(0);
  const floatingShapeRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const cloudLoadedRef = useRef(false);

  // --- Campaign Sequential Unlock Helpers (Developer Account Bypasses Locks Exclusively) ---
  const isChapterUnlocked = useCallback(
    (chapterId: string): boolean => {
      if (isDeveloper) return true;
      const idx = CHAPTERS.findIndex((c) => c.id === chapterId);
      if (idx <= 0) return true;
      const prevChapter = CHAPTERS[idx - 1];
      const prevFinalLevel = prevChapter.levels[prevChapter.levels.length - 1];
      return (levelProgress[prevFinalLevel.id] || 0) > 0;
    },
    [levelProgress, isDeveloper]
  );

  const isWorldUnlocked = useCallback(
    (worldId: string): boolean => {
      if (isDeveloper) return true;
      if (worldId === 'world1') return true;
      const world = WORLDS.find((w) => w.id === worldId);
      if (!world || world.chapterIds.length === 0) return false;
      return isChapterUnlocked(world.chapterIds[0]);
    },
    [isChapterUnlocked, isDeveloper]
  );

  const totalCrowns = useMemo(
    () => Object.values(levelProgress).reduce((sum, c) => sum + (c || 0), 0),
    [levelProgress]
  );

  // --- Firebase Auth Subscription, Developer Migration & Strict Account Isolation ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setPlayerProfile(null);
        setMyAvatarUrl(null);
        setFriendships([]);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setIsOnboardingProfile(false);
        cloudLoadedRef.current = false;
        return;
      }

      const isDevAccount = isDeveloperUser(user);

      try {
        let profile = await fetchPlayerProfile(user.uid);
        if (!profile) {
          setPlayerProfile(null);
          setMyAvatarUrl(null);
          setIsOnboardingProfile(true);
          setShowAccountModal(true);
        } else {
          // If this is the verified developer account, migrate existing first account to B10-000000!
          if (isDevAccount && (profile.playerCode !== 'B10-000000' || profile.totalCrowns < 300)) {
            const migrated = await migrateDeveloperAccountToZero(user.uid);
            if (migrated) profile = migrated;
          }
          setPlayerProfile(profile);
          setIsOnboardingProfile(false);
          fetchPlayerAvatar(user.uid, true)
            .then((url) => setMyAvatarUrl(url))
            .catch(() => {});
        }

        const cloudSave = await loadUserCloudSave(user.uid);

        if (isDevAccount) {
          // Exclusive Developer Account Mode: All 100 levels 3-crowned, all souvenirs, all items maxed
          const fullProgress = buildDeveloperFullProgress();
          const allSouvenirs = SOUVENIRS.map((s) => s.id);
          const devInventory: Inventory = {
            coins: Math.max(cloudSave?.coins || 0, DEVELOPER_INVENTORY.coins),
            hints: Math.max(cloudSave?.hints || 0, DEVELOPER_INVENTORY.hints),
            undos: Math.max(cloudSave?.undos || 0, DEVELOPER_INVENTORY.undos),
            refreshes: Math.max(cloudSave?.refreshes || 0, DEVELOPER_INVENTORY.refreshes),
            rotators: Math.max(cloudSave?.rotators || 0, DEVELOPER_INVENTORY.rotators),
            revives: Math.max(cloudSave?.revives || 0, DEVELOPER_INVENTORY.revives),
          };
          setInventory(devInventory);
          localStorage.setItem('blockfit-inventory', JSON.stringify(devInventory));

          setLevelProgress(fullProgress);
          localStorage.setItem('blockfit-level-progress', JSON.stringify(fullProgress));

          setUnlockedSouvenirs(allSouvenirs);
          localStorage.setItem('blockfit-souvenirs', JSON.stringify(allSouvenirs));

          if (cloudSave) {
            setClaimedLevelRewards(cloudSave.claimedLevelRewards || []);
            localStorage.setItem(
              'blockfit-claimed-rewards',
              JSON.stringify(cloudSave.claimedLevelRewards || [])
            );
            setMerit((prev) => {
              const next = Math.max(prev, cloudSave.totalMerit || 0);
              localStorage.setItem('blockfit-merit', String(next));
              return next;
            });
          }
        } else if (cloudSave) {
          // Regular Player Account: Load exact cloud save cleanly (never inherit stale local dev data!)
          const cleanInventory: Inventory = {
            coins: cloudSave.coins ?? DEFAULT_NEW_ACCOUNT_INVENTORY.coins,
            hints: cloudSave.hints ?? DEFAULT_NEW_ACCOUNT_INVENTORY.hints,
            undos: cloudSave.undos ?? DEFAULT_NEW_ACCOUNT_INVENTORY.undos,
            refreshes: cloudSave.refreshes ?? DEFAULT_NEW_ACCOUNT_INVENTORY.refreshes,
            rotators: cloudSave.rotators ?? DEFAULT_NEW_ACCOUNT_INVENTORY.rotators,
            revives: cloudSave.revives ?? DEFAULT_NEW_ACCOUNT_INVENTORY.revives,
          };
          setInventory(cleanInventory);
          localStorage.setItem('blockfit-inventory', JSON.stringify(cleanInventory));

          const cleanProgress = cloudSave.levelProgress || {};
          setLevelProgress(cleanProgress);
          localStorage.setItem('blockfit-level-progress', JSON.stringify(cleanProgress));

          const cleanSouvenirs = cloudSave.unlockedSouvenirs || [];
          setUnlockedSouvenirs(cleanSouvenirs);
          localStorage.setItem('blockfit-souvenirs', JSON.stringify(cleanSouvenirs));

          const cleanClaimed = cloudSave.claimedLevelRewards || [];
          setClaimedLevelRewards(cleanClaimed);
          localStorage.setItem('blockfit-claimed-rewards', JSON.stringify(cleanClaimed));

          const cleanMerit = cloudSave.totalMerit || 0;
          setMerit(cleanMerit);
          localStorage.setItem('blockfit-merit', String(cleanMerit));

          const today = new Date().toDateString();
          if (cloudSave.onlineRewardDate === today) {
            const cleanSec = Math.min(
              MAX_ONLINE_REWARD_SECONDS,
              cloudSave.onlineActiveSeconds || 0
            );
            setOnlineActiveSeconds(cleanSec);
            localStorage.setItem('blockfit-online-active-seconds', String(cleanSec));
            const cleanMilestones = cloudSave.onlineClaimedMilestones || [];
            setOnlineClaimedMilestones(cleanMilestones);
            localStorage.setItem(
              'blockfit-online-claimed-milestones',
              JSON.stringify(cleanMilestones)
            );
          }
        } else {
          // Brand-new regular account with no cloud save yet: enforce clean 3-item starter defaults
          const starter = { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
          setInventory(starter);
          localStorage.setItem('blockfit-inventory', JSON.stringify(starter));
          setLevelProgress({});
          localStorage.setItem('blockfit-level-progress', '{}');
          setUnlockedSouvenirs([]);
          localStorage.setItem('blockfit-souvenirs', '[]');
          setClaimedLevelRewards([]);
          localStorage.setItem('blockfit-claimed-rewards', '[]');
        }
        cloudLoadedRef.current = true;
      } catch (err) {
        console.error('Auth/profile load error:', err);
      }
    });
    return () => unsubscribe();
  }, []);

  // --- Live Subscriptions for Friends & Friend Requests (Signed-in Verified Accounts Only) ---
  useEffect(() => {
    if (!firebaseUser || !playerProfile) {
      setFriendships([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }

    const unsubFriends = subscribeFriendships(
      firebaseUser.uid,
      (list) => setFriendships(list),
      () => {}
    );
    const unsubIncoming = subscribeIncomingFriendRequests(
      firebaseUser.uid,
      (list) => setIncomingFriendRequests(list),
      () => {}
    );
    const unsubOutgoing = subscribeOutgoingFriendRequests(
      firebaseUser.uid,
      (list) => setOutgoingFriendRequests(list),
      () => {}
    );

    return () => {
      unsubFriends();
      unsubIncoming();
      unsubOutgoing();
    };
  }, [firebaseUser?.uid, playerProfile?.uid]);

  // --- Debounced Cloud Save (Quota-Safe) ---
  useEffect(() => {
    if (!authReady || !firebaseUser || !playerProfile || !cloudLoadedRef.current) return;
    const timeout = setTimeout(() => {
      saveUserCloudSave(firebaseUser.uid, {
        coins: inventory.coins,
        hints: inventory.hints,
        undos: inventory.undos,
        refreshes: inventory.refreshes,
        rotators: inventory.rotators,
        revives: inventory.revives,
        onlineActiveSeconds,
        onlineClaimedMilestones,
        onlineRewardDate,
        totalMerit: merit,
        levelProgress,
        unlockedSouvenirs,
        claimedLevelRewards,
        checkInHistory,
        lastCheckIn,
      }).catch(() => {});

      const localBest = localLeaderboard.length > 0 ? localLeaderboard[0].score : 0;
      syncPlayerStats(playerProfile, {
        bestScore: Math.max(playerProfile.bestScore, localBest),
        totalMerit: merit,
        totalCrowns,
      })
        .then((updated) => {
          if (
            updated.bestScore !== playerProfile.bestScore ||
            updated.totalMerit !== playerProfile.totalMerit ||
            updated.totalCrowns !== playerProfile.totalCrowns
          ) {
            setPlayerProfile(updated);
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearTimeout(timeout);
  }, [
    authReady,
    firebaseUser,
    playerProfile?.uid,
    inventory,
    levelProgress,
    unlockedSouvenirs,
    claimedLevelRewards,
    checkInHistory,
    lastCheckIn,
    merit,
    totalCrowns,
    onlineClaimedMilestones,
    onlineRewardDate,
    onlineSyncBucket,
  ]);

  // --- Account Actions ---
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateProfile = async (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => {
    if (!firebaseUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const localBest = localLeaderboard.length > 0 ? localLeaderboard[0].score : 0;
      const created = await createPlayerProfile(firebaseUser.uid, nickname, avatarColor, {
        bestScore: localBest,
        totalMerit: merit,
        totalCrowns,
      });

      if (typeof avatarChange === 'string') {
        const savedUrl = await savePlayerAvatar(firebaseUser.uid, avatarChange);
        setMyAvatarUrl(savedUrl);
      } else {
        setMyAvatarUrl(null);
      }

      // Strictly fix every non-developer new account to exact starter defaults (500 coins, 3 of each item)
      const isDevAccount = isDeveloperUser(firebaseUser);
      const initialInv: Inventory = isDevAccount
        ? { ...DEVELOPER_INVENTORY }
        : { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
      setInventory(initialInv);
      localStorage.setItem('blockfit-inventory', JSON.stringify(initialInv));

      setPlayerProfile(created);
      setIsOnboardingProfile(false);
      setShowAccountModal(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not create profile');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateProfile = async (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => {
    if (!firebaseUser || !playerProfile) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const updated = await updatePlayerDisplay(firebaseUser.uid, nickname, avatarColor);
      if (typeof avatarChange === 'string') {
        const savedUrl = await savePlayerAvatar(firebaseUser.uid, avatarChange);
        setMyAvatarUrl(savedUrl);
      } else if (avatarChange === null) {
        await deletePlayerAvatar(firebaseUser.uid);
        setMyAvatarUrl(null);
      }
      setPlayerProfile({ ...playerProfile, ...updated });
      setShowAccountModal(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not update profile');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutPlayer();
      // Reset local account-scoped state cleanly so switching accounts on the same browser never leaks developer unlocks/items
      const freshStarter = { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
      setInventory(freshStarter);
      setLevelProgress({});
      setUnlockedSouvenirs([]);
      setClaimedLevelRewards([]);
      setMerit(0);
      setUnconvertedMerit(0);
      setWoodenFishAutoTap(false);
      setOnlineActiveSeconds(0);
      setOnlineClaimedMilestones([]);
      localStorage.setItem('blockfit-inventory', JSON.stringify(freshStarter));
      localStorage.setItem('blockfit-level-progress', '{}');
      localStorage.setItem('blockfit-souvenirs', '[]');
      localStorage.setItem('blockfit-claimed-rewards', '[]');
      localStorage.setItem('blockfit-merit', '0');
      localStorage.setItem('blockfit-wf-unconverted-merit', '0');
      localStorage.setItem('blockfit-wf-autotap', 'false');
      localStorage.setItem('blockfit-online-active-seconds', '0');
      localStorage.setItem('blockfit-online-claimed-milestones', '[]');
      setShowAccountModal(false);
    } finally {
      setAuthBusy(false);
    }
  };

  // --- Helpers ---
  const calculateCrowns = (currentScore: number, target: number) => {
    if (currentScore >= target * 2) return 3;
    if (currentScore >= target * 1.5) return 2;
    if (currentScore >= target) return 1;
    return 0;
  };

  const triggerSpecialToast = (msg: string) => {
    setSpecialToast(msg);
    setTimeout(() => {
      setSpecialToast((prev) => (prev === msg ? null : prev));
    }, 1600);
  };

  const updateGlobalInventory = useCallback((type: keyof Inventory, amount: number) => {
    setInventory((prev) => {
      const next = { ...prev, [type]: Math.max(0, prev[type] + amount) };
      localStorage.setItem('blockfit-inventory', JSON.stringify(next));
      return next;
    });
  }, []);

  const updateClaimedRewards = (levelId: string) => {
    setClaimedLevelRewards((prev) => {
      const next = [...prev, levelId];
      localStorage.setItem('blockfit-claimed-rewards', JSON.stringify(next));
      return next;
    });
  };

  const updateInfiniteInventory = (type: keyof Inventory, amount: number) => {
    setInfiniteInventory((prev) => ({ ...prev, [type]: Math.max(0, prev[type] + amount) }));
  };

  const useInventoryItem = (type: keyof Inventory) => {
    // Developer account has infinite items & coins—never deduct!
    if (isDeveloper) return;
    if (gameMode === 'infinite') updateInfiniteInventory(type, -1);
    else updateGlobalInventory(type, -1);
  };

  const getCurrentInventory = (type: keyof Inventory) => {
    return gameMode === 'infinite' ? infiniteInventory[type] : inventory[type];
  };

  const hasCurrentItem = (type: keyof Inventory): boolean => {
    return isDeveloper || getCurrentInventory(type) > 0;
  };

  const formatItemDisplay = (val: number): string => {
    return isDeveloper ? '∞' : val.toLocaleString();
  };

  const unlockSouvenir = (id: string) => {
    if (!unlockedSouvenirs.includes(id)) {
      const next = [...unlockedSouvenirs, id];
      setUnlockedSouvenirs(next);
      localStorage.setItem('blockfit-souvenirs', JSON.stringify(next));
    }
  };

  const handleConvertAllMerit = useCallback(() => {
    setUnconvertedMerit((prev) => {
      const coinsGain = Math.floor(prev / MERIT_PER_COIN);
      if (coinsGain <= 0) return prev;
      const remainder = prev % MERIT_PER_COIN;
      localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
      updateGlobalInventory('coins', coinsGain);
      setLastCoinPulse(Date.now());
      return remainder;
    });
  }, [updateGlobalInventory]);

  // Claim a 120-minute online item milestone (developer account can test-claim any milestone freely)
  const handleClaimOnlineMilestone = (milestone: OnlineMilestoneConfig) => {
    if (!isDeveloper && activeMinutes < milestone.minutes) return;
    if (onlineClaimedMilestones.includes(milestone.minutes)) return;

    milestone.rewards.forEach((r) => {
      updateGlobalInventory(r.item, r.amount);
    });

    const nextClaimed = [...onlineClaimedMilestones, milestone.minutes];
    setOnlineClaimedMilestones(nextClaimed);
    localStorage.setItem('blockfit-online-claimed-milestones', JSON.stringify(nextClaimed));
    playLevelWinSound();
  };

  const registerCheckIn = () => {
    const today = new Date().toDateString();
    setCheckInHistory((prev) => {
      if (!prev.includes(today)) {
        const next = [...prev, today];
        localStorage.setItem('blockfit-checkin-history', JSON.stringify(next));
        return next;
      }
      return prev;
    });
    setLastCheckIn(today);
    localStorage.setItem('blockfit-last-checkin', today);
  };

  const handleDailyCheckIn = () => {
    const today = new Date().toDateString();
    if (lastCheckIn !== today) {
      const dayInCycle = (checkInHistory.length % 7) + 1;
      const rewards: string[] = [];
      if (dayInCycle === 7) {
        updateGlobalInventory('revives', 1);
        rewards.push(`+1 ${t('revive', lang)}`);
        updateGlobalInventory('coins', 200);
        rewards.push(`+200 ${t('coins', lang)}`);
      } else {
        const rand = Math.random();
        if (rand < 0.25) {
          updateGlobalInventory('hints', 1);
          rewards.push(`+1 ${t('hint', lang)}`);
        } else if (rand < 0.5) {
          updateGlobalInventory('undos', 1);
          rewards.push(`+1 ${t('undo', lang)}`);
        } else if (rand < 0.75) {
          updateGlobalInventory('refreshes', 1);
          rewards.push(`+1 ${t('shuffle', lang)}`);
        } else {
          updateGlobalInventory('rotators', 1);
          rewards.push(`+1 ${t('rotate', lang)}`);
        }
        updateGlobalInventory('coins', 50);
        rewards.push(`+50 ${t('coins', lang)}`);
      }
      setDailyRewardItems(rewards);
      setShowDailyReward(true);
      registerCheckIn();
    }
  };

  const handleBuyItem = (item: keyof typeof SHOP_PRICES) => {
    if (isDeveloper) {
      playLevelWinSound();
      return;
    }
    const price = SHOP_PRICES[item];
    if (inventory.coins >= price) {
      updateGlobalInventory('coins', -price);
      updateGlobalInventory(item as keyof Inventory, 1);
      playLevelWinSound();
    } else {
      playLevelFailSound();
    }
  };

  // --- Shape Generation ---
  const generateNewShapes = useCallback(() => {
    const chapterIdx = gameMode === 'level' ? currentLevel?.chapterIndex : undefined;
    const newShapes = generateSmartShapes(score, grid, chapterIdx);
    setAvailableShapes(newShapes);
    setHint(null);
    setTapPreviewPos(null);
  }, [gameMode, score, grid, currentLevel]);

  // --- Score Persistence (Local + Cross-Device Firestore) ---
  const saveScoreToLeaderboard = useCallback(
    (finalScore: number, totalLines: number) => {
      if (finalScore <= 0) return;

      const currentBest = localLeaderboard.length > 0 ? localLeaderboard[0].score : 0;
      const profileBest = playerProfile?.bestScore || 0;
      if (finalScore > Math.max(currentBest, profileBest)) {
        setIsNewHighScore(true);
      }

      const newRecord: LocalScoreRecord = {
        score: finalScore,
        linesCleared: totalLines,
        timestamp: Date.now(),
      };
      const updatedLocal = [...localLeaderboard, newRecord]
        .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.timestamp - a.timestamp))
        .slice(0, 100);
      setLocalLeaderboard(updatedLocal);
      localStorage.setItem('blockfit-leaderboard', JSON.stringify(updatedLocal));

      if (playerProfile && firebaseUser) {
        submitGlobalScore(playerProfile, finalScore, 'infinite', totalLines).catch(() => {});
        if (finalScore > playerProfile.bestScore) {
          syncPlayerStats(playerProfile, {
            bestScore: finalScore,
            totalMerit: merit,
            totalCrowns,
          })
            .then((next) => setPlayerProfile(next))
            .catch(() => {});
        }
      }
    },
    [localLeaderboard, playerProfile, firebaseUser, merit, totalCrowns]
  );

  const saveLevelProgress = (levelId: string, crowns: number) => {
    const existingCrowns = levelProgress[levelId] || 0;
    if (crowns > existingCrowns) {
      const newProgress = { ...levelProgress, [levelId]: crowns };
      setLevelProgress(newProgress);
      localStorage.setItem('blockfit-level-progress', JSON.stringify(newProgress));

      const chapter = CHAPTERS.find((c) => c.levels.some((l) => l.id === levelId));
      if (chapter) {
        const allCleared = chapter.levels.every((l) => (newProgress[l.id] || 0) > 0);
        if (allCleared) {
          unlockSouvenir(chapter.souvenirId);
        }
      }
    }
  };

  const clearLocalLeaderboard = () => {
    setLocalLeaderboard([]);
    localStorage.removeItem('blockfit-leaderboard');
  };

  // --- Start New Game (with Automatic First-Time Chapter Mechanic Briefing) ---
  const startNewGame = (mode: GameMode, level?: LevelConfig | null) => {
    setGameMode(mode);
    setCurrentLevel(level || null);
    if (mode === 'level' && level) {
      setCurrentChapterId(level.chapterId);
      const chapterObj = CHAPTERS.find((c) => c.id === level.chapterId);
      if (chapterObj) setCurrentWorldId(chapterObj.worldId);
    }
    setMovesLeft(level ? level.maxMoves : 0);
    setInfiniteInventory(
      isDeveloper
        ? { hints: 999, undos: 999, refreshes: 999, rotators: 999, coins: 0, revives: 999 }
        : { hints: 3, undos: 3, refreshes: 3, rotators: 3, coins: 0, revives: 0 }
    );
    const initialGrid = mode === 'level' && level ? createLevelGrid(level) : createEmptyGrid();
    setGrid(initialGrid);
    setScore(0);
    setLinesClearedTotal(0);
    setIsGameOver(false);
    setLevelResult(null);
    setIsNewHighScore(false);
    setSelectedShapeIdx(null);
    setTapPreviewPos(null);
    setHoverPos(null);
    setClearingLines(null);
    setPlacedAnimationCells([]);
    setHint(null);
    setSpecialToast(null);
    setAvailableShapes([]);
    setHistory([]);
    setComboCount(0);
    setStreak(0);
    setShowRevivePrompt(false);
    dragInfoRef.current = null;
    lockedCellRef.current = null;
    pointerSamplesRef.current = [];
    setIsDragging(false);
    setIsCancelHover(false);
    setShowResetConfirm(false);
    setShowDailyReward(false);
    setShowShop(false);
    setShowInventory(false);
    setView('game');

    // Auto-show pre-level gameplay briefing before first visit to any special-mechanic chapter (Ch 2–10)
    if (
      mode === 'level' &&
      level &&
      level.gimmick !== 'classic' &&
      !seenChapterBriefings.includes(level.chapterId)
    ) {
      setBriefingLevel(level);
      setShowBriefingModal(true);
    } else {
      setShowBriefingModal(false);
    }
  };

  const handleCloseBriefing = () => {
    if (briefingLevel && !seenChapterBriefings.includes(briefingLevel.chapterId)) {
      const next = [...seenChapterBriefings, briefingLevel.chapterId];
      setSeenChapterBriefings(next);
      localStorage.setItem('blockfit-seen-briefings', JSON.stringify(next));
    }
    setShowBriefingModal(false);
  };

  const getNextLevelConfig = (): LevelConfig | null => {
    if (!currentLevel) return null;
    const chIdx = CHAPTERS.findIndex((c) => c.id === currentLevel.chapterId);
    if (chIdx < 0) return null;
    const chapter = CHAPTERS[chIdx];
    const lvlIdx = chapter.levels.findIndex((l) => l.id === currentLevel.id);
    if (lvlIdx >= 0 && lvlIdx + 1 < chapter.levels.length) {
      return chapter.levels[lvlIdx + 1];
    }
    if (chIdx + 1 < CHAPTERS.length) {
      return CHAPTERS[chIdx + 1].levels[0];
    }
    return null;
  };

  const handleUseRevive = () => {
    if (isDeveloper || inventory.revives > 0) {
      if (!isDeveloper) {
        updateGlobalInventory('revives', -1);
      }
      setMovesLeft((prev) => prev + 7);
      generateNewShapes();
      setShowRevivePrompt(false);
      playLevelWinSound();
    }
  };

  const processLevelWin = useCallback(
    (crowns: number, baseScore?: number, remainingMoves = 0) => {
      if (!currentLevel) return;
      const levelNum = currentLevel.levelIndex;
      const rewards: string[] = [];
      const coinsEarned = currentLevel.coinReward || 0;
      updateGlobalInventory('coins', coinsEarned);

      // Reward remaining moves when player hits 3 Crowns early!
      const moveBonus = crowns === 3 && remainingMoves > 0 ? remainingMoves * 150 : 0;
      if (moveBonus > 0 && typeof baseScore === 'number') {
        setScore(baseScore + moveBonus);
      }

      if (!claimedLevelRewards.includes(currentLevel.id)) {
        if (levelNum % 5 === 0) {
          updateGlobalInventory('refreshes', 1);
          rewards.push(`+1 ${t('shuffle', lang)}`);
          updateClaimedRewards(currentLevel.id);
          if (levelNum === 10) {
            updateGlobalInventory('undos', 1);
            rewards.push(`+1 ${t('undo', lang)}`);
          }
        }
      }
      setLevelResult({
        success: true,
        crowns,
        rewards: rewards.length > 0 ? rewards : undefined,
        coinsEarned,
        moveBonus: moveBonus > 0 ? moveBonus : undefined,
      });
      saveLevelProgress(currentLevel.id, crowns);
      playLevelWinSound();
    },
    [currentLevel, claimedLevelRewards, lang, levelProgress, updateGlobalInventory]
  );

  // --- Game Loop Effects ---
  useEffect(() => {
    if (
      view === 'game' &&
      availableShapes.length === 0 &&
      !isGameOver &&
      !levelResult &&
      !showRevivePrompt
    ) {
      generateNewShapes();
    }
  }, [view, availableShapes, isGameOver, levelResult, showRevivePrompt, generateNewShapes]);

  useEffect(() => {
    if (view !== 'game' || isGameOver || levelResult || showRevivePrompt || showBriefingModal) return;

    if (gameMode === 'level' && currentLevel && movesLeft <= 0 && !clearingLines) {
      const crowns = calculateCrowns(score, currentLevel.targetScore);
      if (crowns >= 1) processLevelWin(crowns, score, 0);
      else setShowRevivePrompt(true);
      return;
    }

    if (availableShapes.length === 0 && !clearingLines) return;

    if (availableShapes.length > 0 && !clearingLines) {
      const matrices = availableShapes.map((s) => s.matrix);
      const over = checkGameOver(grid, matrices);
      if (over) {
        if (gameMode === 'infinite') {
          setIsGameOver(true);
          saveScoreToLeaderboard(score, linesClearedTotal);
          playGameOverSound();
        } else if (gameMode === 'level' && currentLevel) {
          const crowns = calculateCrowns(score, currentLevel.targetScore);
          if (crowns >= 1) processLevelWin(crowns, score, 0);
          else setShowRevivePrompt(true);
        }
      }
    }
  }, [
    view,
    availableShapes,
    grid,
    clearingLines,
    isGameOver,
    score,
    linesClearedTotal,
    gameMode,
    currentLevel,
    levelResult,
    movesLeft,
    showRevivePrompt,
    showBriefingModal,
    saveScoreToLeaderboard,
    processLevelWin,
  ]);

  // --- Placement Engine ---
  const commitPlaceShape = useCallback(
    (shapeIdx: number, r: number, c: number) => {
      if (clearingLines || levelResult || showRevivePrompt || showBriefingModal) return;

      const shapeObj = availableShapes[shapeIdx];
      if (!shapeObj) return;

      const canPlace = canPlaceShape(grid, shapeObj.matrix, { r, c });
      if (!canPlace) return;

      const currentState: GameState = {
        grid,
        score,
        availableShapes,
        isGameOver,
        comboCount,
        streak,
        movesLeft,
        linesClearedTotal,
      };
      setHistory((prev) => [...prev.slice(-15), currentState]);
      setHint(null);
      setTapPreviewPos(null);
      setSelectedShapeIdx(null);
      setHoverPos(null);
      vibrateIfEnabled(14);

      const nextMovesAfterPlace = gameMode === 'level' ? Math.max(0, movesLeft - 1) : movesLeft;
      if (gameMode === 'level') {
        setMovesLeft(nextMovesAfterPlace);
      }

      const newGrid = placeShapeOnGrid(grid, shapeObj.matrix, { r, c }, shapeObj.color);

      const justPlaced: { r: number; c: number }[] = [];
      shapeObj.matrix.forEach((row, dr) => {
        row.forEach((val, dc) => {
          if (val === 1) justPlaced.push({ r: r + dr, c: c + dc });
        });
      });
      setPlacedAnimationCells(justPlaced);
      setTimeout(() => setPlacedAnimationCells([]), 320);

      const { rowIndices, colIndices } = findClearedLines(newGrid);
      const nextShapes = availableShapes.filter((_, idx) => idx !== shapeIdx);

      if (rowIndices.length > 0 || colIndices.length > 0) {
        const newCombo = comboCount + 1;
        const newStreak = streak + 1;
        const totalLines = rowIndices.length + colIndices.length;

        setComboCount(newCombo);
        setStreak(newStreak);
        setLinesClearedTotal((prev) => prev + totalLines);
        playClearSound(totalLines);

        setGrid(newGrid);
        setClearingLines({ rows: rowIndices, cols: colIndices });
        setAvailableShapes(nextShapes);

        setTimeout(() => {
          const resolution = resolveClearedLines(
            newGrid,
            rowIndices,
            colIndices,
            gameMode === 'level' ? currentLevel?.gimmick : undefined
          );
          setGrid(resolution.grid);

          if (resolution.bombsTriggered > 0) {
            playBombSound();
            triggerSpecialToast(lang === 'zh' ? '3×3 能量爆破！+1,500' : '3×3 Blast! +1,500');
          } else if (resolution.bonusMoves > 0) {
            playBonusMoveSound();
            triggerSpecialToast(
              lang === 'zh'
                ? `+${resolution.bonusMoves} 額外步數！`
                : `+${resolution.bonusMoves} Bonus Moves!`
            );
          } else if (resolution.prismMultiplier > 1) {
            triggerSpecialToast(`◆ ×${resolution.prismMultiplier.toFixed(1)}`);
          } else if (gameMode === 'level' && currentLevel?.gimmick === 'gravity') {
            triggerSpecialToast(lang === 'zh' ? '重力下墜' : 'Gravity Shift');
          }

          const finalRemainingMoves = nextMovesAfterPlace + resolution.bonusMoves;
          if (gameMode === 'level' && resolution.bonusMoves > 0) {
            setMovesLeft(finalRemainingMoves);
          }

          const baseLineBonus =
            totalLines * 2000 + (totalLines > 1 ? (totalLines - 1) * 1000 : 0);
          const streakMultiplier = 1 + newStreak * 0.1;
          const earned = Math.floor(
            baseLineBonus * newCombo * streakMultiplier * resolution.prismMultiplier +
              resolution.bonusScore
          );
          const finalNewScore = score + earned;
          setScore(finalNewScore);
          setClearingLines(null);

          if (gameMode === 'level' && currentLevel) {
            const crowns = calculateCrowns(finalNewScore, currentLevel.targetScore);
            if (crowns === 3) {
              processLevelWin(3, finalNewScore, finalRemainingMoves);
            }
          }
        }, 360);
      } else {
        setComboCount(0);
        setStreak(0);
        playPlaceSound();
        setGrid(newGrid);
        setAvailableShapes(nextShapes);
      }
    },
    [
      grid,
      availableShapes,
      clearingLines,
      score,
      comboCount,
      streak,
      isGameOver,
      gameMode,
      currentLevel,
      levelResult,
      movesLeft,
      linesClearedTotal,
      showRevivePrompt,
      showBriefingModal,
      lang,
      processLevelWin,
      vibrateIfEnabled,
    ]
  );

  // --- Tap / Click Two-Step Intuitive Placement (Tap to Preview -> Tap Same Spot to Place) ---
  const handleSelectShape = (index: number) => {
    if (Date.now() - lastDragEndTimeRef.current < 160) return;
    if (
      isGameOver ||
      showResetConfirm ||
      clearingLines ||
      levelResult ||
      showRevivePrompt ||
      showBriefingModal
    )
      return;
    setHint(null);
    setTapPreviewPos(null);
    setSelectedShapeIdx((prev) => (prev === index ? null : index));
  };

  const handleMouseEnterCell = (r: number, c: number) => {
    if (isDragging) return;
    if (selectedShapeIdx === null || tapPreviewPos) {
      setHoverPos(null);
      return;
    }
    setHoverPos({ r, c });
  };

  const handleClickCell = useCallback(
    (r: number, c: number) => {
      if (isDragging) return;
      if (
        selectedShapeIdx === null ||
        isGameOver ||
        showResetConfirm ||
        clearingLines ||
        levelResult ||
        showRevivePrompt ||
        showBriefingModal
      ) {
        return;
      }
      const shape = availableShapes[selectedShapeIdx];
      if (!shape) return;

      // If user already previewed a spot and taps ANY cell inside that preview footprint, commit immediately!
      if (tapPreviewPos) {
        const dr = r - tapPreviewPos.r;
        const dc = c - tapPreviewPos.c;
        if (
          dr >= 0 &&
          dr < shape.matrix.length &&
          dc >= 0 &&
          dc < shape.matrix[0].length &&
          shape.matrix[dr][dc] === 1 &&
          canPlaceShape(grid, shape.matrix, tapPreviewPos)
        ) {
          commitPlaceShape(selectedShapeIdx, tapPreviewPos.r, tapPreviewPos.c);
          return;
        }
      }

      // Otherwise resolve best valid anchor around tapped cell using Magnetic Snap
      const centeredR = r - Math.floor(shape.matrix.length / 2);
      const centeredC = c - Math.floor(shape.matrix[0].length / 2);
      const snapped = findMagneticPlacement(
        grid,
        shape.matrix,
        centeredR,
        centeredC,
        placementSettings.magneticSnap === 'off' ? 'normal' : placementSettings.magneticSnap
      );

      if (snapped.valid) {
        setTapPreviewPos({ r: snapped.r, c: snapped.c });
        setHoverPos(null);
        playLockPreviewSound();
        vibrateIfEnabled(8);
        return;
      }

      if (canPlaceShape(grid, shape.matrix, { r, c })) {
        setTapPreviewPos({ r, c });
        setHoverPos(null);
        playLockPreviewSound();
        vibrateIfEnabled(8);
      }
    },
    [
      isDragging,
      selectedShapeIdx,
      isGameOver,
      showResetConfirm,
      clearingLines,
      levelResult,
      showRevivePrompt,
      showBriefingModal,
      availableShapes,
      grid,
      tapPreviewPos,
      placementSettings.magneticSnap,
      commitPlaceShape,
      vibrateIfEnabled,
    ]
  );

  // --- Native High-Precision Drag & Drop (1:1 Grid Snap + Hysteresis + Pre-Lift Jitter Filter) ---
  const handleDragStart = (index: number, e: React.PointerEvent, trayCellSize: number) => {
    if (
      isGameOver ||
      showResetConfirm ||
      clearingLines ||
      levelResult ||
      showRevivePrompt ||
      showBriefingModal
    )
      return;

    const gridCellSize = gridRef.current
      ? gridRef.current.getBoundingClientRect().width / BOARD_SIZE
      : 35;

    const isTouch = e.pointerType === 'touch';
    const shape = availableShapes[index];
    const shapeCols = shape.matrix[0].length;
    const shapeRows = shape.matrix.length;
    const shapePixelWidth = shapeCols * trayCellSize;
    const shapePixelHeight = shapeRows * trayCellSize;

    // Configurable finger clearance above thumb so target cells stay unobstructed on mobile
    const touchOffset = isTouch ? placementSettings.touchOffsetPx : 0;

    let grabOffsetX: number;
    let grabOffsetY: number;

    if (isTouch) {
      grabOffsetX = shapePixelWidth / 2;
      grabOffsetY = shapePixelHeight * 0.68;
    } else {
      const target = e.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const offsetLeft = (rect.width - shapePixelWidth) / 2;
      const offsetTop = (rect.height - shapePixelHeight) / 2;
      grabOffsetX = e.clientX - (rect.left + offsetLeft);
      grabOffsetY = e.clientY - (rect.top + offsetTop);
    }

    dragInfoRef.current = {
      shapeIdx: index,
      gridCellSize,
      trayCellSize,
      touchOffset,
      pointerId: e.pointerId,
      grabOffsetX,
      grabOffsetY,
      isTouch,
      startX: e.clientX,
      startY: e.clientY,
      hasDragged: false,
    };
    lockedCellRef.current = null;
    pointerSamplesRef.current = [];

    setTapPreviewPos(null);
    setIsDragging(true);
    setIsCancelHover(false);
    setHint(null);

    if (floatingShapeRef.current) {
      floatingShapeRef.current.style.opacity = '0';
    }
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      const dragInfo = dragInfoRef.current;
      if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;
      e.preventDefault();

      // Require small movement threshold before entering active drag so quick taps select cleanly
      if (!dragInfo.hasDragged) {
        const dist = Math.hypot(e.clientX - dragInfo.startX, e.clientY - dragInfo.startY);
        if (dist < 6) return;
        dragInfo.hasDragged = true;
        setSelectedShapeIdx(dragInfo.shapeIdx);
      }

      const scale = dragInfo.gridCellSize / dragInfo.trayCellSize;
      const visualX = e.clientX - dragInfo.grabOffsetX * scale;
      const visualY = e.clientY - dragInfo.grabOffsetY * scale - dragInfo.touchOffset;

      // Cancel zone when dragged back over or below the tray
      let inCancelZone = false;
      if (trayRef.current) {
        const trayRect = trayRef.current.getBoundingClientRect();
        if (e.clientY >= trayRect.top + 8) {
          inCancelZone = true;
        }
      }
      setIsCancelHover(inCancelZone);

      const now = Date.now();

      if (gridRef.current && !inCancelZone) {
        const rect = gridRef.current.getBoundingClientRect();
        const cellSize = rect.width / BOARD_SIZE;
        const rawC = (visualX - rect.left) / cellSize;
        const rawR = (visualY - rect.top) / cellSize;

        const shape = availableShapes[dragInfo.shapeIdx];

        if (shape) {
          let targetR = Math.round(rawR);
          let targetC = Math.round(rawC);
          let valid = false;

          // Cell-switch hysteresis (0.56-cell dead zone) to eliminate boundary jitter
          if (
            lockedCellRef.current &&
            Math.abs(rawR - lockedCellRef.current.r) <= 0.56 &&
            Math.abs(rawC - lockedCellRef.current.c) <= 0.56 &&
            canPlaceShape(grid, shape.matrix, {
              r: lockedCellRef.current.r,
              c: lockedCellRef.current.c,
            })
          ) {
            targetR = lockedCellRef.current.r;
            targetC = lockedCellRef.current.c;
            valid = true;
          } else {
            const magnetic = findMagneticPlacement(
              grid,
              shape.matrix,
              rawR,
              rawC,
              placementSettings.magneticSnap
            );
            targetR = magnetic.r;
            targetC = magnetic.c;
            valid = magnetic.valid;
          }

          const inRange =
            targetR >= -2 && targetR < BOARD_SIZE + 2 && targetC >= -2 && targetC < BOARD_SIZE + 2;

          if (inRange) {
            // Record rolling pointer sample (last 180ms) for pre-lift jitter filtering
            pointerSamplesRef.current.push({ r: targetR, c: targetC, valid, time: now });
            pointerSamplesRef.current = pointerSamplesRef.current.filter((s) => now - s.time <= 180);

            if (valid) {
              const changedCell =
                !lockedCellRef.current ||
                lockedCellRef.current.r !== targetR ||
                lockedCellRef.current.c !== targetC;
              if (changedCell) {
                lockedCellRef.current = { r: targetR, c: targetC, enteredAt: now };
                if (dragInfo.isTouch) vibrateIfEnabled(6);
              }

              // 1:1 Visual Grid-Slot Snap: what you see is 100% where it drops!
              if (floatingShapeRef.current) {
                const snapX = rect.left + targetC * cellSize;
                const snapY = rect.top + targetR * cellSize;
                floatingShapeRef.current.style.transform = `translate3d(${snapX}px, ${snapY}px, 0)`;
                floatingShapeRef.current.style.opacity = '1';
              }
            } else {
              lockedCellRef.current = null;
              if (floatingShapeRef.current) {
                floatingShapeRef.current.style.transform = `translate3d(${visualX}px, ${visualY}px, 0)`;
                floatingShapeRef.current.style.opacity = '0.88';
              }
            }

            setHoverPos((prev) =>
              prev?.r === targetR && prev?.c === targetC ? prev : { r: targetR, c: targetC }
            );
            return;
          }
        }
      }

      lockedCellRef.current = null;
      if (floatingShapeRef.current) {
        floatingShapeRef.current.style.transform = `translate3d(${visualX}px, ${visualY}px, 0)`;
        floatingShapeRef.current.style.opacity = inCancelZone ? '0.45' : '0.95';
      }
      setHoverPos(null);
    },
    [availableShapes, grid, placementSettings.magneticSnap, vibrateIfEnabled]
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent) => {
      const dragInfo = dragInfoRef.current;
      if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;

      const didDrag = dragInfo.hasDragged;
      const shape = availableShapes[dragInfo.shapeIdx];
      let cancelled = false;
      if (trayRef.current) {
        const trayRect = trayRef.current.getBoundingClientRect();
        if (e.clientY >= trayRect.top + 8) {
          cancelled = true;
        }
      }

      if (
        didDrag &&
        !cancelled &&
        !clearingLines &&
        !levelResult &&
        !showRevivePrompt &&
        !showBriefingModal &&
        gridRef.current &&
        shape
      ) {
        const now = Date.now();
        const samples = pointerSamplesRef.current.filter((s) => now - s.time <= 170);
        const currentLock = lockedCellRef.current;

        let resolvedDrop: Position | null = null;

        // Pre-lift micro-drift filter for touch:
        // If finger rolled onto an adjacent cell in the last 45ms right as it lifted off glass,
        // prefer the steadily-held valid cell from 50–150ms earlier.
        if (dragInfo.isTouch && currentLock && now - currentLock.enteredAt < 45) {
          const preLiftSteady = [...samples]
            .reverse()
            .find(
              (s) =>
                s.valid &&
                now - s.time >= 45 &&
                now - s.time <= 155 &&
                (s.r !== currentLock.r || s.c !== currentLock.c) &&
                Math.abs(s.r - currentLock.r) <= 1 &&
                Math.abs(s.c - currentLock.c) <= 1 &&
                canPlaceShape(grid, shape.matrix, { r: s.r, c: s.c })
            );
          if (preLiftSteady) {
            resolvedDrop = { r: preLiftSteady.r, c: preLiftSteady.c };
          }
        }

        // Next prefer the locked valid cell (which matched the 1:1 snapped visual)
        if (
          !resolvedDrop &&
          currentLock &&
          canPlaceShape(grid, shape.matrix, { r: currentLock.r, c: currentLock.c })
        ) {
          resolvedDrop = { r: currentLock.r, c: currentLock.c };
        }

        // Fallback to exact pointerup coordinate or last valid sample within 150ms
        if (!resolvedDrop) {
          const scale = dragInfo.gridCellSize / dragInfo.trayCellSize;
          const visualX = e.clientX - dragInfo.grabOffsetX * scale;
          const visualY = e.clientY - dragInfo.grabOffsetY * scale - dragInfo.touchOffset;
          const rect = gridRef.current.getBoundingClientRect();
          const cellSize = rect.width / BOARD_SIZE;
          const dropC = Math.round((visualX - rect.left) / cellSize);
          const dropR = Math.round((visualY - rect.top) / cellSize);

          if (canPlaceShape(grid, shape.matrix, { r: dropR, c: dropC })) {
            resolvedDrop = { r: dropR, c: dropC };
          } else if (dragInfo.isTouch) {
            const recentValid = [...samples]
              .reverse()
              .find(
                (s) =>
                  s.valid &&
                  now - s.time <= 155 &&
                  Math.abs(s.r - dropR) <= 1 &&
                  Math.abs(s.c - dropC) <= 1 &&
                  canPlaceShape(grid, shape.matrix, { r: s.r, c: s.c })
              );
            if (recentValid) {
              resolvedDrop = { r: recentValid.r, c: recentValid.c };
            }
          }
        }

        let lockedForConfirm = false;

        if (resolvedDrop) {
          if (placementSettings.mode === 'confirm') {
            // Zero-Misdrop Preview & Confirm Mode: lock glowing preview onto board for adjustment or 1-tap confirm
            setSelectedShapeIdx(dragInfo.shapeIdx);
            setTapPreviewPos(resolvedDrop);
            playLockPreviewSound();
            vibrateIfEnabled(10);
            lockedForConfirm = true;
          } else {
            commitPlaceShape(dragInfo.shapeIdx, resolvedDrop.r, resolvedDrop.c);
          }
        }

        if (didDrag && !lockedForConfirm) {
          lastDragEndTimeRef.current = Date.now();
          setSelectedShapeIdx(null);
        } else if (didDrag && lockedForConfirm) {
          lastDragEndTimeRef.current = Date.now();
        }
      } else if (didDrag) {
        lastDragEndTimeRef.current = Date.now();
        setSelectedShapeIdx(null);
      }

      if (floatingShapeRef.current) {
        floatingShapeRef.current.style.opacity = '0';
      }
      dragInfoRef.current = null;
      lockedCellRef.current = null;
      pointerSamplesRef.current = [];
      setIsDragging(false);
      setIsCancelHover(false);
      setHoverPos(null);
    },
    [
      availableShapes,
      grid,
      clearingLines,
      levelResult,
      showRevivePrompt,
      showBriefingModal,
      placementSettings.mode,
      commitPlaceShape,
      vibrateIfEnabled,
    ]
  );

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove, { passive: false });
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  // --- Tool Handlers ---
  const handleUndo = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      history.length === 0 ||
      clearingLines ||
      showResetConfirm ||
      levelResult ||
      showRevivePrompt
    )
      return;
    if (!hasCurrentItem('undos')) return;

    const previousState = history[history.length - 1];
    setGrid(previousState.grid);
    setScore(previousState.score);
    setAvailableShapes(previousState.availableShapes);
    setIsGameOver(previousState.isGameOver);
    setIsNewHighScore(false);
    setComboCount(previousState.comboCount);
    setStreak(previousState.streak);
    setMovesLeft(previousState.movesLeft);
    setLinesClearedTotal(previousState.linesClearedTotal);
    setHistory(history.slice(0, -1));
    setSelectedShapeIdx(null);
    setTapPreviewPos(null);
    setHint(null);
    useInventoryItem('undos');
  };

  const handleRefresh = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGameOver || showResetConfirm || clearingLines || levelResult || showRevivePrompt) return;
    if (!hasCurrentItem('refreshes')) return;
    playShuffleSound();
    generateNewShapes();
    useInventoryItem('refreshes');
    setSelectedShapeIdx(null);
    setTapPreviewPos(null);
    setHint(null);
  };

  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGameOver || showResetConfirm || clearingLines || levelResult || showRevivePrompt) return;
    if (selectedShapeIdx === null) return;
    if (!hasCurrentItem('rotators')) return;

    playShuffleSound();
    const newShapes = availableShapes.map((s, idx) =>
      idx === selectedShapeIdx ? { ...s, matrix: rotateShapeMatrix(s.matrix) } : s
    );
    setAvailableShapes(newShapes);
    setTapPreviewPos(null);
    useInventoryItem('rotators');
    setHint(null);
  };

  const handleHint = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      isGameOver ||
      availableShapes.length === 0 ||
      showResetConfirm ||
      !!clearingLines ||
      levelResult ||
      showRevivePrompt
    )
      return;
    if (!hasCurrentItem('hints')) return;
    const bestMove = findBestMove(grid, availableShapes);
    if (bestMove) {
      setHint(bestMove);
      setTapPreviewPos(null);
      useInventoryItem('hints');
    }
  };

  // --- Render Views ---

  const renderHome = () => {
    const today = new Date().toDateString();
    const isCheckedIn = lastCheckIn === today;
    const bestScoreDisplay = Math.max(
      playerProfile?.bestScore || 0,
      localLeaderboard.length > 0 ? localLeaderboard[0].score : 0
    );

    return (
      <div className="min-h-screen w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/10">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Block10
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettingsModal(true)}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              title={t('settingsTitle', lang)}
              aria-label={t('settingsTitle', lang)}
            >
              <Settings size={18} />
            </button>
            <button
              onClick={() => setShowAccountModal(true)}
              className="h-10 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {playerProfile ? (
                <>
                  <PlayerAvatar
                    uid={playerProfile.uid}
                    nickname={playerProfile.nickname}
                    avatarColor={playerProfile.avatarColor}
                    srcOverride={myAvatarUrl}
                    sizeClass="w-6 h-6"
                    textClass="text-[10px]"
                    roundedClass="rounded-md"
                  />
                  <span className="max-w-[90px] truncate">{playerProfile.nickname}</span>
                </>
              ) : (
                <>
                  <UserCircle2 size={16} />
                  {t('signIn', lang)}
                </>
              )}
            </button>
          </div>
        </header>

        {/* Responsive 2-Column Home Layout */}
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-6 lg:pt-10">
          {/* Left Column: Focal Brand + Primary Modes + 120-Min Online Item Rewards */}
          <section className="lg:col-span-7 flex flex-col gap-6">
            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                Block10
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl">
                {lang === 'zh'
                  ? '10×10 幾何策略消除 · 10 大創意主線章節 · 跨裝置全服排行'
                  : '10×10 tactical block puzzle · 10 creative campaign chapters · Global leaderboard'}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1 font-mono tabular-nums">
                <span>
                  {t('best', lang)} {bestScoreDisplay.toLocaleString()}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('crowns', lang)} {totalCrowns} / 300
                </span>
                {playerProfile ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      {playerProfile.playerCode}
                    </span>
                    {isDeveloper && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                        DEV
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      onClick={() => setShowAccountModal(true)}
                      className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 underline underline-offset-2 transition-colors"
                    >
                      {t('guestPlayer', lang)}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Primary Mode Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                onClick={() => setView('world-select')}
                className="group flex flex-col justify-between text-left p-5 min-h-[124px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-all active:scale-[0.99]"
              >
                <div className="flex items-center justify-between">
                  <MapIcon size={24} />
                  <span className="text-xs font-mono tabular-nums opacity-85">
                    {totalCrowns} / 300
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-lg font-bold leading-tight">{t('adventureMode', lang)}</div>
                  <div className="text-xs text-indigo-100/90 mt-1">
                    {lang === 'zh' ? '3 大世界 · 依序解鎖 100 關' : '3 Worlds · 100 progressive stages'}
                  </div>
                </div>
              </button>

              <button
                onClick={() => startNewGame('infinite')}
                className="group flex flex-col justify-between text-left p-5 min-h-[124px] rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white transition-all active:scale-[0.99]"
              >
                <div className="flex items-center justify-between">
                  <Play size={24} className="text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {t('best', lang)} {bestScoreDisplay.toLocaleString()}
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-lg font-bold leading-tight">{t('infiniteMode', lang)}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {lang === 'zh'
                      ? '智慧配塊 · 成績同步全服排行'
                      : 'Smart deals · Global leaderboard sync'}
                  </div>
                </div>
              </button>
            </div>

            {/* 120-Minute Active-Only Online Item Rewards Track */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Timer size={18} className="text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {t('onlineReward', lang)}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {t('onlineHint', lang)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {formattedOnlineTimer} / 120:00
                  </div>
                  <div
                    className={`text-[10px] font-semibold ${
                      isOnlineActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {isOnlineActive ? t('onlineTracking', lang) : t('onlinePaused', lang)}
                  </div>
                </div>
              </div>

              {/* Overall 120-min Progress Bar */}
              <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-500"
                  style={{ width: `${onlineProgressPercent}%` }}
                />
              </div>

              {/* 6 Milestone Item Buttons: 0, 10, 30, 60, 90, 120 min */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ONLINE_REWARD_MILESTONES.map((m) => {
                  const isClaimed = onlineClaimedMilestones.includes(m.minutes);
                  const isReady = (isDeveloper || activeMinutes >= m.minutes) && !isClaimed;
                  const PrimaryIcon = getItemIcon(m.rewards[0].item);
                  const primaryColor = getItemColorClass(m.rewards[0].item);

                  return (
                    <button
                      key={m.minutes}
                      onClick={() => handleClaimOnlineMilestone(m)}
                      disabled={!isReady}
                      className={`relative flex flex-col items-center justify-between gap-1.5 p-2.5 rounded-xl border text-center transition-all min-h-[84px] ${
                        isClaimed
                          ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-white/5 opacity-55 cursor-default'
                          : isReady
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 dark:border-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 active:scale-95 cursor-pointer shadow-sm'
                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-white/10 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <span className="text-[10px] font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                        {m.minutes}
                        {t('minUnit', lang)}
                      </span>

                      <div className="flex items-center justify-center gap-1">
                        {m.rewards.length > 1 ? (
                          m.rewards.map((rw, idx) => {
                            const Icon = getItemIcon(rw.item);
                            return (
                              <Icon key={idx} size={15} className={getItemColorClass(rw.item)} />
                            );
                          })
                        ) : (
                          <PrimaryIcon size={18} className={primaryColor} />
                        )}
                      </div>

                      <div className="text-[10px] font-semibold leading-tight text-slate-800 dark:text-slate-200 line-clamp-1">
                        {m.rewards.length > 1
                          ? `${t(getItemLabelKey(m.rewards[0].item), lang)}+${t(
                              getItemLabelKey(m.rewards[1].item),
                              lang
                            )}`
                          : `${t(getItemLabelKey(m.rewards[0].item), lang)} ×${
                              m.rewards[0].amount
                            }`}
                      </div>

                      <span
                        className={`text-[10px] font-bold flex items-center gap-0.5 ${
                          isClaimed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isReady
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {isClaimed ? (
                          <>
                            <Check size={10} /> {t('claimedLabel', lang)}
                          </>
                        ) : isReady ? (
                          t('claimLabel', lang)
                        ) : (
                          `${m.minutes - activeMinutes}${t('minUnit', lang)}`
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right Column: Inventory, Quick Navigation, Check-in */}
          <aside className="lg:col-span-5 flex flex-col gap-4">
            {/* Inventory Summary Button */}
            <button
              onClick={() => setShowInventory(true)}
              className="w-full p-4 rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 grid grid-cols-3 gap-2 transition-colors text-left"
            >
              <div className="flex flex-col items-center gap-1">
                <Coins size={17} className="text-amber-500" />
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatItemDisplay(inventory.coins)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('coins', lang)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 border-x border-slate-100 dark:border-white/5">
                <HeartPulse size={17} className="text-rose-500" />
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatItemDisplay(inventory.revives)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('revive', lang)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Backpack size={17} className="text-indigo-500" />
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {isDeveloper
                    ? '∞'
                    : (
                        inventory.hints +
                        inventory.undos +
                        inventory.refreshes +
                        inventory.rotators
                      ).toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('myInventory', lang)}
                </span>
              </div>
            </button>

            {/* Quick Nav: Leaderboard, Friends, Shop, Souvenirs */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setView('leaderboard')}
                className="flex flex-col items-center justify-center gap-1.5 min-h-[82px] p-3 rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                <History size={20} className="text-amber-500" />
                <span className="whitespace-nowrap">{t('records', lang)}</span>
              </button>
              <button
                onClick={() => setView('friends')}
                className="relative flex flex-col items-center justify-center gap-1.5 min-h-[82px] p-3 rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                {incomingFriendRequests.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-sm">
                    {incomingFriendRequests.length}
                  </span>
                )}
                <Users size={20} className="text-emerald-500" />
                <span className="whitespace-nowrap">{t('friends', lang)}</span>
              </button>
              <button
                onClick={() => setShowShop(true)}
                className="flex flex-col items-center justify-center gap-1.5 min-h-[82px] p-3 rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                <ShoppingBag size={20} className="text-indigo-500" />
                <span className="whitespace-nowrap">{t('shop', lang)}</span>
              </button>
              <button
                onClick={() => setView('souvenirs')}
                className="flex flex-col items-center justify-center gap-1.5 min-h-[82px] p-3 rounded-2xl bg-white dark:bg-[#131722] hover:bg-slate-50 dark:hover:bg-[#1A2030] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                <Package size={20} className="text-rose-500" />
                <span className="whitespace-nowrap">{t('souvenirs', lang)}</span>
              </button>
            </div>

            {/* Daily Check-In Button */}
            <button
              onClick={() => setShowCalendar(true)}
              className={`w-full min-h-[50px] px-4 py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors border ${
                !isCheckedIn
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-transparent'
                  : 'bg-white dark:bg-[#131722] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Calendar size={17} />
              {isCheckedIn ? t('checkedIn', lang) : t('dailyCheckIn', lang)}
            </button>
          </aside>
        </main>

        <footer className="pt-8 text-xs text-slate-400 dark:text-slate-600 flex items-center justify-between">
          <span>Block10 · XiaoMin</span>
          <span>10 Chapters · 100 Levels</span>
        </footer>

        {/* Inventory Modal */}
        {showInventory && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={() => setShowInventory(false)}
          >
            <div
              className="bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-6 rounded-3xl flex flex-col gap-4 max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Backpack size={19} className="text-indigo-500" /> {t('myInventory', lang)}
                </h2>
                <button
                  onClick={() => setShowInventory(false)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: Coins, color: 'text-amber-500', label: 'coins', val: inventory.coins },
                  { icon: HeartPulse, color: 'text-rose-500', label: 'revive', val: inventory.revives },
                  { icon: Lightbulb, color: 'text-amber-500', label: 'hint', val: inventory.hints },
                  { icon: RotateCcw, color: 'text-indigo-500', label: 'undo', val: inventory.undos },
                  { icon: Shuffle, color: 'text-emerald-500', label: 'shuffle', val: inventory.refreshes },
                  { icon: RotateCw, color: 'text-purple-500', label: 'rotate', val: inventory.rotators },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="bg-slate-50 dark:bg-slate-900/70 p-3.5 rounded-2xl flex items-center justify-between border border-slate-200 dark:border-white/5"
                  >
                    <div className={`flex items-center gap-2 text-xs font-semibold ${item.color}`}>
                      <item.icon size={16} /> {t(item.label, lang)}
                    </div>
                    <span className="text-base font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatItemDisplay(item.val)}
                    </span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowInventory(false)}
                className="w-full min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-semibold text-sm transition-colors"
              >
                {t('close', lang)}
              </button>
            </div>
          </div>
        )}

        {/* Shop Modal */}
        {showShop && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={() => setShowShop(false)}
          >
            <div
              className="bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-6 rounded-3xl flex flex-col gap-4 max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShoppingBag size={19} className="text-amber-500" /> {t('shop', lang)}
                </h2>
                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-mono text-sm font-bold tabular-nums">
                  <Coins size={15} /> {formatItemDisplay(inventory.coins)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(SHOP_PRICES).map(([item, price]) => {
                  const keyName =
                    item === 'refreshes'
                      ? 'shuffle'
                      : item === 'rotators'
                      ? 'rotate'
                      : item.slice(0, -1);
                  const canAfford = isDeveloper || inventory.coins >= price;
                  return (
                    <button
                      key={item}
                      onClick={() => handleBuyItem(item as keyof typeof SHOP_PRICES)}
                      disabled={!canAfford}
                      className="bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/70 dark:hover:bg-slate-800 p-3.5 rounded-2xl flex flex-col items-center gap-1.5 border border-slate-200 dark:border-white/5 active:scale-95 transition-all disabled:opacity-45"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {t(keyName, lang)}
                      </div>
                      <div className="text-xs font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Coins size={12} /> {price.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setShowShop(false)}
                className="w-full min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl font-semibold text-sm transition-colors"
              >
                {t('close', lang)}
              </button>
            </div>
          </div>
        )}

        {/* Calendar Modal */}
        {showCalendar && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={() => setShowCalendar(false)}
          >
            <div
              className="bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-6 rounded-3xl flex flex-col items-center gap-4 max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between w-full items-center">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar size={19} className="text-emerald-500" /> {t('dailyRewards', lang)}
                </h2>
                <button
                  onClick={() => setShowCalendar(false)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1.5 w-full">
                {Array.from({ length: 30 }, (_, i) => {
                  const day = i + 1;
                  const isToday = day === new Date().getDate();
                  const isChecked = checkInHistory.some(
                    (d) =>
                      new Date(d).getDate() === day &&
                      new Date(d).getMonth() === new Date().getMonth()
                  );
                  const isBigReward = day % 7 === 0;
                  return (
                    <div
                      key={i}
                      className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[11px] font-mono border ${
                        isToday
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60'
                      } ${isChecked ? 'opacity-50' : ''}`}
                    >
                      <span
                        className={
                          isToday
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : 'text-slate-500'
                        }
                      >
                        {day}
                      </span>
                      {isChecked ? (
                        <CheckCircle2 size={11} className="text-emerald-500 mt-0.5" />
                      ) : isBigReward ? (
                        <Gift size={11} className="text-amber-500 mt-0.5" />
                      ) : (
                        <Coins size={9} className="text-slate-400 mt-0.5" />
                      )}
                    </div>
                  );
                })}
              </div>
              {!isCheckedIn ? (
                <button
                  onClick={handleDailyCheckIn}
                  className="w-full min-h-[46px] py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-colors"
                >
                  {t('checkIn', lang)}
                </button>
              ) : (
                <div className="text-emerald-600 dark:text-emerald-400 text-sm font-semibold flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> {t('checkedIn', lang)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Daily Reward Collected */}
        {showDailyReward && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-7 rounded-3xl flex flex-col items-center gap-4 max-w-xs w-full text-center shadow-2xl">
              <Gift size={42} className="text-emerald-500" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {t('dailyRewards', lang)}
              </h2>
              <div className="flex flex-col gap-1.5 bg-slate-50 dark:bg-slate-900/70 w-full p-4 rounded-2xl border border-slate-200 dark:border-white/5">
                {dailyRewardItems.map((item, i) => (
                  <div
                    key={i}
                    className="font-semibold text-sm text-amber-600 dark:text-amber-400"
                  >
                    {item}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowDailyReward(false)}
                className="w-full min-h-[44px] bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold text-sm"
              >
                {t('collect', lang)}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Consistent Campaign Views (Strict Sequential Unlocks across Worlds -> Chapters -> Levels) ---

  const renderWorldSelect = () => (
    <div className="min-h-screen w-full max-w-xl mx-auto px-4 py-5 pb-24 flex flex-col">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          onClick={() => setView('home')}
          className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {t('selectWorld', lang)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {t('crowns', lang)} {totalCrowns} / 300
          </p>
        </div>
        <div className="w-11" />
      </div>

      <div className="flex flex-col gap-3.5">
        {WORLDS.map((world) => {
          const unlocked = isWorldUnlocked(world.id);
          const chaptersInWorld = CHAPTERS.filter((c) => world.chapterIds.includes(c.id));
          let worldCrowns = 0;
          let maxCrowns = 0;
          chaptersInWorld.forEach((ch) => {
            ch.levels.forEach((lvl) => {
              worldCrowns += levelProgress[lvl.id] || 0;
              maxCrowns += 3;
            });
          });
          const progress = Math.round((worldCrowns / maxCrowns) * 100) || 0;

          return (
            <button
              key={world.id}
              disabled={!unlocked}
              onClick={() => {
                setCurrentWorldId(world.id);
                setView('chapter-select');
              }}
              className={`relative flex flex-col gap-4 p-5 rounded-2xl text-left border transition-all ${
                unlocked
                  ? 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-indigo-500 active:scale-[0.99]'
                  : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-white/5 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t(world.id, lang)}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {unlocked ? t(world.id + '_desc', lang) : t('unlockPrevWorld', lang)}
                  </p>
                </div>
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-900"
                  style={{ color: unlocked ? world.accentColor : '#64748b' }}
                >
                  {unlocked ? <Globe2 size={22} /> : <Lock size={20} />}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-mono tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Crown size={13} className="text-amber-500" /> {t('crowns', lang)}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {worldCrowns} / {maxCrowns}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${progress}%`, backgroundColor: world.accentColor }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderChapterSelect = () => {
    const world = WORLDS.find((w) => w.id === currentWorldId) || WORLDS[0];
    const displayedChapters = CHAPTERS.filter((c) => world.chapterIds.includes(c.id));

    return (
      <div className="min-h-screen w-full max-w-xl mx-auto px-4 py-5 pb-24 flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            onClick={() => setView('world-select')}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="text-center min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              {t(world.id, lang)}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('selectChapter', lang)}
            </p>
          </div>
          <div className="w-11" />
        </div>

        {/* Strictly Uniform Single-Column Chapter Cards across World 1, World 2, and World 3 */}
        <div className="flex flex-col gap-3.5 w-full">
          {displayedChapters.map((chapter) => {
            const unlocked = isChapterUnlocked(chapter.id);
            const clearedCount = chapter.levels.filter((l) => (levelProgress[l.id] || 0) > 0).length;
            const totalLevels = chapter.levels.length;
            const chapterCrowns = chapter.levels.reduce(
              (sum, l) => sum + (levelProgress[l.id] || 0),
              0
            );
            const isComplete = clearedCount === totalLevels;
            const souvenir = SOUVENIRS.find((s) => s.id === chapter.souvenirId);
            const SouvenirIcon = (souvenir && IconMap[souvenir.icon]) || Box;

            return (
              <button
                key={chapter.id}
                disabled={!unlocked}
                onClick={() => {
                  setCurrentChapterId(chapter.id);
                  setView('level-select');
                }}
                className={`relative w-full min-h-[188px] flex flex-col justify-between gap-3 p-5 rounded-2xl text-left border transition-all ${
                  unlocked
                    ? 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-indigo-500 active:scale-[0.99]'
                    : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-white/5 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="w-full flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                      {String(chapter.index).padStart(2, '0')} · {t('levelsCount', lang)}
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                      {t(chapter.id, lang)}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2 min-h-[36px]">
                      {unlocked ? t(chapter.id + '_desc', lang) : t('unlockPrevChapter', lang)}
                    </p>
                  </div>
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-900"
                    style={{ color: unlocked ? chapter.accentColor : '#64748b' }}
                  >
                    {unlocked ? <SouvenirIcon size={21} /> : <Lock size={20} />}
                  </div>
                </div>

                <div className="w-full text-[11px] font-medium text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-white/5 pt-2.5 truncate">
                  {unlocked ? t(chapter.id + '_rule', lang) : t('locked', lang)}
                </div>

                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">
                      {clearedCount}/{totalLevels} {t('completed', lang)}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      {isComplete && <CheckCircle2 size={13} className="text-emerald-500" />}
                      <Crown size={12} /> {chapterCrowns}/{totalLevels * 3}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(clearedCount / totalLevels) * 100}%`,
                        backgroundColor: chapter.accentColor,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderLevelSelect = () => {
    const chapter = CHAPTERS.find((c) => c.id === currentChapterId) || CHAPTERS[0];

    return (
      <div className="min-h-screen w-full max-w-xl mx-auto px-4 py-5 pb-24 flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-5">
          <button
            onClick={() => setView('chapter-select')}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="text-center min-w-0">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white truncate">
              {t(chapter.id, lang)}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {t(chapter.id + '_rule', lang)}
            </p>
          </div>
          <button
            onClick={() => {
              setBriefingLevel(chapter.levels[0]);
              setShowBriefingModal(true);
            }}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title={t('mechanicGuideTitle', lang)}
            aria-label={t('mechanicGuideTitle', lang)}
          >
            <HelpCircle size={20} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {chapter.levels.map((level, i) => {
            const crowns = levelProgress[level.id] || 0;
            const isUnlocked =
              isDeveloper || i === 0 || (levelProgress[chapter.levels[i - 1].id] || 0) > 0;
            const isRewardLevel = (i + 1) % 5 === 0;

            return (
              <button
                key={level.id}
                disabled={!isUnlocked}
                onClick={() => startNewGame('level', level)}
                className={`relative aspect-square flex flex-col items-center justify-center rounded-2xl border transition-all p-2 ${
                  isUnlocked
                    ? 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 hover:border-indigo-400 active:scale-95'
                    : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-white/5 opacity-55 cursor-not-allowed'
                }`}
              >
                {isRewardLevel && (
                  <Gift
                    size={13}
                    className={`absolute top-2.5 right-2.5 ${
                      crowns > 0 ? 'text-slate-400' : 'text-emerald-500'
                    }`}
                  />
                )}

                {!isUnlocked ? (
                  <Lock size={20} className="text-slate-400 dark:text-slate-600" />
                ) : (
                  <>
                    <span className="text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {level.label}
                    </span>
                    <div className="flex gap-0.5 mt-1">
                      {[1, 2, 3].map((c) => (
                        <Crown
                          key={c}
                          size={12}
                          className={
                            c <= crowns
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300 dark:text-slate-700'
                          }
                        />
                      ))}
                    </div>
                    <span className="mt-1 text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {level.maxMoves} {t('moves', lang)} · +{level.coinReward}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSouvenirs = () => {
    const totalSouvenirs = SOUVENIRS.length;
    const unlockedCount = unlockedSouvenirs.length;
    const progress = Math.round((unlockedCount / totalSouvenirs) * 100);

    return (
      <div className="min-h-screen w-full max-w-3xl mx-auto px-4 py-5 pb-24 flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-5">
          <button
            onClick={() => setView('home')}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {t('collection', lang)}
          </h1>
          <div className="w-11" />
        </div>

        <div className="w-full bg-white dark:bg-[#131722] rounded-2xl p-4 mb-5 border border-slate-200 dark:border-white/10">
          <div className="flex justify-between text-xs font-semibold mb-2 font-mono tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">
              {t('totalProgress', lang)} ({unlockedCount}/{totalSouvenirs})
            </span>
            <span className="text-indigo-600 dark:text-indigo-400">{progress}%</span>
          </div>
          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {SOUVENIRS.map((souvenir, idx) => {
            const isUnlocked = unlockedSouvenirs.includes(souvenir.id);
            const Icon = IconMap[souvenir.icon] || Box;
            return (
              <button
                key={souvenir.id}
                onClick={() => setSelectedSouvenir(souvenir)}
                className={`relative flex flex-col items-center justify-center p-4 rounded-2xl border transition-all aspect-[4/5] ${
                  isUnlocked
                    ? 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 hover:border-indigo-400'
                    : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-white/5 opacity-65'
                }`}
              >
                <span className="absolute top-2.5 left-3 text-[10px] font-mono text-slate-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3 bg-slate-50 dark:bg-slate-900">
                  {isUnlocked ? (
                    <Icon size={28} color={souvenir.color} />
                  ) : (
                    <HelpCircle size={24} className="text-slate-400 dark:text-slate-600" />
                  )}
                </div>
                {isUnlocked && (
                  <Star
                    size={12}
                    fill="currentColor"
                    className="absolute top-2.5 right-2.5 text-amber-500"
                  />
                )}
                <div className="text-xs font-semibold text-center text-slate-800 dark:text-slate-200 line-clamp-2">
                  {isUnlocked ? t(souvenir.id, lang) : '???'}
                </div>
              </button>
            );
          })}
        </div>

        {selectedSouvenir && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onClick={() => setSelectedSouvenir(null)}
          >
            <div
              className="relative bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-7 rounded-3xl flex flex-col items-center gap-5 max-w-sm w-full shadow-2xl text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedSouvenir(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
              {(() => {
                const isUnlocked = unlockedSouvenirs.includes(selectedSouvenir.id);
                const Icon = IconMap[selectedSouvenir.icon] || Box;
                return (
                  <>
                    <div className="w-24 h-24 rounded-3xl flex items-center justify-center bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                      <Icon
                        size={48}
                        color={isUnlocked ? selectedSouvenir.color : '#64748b'}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {isUnlocked ? t(selectedSouvenir.id, lang) : t('unknownArtifact', lang)}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {isUnlocked
                          ? t(selectedSouvenir.id + '_desc', lang)
                          : t('lockedDesc', lang)}
                      </p>
                    </div>
                    <div className="text-xs font-semibold flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-white/5 w-full justify-center">
                      {isUnlocked ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 size={15} /> {t('acquired', lang)}
                        </span>
                      ) : (
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <Lock size={15} /> {t('locked', lang)}
                        </span>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderGame = () => {
    const historicalBest = Math.max(
      playerProfile?.bestScore || 0,
      localLeaderboard.length > 0 ? localLeaderboard[0].score : 0
    );
    const currentBestScore = Math.max(score, historicalBest);

    const isLevelMode = gameMode === 'level' && currentLevel;
    const target1 = isLevelMode ? currentLevel.targetScore : 0;
    const target2 = target1 * 1.5;
    const target3 = target1 * 2;
    const progressPercent = isLevelMode ? Math.min((score / target3) * 100, 100) : 0;

    // Preview cells: either locked tap-preview OR active drag/hover ghost
    const activePreviewShapeIdx = selectedShapeIdx;
    const activePreviewPos = tapPreviewPos || hoverPos;

    const previewCells: { r: number; c: number; color: string; valid: boolean }[] = [];
    let anticipatedClearRows: number[] = [];
    let anticipatedClearCols: number[] = [];

    if (
      activePreviewShapeIdx !== null &&
      activePreviewPos &&
      availableShapes[activePreviewShapeIdx]
    ) {
      const shape = availableShapes[activePreviewShapeIdx];
      const isValid = canPlaceShape(grid, shape.matrix, activePreviewPos);
      shape.matrix.forEach((row, dr) => {
        row.forEach((val, dc) => {
          if (val === 1) {
            previewCells.push({
              r: activePreviewPos.r + dr,
              c: activePreviewPos.c + dc,
              color: shape.color,
              valid: isValid,
            });
          }
        });
      });

      if (isValid && placementSettings.showClearPreview) {
        const simGrid = placeShapeOnGrid(grid, shape.matrix, activePreviewPos, shape.color);
        const simClears = findClearedLines(simGrid);
        anticipatedClearRows = simClears.rowIndices;
        anticipatedClearCols = simClears.colIndices;
      }
    }

    const totalAnticipatedLines = anticipatedClearRows.length + anticipatedClearCols.length;

    const hintCells: { r: number; c: number; color: string }[] = [];
    if (hint && availableShapes[hint.shapeIdx]) {
      const shape = availableShapes[hint.shapeIdx];
      shape.matrix.forEach((row, dr) => {
        row.forEach((val, dc) => {
          if (val === 1) {
            hintCells.push({ r: hint.r + dr, c: hint.c + dc, color: shape.color });
          }
        });
      });
    }

    const nextLevelConfig = isLevelMode ? getNextLevelConfig() : null;

    return (
      <div
        className="flex flex-col items-center justify-between min-h-screen px-3 py-3 sm:py-5 w-full max-w-lg mx-auto relative"
        onClick={() => {
          if (!isDragging) {
            setSelectedShapeIdx(null);
            setTapPreviewPos(null);
          }
        }}
      >
        {/* Top Game HUD (Uniform Symmetrical Grid across all chapters & worlds) */}
        <div className="w-full flex flex-col gap-2">
          <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center gap-1.5 justify-self-start">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowResetConfirm(true);
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                aria-label={t('quitGame', lang)}
              >
                <Home size={18} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSettingsModal(true);
                }}
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                title={t('settingsTitle', lang)}
                aria-label={t('settingsTitle', lang)}
              >
                <Settings size={18} />
              </button>
              {isLevelMode && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setBriefingLevel(currentLevel);
                    setShowBriefingModal(true);
                  }}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  title={t('mechanicGuideTitle', lang)}
                  aria-label={t('mechanicGuideTitle', lang)}
                >
                  <HelpCircle size={18} />
                </button>
              )}
            </div>

            {/* Score Display */}
            <div className="flex flex-col items-center justify-self-center relative min-w-[104px]">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {isLevelMode
                  ? `${t(currentLevel.chapterId, lang).split(/[：:]/)[0]} · ${t('level', lang)} ${
                      currentLevel.label
                    }`
                  : t('score', lang)}
              </span>
              <div className="relative flex items-center gap-1.5">
                <span className="text-3xl sm:text-4xl font-mono font-bold tabular-nums text-slate-900 dark:text-white leading-none">
                  {score.toLocaleString()}
                </span>
                {comboCount > 1 && (
                  <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                    ×{comboCount}
                  </span>
                )}
              </div>
            </div>

            {/* Moves Left / Best Score */}
            <div className="flex flex-col items-end justify-self-end bg-white dark:bg-[#131722] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 min-w-[76px]">
              {isLevelMode ? (
                <>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {t('moves', lang)}
                  </span>
                  <span
                    className={`text-lg font-mono font-bold tabular-nums leading-tight ${
                      movesLeft <= 4
                        ? 'text-rose-500'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {movesLeft}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Crown size={11} /> {t('best', lang)}
                  </span>
                  <span className="text-base font-mono font-bold tabular-nums leading-tight text-slate-900 dark:text-white">
                    {currentBestScore.toLocaleString()}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Uniform Level Progress Bar + Chapter Mechanic Hint */}
          {isLevelMode && (
            <div className="w-full space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="truncate min-w-0 flex-1">
                  {t(currentLevel.chapterId + '_rule', lang)}
                </span>
                <span className="font-mono tabular-nums shrink-0 text-[10px] sm:text-[11px]">
                  {target1.toLocaleString()} / {target2.toLocaleString()} / {target3.toLocaleString()}
                </span>
              </div>
              <div className="relative h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
                {[0.5, 0.75].map((marker, i) => (
                  <div
                    key={i}
                    className="absolute top-0 bottom-0 w-0.5 bg-white/70 dark:bg-slate-950/70"
                    style={{ left: `${marker * 100}%` }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Live Status / Preview Confirm Action Strip (Fixed height so board never shifts) */}
          <div className="h-8 flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {tapPreviewPos && selectedShapeIdx !== null && availableShapes[selectedShapeIdx] ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    commitPlaceShape(selectedShapeIdx, tapPreviewPos.r, tapPreviewPos.c)
                  }
                  className="h-7 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <Check size={13} />
                  {t('confirmPlaceBtn', lang)}
                  {totalAnticipatedLines > 0 && (
                    <span className="font-mono text-emerald-100">
                      (+{totalAnticipatedLines})
                    </span>
                  )}
                </button>
                <button
                  onClick={() => {
                    setTapPreviewPos(null);
                    setSelectedShapeIdx(null);
                  }}
                  className="h-7 px-2.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <X size={13} />
                  {t('cancelPreviewBtn', lang)}
                </button>
              </div>
            ) : specialToast ? (
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Sparkles size={13} /> {specialToast}
              </span>
            ) : totalAnticipatedLines > 0 ? (
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {t('willClearLines', lang)} {totalAnticipatedLines} {t('linesUnit', lang)}
              </span>
            ) : hint !== null && !isDragging ? (
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {t('hint', lang)} · {t('checkBoard', lang)}
              </span>
            ) : null}
          </div>
        </div>

        {/* 10x10 Board Container */}
        <div
          className="relative bg-white dark:bg-[#131722] p-2.5 sm:p-3 rounded-2xl border border-slate-200 dark:border-white/10 shadow-lg touch-none my-1"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            ref={gridRef}
            className="grid gap-[3px] sm:gap-1"
            style={{
              gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
              width: 'min(90vw, 376px)',
              height: 'min(90vw, 376px)',
            }}
            onMouseLeave={() => !isDragging && !tapPreviewPos && setHoverPos(null)}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const isClearing =
                  clearingLines &&
                  (clearingLines.rows.includes(r) || clearingLines.cols.includes(c));
                const isPlacement = placedAnimationCells.some((p) => p.r === r && p.c === c);
                const preview = previewCells.find((g) => g.r === r && g.c === c);
                const hintCell = hintCells.find((h) => h.r === r && h.c === c);
                const willClear =
                  anticipatedClearRows.includes(r) || anticipatedClearCols.includes(c);

                let displayColor = cell.color;
                let isGhost = false;
                let isPendingCell = false;
                let isHint = false;
                let isValid = true;

                if (preview) {
                  if (tapPreviewPos) {
                    displayColor = preview.color;
                    isPendingCell = true;
                    isValid = true;
                  } else if (!cell.color && cell.special !== 'stone') {
                    displayColor = preview.color;
                    isGhost = true;
                    isValid = preview.valid;
                  } else if (!preview.valid) {
                    isGhost = true;
                    isValid = false;
                  }
                } else if (
                  hintCell &&
                  !cell.color &&
                  cell.special !== 'stone' &&
                  selectedShapeIdx === null &&
                  !isDragging
                ) {
                  displayColor = hintCell.color;
                  isHint = true;
                }

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`relative w-full h-full min-w-0 min-h-0 ${isClearing ? 'animate-clear z-10' : ''}`}
                  >
                    <GridCell
                      color={displayColor}
                      special={cell.special}
                      hp={cell.hp}
                      isGhost={isGhost}
                      isPending={isPendingCell}
                      isHint={isHint}
                      isPlacement={isPlacement}
                      isValid={isValid}
                      willClear={willClear}
                      onClick={() => handleClickCell(r, c)}
                      onMouseEnter={() => handleMouseEnterCell(r, c)}
                    />
                  </div>
                );
              })
            )}
          </div>

          {/* Level Victory Overlay */}
          {levelResult && levelResult.success && (
            <div className="absolute inset-0 bg-white/95 dark:bg-[#090B10]/95 flex flex-col items-center justify-center rounded-2xl z-20 p-6 text-center">
              <div className="flex gap-2 mb-3">
                {[1, 2, 3].map((i) => (
                  <Crown
                    key={i}
                    size={36}
                    className={
                      i <= levelResult.crowns
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-200 dark:text-slate-800'
                    }
                  />
                ))}
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                {t('levelCleared', lang)}
              </h2>
              <div className="text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300 mb-2">
                {t('score', lang)} {score.toLocaleString()}
                {levelResult.coinsEarned ? ` · +${levelResult.coinsEarned} ${t('coins', lang)}` : ''}
              </div>
              {levelResult.moveBonus && (
                <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
                  {t('moveBonus', lang)}: +{levelResult.moveBonus.toLocaleString()}
                </div>
              )}
              {levelResult.rewards && (
                <div className="mb-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {t('rewardsClaimed', lang)}: {levelResult.rewards.join(' · ')}
                </div>
              )}
              <div className="flex flex-col gap-2.5 w-full max-w-xs mt-1">
                {nextLevelConfig && (
                  <button
                    onClick={() => startNewGame('level', nextLevelConfig)}
                    className="min-h-[46px] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                  >
                    {t('nextLevel', lang)} <ArrowRight size={16} />
                  </button>
                )}
                <button
                  onClick={() => setView('level-select')}
                  className="min-h-[44px] flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                >
                  <ListOrdered size={16} /> {t('selectLevel', lang)}
                </button>
                <button
                  onClick={() => startNewGame('level', currentLevel)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white py-1.5"
                >
                  {t('replay', lang)}
                </button>
              </div>
            </div>
          )}

          {/* Revive Prompt Overlay */}
          {showRevivePrompt && (
            <div className="absolute inset-0 bg-white/95 dark:bg-[#090B10]/95 flex flex-col items-center justify-center rounded-2xl z-30 p-6 text-center">
              <HeartPulse size={44} className="text-rose-500 mb-3" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1.5">
                {t('outOfMoves', lang)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 max-w-xs">
                {t('revivePrompt', lang)}
              </p>
              <div className="flex flex-col gap-2.5 w-full max-w-xs">
                <button
                  onClick={handleUseRevive}
                  disabled={!isDeveloper && inventory.revives <= 0}
                  className="w-full min-h-[48px] bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-semibold text-sm disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <HeartPulse size={18} /> {t('useRevive', lang)} ({formatItemDisplay(inventory.revives)})
                </button>
                <button
                  onClick={() => {
                    setShowRevivePrompt(false);
                    setIsGameOver(true);
                    playLevelFailSound();
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white py-2"
                >
                  {t('giveUp', lang)}
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {isGameOver && !levelResult && !showRevivePrompt && (
            <div className="absolute inset-0 bg-white/95 dark:bg-[#090B10]/95 flex flex-col items-center justify-center rounded-2xl z-20 p-6 text-center">
              {isNewHighScore ? (
                <div className="flex flex-col items-center mb-2">
                  <Crown size={40} className="text-amber-500 fill-amber-500/20" />
                  <span className="text-amber-600 dark:text-amber-400 font-bold text-sm">
                    {t('newBest', lang)}
                  </span>
                </div>
              ) : (
                <AlertCircle size={40} className="text-rose-500 mb-2" />
              )}

              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                {isLevelMode ? t('levelFailed', lang) : t('gameOver', lang)}
              </h2>

              <div className="px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 mb-5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('finalScore', lang)}
                </div>
                <div className="text-3xl font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {score.toLocaleString()}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 w-full max-w-xs">
                <button
                  onClick={handleUndo}
                  disabled={history.length === 0 || !hasCurrentItem('undos')}
                  className="min-h-[44px] flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl font-semibold text-sm disabled:opacity-40"
                >
                  <RotateCcw size={16} />
                  {t('undoLastMove', lang)} ({formatItemDisplay(getCurrentInventory('undos'))})
                </button>
                <button
                  onClick={() => startNewGame(gameMode, currentLevel)}
                  className="min-h-[46px] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-semibold text-sm"
                >
                  <RefreshCw size={16} />
                  {t('tryAgain', lang)}
                </button>
                <button
                  onClick={() => (isLevelMode ? setView('level-select') : setView('home'))}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white py-1.5"
                >
                  {isLevelMode ? t('backToLevels', lang) : t('backToMenu', lang)}
                </button>
              </div>
            </div>
          )}

          {/* Quit Confirm Overlay */}
          {showResetConfirm && (
            <div className="absolute inset-0 bg-white/95 dark:bg-[#090B10]/95 flex flex-col items-center justify-center rounded-2xl z-30 p-6 text-center">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                {t('quitGame', lang)}?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                {t('progressLost', lang)}
              </p>
              <div className="flex flex-col gap-2.5 w-full max-w-xs">
                <button
                  onClick={() => startNewGame(gameMode, currentLevel)}
                  className="min-h-[44px] rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-500"
                >
                  {t('restart', lang)}
                </button>
                <button
                  onClick={() => setView('home')}
                  className="min-h-[44px] rounded-xl font-semibold text-sm text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {t('exitToHome', lang)}
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="min-h-[40px] text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  {t('cancel', lang)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Thumb-Zone: Clean Tools Row + Shape Tray */}
        <div
          className="w-full max-w-md flex flex-col gap-2.5 mt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center px-1">
            <div className="flex gap-2">
              <button
                onClick={handleUndo}
                disabled={
                  history.length === 0 ||
                  !!clearingLines ||
                  showResetConfirm ||
                  !hasCurrentItem('undos') ||
                  !!levelResult ||
                  showRevivePrompt
                }
                className="h-11 px-3 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums transition-colors"
                title={t('undo', lang)}
              >
                <RotateCcw size={16} />
                <span>{formatItemDisplay(getCurrentInventory('undos'))}</span>
              </button>

              <button
                onClick={handleRotate}
                disabled={
                  selectedShapeIdx === null ||
                  !!clearingLines ||
                  showResetConfirm ||
                  isGameOver ||
                  !hasCurrentItem('rotators') ||
                  !!levelResult ||
                  showRevivePrompt
                }
                className="h-11 px-3 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums transition-colors"
                title={t('rotate', lang)}
              >
                <RotateCw size={16} />
                <span>{formatItemDisplay(getCurrentInventory('rotators'))}</span>
              </button>

              <button
                onClick={handleRefresh}
                disabled={
                  !!clearingLines ||
                  showResetConfirm ||
                  isGameOver ||
                  !hasCurrentItem('refreshes') ||
                  !!levelResult ||
                  showRevivePrompt
                }
                className="h-11 px-3 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums transition-colors"
                title={t('shuffle', lang)}
              >
                <Shuffle size={16} />
                <span>{formatItemDisplay(getCurrentInventory('refreshes'))}</span>
              </button>
            </div>

            <button
              onClick={handleHint}
              disabled={
                isGameOver ||
                availableShapes.length === 0 ||
                showResetConfirm ||
                !!clearingLines ||
                !!levelResult ||
                showRevivePrompt ||
                !hasCurrentItem('hints')
              }
              className="h-11 px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-35 flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Lightbulb size={16} />
              <span>{t('hint', lang)}</span>
              <span className="font-mono tabular-nums">
                {formatItemDisplay(getCurrentInventory('hints'))}
              </span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#131722] rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
            <ShapeTray
              shapes={availableShapes}
              selectedIndex={selectedShapeIdx}
              draggingIndex={
                isDragging && dragInfoRef.current?.hasDragged ? dragInfoRef.current.shapeIdx : null
              }
              isCancelHover={isCancelHover}
              onSelectShape={handleSelectShape}
              onDragStart={handleDragStart}
              trayRef={trayRef}
            />
          </div>
        </div>

        {/* Floating Dragged Shape (1:1 Grid-Snapped when over valid slot) */}
        <div
          ref={floatingShapeRef}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            transform: 'translate3d(0,0,0)',
            pointerEvents: 'none',
            zIndex: 50,
            opacity: 0,
          }}
        >
          {isDragging &&
            dragInfoRef.current &&
            availableShapes[dragInfoRef.current.shapeIdx] && (
              <ShapeRenderer
                matrix={availableShapes[dragInfoRef.current.shapeIdx].matrix}
                color={availableShapes[dragInfoRef.current.shapeIdx].color}
                cellSize={dragInfoRef.current.gridCellSize}
                className="drop-shadow-xl"
              />
            )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] dark:bg-[#090B10] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {view === 'home' && renderHome()}
      {view === 'leaderboard' && (
        <LeaderboardView
          lang={lang}
          profile={playerProfile}
          localScores={localLeaderboard}
          friendships={friendships}
          incomingRequests={incomingFriendRequests}
          outgoingRequests={outgoingFriendRequests}
          onBack={() => setView('home')}
          onOpenAccount={() => setShowAccountModal(true)}
          onClearLocalScores={clearLocalLeaderboard}
        />
      )}
      {view === 'friends' && (
        <FriendsView
          lang={lang}
          profile={playerProfile}
          friendships={friendships}
          incomingRequests={incomingFriendRequests}
          outgoingRequests={outgoingFriendRequests}
          onBack={() => setView('home')}
          onOpenAccount={() => setShowAccountModal(true)}
        />
      )}
      {view === 'world-select' && renderWorldSelect()}
      {view === 'chapter-select' && renderChapterSelect()}
      {view === 'level-select' && renderLevelSelect()}
      {view === 'souvenirs' && renderSouvenirs()}
      {view === 'game' && renderGame()}

      {/* Pinned Corner Wooden Fish Merit Mini-Game (Auto-accumulate is Account-only; Online Rewards work for Guests too) */}
      <WoodenFishWidget
        merit={merit}
        unconvertedMerit={unconvertedMerit}
        autoTap={woodenFishAutoTap}
        autoConvert={woodenFishAutoConvert}
        bgSound={woodenFishBgSound}
        isOnlineActive={isOnlineActive}
        isSignedIn={Boolean(firebaseUser)}
        lastAutoPulse={lastAutoPulse}
        lastCoinPulse={lastCoinPulse}
        onToggleAutoTap={() => {
          if (!firebaseUser) {
            setShowAccountModal(true);
            return;
          }
          setWoodenFishAutoTap((v) => !v);
        }}
        onToggleAutoConvert={() => setWoodenFishAutoConvert((v) => !v)}
        onToggleBgSound={() => setWoodenFishBgSound((v) => !v)}
        onAddMerit={handleAddMerit}
        onConvertAllMerit={handleConvertAllMerit}
        onOpenAccount={() => setShowAccountModal(true)}
        lang={lang}
        compactCorner={view !== 'game'}
      />

      {/* Pre-Level Chapter Mechanic Briefing Modal */}
      <ChapterBriefingModal
        level={briefingLevel}
        isOpen={showBriefingModal}
        lang={lang}
        onStart={handleCloseBriefing}
      />

      {/* Account & Sequential Player ID Modal */}
      <AccountModal
        isOpen={showAccountModal}
        isOnboarding={isOnboardingProfile}
        isSignedIn={Boolean(firebaseUser)}
        isDeveloper={isDeveloper}
        profile={playerProfile}
        currentAvatarUrl={myAvatarUrl}
        lang={lang}
        authBusy={authBusy}
        authError={authError}
        onClose={() => setShowAccountModal(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onCreateProfile={handleCreateProfile}
        onUpdateProfile={handleUpdateProfile}
        onSignOut={handleSignOut}
      />

      {/* Audio Volume & Placement Settings Modal */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        lang={lang}
        theme={theme}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        volume={sfxVolume}
        muted={sfxMuted}
        onChangeVolume={handleChangeVolume}
        onToggleMute={handleToggleMute}
        woodenFishBgSound={woodenFishBgSound}
        onToggleWoodenFishBgSound={() => setWoodenFishBgSound((v) => !v)}
        placementSettings={placementSettings}
        onUpdatePlacementSettings={handleUpdatePlacementSettings}
        onResetPlacementSettings={handleResetPlacementSettings}
      />
    </div>
  );
};

export default App;