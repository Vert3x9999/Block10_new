import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  lazy,
  Suspense,
  startTransition,
} from 'react';
import {
  GridType,
  ShapeObj,
  Position,
  GameState,
  LevelConfig,
  LevelProgress,
  Inventory,
  PlayerProfile,
  LocalScoreRecord,
  OnlineMilestoneConfig,
  PlacementSettings,
  MagneticSnapLevel,
  FriendRequest,
  Friendship,
  StyleThemeId,
  SpecialCellType,
  RunTelemetry,
  DailyChallengeStore,
  CosmeticLoadout,
  CosmeticSlot,
  PetSkinMode,
  GachaSliceId,
  SanrioCharacterId,
  SanrioGachaStore,
  UnlockedCosmetics,
  CloudSavePayload,
  UserCrossDeviceSyncPayload,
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
  CHANGELOG_SKIP_KEY,
  CHANGELOG_SESSION_KEY,
  LATEST_CHANGELOG_VERSION,
  DAILY_CHALLENGE_MAX_MOVES,
  DAILY_MEDAL_TARGETS,
  GACHA_COIN_TICKET_PRICE,
  LEADERBOARD_RESET_MS,
  LOCAL_LEADERBOARD_STORAGE_KEY,
} from './constants';
import {
  createEmptyGrid,
  createLevelGrid,
  canPlaceShape,
  placeShapeOnGrid,
  findClearedLines,
  findAnticipatedClearedLines,
  resolveClearedLines,
  checkGameOverWithHold,
  isBoardPerfectClear,
  findBestMove,
  rotateShapeMatrix,
  generateSmartShapes,
  isTouchDragInCancelZone,
} from './utils/gameLogic';
import {
  INFINITE_ELEMENT_LABELS,
  applyInfiniteTurnStep,
  getInfiniteStageConfig,
  getInfiniteScoreMultiplier,
} from './utils/infiniteEscalation';
import {
  getTodayDateKey,
  formatShortDateLabel,
  createDailyGrid,
  generateDailyDeal,
  loadDailyChallengeStore,
  saveDailyChallengeStore,
  mergeDailyChallengeStores,
  recordDailyChallengeResult,
  getDailyMedalForScore,
} from './utils/dailyChallenge';
import {
  playPlaceSound,
  playSnapTickSound,
  playCancelDropSound,
  playClearSound,
  playHoldSound,
  playFeverSound,
  playPerfectClearSound,
  playBombSound,
  playBonusMoveSound,
  playGameOverSound,
  playShuffleSound,
  playLevelWinSound,
  playLevelFailSound,
  playWoodenFishSound,
  playGrandPrizeFanfare,
  getMasterVolume,
  getSoundMuted,
  setMasterVolume,
  setSoundMuted,
} from './utils/soundEffects';
import {
  AppAuthUser,
  subscribeAuthState,
  isDeveloperUser,
  migrateDeveloperAccountToZero,
  purgeDeveloperScores,
  purgePreResetScores,
  deduplicateGlobalScoresAdmin,
  signInWithGoogle,
  signOutPlayer,
  formatAuthError,
  fetchPlayerProfile,
  claimLegacyFirebaseAccount,
  createPlayerProfile,
  updatePlayerDisplay,
  syncPlayerStats,
  submitGlobalScore,
  fetchMyCloudScores,
  loadUserCloudSave,
  saveUserCloudSave,
  subscribeUserCloudSave,
  loadUserCrossDeviceSync,
  saveUserCrossDeviceSync,
  subscribeUserCrossDeviceSync,
  recordAccountLoginSession,
  fetchPlayerAvatar,
  savePlayerAvatar,
  deletePlayerAvatar,
  subscribeFriendships,
  subscribeIncomingFriendRequests,
  subscribeOutgoingFriendRequests,
} from './utils/supabase';
import { t } from './utils/translations';
import {
  BASIC_THEMES,
  SANRIO_THEMES,
  getThemeClasses,
  getThemeConfigById,
  normalizeStyleTheme,
} from './utils/themes';
import {
  SANRIO_CHARACTER_META,
  countClaimableMissions,
  countCompletedSanrioPools,
  createDefaultSanrioStore,
  createEmptyDailyMissions,
  getNextSpinCost,
  isAllSanrioPoolsComplete,
  loadCosmeticLoadout,
  loadSanrioGachaStore,
  loadUnlockedCosmetics,
  mergeSanrioGachaStores,
  mergeUnlockedCosmetics,
  rollSanrioWheel,
  saveCosmeticLoadout,
  saveSanrioGachaStore,
  saveUnlockedCosmetics,
} from './utils/sanrioGacha';
import {
  MONTHLY_TICKET_CHECKIN_DAYS,
  computeAccountMailbox,
} from './utils/mailbox';
import { isValidPlayerTitleId } from './utils/titles';
import {
  loadActiveGameSession,
  saveActiveGameSession,
  clearActiveGameSession,
  SavedActiveSession,
  RestoredActiveSession,
} from './utils/sessionStorage';
import { preloadAllSanrioAssets } from './utils/sanrioPreloader';
import { resetAllStarsColorBag } from './utils/sanrioBlockIcons';
import {
  applyPetSkinToAllChars,
  compactCosmeticLoadoutForSync,
  resolveEquippedPetSkin,
  setCharPetSkinInLoadout,
} from './utils/companionRegistry';
import GridCell from './components/GridCell';
import ShapeTray from './components/ShapeTray';
import ShapeRenderer from './components/ShapeRenderer';
import WoodenFishWidget from './components/WoodenFishWidget';
import PlayerAvatar from './components/PlayerAvatar';
import PlayerTitleBadge from './components/PlayerTitleBadge';
import Block10Logo, { LOGO_PALETTES } from './components/Block10Logo';
import GoldCoinIcon from './components/GoldCoinIcon';
import LandingView from './components/LandingView';
import AnimatedSceneBackdrop from './components/AnimatedSceneBackdrop';
import InteractiveCornerPet, { PetReactionSignal } from './components/InteractiveCornerPet';
import SanrioLive2DChar from './components/SanrioLive2DChar';

// Lazy-loaded heavy views & modals to keep initial JS RAM & parse cost lean on mobile
const AccountModal = lazy(() => import('./components/AccountModal'));
const LeaderboardView = lazy(() => import('./components/LeaderboardView'));
const FriendsView = lazy(() => import('./components/FriendsView'));
const ChapterBriefingModal = lazy(() => import('./components/ChapterBriefingModal'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
const SouvenirArt = lazy(() => import('./components/SouvenirArt'));
const SouvenirsVaultView = lazy(() => import('./components/SouvenirsVaultView'));
const ThemeWardrobeModal = lazy(() => import('./components/ThemeWardrobeModal'));
const CompanionStudioModal = lazy(() => import('./components/CompanionStudioModal'));
const CoinShopModal = lazy(() => import('./components/CoinShopModal'));
const MailboxModal = lazy(() => import('./components/MailboxModal'));
const ChangelogModal = lazy(() => import('./components/ChangelogModal'));
const SanrioGachaView = lazy(() => import('./components/SanrioGachaView'));
const BugReportModal = lazy(() => import('./components/BugReportModal'));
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
  Gem,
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
  Palette,
  ArrowDown,
  ChevronRight,
  ScrollText,
  Flame,
  Award,
  Ticket,
  Bug,
  ShieldCheck,
  Mail,
  MailOpen,
  ArrowLeftRight,
} from 'lucide-react';

interface DragInfo {
  shapeIdx: number;
  gridCellSize: number;
  gridCellSizeX: number;
  gridCellSizeY: number;
  trayCellSize: number;
  touchOffset: number;
  pointerId: number;
  grabOffsetX: number;
  grabOffsetY: number;
  isTouch: boolean;
  startX: number;
  startY: number;
  hasDragged: boolean;
  gridRect: DOMRect | null;
  trayRect: DOMRect | null;
}

const NOOP = () => {};

interface PointerSample {
  r: number;
  c: number;
  valid: boolean;
  time: number;
}

type ViewState =
  | 'landing'
  | 'home'
  | 'gacha'
  | 'game'
  | 'leaderboard'
  | 'friends'
  | 'world-select'
  | 'chapter-select'
  | 'level-select'
  | 'souvenirs';
type GameMode = 'infinite' | 'level' | 'daily';

const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
};

const DEFAULT_PLACEMENT_SETTINGS: PlacementSettings = {
  magneticSnap: 'normal',
  touchOffsetPx: 76,
  showClearPreview: true,
  hapticsEnabled: true,
  boardViewMode: '2d',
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

// Smart Magnetic Placement Resolver: exact rounded cell first, then pulls smoothly into nearby gaps with line-clear affinity
const findMagneticPlacement = (
  grid: GridType,
  shapeMatrix: number[][],
  rawR: number,
  rawC: number,
  snapLevel: MagneticSnapLevel,
  isTouch = true
): { r: number; c: number; valid: boolean } => {
  const exactR = Math.round(rawR);
  const exactC = Math.round(rawC);

  if (canPlaceShape(grid, shapeMatrix, { r: exactR, c: exactC })) {
    return { r: exactR, c: exactC, valid: true };
  }

  if (snapLevel === 'off') {
    return { r: exactR, c: exactC, valid: false };
  }

  // Tighter snap radius on precision desktop mouse so pieces never jump unexpectedly to wrong slots
  const maxDist = isTouch
    ? snapLevel === 'strong'
      ? 1.35
      : 0.92
    : snapLevel === 'strong'
    ? 0.95
    : 0.62;
  const searchSpan = isTouch && snapLevel === 'strong' ? 2 : 1;
  let bestPos: Position | null = null;
  let bestScore = Infinity;

  for (let dr = -searchSpan; dr <= searchSpan; dr++) {
    for (let dc = -searchSpan; dc <= searchSpan; dc++) {
      if (dr === 0 && dc === 0) continue;
      const candR = exactR + dr;
      const candC = exactC + dc;
      const dist = Math.hypot(candR - rawR, candC - rawC);
      if (dist <= maxDist && canPlaceShape(grid, shapeMatrix, { r: candR, c: candC })) {
        const clears = findAnticipatedClearedLines(grid, shapeMatrix, { r: candR, c: candC });
        const hasLineClear = clears.rowIndices.length > 0 || clears.colIndices.length > 0;
        const effectiveScore = dist - (hasLineClear ? 0.16 : 0);
        if (effectiveScore < bestScore) {
          bestScore = effectiveScore;
          bestPos = { r: candR, c: candC };
        }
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

const LAST_AUTH_UID_KEY = 'blockfit-last-auth-uid';
const ACCOUNT_SCOPED_STORAGE_KEYS = [
  'blockfit-inventory',
  'blockfit-level-progress',
  'blockfit-souvenirs',
  'blockfit-claimed-rewards',
  'blockfit-merit',
  'blockfit-wf-unconverted-merit',
  'blockfit-wf-autotap',
  'blockfit-online-reward-date',
  'blockfit-online-active-seconds',
  'blockfit-online-claimed-milestones',
  'blockfit-checkin-history',
  'blockfit-last-checkin',
  'blockfit-leaderboard',
  LOCAL_LEADERBOARD_STORAGE_KEY,
  'blockfit-leaderboard-s2',
  'blockfit-active-session-v1',
  'blockfit-daily-challenge-v1',
  'blockfit-sanrio-gacha-v1',
  'blockfit-cosmetic-loadout-v1',
  'blockfit-unlocked-cosmetics-v1',
  'blockfit-style-theme',
  'blockfit-seen-briefings',
] as const;

const clearAllAccountLocalStorage = () => {
  try {
    ACCOUNT_SCOPED_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
  clearActiveGameSession();
};

const createCleanUnlockedCosmetics = (): UnlockedCosmetics => ({
  backgrounds: ['toybox'],
  boards: ['toybox'],
  blocks: ['toybox'],
  pets: [],
  titles: [],
  claimedMails: [],
});

const createCleanCosmeticLoadout = (): CosmeticLoadout => ({
  background: 'toybox',
  board: 'toybox',
  blocks: 'toybox',
  pet: null,
  petSkin: 'classic',
  title: null,
});

const createCleanDailyStore = (): DailyChallengeStore => ({
  streak: 0,
  lastCompletedDate: null,
  records: {},
});

const App: React.FC = () => {
  // Guest Mode opens completely fresh on every new page/tab (zero local persistence & zero leftover records!)
  const bootSignedInRef = useRef<boolean | null>(null);
  if (bootSignedInRef.current === null) {
    let expectedAuth = false;
    try {
      expectedAuth = Boolean(localStorage.getItem(LAST_AUTH_UID_KEY));
    } catch {
      expectedAuth = false;
    }
    if (!expectedAuth) {
      clearAllAccountLocalStorage();
    }
    bootSignedInRef.current = expectedAuth;
  }
  const bootSignedIn = bootSignedInRef.current;
  const isSignedInRef = useRef<boolean>(bootSignedIn);
  const recordedLoginUidRef = useRef<string | null>(null);

  // Only restore unfinished matches for signed-in accounts (guests ALWAYS start fresh on new page loads!)
  const restoredSessionRef = useRef<RestoredActiveSession | null | undefined>(undefined);
  if (restoredSessionRef.current === undefined) {
    restoredSessionRef.current = bootSignedIn ? loadActiveGameSession() : null;
  }
  const initialSession = restoredSessionRef.current;

  // --- View & Settings ---
  const [view, setView] = useState<ViewState>(() => (initialSession ? 'game' : 'landing'));
  const [gameMode, setGameMode] = useState<GameMode>(() => initialSession?.gameMode ?? 'infinite');
  const [showOnlineRewardsModal, setShowOnlineRewardsModal] = useState(false);

  // Auto-popup Changelog before entering the Login Screen (suppressed when immediately resuming an active match)
  const [changelogAutoMode, setChangelogAutoMode] = useState<boolean>(() => {
    if (initialSession) return false;
    try {
      const skipped = localStorage.getItem(CHANGELOG_SKIP_KEY) === 'true';
      const seenSession = sessionStorage.getItem(CHANGELOG_SESSION_KEY) === 'true';
      return !skipped && !seenSession;
    } catch {
      return true;
    }
  });
  const [showChangelog, setShowChangelog] = useState<boolean>(() => {
    if (initialSession) return false;
    try {
      const skipped = localStorage.getItem(CHANGELOG_SKIP_KEY) === 'true';
      const seenSession = sessionStorage.getItem(CHANGELOG_SESSION_KEY) === 'true';
      return !skipped && !seenSession;
    } catch {
      return true;
    }
  });
  const pendingEnterAfterSignInRef = useRef<boolean>(false);

  const [gachaStore, setGachaStore] = useState<SanrioGachaStore>(() =>
    bootSignedIn ? loadSanrioGachaStore() : createDefaultSanrioStore()
  );
  const [unlockedCosmetics, setUnlockedCosmetics] = useState<UnlockedCosmetics>(() =>
    bootSignedIn ? loadUnlockedCosmetics(loadSanrioGachaStore()) : createCleanUnlockedCosmetics()
  );
  const [cosmeticLoadout, setCosmeticLoadout] = useState<CosmeticLoadout>(() =>
    bootSignedIn ? loadCosmeticLoadout() : createCleanCosmeticLoadout()
  );
  const [previewLoadout, setPreviewLoadout] = useState<Partial<CosmeticLoadout> | null>(null);
  const [gachaInitialPool, setGachaInitialPool] = useState<SanrioCharacterId | undefined>(undefined);
  const [gachaInitialTab, setGachaInitialTab] = useState<'machine' | 'missions' | 'collector'>('machine');
  const [petReaction, setPetReaction] = useState<PetReactionSignal | null>(null);
  const petGazeRef = useRef<HTMLDivElement>(null);

  const effectiveLoadout: CosmeticLoadout = useMemo(
    () => ({
      background: previewLoadout?.background ?? cosmeticLoadout.background,
      board: previewLoadout?.board ?? cosmeticLoadout.board,
      blocks: previewLoadout?.blocks ?? cosmeticLoadout.blocks,
      pet: previewLoadout?.pet !== undefined ? previewLoadout.pet : cosmeticLoadout.pet,
      petSkin: previewLoadout?.petSkin ?? cosmeticLoadout.petSkin ?? 'classic',
      petSkinsByChar: previewLoadout?.petSkinsByChar ?? cosmeticLoadout.petSkinsByChar,
      title: previewLoadout?.title !== undefined ? previewLoadout.title : (cosmeticLoadout.title ?? null),
    }),
    [previewLoadout, cosmeticLoadout]
  );

  const styleTheme: StyleThemeId = cosmeticLoadout.board;
  const effectiveStyleTheme: StyleThemeId = effectiveLoadout.board;
  const setStyleTheme = useCallback((nextId: StyleThemeId) => {
    const normalized = normalizeStyleTheme(nextId);
    setCosmeticLoadout((prev) => ({
      background: normalized,
      board: normalized,
      blocks: normalized,
      pet: null,
      title: prev.title ?? null,
    }));
  }, []);

  const [logoPaletteIndex, setLogoPaletteIndex] = useState<number>(() =>
    Math.floor(Math.random() * LOGO_PALETTES.length)
  );
  const [wardrobeTab, setWardrobeTab] = useState<
    'themes' | 'backgrounds' | 'boards' | 'blocks' | 'pets'
  >('themes');
  const [showWardrobe, setShowWardrobe] = useState(false);
  const [showCompanionStudio, setShowCompanionStudio] = useState(false);
  const [studioInitialChar, setStudioInitialChar] = useState<SanrioCharacterId | undefined>(undefined);
  const [studioInitialSkin, setStudioInitialSkin] = useState<PetSkinMode | undefined>(undefined);
  const [coinShopTab, setCoinShopTab] = useState<'items' | 'themes'>('items');
  const [showCoinShop, setShowCoinShop] = useState(false);
  const [showMailbox, setShowMailbox] = useState(false);
  const [showMailAlertPopup, setShowMailAlertPopup] = useState(false);
  const lastAlertedMailSigRef = useRef<string | null>(null);
  const [accountModalTab, setAccountModalTab] = useState<'profile' | 'titles'>('profile');
  const [lang, setLang] = useState<'zh' | 'en'>(() => {
    return (localStorage.getItem('blockfit-lang') as 'zh' | 'en') || 'zh';
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('blockfit-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return getThemeConfigById(cosmeticLoadout.board).isDark ? 'dark' : 'light';
  });

  const themeCls = useMemo(
    () => getThemeClasses(effectiveLoadout.board, theme),
    [effectiveLoadout.board, theme]
  );
  const activeStyleThemeConfig = useMemo(
    () => getThemeConfigById(effectiveLoadout.board),
    [effectiveLoadout.board]
  );

  // Sync Tailwind dark class & active theme attribute with user's Light/Dark UI preference (enables Nebula Sun/Moon Easter Egg!)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-style-theme', effectiveLoadout.board);
    localStorage.setItem('blockfit-theme', theme);
  }, [theme, effectiveLoadout.board]);

  const deviceIdRef = useRef<string>('');
  if (!deviceIdRef.current) {
    try {
      const existing = sessionStorage.getItem('blockfit-device-id');
      if (existing) {
        deviceIdRef.current = existing;
      } else {
        const fresh = `dev-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
        sessionStorage.setItem('blockfit-device-id', fresh);
        deviceIdRef.current = fresh;
      }
    } catch {
      deviceIdRef.current = `dev-${Math.random().toString(36).slice(2, 10)}`;
    }
  }
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'rules-pending'
  >('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const lastAppliedSyncMsRef = useRef<number>(0);
  const suppressCloudPushUntilRef = useRef<number>(0);
  const crossSyncLoadedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isSignedInRef.current) return;
    saveSanrioGachaStore(gachaStore);
  }, [gachaStore]);

  useEffect(() => {
    if (!isSignedInRef.current) return;
    saveUnlockedCosmetics(unlockedCosmetics);
  }, [unlockedCosmetics]);

  useEffect(() => {
    if (!isSignedInRef.current) return;
    saveCosmeticLoadout(cosmeticLoadout);
    localStorage.setItem('blockfit-style-theme', cosmeticLoadout.board);
  }, [cosmeticLoadout]);

  useEffect(() => {
    localStorage.setItem('blockfit-lang', lang);
  }, [lang]);

  const handleCycleLogoPalette = useCallback(() => {
    setLogoPaletteIndex((prev) => (prev + 1) % LOGO_PALETTES.length);
  }, []);

  useEffect(() => {
    preloadAllSanrioAssets();
  }, []);

  // Pointer-following eye gaze removed per user preference (calm natural blinking + happy reactions only!)

  const openWardrobe = useCallback(
    (initialTab: 'themes' | 'backgrounds' | 'boards' | 'blocks' | 'pets' = 'themes') => {
      setWardrobeTab(initialTab);
      setShowCoinShop(false);
      setShowCompanionStudio(false);
      setShowWardrobe(true);
    },
    []
  );

  const openCompanionStudio = useCallback(
    (charId?: SanrioCharacterId, skin?: PetSkinMode) => {
      setStudioInitialChar(charId);
      setStudioInitialSkin(skin);
      setShowWardrobe(false);
      setShowCoinShop(false);
      setShowMailbox(false);
      setShowMailAlertPopup(false);
      setPreviewLoadout(null);
      setShowCompanionStudio(true);
    },
    []
  );

  const openCoinShop = useCallback((initialTab: 'items' | 'themes' = 'items') => {
    setCoinShopTab(initialTab);
    setShowWardrobe(false);
    setShowCompanionStudio(false);
    setShowCoinShop(true);
  }, []);

  const openAccountModal = useCallback((initialTab: 'profile' | 'titles' = 'profile') => {
    setAccountModalTab(initialTab);
    setShowAccountModal(true);
  }, []);

  // --- Audio & Placement Settings + Bug Report Modal ---
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showBugReportModal, setShowBugReportModal] = useState(false);
  const [bugReportInitialTab, setBugReportInitialTab] = useState<'submit' | 'admin' | 'accounts'>('submit');
  const openBugReportModal = useCallback((tab: 'submit' | 'admin' | 'accounts' = 'submit') => {
    setBugReportInitialTab(tab);
    setShowBugReportModal(true);
  }, []);
  const [sfxVolume, setSfxVolume] = useState<number>(() => getMasterVolume());
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => getSoundMuted());
  const [placementSettings, setPlacementSettings] = useState<PlacementSettings>(() => {
    try {
      const saved = localStorage.getItem('blockfit-placement-settings');
      if (!saved) return { ...DEFAULT_PLACEMENT_SETTINGS };
      const parsed = JSON.parse(saved);
      return {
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
        boardViewMode: parsed.boardViewMode === '2.5d' ? '2.5d' : '2d',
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

  // --- Supabase Auth & Player Profile ---
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AppAuthUser | null>(null);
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
  const isDeveloper = useMemo(() => isDeveloperUser(authUser), [authUser]);

  // --- Game Board State (Restored seamlessly if browser was closed mid-match) ---
  const [grid, setGrid] = useState<GridType>(() => initialSession?.grid ?? createEmptyGrid());
  const [score, setScore] = useState<number>(() => initialSession?.score ?? 0);
  const [linesClearedTotal, setLinesClearedTotal] = useState<number>(
    () => initialSession?.linesClearedTotal ?? 0
  );
  const [maxCombo, setMaxCombo] = useState<number>(() => initialSession?.maxCombo ?? 0);
  const [maxSingleClear, setMaxSingleClear] = useState<number>(
    () => initialSession?.maxSingleClear ?? 0
  );
  const [movesPlayed, setMovesPlayed] = useState<number>(() => initialSession?.movesPlayed ?? 0);
  const [blocksPlaced, setBlocksPlaced] = useState<number>(() => initialSession?.blocksPlaced ?? 0);
  const runElapsedSecondsRef = useRef<number>(initialSession?.elapsedSeconds ?? 0);
  const [isNewHighScore, setIsNewHighScore] = useState<boolean>(false);
  const [movesLeft, setMovesLeft] = useState<number>(() => initialSession?.movesLeft ?? 0);
  const [specialToast, setSpecialToast] = useState<string | null>(null);
  const [heldShape, setHeldShape] = useState<ShapeObj | null>(
    () => initialSession?.heldShape ?? null
  );
  const [holdUsedThisTurn, setHoldUsedThisTurn] = useState<boolean>(
    () => initialSession?.holdUsedThisTurn ?? false
  );
  const [feverCharge, setFeverCharge] = useState<number>(() => initialSession?.feverCharge ?? 0);
  const [feverTurnsLeft, setFeverTurnsLeft] = useState<number>(
    () => initialSession?.feverTurnsLeft ?? 0
  );
  const [dailyStore, setDailyStore] = useState<DailyChallengeStore>(() =>
    bootSignedIn ? loadDailyChallengeStore() : createCleanDailyStore()
  );
  const [dailyDateKey, setDailyDateKey] = useState<string>(
    () => initialSession?.dailyDateKey || getTodayDateKey()
  );
  const dailyDealIndexRef = useRef<number>(initialSession?.dailyDealIndex ?? 0);
  const [dailyResult, setDailyResult] = useState<{
    score: number;
    medal: 0 | 1 | 2 | 3;
    coinsEarned: number;
    isNewBest: boolean;
    streak: number;
  } | null>(null);
  const [callout, setCallout] = useState<{
    id: number;
    title: string;
    subtitle?: string;
    tone: 'gold' | 'violet' | 'emerald' | 'sky';
  } | null>(null);
  const [isBoardBumping, setIsBoardBumping] = useState<boolean>(false);

  // --- Campaign Level State ---
  const [currentWorldId, setCurrentWorldId] = useState<string>(
    () => initialSession?.worldId ?? 'world1'
  );
  const [currentChapterId, setCurrentChapterId] = useState<string>(
    () => initialSession?.chapterId ?? 'ch1'
  );
  const [currentLevel, setCurrentLevel] = useState<LevelConfig | null>(
    () => initialSession?.levelConfig ?? null
  );
  const [briefingLevel, setBriefingLevel] = useState<LevelConfig | null>(null);
  const [showBriefingModal, setShowBriefingModal] = useState<boolean>(false);
  const [seenChapterBriefings, setSeenChapterBriefings] = useState<string[]>(() => {
    if (!bootSignedIn) return [];
    try {
      const saved = localStorage.getItem('blockfit-seen-briefings');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [levelProgress, setLevelProgress] = useState<LevelProgress>({});
  const [levelResult, setLevelResult] = useState<{
    success: boolean;
    crowns: number;
    rewards?: string[];
    coinsEarned?: number;
    moveBonus?: number;
  } | null>(null);
  const [claimedLevelRewards, setClaimedLevelRewards] = useState<string[]>([]);

  // --- Meta State (Guest Mode & New Accounts ALWAYS start cleanly at exact new-player starter quantities) ---
  const [inventory, setInventory] = useState<Inventory>(() => ({
    ...DEFAULT_NEW_ACCOUNT_INVENTORY,
  }));

  const [infiniteInventory, setInfiniteInventory] = useState<Inventory>(
    () =>
      initialSession?.infiniteInventory ?? {
        hints: 3,
        undos: 3,
        refreshes: 3,
        rotators: 3,
        coins: 0,
        revives: 0,
      }
  );

  const [unlockedSouvenirs, setUnlockedSouvenirs] = useState<string[]>([]);

  const [lastCheckIn, setLastCheckIn] = useState<string>(() => {
    if (!bootSignedIn) return '';
    return localStorage.getItem('blockfit-last-checkin') || '';
  });

  const [checkInHistory, setCheckInHistory] = useState<string[]>(() => {
    if (!bootSignedIn) return [];
    try {
      const saved = localStorage.getItem('blockfit-checkin-history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // --- Wooden Fish Merit, Background Auto-Accumulation & Auto-Coin Conversion ---
  const [merit, setMerit] = useState<number>(() => {
    if (!bootSignedIn) return 0;
    try {
      const saved = localStorage.getItem('blockfit-merit');
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const [unconvertedMerit, setUnconvertedMerit] = useState<number>(() => {
    if (!bootSignedIn) return 0;
    try {
      const saved = localStorage.getItem('blockfit-wf-unconverted-merit');
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const [woodenFishAutoTap, setWoodenFishAutoTap] = useState<boolean>(() => {
    if (!bootSignedIn) return false;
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
    if (!isSignedInRef.current) return;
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
    if (!bootSignedIn) return today;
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
    if (!bootSignedIn) return 0;
    try {
      const saved = localStorage.getItem('blockfit-online-active-seconds');
      const val = saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
      return Math.min(val, MAX_ONLINE_REWARD_SECONDS);
    } catch {
      return 0;
    }
  });
  const onlineActiveSecondsRef = useRef<number>(onlineActiveSeconds);
  const latestMeritRef = useRef<number>(merit);
  const latestUnconvertedMeritRef = useRef<number>(unconvertedMerit);
  const meritDirtyTicksRef = useRef<number>(0);
  const pendingHiddenMeritRef = useRef<number>(0);
  const viewRef = useRef<ViewState>(view);
  const showOnlineRewardsModalRef = useRef<boolean>(showOnlineRewardsModal);
  const onlineRewardDateRef = useRef<string>(onlineRewardDate);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    showOnlineRewardsModalRef.current = showOnlineRewardsModal;
  }, [showOnlineRewardsModal]);

  useEffect(() => {
    onlineRewardDateRef.current = onlineRewardDate;
  }, [onlineRewardDate]);

  useEffect(() => {
    latestMeritRef.current = merit;
  }, [merit]);

  useEffect(() => {
    latestUnconvertedMeritRef.current = unconvertedMerit;
  }, [unconvertedMerit]);

  const [onlineClaimedMilestones, setOnlineClaimedMilestones] = useState<number[]>(() => {
    if (!bootSignedIn) return [];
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
      const isHidden = document.visibilityState === 'hidden';
      document.documentElement.classList.toggle('app-paused', isHidden);
      const active = !isHidden && navigator.onLine;
      setIsOnlineActive(active);
    };
    const handlePageHide = () => {
      document.documentElement.classList.add('app-paused');
      setIsOnlineActive(false);
    };
    syncPresence();
    document.addEventListener('visibilitychange', syncPresence);
    window.addEventListener('online', syncPresence);
    window.addEventListener('offline', syncPresence);
    window.addEventListener('pageshow', syncPresence);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.documentElement.classList.remove('app-paused');
      document.removeEventListener('visibilitychange', syncPresence);
      window.removeEventListener('online', syncPresence);
      window.removeEventListener('offline', syncPresence);
      window.removeEventListener('pageshow', syncPresence);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  // Immediately sync live timer state when opening Home or the Online Rewards modal
  useEffect(() => {
    if (view === 'home' || showOnlineRewardsModal) {
      setOnlineActiveSeconds(onlineActiveSecondsRef.current);
    }
  }, [view, showOnlineRewardsModal]);

  // 1-second active online timer (low-power: silent ref tick off-home, batched storage writes every 10s + pagehide)
  useEffect(() => {
    if (!isOnlineActive) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) {
        setIsOnlineActive(false);
        return;
      }
      const today = new Date().toDateString();
      if (today !== onlineRewardDateRef.current) {
        onlineRewardDateRef.current = today;
        onlineActiveSecondsRef.current = 0;
        setOnlineRewardDate(today);
        setOnlineActiveSeconds(0);
        setOnlineClaimedMilestones([]);
        if (isSignedInRef.current) {
          localStorage.setItem('blockfit-online-reward-date', today);
          localStorage.setItem('blockfit-online-active-seconds', '0');
          localStorage.setItem('blockfit-online-claimed-milestones', '[]');
        }
        return;
      }
      const prev = onlineActiveSecondsRef.current;
      if (prev >= MAX_ONLINE_REWARD_SECONDS) return;
      const next = Math.min(prev + 1, MAX_ONLINE_REWARD_SECONDS);
      onlineActiveSecondsRef.current = next;

      // Batch disk persistence every 10 seconds for signed-in accounts only (Guests never persist!)
      if (isSignedInRef.current && (next % 10 === 0 || next === MAX_ONLINE_REWARD_SECONDS)) {
        localStorage.setItem('blockfit-online-active-seconds', String(next));
      }

      // Only trigger React re-render every 1s when timer is actually visible on screen;
      // otherwise sync cleanly once per minute so milestone readiness & 5m cloud bucket stay exact.
      if (
        viewRef.current === 'home' ||
        showOnlineRewardsModalRef.current ||
        next % 60 === 0 ||
        next === MAX_ONLINE_REWARD_SECONDS
      ) {
        setOnlineActiveSeconds(next);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOnlineActive]);

  const handleAddMerit = useCallback(
    (amount: number, batchStorage = false) => {
      if (amount <= 0) return;
      const nextMerit = latestMeritRef.current + amount;
      latestMeritRef.current = nextMerit;
      setMerit(nextMerit);

      const totalUnconverted = latestUnconvertedMeritRef.current + amount;
      if (woodenFishAutoConvert && totalUnconverted >= MERIT_PER_COIN) {
        const coinsEarned = Math.floor(totalUnconverted / MERIT_PER_COIN);
        const remainder = totalUnconverted % MERIT_PER_COIN;
        latestUnconvertedMeritRef.current = remainder;
        setUnconvertedMerit(remainder);
        meritDirtyTicksRef.current = 0;
        if (isSignedInRef.current) {
          localStorage.setItem('blockfit-merit', String(nextMerit));
          localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
        }
        setInventory((inv) => {
          const nextInv = { ...inv, coins: inv.coins + coinsEarned };
          if (isSignedInRef.current) {
            localStorage.setItem('blockfit-inventory', JSON.stringify(nextInv));
          }
          return nextInv;
        });
        setLastCoinPulse(Date.now());
      } else {
        latestUnconvertedMeritRef.current = totalUnconverted;
        setUnconvertedMerit(totalUnconverted);
        if (!batchStorage) {
          meritDirtyTicksRef.current = 0;
          if (isSignedInRef.current) {
            localStorage.setItem('blockfit-merit', String(nextMerit));
            localStorage.setItem('blockfit-wf-unconverted-merit', String(totalUnconverted));
          }
        } else {
          meritDirtyTicksRef.current += 1;
          if (meritDirtyTicksRef.current >= 5) {
            meritDirtyTicksRef.current = 0;
            if (isSignedInRef.current) {
              localStorage.setItem('blockfit-merit', String(nextMerit));
              localStorage.setItem('blockfit-wf-unconverted-merit', String(totalUnconverted));
            }
          }
        }
      }
    },
    [woodenFishAutoConvert]
  );

  // Flush any silently accumulated auto-tap merit when returning to a view where Wooden Fish is visible
  useEffect(() => {
    if (pendingHiddenMeritRef.current > 0 && view !== 'game' && view !== 'landing') {
      const pending = pendingHiddenMeritRef.current;
      pendingHiddenMeritRef.current = 0;
      handleAddMerit(pending, false);
    }
  }, [view, handleAddMerit]);

  // Immediately convert any backlog when Auto-Convert is turned ON
  useEffect(() => {
    if (!woodenFishAutoConvert || unconvertedMerit < MERIT_PER_COIN) return;
    const coinsEarned = Math.floor(unconvertedMerit / MERIT_PER_COIN);
    const remainder = unconvertedMerit % MERIT_PER_COIN;
    latestUnconvertedMeritRef.current = remainder;
    setUnconvertedMerit(remainder);
    if (isSignedInRef.current) {
      localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
    }
    setInventory((inv) => {
      const nextInv = { ...inv, coins: inv.coins + coinsEarned };
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-inventory', JSON.stringify(nextInv));
      }
      return nextInv;
    });
    setLastCoinPulse(Date.now());
  }, [woodenFishAutoConvert, unconvertedMerit]);

  // Background Auto-Tap Wooden Fish loop (signed-in accounts ONLY; silent accumulation when hidden on mobile gameplay!)
  useEffect(() => {
    if (!authUser || !woodenFishAutoTap || !isOnlineActive) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) {
        setIsOnlineActive(false);
        return;
      }
      const isWidgetVisible =
        viewRef.current !== 'landing' &&
        !(viewRef.current === 'game' && typeof window !== 'undefined' && window.innerWidth < 1024);

      if (woodenFishBgSound) {
        playWoodenFishSound();
      }

      if (isWidgetVisible) {
        const carry = pendingHiddenMeritRef.current;
        pendingHiddenMeritRef.current = 0;
        handleAddMerit(1 + carry, true);
        setLastAutoPulse(Date.now());
      } else {
        // Zero React re-renders while playing on mobile; flush every 14 taps (~10s) or on view change / pagehide
        pendingHiddenMeritRef.current += 1;
        if (pendingHiddenMeritRef.current >= 14) {
          const batch = pendingHiddenMeritRef.current;
          pendingHiddenMeritRef.current = 0;
          handleAddMerit(batch, false);
        }
      }
    }, 720);
    return () => {
      window.clearInterval(id);
      if (pendingHiddenMeritRef.current > 0) {
        const pending = pendingHiddenMeritRef.current;
        pendingHiddenMeritRef.current = 0;
        handleAddMerit(pending, false);
      }
    };
  }, [authUser, woodenFishAutoTap, isOnlineActive, woodenFishBgSound, handleAddMerit]);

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
  const isMdUp = useMediaQuery('(min-width: 768px)');
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [showCalendar, setShowCalendar] = useState(false);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [dailyRewardItems, setDailyRewardItems] = useState<string[]>([]);
  const [showInventory, setShowInventory] = useState(false);
  const [showRevivePrompt, setShowRevivePrompt] = useState(false);

  const [cloudBestScore, setCloudBestScore] = useState<number>(0);

  const [localLeaderboard, setLocalLeaderboard] = useState<LocalScoreRecord[]>(() => {
    if (!bootSignedIn) return [];
    try {
      const saved = localStorage.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (r): r is LocalScoreRecord =>
            Boolean(
              r &&
                typeof r === 'object' &&
                typeof (r as LocalScoreRecord).score === 'number' &&
                typeof (r as LocalScoreRecord).timestamp === 'number' &&
                (r as LocalScoreRecord).timestamp >= LEADERBOARD_RESET_MS
            )
        );
      }
      return [];
    } catch {
      return [];
    }
  });

  // --- Active Board Interaction State (Native Precision Placement) ---
  const [availableShapes, setAvailableShapes] = useState<ShapeObj[]>(
    () => initialSession?.availableShapes ?? []
  );
  const [selectedShapeIdx, setSelectedShapeIdx] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<Position | null>(null);
  const [isCancelHover, setIsCancelHover] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [clearingLines, setClearingLines] = useState<{ rows: number[]; cols: number[] } | null>(
    null
  );
  const [placedAnimationCells, setPlacedAnimationCells] = useState<{ r: number; c: number }[]>([]);
  const [hint, setHint] = useState<{ shapeIdx: number; r: number; c: number } | null>(null);
  const [kittyFreeHintUsed, setKittyFreeHintUsed] = useState<boolean>(false);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [comboCount, setComboCount] = useState<number>(() => initialSession?.comboCount ?? 0);
  const [comboGrace, setComboGrace] = useState<number>(() => initialSession?.comboGrace ?? 0);
  const [streak, setStreak] = useState<number>(() => initialSession?.streak ?? 0);
  const [history, setHistory] = useState<GameState[]>(() => initialSession?.history ?? []);
  const activeSessionRef = useRef<SavedActiveSession | null>(null);

  const dragInfoRef = useRef<DragInfo | null>(null);
  const lockedCellRef = useRef<{ r: number; c: number; enteredAt: number } | null>(null);
  const pointerSamplesRef = useRef<PointerSample[]>([]);
  const lastDragEndTimeRef = useRef<number>(0);
  const lastSnapTickTimeRef = useRef<number>(0);
  const lastHoverPosRef = useRef<Position | null>(null);
  const lastCancelHoverRef = useRef<boolean>(false);
  const lastDragStyleRef = useRef<{ x: number; y: number; scale: number; opacity: string } | null>(
    null
  );
  const pendingDragStyleRef = useRef<{ x: number; y: number; scale: number; opacity: string } | null>(
    null
  );
  const dragRafRef = useRef<number | null>(null);
  const sessionSaveTimerRef = useRef<number | null>(null);
  const specialToastTimerRef = useRef<number | null>(null);
  const placedAnimTimerRef = useRef<number | null>(null);
  const clearAnimTimerRef = useRef<number | null>(null);
  const calloutTimerRef = useRef<number | null>(null);
  const boardBumpTimerRef = useRef<number | null>(null);
  const calloutIdRef = useRef<number>(0);
  const floatingShapeRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const cloudLoadedRef = useRef(false);

  // Clean up any pending animation/toast/save timeouts and drag rAF on unmount
  useEffect(() => {
    return () => {
      document.documentElement.classList.remove('is-dragging');
      if (dragRafRef.current !== null) cancelAnimationFrame(dragRafRef.current);
      if (sessionSaveTimerRef.current !== null) window.clearTimeout(sessionSaveTimerRef.current);
      if (specialToastTimerRef.current !== null) window.clearTimeout(specialToastTimerRef.current);
      if (placedAnimTimerRef.current !== null) window.clearTimeout(placedAnimTimerRef.current);
      if (clearAnimTimerRef.current !== null) window.clearTimeout(clearAnimTimerRef.current);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      if (boardBumpTimerRef.current !== null) window.clearTimeout(boardBumpTimerRef.current);
    };
  }, []);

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

  const resetToCleanStarterState = useCallback((wipeStorage = true) => {
    const freshStarter: Inventory = { ...DEFAULT_NEW_ACCOUNT_INVENTORY };
    const cleanGacha = createDefaultSanrioStore();
    const cleanUnlocked = createCleanUnlockedCosmetics();
    const cleanLoadout = createCleanCosmeticLoadout();
    const cleanDaily = createCleanDailyStore();
    const today = new Date().toDateString();

    setInventory(freshStarter);
    setLevelProgress({});
    setUnlockedSouvenirs([]);
    setClaimedLevelRewards([]);
    setLastCheckIn('');
    setCheckInHistory([]);
    setMerit(0);
    setUnconvertedMerit(0);
    latestMeritRef.current = 0;
    latestUnconvertedMeritRef.current = 0;
    pendingHiddenMeritRef.current = 0;
    meritDirtyTicksRef.current = 0;
    setWoodenFishAutoTap(false);
    onlineRewardDateRef.current = today;
    setOnlineRewardDate(today);
    onlineActiveSecondsRef.current = 0;
    setOnlineActiveSeconds(0);
    setOnlineClaimedMilestones([]);
    setLocalLeaderboard([]);
    setCloudBestScore(0);
    setGachaStore(cleanGacha);
    setUnlockedCosmetics(cleanUnlocked);
    setCosmeticLoadout(cleanLoadout);
    setPreviewLoadout(null);
    setDailyStore(cleanDaily);
    setSeenChapterBriefings([]);
    setKittyFreeHintUsed(false);
    lastAlertedMailSigRef.current = null;
    setShowMailbox(false);
    setShowMailAlertPopup(false);
    activeSessionRef.current = null;

    if (wipeStorage) {
      clearAllAccountLocalStorage();
    }
    return { freshStarter, cleanGacha, cleanUnlocked, cleanLoadout, cleanDaily, today };
  }, []);

  // --- Supabase Auth Subscription, Developer Migration, Google Login Registry & Strict Account Isolation ---
  useEffect(() => {
    const unsubscribe = subscribeAuthState(async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        // Guest Mode: ALWAYS completely fresh on every page load & NEVER persist any gameplay records!
        isSignedInRef.current = false;
        recordedLoginUidRef.current = null;
        try {
          localStorage.removeItem(LAST_AUTH_UID_KEY);
        } catch {
          // Ignore storage error
        }
        setPlayerProfile(null);
        setMyAvatarUrl(null);
        setFriendships([]);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setIsOnboardingProfile(false);
        resetToCleanStarterState(true);
        if (viewRef.current === 'game') {
          setView('landing');
        }
        cloudLoadedRef.current = false;
        crossSyncLoadedRef.current = false;
        return;
      }

      isSignedInRef.current = true;
      try {
        localStorage.setItem(LAST_AUTH_UID_KEY, user.uid);
      } catch {
        // Ignore storage error
      }

      const isDevAccount = isDeveloperUser(user);

      try {
        let profile = await fetchPlayerProfile(user.uid);
        if (!profile) {
          profile = await claimLegacyFirebaseAccount();
        }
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
          let enterAfterRedirect = false;
          try {
            enterAfterRedirect = sessionStorage.getItem('blockfit-enter-lobby-after-auth') === '1';
            if (enterAfterRedirect) {
              sessionStorage.removeItem('blockfit-enter-lobby-after-auth');
            }
          } catch {
            enterAfterRedirect = false;
          }
          if (pendingEnterAfterSignInRef.current || enterAfterRedirect) {
            pendingEnterAfterSignInRef.current = false;
            setView('home');
          }
          fetchPlayerAvatar(user.uid, true)
            .then((url) => setMyAvatarUrl(url))
            .catch(() => {});
          if (!isDevAccount) {
            fetchMyCloudScores(user.uid)
              .then((cloudScores) => {
                const bestCloud = cloudScores.reduce((m, s) => Math.max(m, s.score), 0);
                setCloudBestScore(bestCloud);
              })
              .catch(() => {});
          } else {
            setCloudBestScore(0);
          }
        }

        // Record Google sign-in heartbeat for Developer Accounts Monitor (strictly private owner-write, dev-read!)
        const isFirstSessionHit = recordedLoginUidRef.current !== user.uid;
        recordedLoginUidRef.current = user.uid;
        recordAccountLoginSession(user, profile, LATEST_CHANGELOG_VERSION, isFirstSessionHit).catch(
          () => {}
        );

        const cloudSave = await loadUserCloudSave(user.uid);

        if (isDevAccount) {
          // Ensure any previously recorded developer, pre-reset, or duplicate scores are purged from the global leaderboard
          purgeDeveloperScores(user.uid).catch(() => {});
          purgePreResetScores().catch(() => {});
          deduplicateGlobalScoresAdmin().catch(() => {});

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
          // Regular Player Account: Load exact cloud save cleanly (never inherit stale local dev or guest data!)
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
          latestMeritRef.current = cleanMerit;
          setMerit(cleanMerit);
          localStorage.setItem('blockfit-merit', String(cleanMerit));

          const cleanHistory = cloudSave.checkInHistory || [];
          setCheckInHistory(cleanHistory);
          localStorage.setItem('blockfit-checkin-history', JSON.stringify(cleanHistory));
          const cleanLastCheckIn = cloudSave.lastCheckIn || '';
          setLastCheckIn(cleanLastCheckIn);
          localStorage.setItem('blockfit-last-checkin', cleanLastCheckIn);

          const today = new Date().toDateString();
          if (cloudSave.onlineRewardDate === today) {
            const cleanSec = Math.min(
              MAX_ONLINE_REWARD_SECONDS,
              cloudSave.onlineActiveSeconds || 0
            );
            onlineActiveSecondsRef.current = cleanSec;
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
          // Brand-new regular account with NO cloud save yet:
          // Strictly initialize ALL resources, progress, cosmetics & records to exact designated starter values!
          const init = resetToCleanStarterState(true);
          localStorage.setItem('blockfit-inventory', JSON.stringify(init.freshStarter));
          saveSanrioGachaStore(init.cleanGacha);
          saveUnlockedCosmetics(init.cleanUnlocked);
          saveCosmeticLoadout(init.cleanLoadout);
          saveDailyChallengeStore(init.cleanDaily);
          saveUserCloudSave(user.uid, {
            coins: init.freshStarter.coins,
            hints: init.freshStarter.hints,
            undos: init.freshStarter.undos,
            refreshes: init.freshStarter.refreshes,
            rotators: init.freshStarter.rotators,
            revives: init.freshStarter.revives,
            onlineActiveSeconds: 0,
            onlineClaimedMilestones: [],
            onlineRewardDate: init.today,
            totalMerit: 0,
            levelProgress: {},
            unlockedSouvenirs: [],
            claimedLevelRewards: [],
            checkInHistory: [],
            lastCheckIn: '',
          }).catch(() => {});
        }
        cloudLoadedRef.current = true;

        // Also pull cross-device extended sync (cosmetics, equipped title, gacha, daily challenge & active match)
        const crossRes = await loadUserCrossDeviceSync(user.uid);
        if (crossRes.permissionPending) {
          setCloudSyncStatus('rules-pending');
        } else {
          if (crossRes.data) {
            applyRemoteCrossDeviceSyncRef.current(crossRes.data, true);
          } else if (!isDevAccount) {
            // Initialize clean cross-device sync record for brand-new accounts immediately
            const cleanGacha = createDefaultSanrioStore();
            const cleanUnlocked = createCleanUnlockedCosmetics();
            const cleanLoadout = createCleanCosmeticLoadout();
            const cleanDaily = createCleanDailyStore();
            saveUserCrossDeviceSync(user.uid, {
              deviceId: deviceIdRef.current,
              updatedAtMs: Date.now(),
              uiTheme: 'light',
              equippedTitle: '',
              cosmeticLoadoutJson: JSON.stringify(cleanLoadout),
              unlockedCosmeticsJson: JSON.stringify(cleanUnlocked),
              gachaStoreJson: JSON.stringify(cleanGacha),
              dailyStoreJson: JSON.stringify(cleanDaily),
              activeSessionJson: '',
            }).catch(() => {});
          }
          setCloudSyncStatus('synced');
          setLastSyncedAt(Date.now());
        }
        crossSyncLoadedRef.current = true;
      } catch (err) {
        console.error('Auth/profile load error:', err);
        const friendly = formatAuthError(err, lang);
        if (friendly) setAuthError(friendly);
      }
    });
    return () => unsubscribe();
  }, [resetToCleanStarterState]);

  // --- Real-Time PC <-> Mobile Unified Cross-Device Cloud Sync Helpers ---
  const applyRemoteCloudSave = useCallback((cloudSave: CloudSavePayload) => {
    suppressCloudPushUntilRef.current = Date.now() + 2600;
    setInventory((prev) => {
      const next: Inventory = {
        coins: cloudSave.coins ?? prev.coins,
        hints: cloudSave.hints ?? prev.hints,
        undos: cloudSave.undos ?? prev.undos,
        refreshes: cloudSave.refreshes ?? prev.refreshes,
        rotators: cloudSave.rotators ?? prev.rotators,
        revives: cloudSave.revives ?? prev.revives,
      };
      localStorage.setItem('blockfit-inventory', JSON.stringify(next));
      return next;
    });
    setLevelProgress((prev) => {
      const merged: LevelProgress = { ...prev };
      for (const [k, v] of Object.entries(cloudSave.levelProgress || {})) {
        merged[k] = Math.max(merged[k] || 0, v || 0);
      }
      localStorage.setItem('blockfit-level-progress', JSON.stringify(merged));
      return merged;
    });
    setUnlockedSouvenirs((prev) => {
      const merged = Array.from(new Set([...prev, ...(cloudSave.unlockedSouvenirs || [])]));
      localStorage.setItem('blockfit-souvenirs', JSON.stringify(merged));
      return merged;
    });
    setClaimedLevelRewards((prev) => {
      const merged = Array.from(new Set([...prev, ...(cloudSave.claimedLevelRewards || [])]));
      localStorage.setItem('blockfit-claimed-rewards', JSON.stringify(merged));
      return merged;
    });
    setCheckInHistory((prev) => {
      const merged = Array.from(new Set([...prev, ...(cloudSave.checkInHistory || [])])).slice(-60);
      localStorage.setItem('blockfit-checkin-history', JSON.stringify(merged));
      return merged;
    });
    if (cloudSave.lastCheckIn) {
      setLastCheckIn(cloudSave.lastCheckIn);
      localStorage.setItem('blockfit-last-checkin', cloudSave.lastCheckIn);
    }
    setMerit((prev) => {
      const next = Math.max(prev, cloudSave.totalMerit || 0);
      latestMeritRef.current = next;
      localStorage.setItem('blockfit-merit', String(next));
      return next;
    });
    setLastSyncedAt(Date.now());
  }, []);

  const applyRemoteCrossDeviceSync = useCallback(
    (remote: UserCrossDeviceSyncPayload, forceApply = false) => {
      if (!remote) return;
      if (!forceApply && remote.deviceId === deviceIdRef.current) return;
      if (!forceApply && remote.updatedAtMs && remote.updatedAtMs <= lastAppliedSyncMsRef.current)
        return;

      lastAppliedSyncMsRef.current = Math.max(
        lastAppliedSyncMsRef.current,
        remote.updatedAtMs || Date.now()
      );
      suppressCloudPushUntilRef.current = Date.now() + 2800;

      try {
        const parsedUnlocked = JSON.parse(remote.unlockedCosmeticsJson || '{}') as Partial<UnlockedCosmetics>;
        if (parsedUnlocked && typeof parsedUnlocked === 'object') {
          const cleanRemoteUnlocked: UnlockedCosmetics = {
            backgrounds: Array.isArray(parsedUnlocked.backgrounds) ? parsedUnlocked.backgrounds : [],
            boards: Array.isArray(parsedUnlocked.boards) ? parsedUnlocked.boards : [],
            blocks: Array.isArray(parsedUnlocked.blocks) ? parsedUnlocked.blocks : [],
            pets: Array.isArray(parsedUnlocked.pets) ? parsedUnlocked.pets : [],
            titles: Array.isArray(parsedUnlocked.titles) ? parsedUnlocked.titles : [],
            claimedMails: Array.isArray(parsedUnlocked.claimedMails) ? parsedUnlocked.claimedMails : [],
          };
          setUnlockedCosmetics((prev) => mergeUnlockedCosmetics(prev, cleanRemoteUnlocked));
        }
      } catch {
        // Ignore malformed remote JSON
      }

    try {
      const parsedGacha = JSON.parse(remote.gachaStoreJson || '{}') as SanrioGachaStore;
      if (parsedGacha && parsedGacha.pools) {
        setGachaStore((prev) => mergeSanrioGachaStores(prev, parsedGacha, true));
      }
    } catch {
      // Ignore malformed remote JSON
    }

    try {
      const parsedDaily = JSON.parse(remote.dailyStoreJson || '{}') as DailyChallengeStore;
      if (parsedDaily && parsedDaily.records) {
        setDailyStore((prev) => {
          const merged = mergeDailyChallengeStores(prev, parsedDaily);
          saveDailyChallengeStore(merged);
          return merged;
        });
      }
    } catch {
      // Ignore malformed remote JSON
    }

    try {
      const parsedLoadout = JSON.parse(remote.cosmeticLoadoutJson || '{}') as Partial<CosmeticLoadout>;
      if (parsedLoadout && typeof parsedLoadout === 'object') {
        const remoteTitle = isValidPlayerTitleId(remote.equippedTitle)
          ? remote.equippedTitle
          : isValidPlayerTitleId(parsedLoadout.title)
          ? parsedLoadout.title
          : null;
        setCosmeticLoadout((prev) => {
          const nextPetSkin: PetSkinMode =
            parsedLoadout.petSkin === 'collector'
              ? 'collector'
              : parsedLoadout.petSkin === 'classic'
              ? 'classic'
              : (prev.petSkin ?? 'classic');
          return compactCosmeticLoadoutForSync({
            background: parsedLoadout.background ? normalizeStyleTheme(parsedLoadout.background) : prev.background,
            board: parsedLoadout.board ? normalizeStyleTheme(parsedLoadout.board) : prev.board,
            blocks: parsedLoadout.blocks ? normalizeStyleTheme(parsedLoadout.blocks) : prev.blocks,
            pet: parsedLoadout.pet !== undefined ? parsedLoadout.pet : prev.pet,
            petSkin: nextPetSkin,
            petSkinsByChar:
              parsedLoadout.petSkinsByChar && typeof parsedLoadout.petSkinsByChar === 'object'
                ? parsedLoadout.petSkinsByChar
                : prev.petSkinsByChar,
            title: remoteTitle,
          });
        });
      }
    } catch {
      // Ignore malformed remote JSON
    }

    if (remote.uiTheme === 'dark' || remote.uiTheme === 'light') {
      setTheme(remote.uiTheme);
    }

    // Sync active in-progress match across PC <-> Mobile (never interrupt an active pointer drag!)
    if (remote.activeSessionJson && !dragInfoRef.current) {
      try {
        const parsedSession = JSON.parse(remote.activeSessionJson) as SavedActiveSession;
        const localSavedAt = activeSessionRef.current?.savedAt || 0;
        const isPreResetInfinite =
          parsedSession?.gameMode === 'infinite' && (parsedSession.savedAt || 0) < LEADERBOARD_RESET_MS;
        if (
          parsedSession &&
          parsedSession.version === 1 &&
          parsedSession.savedAt > localSavedAt &&
          !isPreResetInfinite
        ) {
          saveActiveGameSession(parsedSession);
          const restored = loadActiveGameSession();
          if (restored) {
            activeSessionRef.current = restored;
            setGameMode(restored.gameMode);
            if (restored.dailyDateKey) setDailyDateKey(restored.dailyDateKey);
            if (typeof restored.dailyDealIndex === 'number') {
              dailyDealIndexRef.current = restored.dailyDealIndex;
            }
            if (restored.levelConfig) {
              setCurrentLevel(restored.levelConfig);
              if (restored.chapterId) setCurrentChapterId(restored.chapterId);
              if (restored.worldId) setCurrentWorldId(restored.worldId);
            }
            setGrid(restored.grid);
            setScore(restored.score);
            setAvailableShapes(restored.availableShapes);
            setHeldShape(restored.heldShape ?? null);
            setHoldUsedThisTurn(Boolean(restored.holdUsedThisTurn));
            setFeverCharge(restored.feverCharge ?? 0);
            setFeverTurnsLeft(restored.feverTurnsLeft ?? 0);
            setComboCount(restored.comboCount);
            setComboGrace(restored.comboGrace);
            setStreak(restored.streak);
            setMaxCombo(restored.maxCombo);
            setMaxSingleClear(restored.maxSingleClear);
            setMovesPlayed(restored.movesPlayed);
            setBlocksPlaced(restored.blocksPlaced);
            runElapsedSecondsRef.current = restored.elapsedSeconds;
            setMovesLeft(restored.movesLeft);
            setLinesClearedTotal(restored.linesClearedTotal);
            setInfiniteInventory(restored.infiniteInventory);
            setHistory(restored.history);
          }
        }
      } catch {
        // Ignore malformed active session
      }
    }

    setCloudSyncStatus('synced');
    setLastSyncedAt(Date.now());
  }, []);

  const applyRemoteCrossDeviceSyncRef = useRef(applyRemoteCrossDeviceSync);
  applyRemoteCrossDeviceSyncRef.current = applyRemoteCrossDeviceSync;

  const pushCrossDeviceSync = useCallback(
    async (uid: string) => {
      const latestSession = activeSessionRef.current || loadActiveGameSession();
      let activeSessionJson = '';
      if (latestSession) {
        try {
          const compactSession: SavedActiveSession = {
            version: 1,
            savedAt: latestSession.savedAt || Date.now(),
            gameMode: latestSession.gameMode,
            dailyDateKey: latestSession.dailyDateKey ?? null,
            dailyDealIndex: latestSession.dailyDealIndex ?? 0,
            levelId: latestSession.levelId ?? null,
            grid: latestSession.grid,
            score: latestSession.score,
            availableShapes: latestSession.availableShapes,
            heldShape: latestSession.heldShape ?? null,
            holdUsedThisTurn: Boolean(latestSession.holdUsedThisTurn),
            feverCharge: latestSession.feverCharge ?? 0,
            feverTurnsLeft: latestSession.feverTurnsLeft ?? 0,
            comboCount: latestSession.comboCount,
            comboGrace: latestSession.comboGrace,
            streak: latestSession.streak,
            maxCombo: latestSession.maxCombo,
            maxSingleClear: latestSession.maxSingleClear,
            movesPlayed: latestSession.movesPlayed,
            blocksPlaced: latestSession.blocksPlaced,
            elapsedSeconds: latestSession.elapsedSeconds,
            movesLeft: latestSession.movesLeft,
            linesClearedTotal: latestSession.linesClearedTotal,
            infiniteInventory: latestSession.infiniteInventory,
            history: (latestSession.history || []).slice(-1),
          };
          const serialized = JSON.stringify(compactSession);
          if (serialized.length <= 48000) {
            activeSessionJson = serialized;
          }
        } catch {
          activeSessionJson = '';
        }
      }

      setCloudSyncStatus('syncing');
      const nowMs = Date.now();
      lastAppliedSyncMsRef.current = nowMs;
      const res = await saveUserCrossDeviceSync(uid, {
        deviceId: deviceIdRef.current,
        updatedAtMs: nowMs,
        uiTheme: theme,
        equippedTitle: cosmeticLoadout.title || '',
        cosmeticLoadoutJson: JSON.stringify(compactCosmeticLoadoutForSync(cosmeticLoadout)),
        unlockedCosmeticsJson: JSON.stringify(unlockedCosmetics),
        gachaStoreJson: JSON.stringify(gachaStore),
        dailyStoreJson: JSON.stringify(dailyStore),
        activeSessionJson,
      });
      if (res.permissionPending) {
        setCloudSyncStatus('rules-pending');
      } else if (res.ok) {
        setCloudSyncStatus('synced');
        setLastSyncedAt(nowMs);
      } else {
        setCloudSyncStatus('idle');
      }
    },
    [theme, cosmeticLoadout, unlockedCosmetics, gachaStore, dailyStore]
  );

  const handleForceCloudSync = useCallback(async () => {
    if (!authUser) return;
    setCloudSyncStatus('syncing');
    try {
      if (!isDeveloper) {
        const remoteSave = await loadUserCloudSave(authUser.uid);
        if (remoteSave) applyRemoteCloudSave(remoteSave);
        await saveUserCloudSave(authUser.uid, {
          coins: inventory.coins,
          hints: inventory.hints,
          undos: inventory.undos,
          refreshes: inventory.refreshes,
          rotators: inventory.rotators,
          revives: inventory.revives,
          onlineActiveSeconds: onlineActiveSecondsRef.current,
          onlineClaimedMilestones,
          onlineRewardDate,
          totalMerit: merit,
          levelProgress,
          unlockedSouvenirs,
          claimedLevelRewards,
          checkInHistory,
          lastCheckIn,
        });
      }
      const remoteCross = await loadUserCrossDeviceSync(authUser.uid);
      if (remoteCross.data) {
        applyRemoteCrossDeviceSync(remoteCross.data);
      }
      await pushCrossDeviceSync(authUser.uid);
    } catch {
      setCloudSyncStatus('idle');
    }
  }, [
    authUser,
    isDeveloper,
    inventory,
    onlineClaimedMilestones,
    onlineRewardDate,
    merit,
    levelProgress,
    unlockedSouvenirs,
    claimedLevelRewards,
    checkInHistory,
    lastCheckIn,
    applyRemoteCloudSave,
    applyRemoteCrossDeviceSync,
    pushCrossDeviceSync,
  ]);

  // --- Live Subscriptions for Friends & Friend Requests (Auto-Pauses When Tab Hidden / Offline to Save Radio Battery) ---
  useEffect(() => {
    if (!authUser || !playerProfile) {
      setFriendships([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      return;
    }
    if (!isOnlineActive) return;

    const unsubFriends = subscribeFriendships(
      authUser.uid,
      (list) => setFriendships(list),
      () => {}
    );
    const unsubIncoming = subscribeIncomingFriendRequests(
      authUser.uid,
      (list) => setIncomingFriendRequests(list),
      () => {}
    );
    const unsubOutgoing = subscribeOutgoingFriendRequests(
      authUser.uid,
      (list) => setOutgoingFriendRequests(list),
      () => {}
    );
    const unsubCloudSave = !isDeveloper
      ? subscribeUserCloudSave(authUser.uid, (save) => applyRemoteCloudSave(save))
      : () => {};
    const unsubCrossSync = subscribeUserCrossDeviceSync(
      authUser.uid,
      (remote) => applyRemoteCrossDeviceSync(remote),
      () => setCloudSyncStatus('rules-pending')
    );

    return () => {
      unsubFriends();
      unsubIncoming();
      unsubOutgoing();
      unsubCloudSave();
      unsubCrossSync();
    };
  }, [
    authUser?.uid,
    playerProfile?.uid,
    isOnlineActive,
    isDeveloper,
    applyRemoteCloudSave,
    applyRemoteCrossDeviceSync,
  ]);

  // --- Debounced Cross-Device Sync Push (Cosmetics, Title, Gacha, Daily & Active Match — PC <-> Mobile Unified!) ---
  useEffect(() => {
    if (!authReady || !authUser || !crossSyncLoadedRef.current) return;
    if (Date.now() < suppressCloudPushUntilRef.current) return;
    const timer = window.setTimeout(() => {
      if (Date.now() < suppressCloudPushUntilRef.current) return;
      pushCrossDeviceSync(authUser.uid).catch(() => {});
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [
    authReady,
    authUser,
    theme,
    cosmeticLoadout,
    unlockedCosmetics,
    gachaStore,
    dailyStore,
    score,
    movesPlayed,
    view,
    pushCrossDeviceSync,
  ]);

  // --- Debounced Cloud Save (Quota-Safe; Developer account strictly excluded from all records) ---
  useEffect(() => {
    if (!authReady || !authUser || !playerProfile || !cloudLoadedRef.current || isDeveloper) return;
    const timeout = setTimeout(() => {
      saveUserCloudSave(authUser.uid, {
        coins: inventory.coins,
        hints: inventory.hints,
        undos: inventory.undos,
        refreshes: inventory.refreshes,
        rotators: inventory.rotators,
        revives: inventory.revives,
        onlineActiveSeconds: onlineActiveSecondsRef.current,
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
    authUser,
    isDeveloper,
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
  const handleGoogleSignIn = async (enterLobbyAfter = false) => {
    setAuthBusy(true);
    setAuthError(null);
    if (enterLobbyAfter) {
      pendingEnterAfterSignInRef.current = true;
      try {
        sessionStorage.setItem('blockfit-enter-lobby-after-auth', '1');
      } catch {
        // Ignore storage error
      }
    }
    try {
      await signInWithGoogle();
    } catch (err) {
      pendingEnterAfterSignInRef.current = false;
      try {
        sessionStorage.removeItem('blockfit-enter-lobby-after-auth');
      } catch {
        // Ignore storage error
      }
      const friendly = formatAuthError(err, lang);
      if (friendly) setAuthError(friendly);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCloseChangelog = (dontShowAgain = false) => {
    setShowChangelog(false);
    setChangelogAutoMode(false);
    try {
      sessionStorage.setItem(CHANGELOG_SESSION_KEY, 'true');
      if (dontShowAgain) {
        localStorage.setItem(CHANGELOG_SKIP_KEY, 'true');
      }
    } catch {
      // Ignore storage error
    }
  };

  const handleOpenChangelogManually = () => {
    setChangelogAutoMode(false);
    setShowChangelog(true);
  };

  const handleCreateProfile = async (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => {
    if (!authUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const isDevAccount = isDeveloperUser(authUser);
      // Every newly created regular account ALWAYS initializes cleanly at 0 stats & designated starter resources!
      const created = await createPlayerProfile(authUser.uid, nickname, avatarColor, {
        bestScore: 0,
        totalMerit: 0,
        totalCrowns: isDevAccount ? 300 : 0,
      });

      if (typeof avatarChange === 'string') {
        const savedUrl = await savePlayerAvatar(authUser.uid, avatarChange);
        setMyAvatarUrl(savedUrl);
      } else {
        setMyAvatarUrl(null);
      }

      if (isDevAccount) {
        const devInv: Inventory = { ...DEVELOPER_INVENTORY };
        setInventory(devInv);
        localStorage.setItem('blockfit-inventory', JSON.stringify(devInv));
      } else {
        const init = resetToCleanStarterState(true);
        localStorage.setItem('blockfit-inventory', JSON.stringify(init.freshStarter));
        saveSanrioGachaStore(init.cleanGacha);
        saveUnlockedCosmetics(init.cleanUnlocked);
        saveCosmeticLoadout(init.cleanLoadout);
        saveDailyChallengeStore(init.cleanDaily);
        await saveUserCloudSave(authUser.uid, {
          coins: init.freshStarter.coins,
          hints: init.freshStarter.hints,
          undos: init.freshStarter.undos,
          refreshes: init.freshStarter.refreshes,
          rotators: init.freshStarter.rotators,
          revives: init.freshStarter.revives,
          onlineActiveSeconds: 0,
          onlineClaimedMilestones: [],
          onlineRewardDate: init.today,
          totalMerit: 0,
          levelProgress: {},
          unlockedSouvenirs: [],
          claimedLevelRewards: [],
          checkInHistory: [],
          lastCheckIn: '',
        }).catch(() => {});
        await saveUserCrossDeviceSync(authUser.uid, {
          deviceId: deviceIdRef.current,
          updatedAtMs: Date.now(),
          uiTheme: 'light',
          equippedTitle: '',
          cosmeticLoadoutJson: JSON.stringify(init.cleanLoadout),
          unlockedCosmeticsJson: JSON.stringify(init.cleanUnlocked),
          gachaStoreJson: JSON.stringify(init.cleanGacha),
          dailyStoreJson: JSON.stringify(init.cleanDaily),
          activeSessionJson: '',
        }).catch(() => {});
      }

      recordAccountLoginSession(authUser, created, LATEST_CHANGELOG_VERSION, false).catch(
        () => {}
      );

      setPlayerProfile(created);
      setIsOnboardingProfile(false);
      setShowAccountModal(false);
      if (pendingEnterAfterSignInRef.current || view === 'landing') {
        pendingEnterAfterSignInRef.current = false;
        setView('home');
      }
    } catch (err) {
      setAuthError(
        formatAuthError(err, lang) ||
          (lang === 'zh' ? '建立檔案失敗，請稍後再試。' : 'Could not create profile.')
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateProfile = async (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => {
    if (!authUser || !playerProfile) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const updated = await updatePlayerDisplay(authUser.uid, nickname, avatarColor);
      if (typeof avatarChange === 'string') {
        const savedUrl = await savePlayerAvatar(authUser.uid, avatarChange);
        setMyAvatarUrl(savedUrl);
      } else if (avatarChange === null) {
        await deletePlayerAvatar(authUser.uid);
        setMyAvatarUrl(null);
      }
      const nextProfile = { ...playerProfile, ...updated };
      setPlayerProfile(nextProfile);
      recordAccountLoginSession(authUser, nextProfile, LATEST_CHANGELOG_VERSION, false).catch(
        () => {}
      );
      setShowAccountModal(false);
    } catch (err) {
      setAuthError(
        formatAuthError(err, lang) ||
          (lang === 'zh' ? '更新檔案失敗，請稍後再試。' : 'Could not update profile.')
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutPlayer();
      isSignedInRef.current = false;
      recordedLoginUidRef.current = null;
      try {
        localStorage.removeItem(LAST_AUTH_UID_KEY);
      } catch {
        // Ignore storage error
      }
      resetToCleanStarterState(true);
      setShowAccountModal(false);
      setView('landing');
    } finally {
      setAuthBusy(false);
    }
  };

  // --- Helpers ---
  const getCrownThresholds = (level: LevelConfig): [number, number, number] => {
    if (level.crownThresholds && level.crownThresholds.length === 3) {
      return level.crownThresholds;
    }
    const t1 = level.targetScore;
    return [t1, Math.round((t1 * 1.85) / 100) * 100, Math.round((t1 * 2.75) / 100) * 100];
  };

  const calculateCrowns = (currentScore: number, levelOrTarget: LevelConfig | number): number => {
    const [t1, t2, t3] =
      typeof levelOrTarget === 'number'
        ? [
            levelOrTarget,
            Math.round((levelOrTarget * 1.85) / 100) * 100,
            Math.round((levelOrTarget * 2.75) / 100) * 100,
          ]
        : getCrownThresholds(levelOrTarget);
    if (currentScore >= t3) return 3;
    if (currentScore >= t2) return 2;
    if (currentScore >= t1) return 1;
    return 0;
  };

  const triggerSpecialToast = useCallback((msg: string) => {
    setSpecialToast(msg);
    if (specialToastTimerRef.current !== null) {
      window.clearTimeout(specialToastTimerRef.current);
    }
    specialToastTimerRef.current = window.setTimeout(() => {
      specialToastTimerRef.current = null;
      setSpecialToast((prev) => (prev === msg ? null : prev));
    }, 1600);
  }, []);

  const triggerCallout = useCallback(
    (title: string, subtitle?: string, tone: 'gold' | 'violet' | 'emerald' | 'sky' = 'gold') => {
      const id = ++calloutIdRef.current;
      setCallout({ id, title, subtitle, tone });
      if (calloutTimerRef.current !== null) {
        window.clearTimeout(calloutTimerRef.current);
      }
      calloutTimerRef.current = window.setTimeout(() => {
        calloutTimerRef.current = null;
        setCallout((prev) => (prev?.id === id ? null : prev));
      }, 780);
    },
    []
  );

  const triggerBoardBump = useCallback(() => {
    setIsBoardBumping(true);
    if (boardBumpTimerRef.current !== null) {
      window.clearTimeout(boardBumpTimerRef.current);
    }
    boardBumpTimerRef.current = window.setTimeout(() => {
      boardBumpTimerRef.current = null;
      setIsBoardBumping(false);
    }, 170);
  }, []);

  const updateGlobalInventory = useCallback(
    (type: keyof Inventory, amount: number) => {
      setInventory((prev) => {
        const next = { ...prev, [type]: Math.max(0, prev[type] + amount) };
        if (authUser) {
          localStorage.setItem('blockfit-inventory', JSON.stringify(next));
        }
        return next;
      });
    },
    [authUser]
  );

  const updateClaimedRewards = (levelId: string) => {
    setClaimedLevelRewards((prev) => {
      const next = [...prev, levelId];
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-claimed-rewards', JSON.stringify(next));
      }
      return next;
    });
  };

  const updateInfiniteInventory = (type: keyof Inventory, amount: number) => {
    setInfiniteInventory((prev) => ({ ...prev, [type]: Math.max(0, prev[type] + amount) }));
  };

  const useInventoryItem = (type: keyof Inventory) => {
    // Developer account has infinite items & coins—never deduct!
    if (isDeveloper) return;
    if (gameMode !== 'level') updateInfiniteInventory(type, -1);
    else updateGlobalInventory(type, -1);
  };

  const getCurrentInventory = (type: keyof Inventory) => {
    return gameMode !== 'level' ? infiniteInventory[type] : inventory[type];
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
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-souvenirs', JSON.stringify(next));
      }
    }
  };

  const handleConvertAllMerit = useCallback(() => {
    setUnconvertedMerit((prev) => {
      const coinsGain = Math.floor(prev / MERIT_PER_COIN);
      if (coinsGain <= 0) return prev;
      const remainder = prev % MERIT_PER_COIN;
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-wf-unconverted-merit', String(remainder));
      }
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
    if (isSignedInRef.current) {
      localStorage.setItem('blockfit-online-claimed-milestones', JSON.stringify(nextClaimed));
    }
    playLevelWinSound();
  };

  const registerCheckIn = () => {
    const today = new Date().toDateString();
    setCheckInHistory((prev) => {
      if (!prev.includes(today)) {
        const next = [...prev, today];
        if (isSignedInRef.current) {
          localStorage.setItem('blockfit-checkin-history', JSON.stringify(next));
        }
        return next;
      }
      return prev;
    });
    setLastCheckIn(today);
    if (isSignedInRef.current) {
      localStorage.setItem('blockfit-last-checkin', today);
    }
  };

  const currentMonthCheckInCount = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    const uniqueMonthDays = new Set<number>();
    checkInHistory.forEach((ds) => {
      const dt = new Date(ds);
      if (!Number.isNaN(dt.getTime()) && dt.getMonth() === m && dt.getFullYear() === y) {
        uniqueMonthDays.add(dt.getDate());
      }
    });
    return uniqueMonthDays.size;
  }, [checkInHistory]);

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

      // Monthly Check-In Star Tickets: evenly spaced at check-in days 6, 12, 18, 24, 30 (5 per month!)
      const nextMonthCount = currentMonthCheckInCount + 1;
      if ((MONTHLY_TICKET_CHECKIN_DAYS as readonly number[]).includes(nextMonthCount)) {
        setGachaStore((prev) => ({
          ...prev,
          tickets: prev.tickets + 1,
        }));
        rewards.push(
          lang === 'zh'
            ? '+1 星願券 🎟️（本月簽到里程碑）'
            : '+1 Star Ticket 🎟️ (Monthly Milestone)'
        );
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

  const handleSelectFullBasicTheme = (themeId: StyleThemeId) => {
    const norm = normalizeStyleTheme(themeId);
    if (isDeveloper || unlockedCosmetics.boards.includes(norm)) {
      setCosmeticLoadout((prev) => ({
        ...prev,
        background: norm,
        board: norm,
        blocks: norm,
      }));
      setTheme(getThemeConfigById(norm).isDark ? 'dark' : 'light');
      setPreviewLoadout(null);
      playPlaceSound();
    }
  };

  const handleBuyBasicTheme = (themeId: StyleThemeId, price: number) => {
    const norm = normalizeStyleTheme(themeId);
    const unlockAllParts = () => {
      setUnlockedCosmetics((prev) => ({
        ...prev,
        backgrounds: prev.backgrounds.includes(norm) ? prev.backgrounds : [...prev.backgrounds, norm],
        boards: prev.boards.includes(norm) ? prev.boards : [...prev.boards, norm],
        blocks: prev.blocks.includes(norm) ? prev.blocks : [...prev.blocks, norm],
      }));
      setCosmeticLoadout((prev) => ({
        ...prev,
        background: norm,
        board: norm,
        blocks: norm,
      }));
      setPreviewLoadout(null);
    };
    if (isDeveloper || unlockedCosmetics.boards.includes(norm)) {
      unlockAllParts();
      playLevelWinSound();
      return;
    }
    if (inventory.coins >= price) {
      updateGlobalInventory('coins', -price);
      unlockAllParts();
      playLevelWinSound();
    } else {
      playLevelFailSound();
    }
  };

  const handleEquipCosmeticSlot = (
    slot: CosmeticSlot,
    value: StyleThemeId | SanrioCharacterId | PetSkinMode | string | null
  ) => {
    setCosmeticLoadout((prev) => {
      if (slot === 'background' && value) return { ...prev, background: normalizeStyleTheme(value) };
      if (slot === 'board' && value) return { ...prev, board: normalizeStyleTheme(value) };
      if (slot === 'blocks' && value) return { ...prev, blocks: normalizeStyleTheme(value) };
      if (slot === 'pet') return { ...prev, pet: (value as SanrioCharacterId | null) ?? null };
      if (slot === 'petSkin') {
        return { ...prev, petSkin: value === 'collector' ? 'collector' : 'classic' };
      }
      if (slot === 'title') {
        return { ...prev, title: value && isValidPlayerTitleId(value) ? value : null };
      }
      return prev;
    });
    if (slot === 'board' && value) {
      setTheme(getThemeConfigById(normalizeStyleTheme(value)).isDark ? 'dark' : 'light');
    }
    setPreviewLoadout(null);
    playPlaceSound();
  };

  const handleEquipCharPetSkin = useCallback(
    (charId: SanrioCharacterId, skin: PetSkinMode) => {
      setCosmeticLoadout((prev) => setCharPetSkinInLoadout(prev, charId, skin));
      setPreviewLoadout(null);
      playPlaceSound();
    },
    []
  );

  const handleApplyPetSkinToAll = useCallback((skin: PetSkinMode) => {
    setCosmeticLoadout((prev) => applyPetSkinToAllChars(prev, skin));
    setPreviewLoadout(null);
    playLevelWinSound();
  }, []);

  const handleOpenSanrioGacha = useCallback(
    (
      pool?: SanrioCharacterId,
      tab: 'machine' | 'missions' | 'collector' = 'machine'
    ) => {
      if (pool) setGachaInitialPool(pool);
      setGachaInitialTab(tab);
      setShowWardrobe(false);
      setShowCompanionStudio(false);
      setShowCoinShop(false);
      setShowAccountModal(false);
      setShowMailbox(false);
      setShowMailAlertPopup(false);
      setPreviewLoadout(null);
      setView('gacha');
    },
    []
  );

  const handleSelectGachaPool = useCallback((pool: SanrioCharacterId) => {
    setGachaStore((prev) => ({ ...prev, selectedPool: pool }));
  }, []);

  const handleSpinGachaPool = useCallback(
    (pool: SanrioCharacterId): { sliceId: GachaSliceId; unlockedFinalPet: boolean } | null => {
      const currentPool = gachaStore.pools[pool] || { claimedSlices: [], finalPetClaimed: false };
      const cost = getNextSpinCost(currentPool.claimedSlices.length);
      if (cost === null) return null;
      if (!isDeveloper && gachaStore.tickets < cost) return null;

      const sliceId = rollSanrioWheel(currentPool.claimedSlices);
      if (!sliceId) return null;

      const nextClaimed = [...currentPool.claimedSlices, sliceId];
      const unlockedFinalPet = nextClaimed.length >= 6 && !currentPool.finalPetClaimed;

      const projectedStore: SanrioGachaStore = {
        ...gachaStore,
        pools: {
          ...gachaStore.pools,
          [pool]: {
            claimedSlices: nextClaimed,
            finalPetClaimed: currentPool.finalPetClaimed || unlockedFinalPet,
          },
        },
      };
      const completedAllEightNow = isAllSanrioPoolsComplete(projectedStore);

      setGachaStore((prev) => {
        const p = prev.pools[pool] || { claimedSlices: [], finalPetClaimed: false };
        return {
          ...prev,
          tickets: prev.tickets - cost + (sliceId === 'ticket_refund' ? 1 : 0),
          pools: {
            ...prev.pools,
            [pool]: {
              claimedSlices: [...p.claimedSlices, sliceId],
              finalPetClaimed: p.finalPetClaimed || unlockedFinalPet,
            },
          },
        };
      });

      setUnlockedCosmetics((prev) => {
        let backgrounds =
          sliceId === 'background' && !prev.backgrounds.includes(pool)
            ? [...prev.backgrounds, pool]
            : prev.backgrounds;
        let boards =
          sliceId === 'board' && !prev.boards.includes(pool)
            ? [...prev.boards, pool]
            : prev.boards;
        let blocks =
          sliceId === 'blocks' && !prev.blocks.includes(pool)
            ? [...prev.blocks, pool]
            : prev.blocks;
        let titles =
          sliceId === 'title' && !prev.titles.includes(pool)
            ? [...prev.titles, pool]
            : prev.titles;
        const pets =
          unlockedFinalPet && !prev.pets.includes(pool)
            ? [...prev.pets, pool]
            : prev.pets;

        if (completedAllEightNow) {
          if (!backgrounds.includes('sanrio_allstars')) backgrounds = [...backgrounds, 'sanrio_allstars'];
          if (!boards.includes('sanrio_allstars')) boards = [...boards, 'sanrio_allstars'];
          if (!blocks.includes('sanrio_allstars')) blocks = [...blocks, 'sanrio_allstars'];
          if (!titles.includes('sanrio_allstars')) titles = [...titles, 'sanrio_allstars'];
        }

        return { ...prev, backgrounds, boards, blocks, titles, pets };
      });

      if (sliceId === 'ticket_refund') {
        handleAddMerit(200);
      } else if (sliceId === 'powerup_pack') {
        updateGlobalInventory('coins', 500);
        updateGlobalInventory('hints', 1);
        updateGlobalInventory('undos', 1);
        updateGlobalInventory('refreshes', 1);
        updateGlobalInventory('rotators', 1);
        updateGlobalInventory('revives', 1);
      }

      if (unlockedFinalPet) {
        setCosmeticLoadout((prev) => ({ ...prev, pet: prev.pet || pool }));
      }

      return { sliceId, unlockedFinalPet };
    },
    [gachaStore, isDeveloper, handleAddMerit, updateGlobalInventory]
  );

  const handleClaimGachaMission = useCallback(
    (key: 'login' | 'lines' | 'combo' | 'blocks') => {
      const todayKey = getTodayDateKey();
      setGachaStore((prev) => {
        const baseMissions =
          prev.missions.dateKey === todayKey
            ? prev.missions
            : createEmptyDailyMissions(todayKey);
        if (key === 'login' && !baseMissions.loginClaimed) {
          return {
            ...prev,
            tickets: prev.tickets + 1,
            missions: { ...baseMissions, loginClaimed: true },
          };
        }
        if (key === 'lines' && !baseMissions.linesMissionClaimed && baseMissions.linesClearedToday >= 3) {
          return {
            ...prev,
            tickets: prev.tickets + 1,
            missions: { ...baseMissions, linesMissionClaimed: true },
          };
        }
        if (key === 'combo' && !baseMissions.comboMissionClaimed && baseMissions.comboOrDailyDone) {
          return {
            ...prev,
            tickets: prev.tickets + 1,
            missions: { ...baseMissions, comboMissionClaimed: true },
          };
        }
        if (key === 'blocks' && !baseMissions.blocksMissionClaimed && baseMissions.blocksPlacedToday >= 15) {
          return {
            ...prev,
            tickets: prev.tickets + 1,
            missions: { ...baseMissions, blocksMissionClaimed: true },
          };
        }
        return prev;
      });
      playLevelWinSound();
    },
    []
  );

  const handleExchangeCoinTicket = useCallback(() => {
    const todayKey = getTodayDateKey();
    const curMissions =
      gachaStore.missions.dateKey === todayKey
        ? gachaStore.missions
        : createEmptyDailyMissions(todayKey);
    if (curMissions.coinExchangeBought) return;
    if (!isDeveloper && inventory.coins < GACHA_COIN_TICKET_PRICE) {
      playLevelFailSound();
      return;
    }
    if (!isDeveloper) {
      updateGlobalInventory('coins', -GACHA_COIN_TICKET_PRICE);
    }
    setGachaStore((prev) => ({
      ...prev,
      tickets: prev.tickets + 1,
      missions: {
        ...(prev.missions.dateKey === todayKey ? prev.missions : createEmptyDailyMissions(todayKey)),
        coinExchangeBought: true,
      },
    }));
    playLevelWinSound();
  }, [gachaStore.missions, isDeveloper, inventory.coins, updateGlobalInventory]);

  const applySanrioCharacterSet = useCallback(
    (pool: SanrioCharacterId) => {
      const hasBg = isDeveloper || unlockedCosmetics.backgrounds.includes(pool);
      const hasBoard = isDeveloper || unlockedCosmetics.boards.includes(pool);
      const hasBlocks = isDeveloper || unlockedCosmetics.blocks.includes(pool);
      const hasPet = isDeveloper || unlockedCosmetics.pets.includes(pool);
      setCosmeticLoadout((prev) => ({
        background: hasBg ? pool : prev.background,
        board: hasBoard ? pool : prev.board,
        blocks: hasBlocks ? pool : prev.blocks,
        pet: hasPet ? pool : prev.pet,
        petSkin: prev.petSkin ?? 'classic',
        // Never overwrite player's equipped Profile title during 1-click outfit switch!
        title: prev.title ?? null,
      }));
      if (hasBoard) {
        setTheme(getThemeConfigById(pool).isDark ? 'dark' : 'light');
      }
      setPreviewLoadout(null);
      playLevelWinSound();
    },
    [isDeveloper, unlockedCosmetics]
  );

  const applyAllStarsCollectorSet = useCallback(() => {
    setCosmeticLoadout((prev) =>
      applyPetSkinToAllChars(
        {
          ...prev,
          background: 'sanrio_allstars',
          board: 'sanrio_allstars',
          blocks: 'sanrio_allstars',
          pet: prev.pet ?? 'cinnamoroll',
          title: prev.title ?? null,
        },
        'collector'
      )
    );
    setTheme('light');
    setPreviewLoadout(null);
    playGrandPrizeFanfare();
  }, []);

  const handleEquipSanrioCharacterSet = useCallback(
    (pool: SanrioCharacterId) => {
      applySanrioCharacterSet(pool);
      setView('home');
    },
    [applySanrioCharacterSet]
  );

  const completedSanrioCount = useMemo(
    () => (isDeveloper ? 8 : countCompletedSanrioPools(gachaStore)),
    [gachaStore, isDeveloper]
  );
  const allSanrioComplete = isDeveloper || isAllSanrioPoolsComplete(gachaStore);

  // Official Account Mailbox & Retroactive Milestones (Top-10 Pioneer, Worlds 1-3, All-8 Collector)
  const mailboxItems = useMemo(
    () =>
      computeAccountMailbox({
        isSignedIn: Boolean(authUser),
        isDeveloper,
        playerCode: playerProfile?.playerCode,
        levelProgress,
        gachaStore,
        claimedMails: unlockedCosmetics.claimedMails,
      }),
    [
      authUser,
      isDeveloper,
      playerProfile?.playerCode,
      levelProgress,
      gachaStore,
      unlockedCosmetics.claimedMails,
    ]
  );

  const unclaimedMails = useMemo(
    () => mailboxItems.filter((m) => !m.claimed),
    [mailboxItems]
  );

  const applyMailRewards = useCallback(
    (targets: typeof mailboxItems) => {
      if (targets.length === 0 || !isSignedInRef.current) return;
      let totalTickets = 0;
      let totalCoins = 0;
      let totalHints = 0;
      let totalUndos = 0;
      let totalRefreshes = 0;
      let totalRotators = 0;
      let totalRevives = 0;
      const newTitles: string[] = [];
      let unlockAllStarsTheme = false;

      targets.forEach((m) => {
        totalTickets += m.rewards.tickets || 0;
        totalCoins += m.rewards.coins || 0;
        totalHints += m.rewards.hints || 0;
        totalUndos += m.rewards.undos || 0;
        totalRefreshes += m.rewards.refreshes || 0;
        totalRotators += m.rewards.rotators || 0;
        totalRevives += m.rewards.revives || 0;
        if (m.rewards.titleId) newTitles.push(m.rewards.titleId);
        if (m.rewards.collectorThemeId === 'sanrio_allstars') unlockAllStarsTheme = true;
      });

      if (totalTickets > 0 && !isDeveloper) {
        setGachaStore((prev) => ({
          ...prev,
          tickets: prev.tickets + totalTickets,
        }));
      }

      if (!isDeveloper) {
        if (totalCoins > 0) updateGlobalInventory('coins', totalCoins);
        if (totalHints > 0) updateGlobalInventory('hints', totalHints);
        if (totalUndos > 0) updateGlobalInventory('undos', totalUndos);
        if (totalRefreshes > 0) updateGlobalInventory('refreshes', totalRefreshes);
        if (totalRotators > 0) updateGlobalInventory('rotators', totalRotators);
        if (totalRevives > 0) updateGlobalInventory('revives', totalRevives);
      }

      setUnlockedCosmetics((prev) => {
        const claimed = Array.from(
          new Set([...(prev.claimedMails ?? []), ...targets.map((m) => m.id)])
        );
        const titles = Array.from(new Set([...prev.titles, ...newTitles]));
        let backgrounds = prev.backgrounds;
        let boards = prev.boards;
        let blocks = prev.blocks;
        if (unlockAllStarsTheme) {
          if (!backgrounds.includes('sanrio_allstars')) backgrounds = [...backgrounds, 'sanrio_allstars'];
          if (!boards.includes('sanrio_allstars')) boards = [...boards, 'sanrio_allstars'];
          if (!blocks.includes('sanrio_allstars')) blocks = [...blocks, 'sanrio_allstars'];
        }
        return {
          ...prev,
          backgrounds,
          boards,
          blocks,
          titles,
          claimedMails: claimed,
        };
      });

      playGrandPrizeFanfare();
      triggerSpecialToast(
        lang === 'zh'
          ? `已領取 ${targets.length} 封官方獎勵信件！`
          : `Claimed ${targets.length} official mail reward(s)!`
      );
    },
    [isDeveloper, lang, triggerSpecialToast, updateGlobalInventory]
  );

  const handleClaimMail = useCallback(
    (mailId: string) => {
      const target = mailboxItems.find((m) => m.id === mailId && !m.claimed);
      if (target) applyMailRewards([target]);
    },
    [mailboxItems, applyMailRewards]
  );

  const handleClaimAllMails = useCallback(() => {
    if (unclaimedMails.length > 0) applyMailRewards(unclaimedMails);
  }, [unclaimedMails, applyMailRewards]);

  // Automatic Unread Mail Reminder Popup (Retroactive & Newly Earned!)
  useEffect(() => {
    if (
      !authUser ||
      unclaimedMails.length === 0 ||
      view !== 'home' ||
      showChangelog ||
      isOnboardingProfile ||
      showMailbox
    ) {
      return;
    }
    const sig = unclaimedMails
      .map((m) => m.id)
      .sort()
      .join(',');
    if (sig && sig !== lastAlertedMailSigRef.current) {
      lastAlertedMailSigRef.current = sig;
      setShowMailAlertPopup(true);
    }
  }, [authUser, unclaimedMails, view, showChangelog, isOnboardingProfile, showMailbox]);

  // --- Shape Generation (Unified for Infinite / Level / Daily Seeded Challenge) ---
  const generateNewShapes = useCallback(() => {
    const isAllStarsBlocks = cosmeticLoadout.blocks === 'sanrio_allstars';
    if (gameMode === 'daily') {
      const nextDeal = generateDailyDeal(dailyDateKey, dailyDealIndexRef.current, grid, isAllStarsBlocks);
      dailyDealIndexRef.current += 1;
      setAvailableShapes(nextDeal);
    } else {
      const chapterIdx = gameMode === 'level' ? currentLevel?.chapterIndex : undefined;
      const infStage = gameMode === 'infinite' ? getInfiniteStageConfig(score).stage : undefined;
      const newShapes = generateSmartShapes(score, grid, chapterIdx, infStage, isAllStarsBlocks);
      setAvailableShapes(newShapes);
    }
    setHint(null);
  }, [gameMode, dailyDateKey, score, grid, currentLevel, cosmeticLoadout.blocks]);

  // --- Score Persistence (Signed-In Regular Accounts ONLY; Guest Mode & Developer Strictly Zero-Record!) ---
  const saveScoreToLeaderboard = useCallback(
    (finalScore: number, telemetry: RunTelemetry) => {
      if (finalScore <= 0) return;
      if (!authUser || !isSignedInRef.current) return;
      if (isDeveloper || isDeveloperUser(authUser)) return;

      const currentBest = localLeaderboard.length > 0 ? localLeaderboard[0].score : 0;
      if (finalScore > Math.max(currentBest, cloudBestScore)) {
        setIsNewHighScore(true);
      }

      const newRecord: LocalScoreRecord = {
        score: finalScore,
        linesCleared: telemetry.linesCleared,
        maxCombo: telemetry.maxCombo,
        maxSingleClear: telemetry.maxSingleClear,
        movesPlayed: telemetry.movesPlayed,
        blocksPlaced: telemetry.blocksPlaced,
        durationSec: telemetry.durationSec,
        styleTheme: telemetry.styleTheme,
        timestamp: Date.now(),
      };
      const updatedLocal = [...localLeaderboard, newRecord]
        .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.timestamp - a.timestamp))
        .slice(0, 100);
      setLocalLeaderboard(updatedLocal);
      localStorage.setItem(LOCAL_LEADERBOARD_STORAGE_KEY, JSON.stringify(updatedLocal));
      setCloudBestScore((prev) => Math.max(prev, finalScore));

      if (playerProfile && authUser) {
        submitGlobalScore(playerProfile, finalScore, 'infinite', telemetry).catch(() => {});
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
    [localLeaderboard, cloudBestScore, playerProfile, authUser, isDeveloper, merit, totalCrowns]
  );

  const saveLevelProgress = (levelId: string, crowns: number) => {
    if (isDeveloper || isDeveloperUser(authUser)) return;
    const existingCrowns = levelProgress[levelId] || 0;
    if (crowns > existingCrowns) {
      const newProgress = { ...levelProgress, [levelId]: crowns };
      setLevelProgress(newProgress);
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-level-progress', JSON.stringify(newProgress));
      }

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
    localStorage.removeItem(LOCAL_LEADERBOARD_STORAGE_KEY);
    localStorage.removeItem('blockfit-leaderboard-s2');
    localStorage.removeItem('blockfit-leaderboard');
  };

  // --- Start New Game (Campaign / Infinite / Daily Seeded Challenge) ---
  const startNewGame = (mode: GameMode, level?: LevelConfig | null) => {
    clearActiveGameSession();
    activeSessionRef.current = null;
    resetAllStarsColorBag();
    const todayKey = getTodayDateKey();
    setGameMode(mode);
    setCurrentLevel(mode === 'level' ? level || null : null);
    if (mode === 'level' && level) {
      setCurrentChapterId(level.chapterId);
      const chapterObj = CHAPTERS.find((c) => c.id === level.chapterId);
      if (chapterObj) setCurrentWorldId(chapterObj.worldId);
    }
    setMovesLeft(
      mode === 'level' && level
        ? level.maxMoves
        : mode === 'daily'
        ? DAILY_CHALLENGE_MAX_MOVES
        : 0
    );
    setInfiniteInventory(
      isDeveloper
        ? { hints: 999, undos: 999, refreshes: 999, rotators: 999, coins: 0, revives: 999 }
        : { hints: 3, undos: 3, refreshes: 3, rotators: 3, coins: 0, revives: 0 }
    );
    const initialGrid =
      mode === 'level' && level
        ? createLevelGrid(level)
        : mode === 'daily'
        ? createDailyGrid(todayKey)
        : createEmptyGrid();
    setGrid(initialGrid);
    setScore(0);
    setLinesClearedTotal(0);
    setMaxCombo(0);
    setMaxSingleClear(0);
    setMovesPlayed(0);
    setBlocksPlaced(0);
    runElapsedSecondsRef.current = 0;
    setIsGameOver(false);
    setLevelResult(null);
    setDailyResult(null);
    setIsNewHighScore(false);
    setSelectedShapeIdx(null);
    setHoverPos(null);
    setClearingLines(null);
    setPlacedAnimationCells([]);
    setHint(null);
    setKittyFreeHintUsed(false);
    setSpecialToast(null);
    setCallout(null);
    setHeldShape(null);
    setHoldUsedThisTurn(false);
    setFeverCharge(0);
    setFeverTurnsLeft(0);
    if (mode === 'daily') {
      setDailyDateKey(todayKey);
      dailyDealIndexRef.current = 1;
      setAvailableShapes(
        generateDailyDeal(todayKey, 0, initialGrid, cosmeticLoadout.blocks === 'sanrio_allstars')
      );
      setGachaStore((prev) => {
        const cur =
          prev.missions.dateKey === todayKey
            ? prev.missions
            : createEmptyDailyMissions(todayKey);
        return {
          ...prev,
          missions: { ...cur, comboOrDailyDone: true },
        };
      });
    } else {
      dailyDealIndexRef.current = 0;
      setAvailableShapes([]);
    }
    setHistory([]);
    setComboCount(0);
    setComboGrace(0);
    setStreak(0);
    setShowRevivePrompt(false);
    dragInfoRef.current = null;
    lockedCellRef.current = null;
    pointerSamplesRef.current = [];
    setIsDragging(false);
    setIsCancelHover(false);
    setShowResetConfirm(false);
    setShowDailyReward(false);
    setShowWardrobe(false);
    setShowCompanionStudio(false);
    setShowCoinShop(false);
    setShowMailbox(false);
    setShowMailAlertPopup(false);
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
      if (isSignedInRef.current) {
        localStorage.setItem('blockfit-seen-briefings', JSON.stringify(next));
      }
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
      const baseCoins = currentLevel.coinReward || 0;
      const coinsEarned =
        cosmeticLoadout.pet === 'pompompurin' && baseCoins > 0
          ? Math.max(baseCoins + 5, Math.round(baseCoins * 1.15))
          : baseCoins;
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
    [currentLevel, claimedLevelRewards, lang, levelProgress, updateGlobalInventory, cosmeticLoadout.pet]
  );

  const finishDailyChallenge = useCallback(
    (finalScore: number) => {
      clearActiveGameSession();
      activeSessionRef.current = null;
      const shouldPersist = Boolean(authUser && isSignedInRef.current);
      const res = recordDailyChallengeResult(dailyDateKey, finalScore, shouldPersist, dailyStore);
      setDailyStore(res.store);
      if (!isDeveloper && res.newlyEarnedCoins > 0) {
        updateGlobalInventory('coins', res.newlyEarnedCoins);
      }
      setDailyResult({
        score: finalScore,
        medal: res.medal,
        coinsEarned: isDeveloper ? 0 : res.newlyEarnedCoins,
        isNewBest: res.isNewBest,
        streak: res.store.streak,
      });
      if (res.medal >= 1) {
        playLevelWinSound();
      } else {
        playGameOverSound();
      }
    },
    [dailyDateKey, dailyStore, authUser, isDeveloper, updateGlobalInventory]
  );

  // --- Auto-Resume Feedback, Active Match Clock & Mobile Swipe-Away Persistence ---
  useEffect(() => {
    if (restoredSessionRef.current) {
      triggerSpecialToast(t('resumedMatchToast', lang));
    }
    // Only on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Low-power active match clock: increments ref silently every 1s with ZERO React re-renders or disk writes
  useEffect(() => {
    if (
      view !== 'game' ||
      isGameOver ||
      levelResult ||
      dailyResult ||
      showResetConfirm ||
      showBriefingModal
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      runElapsedSecondsRef.current += 1;
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view, isGameOver, levelResult, dailyResult, showResetConfirm, showBriefingModal]);

  useEffect(() => {
    if (view !== 'game' || isGameOver || levelResult || dailyResult) {
      activeSessionRef.current = null;
      if (isGameOver || levelResult || dailyResult) {
        clearActiveGameSession();
      }
      return;
    }
    // Wait until initial deal exists and avoid overwriting mid-clear animation
    if (clearingLines || availableShapes.length === 0) return;

    const snapshot: SavedActiveSession = {
      version: 1,
      savedAt: Date.now(),
      gameMode,
      dailyDateKey: gameMode === 'daily' ? dailyDateKey : null,
      dailyDealIndex: gameMode === 'daily' ? dailyDealIndexRef.current : 0,
      levelId: gameMode === 'level' ? currentLevel?.id ?? null : null,
      grid,
      score,
      availableShapes,
      heldShape,
      holdUsedThisTurn,
      feverCharge,
      feverTurnsLeft,
      comboCount,
      comboGrace,
      streak,
      maxCombo,
      maxSingleClear,
      movesPlayed,
      blocksPlaced,
      elapsedSeconds: runElapsedSecondsRef.current,
      movesLeft,
      linesClearedTotal,
      infiniteInventory,
      history: history.slice(-3),
    };
    activeSessionRef.current = snapshot;

    // Only persist active match for signed-in accounts (Guest Mode NEVER saves to disk!)
    if (!isSignedInRef.current) return;
    if (sessionSaveTimerRef.current !== null) {
      window.clearTimeout(sessionSaveTimerRef.current);
    }
    sessionSaveTimerRef.current = window.setTimeout(() => {
      sessionSaveTimerRef.current = null;
      if (activeSessionRef.current && isSignedInRef.current) {
        saveActiveGameSession(activeSessionRef.current);
      }
    }, 450);
  }, [
    view,
    isGameOver,
    levelResult,
    dailyResult,
    clearingLines,
    gameMode,
    dailyDateKey,
    currentLevel?.id,
    grid,
    score,
    availableShapes,
    heldShape,
    holdUsedThisTurn,
    feverCharge,
    feverTurnsLeft,
    comboCount,
    comboGrace,
    streak,
    maxCombo,
    maxSingleClear,
    movesPlayed,
    blocksPlaced,
    movesLeft,
    linesClearedTotal,
    infiniteInventory,
    history,
  ]);

  // Flush active match, batched online timer & merit immediately when user swipes away or closes mobile browser tab
  useEffect(() => {
    const flushNow = () => {
      if (sessionSaveTimerRef.current !== null) {
        window.clearTimeout(sessionSaveTimerRef.current);
        sessionSaveTimerRef.current = null;
      }
      // Strictly skip all persistence in Guest Mode so refreshing or opening a new page starts 100% clean!
      if (!isSignedInRef.current) return;
      try {
        localStorage.setItem(
          'blockfit-online-active-seconds',
          String(onlineActiveSecondsRef.current)
        );
        const totalMeritToSave = latestMeritRef.current + pendingHiddenMeritRef.current;
        const totalUnconvertedToSave =
          latestUnconvertedMeritRef.current + pendingHiddenMeritRef.current;
        localStorage.setItem('blockfit-merit', String(totalMeritToSave));
        localStorage.setItem('blockfit-wf-unconverted-merit', String(totalUnconvertedToSave));
      } catch {
        // Ignore storage error
      }
      if (activeSessionRef.current) {
        activeSessionRef.current.elapsedSeconds = runElapsedSecondsRef.current;
        activeSessionRef.current.savedAt = Date.now();
        saveActiveGameSession(activeSessionRef.current);
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // --- Game Loop Effects ---
  useEffect(() => {
    if (
      view === 'game' &&
      availableShapes.length === 0 &&
      !isGameOver &&
      !levelResult &&
      !dailyResult &&
      !showRevivePrompt
    ) {
      generateNewShapes();
    }
  }, [view, availableShapes, isGameOver, levelResult, dailyResult, showRevivePrompt, generateNewShapes]);

  useEffect(() => {
    if (
      view !== 'game' ||
      isGameOver ||
      levelResult ||
      dailyResult ||
      showRevivePrompt ||
      showBriefingModal
    )
      return;

    if (gameMode === 'level' && currentLevel && movesLeft <= 0 && !clearingLines) {
      const crowns = calculateCrowns(score, currentLevel);
      if (crowns >= 1) processLevelWin(crowns, score, 0);
      else setShowRevivePrompt(true);
      return;
    }

    if (gameMode === 'daily' && movesLeft <= 0 && !clearingLines) {
      finishDailyChallenge(score);
      return;
    }

    if (availableShapes.length === 0 && !clearingLines) return;

    if (availableShapes.length > 0 && !clearingLines) {
      const matrices = availableShapes.map((s) => s.matrix);
      const over = checkGameOverWithHold(
        grid,
        matrices,
        heldShape?.matrix ?? null,
        holdUsedThisTurn
      );
      if (over) {
        if (gameMode === 'infinite') {
          clearActiveGameSession();
          activeSessionRef.current = null;
          setIsGameOver(true);
          saveScoreToLeaderboard(score, {
            linesCleared: linesClearedTotal,
            maxCombo,
            maxSingleClear,
            movesPlayed,
            blocksPlaced,
            durationSec: runElapsedSecondsRef.current,
            styleTheme,
          });
          playGameOverSound();
        } else if (gameMode === 'daily') {
          finishDailyChallenge(score);
        } else if (gameMode === 'level' && currentLevel) {
          const crowns = calculateCrowns(score, currentLevel);
          if (crowns >= 1) processLevelWin(crowns, score, 0);
          else setShowRevivePrompt(true);
        }
      }
    }
  }, [
    view,
    availableShapes,
    heldShape,
    holdUsedThisTurn,
    grid,
    clearingLines,
    isGameOver,
    score,
    linesClearedTotal,
    maxCombo,
    maxSingleClear,
    movesPlayed,
    blocksPlaced,
    styleTheme,
    gameMode,
    currentLevel,
    levelResult,
    dailyResult,
    movesLeft,
    showRevivePrompt,
    showBriefingModal,
    saveScoreToLeaderboard,
    processLevelWin,
    finishDailyChallenge,
  ]);

  // --- Placement Engine (with Fever ×1.5 Overdrive, Perfect Clear Jackpot & Arcade Juice) ---
  const commitPlaceShape = useCallback(
    (shapeIdx: number, r: number, c: number) => {
      if (clearingLines || levelResult || dailyResult || showRevivePrompt || showBriefingModal) return;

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
        comboGrace,
        streak,
        maxCombo,
        maxSingleClear,
        movesPlayed,
        blocksPlaced,
        movesLeft,
        linesClearedTotal,
        heldShape,
        holdUsedThisTurn,
        feverCharge,
        feverTurnsLeft,
        dailyDealIndex: dailyDealIndexRef.current,
      };
      const nextHistory = [...history.slice(-2), currentState];
      setHistory(nextHistory);
      setHint(null);
      setSelectedShapeIdx(null);
      setHoverPos(null);
      setHoldUsedThisTurn(false);
      vibrateIfEnabled(14);

      const usesMoveLimit = gameMode === 'level' || gameMode === 'daily';
      const nextMovesAfterPlace = usesMoveLimit ? Math.max(0, movesLeft - 1) : movesLeft;
      if (usesMoveLimit) {
        setMovesLeft(nextMovesAfterPlace);
      }

      const newGrid = placeShapeOnGrid(grid, shapeObj.matrix, { r, c }, shapeObj.color);

      const justPlaced: { r: number; c: number }[] = [];
      shapeObj.matrix.forEach((row, dr) => {
        row.forEach((val, dc) => {
          if (val === 1) justPlaced.push({ r: r + dr, c: c + dc });
        });
      });

      const isFeverActive = feverTurnsLeft > 0;
      const feverMult = isFeverActive ? 1.5 : 1;
      const infinitePaceMult = gameMode === 'infinite' ? getInfiniteScoreMultiplier(score) : 1;
      const placementPoints = Math.floor(justPlaced.length * 30 * feverMult * infinitePaceMult);
      const scoreAfterPlacement = score + placementPoints;
      const nextMovesPlayed = movesPlayed + 1;
      const nextBlocksPlaced = blocksPlaced + justPlaced.length;
      setMovesPlayed(nextMovesPlayed);
      setBlocksPlaced(nextBlocksPlaced);

      {
        const todayKey = getTodayDateKey();
        setGachaStore((prev) => {
          const cur =
            prev.missions.dateKey === todayKey
              ? prev.missions
              : createEmptyDailyMissions(todayKey);
          return {
            ...prev,
            missions: {
              ...cur,
              blocksPlacedToday: cur.blocksPlacedToday + 1,
              comboOrDailyDone: cur.comboOrDailyDone || gameMode === 'daily',
            },
          };
        });
      }

      setPlacedAnimationCells(justPlaced);
      if (placedAnimTimerRef.current !== null) {
        window.clearTimeout(placedAnimTimerRef.current);
      }
      placedAnimTimerRef.current = window.setTimeout(() => {
        placedAnimTimerRef.current = null;
        setPlacedAnimationCells([]);
      }, 170);

      const { rowIndices, colIndices } = findClearedLines(newGrid);
      const nextShapes = availableShapes.filter((_, idx) => idx !== shapeIdx);
      const activeChapterIdx = gameMode === 'level' ? currentLevel?.chapterIndex : undefined;

      const dealNextBatch = (
        targetScore: number,
        targetGrid: GridType,
        _targetMoves = nextMovesPlayed
      ): ShapeObj[] => {
        const isAllStarsBlocks = cosmeticLoadout.blocks === 'sanrio_allstars';
        if (gameMode === 'daily') {
          const deal = generateDailyDeal(
            dailyDateKey,
            dailyDealIndexRef.current,
            targetGrid,
            isAllStarsBlocks
          );
          dailyDealIndexRef.current += 1;
          return deal;
        }
        const infStage =
          gameMode === 'infinite' ? getInfiniteStageConfig(targetScore).stage : undefined;
        return generateSmartShapes(
          targetScore,
          targetGrid,
          activeChapterIdx,
          infStage,
          isAllStarsBlocks
        );
      };

      if (rowIndices.length > 0 || colIndices.length > 0) {
        const newCombo = comboCount + 1;
        const newStreak = streak + 1;
        const totalLines = rowIndices.length + colIndices.length;

        const resolution = resolveClearedLines(
          newGrid,
          rowIndices,
          colIndices,
          gameMode === 'level' ? currentLevel?.gimmick : undefined,
          {
            bombShattersStone: gameMode === 'infinite',
            infiniteMode: gameMode === 'infinite',
          }
        );
        const totalClearedThisTurn = totalLines + resolution.gravityCascades;
        const nextLinesTotal = linesClearedTotal + totalClearedThisTurn;
        const nextMaxCombo = Math.max(maxCombo, newCombo);
        const nextMaxSingle = Math.max(maxSingleClear, totalClearedThisTurn);
        const finalRemainingMoves = nextMovesAfterPlace + resolution.bonusMoves;

        const activePet = cosmeticLoadout.pet;
        const perfectClear = isBoardPerfectClear(resolution.grid);
        const perfectBonus = perfectClear ? Math.floor(5000 * feverMult * infinitePaceMult) : 0;
        const baseLineBonus =
          totalLines * 2000 + (totalLines > 1 ? (totalLines - 1) * 1000 : 0);
        const comboMultiplier = 1 + (newCombo - 1) * 0.35;
        let earned =
          Math.floor(
            (baseLineBonus * comboMultiplier * resolution.prismMultiplier + resolution.bonusScore) *
              feverMult *
              infinitePaceMult
          ) + perfectBonus;

        // Gentle, balanced Companion Pet Passive Skills!
        let petSkillToast: string | undefined;
        if (activePet === 'mymelody') {
          const berryBonus = Math.round(earned * 0.08);
          earned += berryBonus;
          if (nextLinesTotal % 2 === 0) {
            petSkillToast =
              lang === 'zh'
                ? `✦ 草莓甜心 +${berryBonus.toLocaleString()} 分`
                : `✦ Berry Sweet +${berryBonus.toLocaleString()}`;
          }
        } else if (activePet === 'kuromi' && totalClearedThisTurn >= 2) {
          const critBonus = Math.round(earned * 0.15);
          earned += critBonus;
          petSkillToast =
            lang === 'zh'
              ? `✦ 叛逆爆擊 +${critBonus.toLocaleString()}！`
              : `✦ Jester Crit +${critBonus.toLocaleString()}!`;
        } else if (activePet === 'badtzmaru' && newCombo >= 2) {
          earned += 120;
          petSkillToast =
            lang === 'zh' ? '✦ 酷炫連擊 +120！' : '✦ XO Streak +120!';
        }

        if (activePet === 'pompompurin') {
          const coinTicks =
            Math.floor(nextLinesTotal / 5) - Math.floor(linesClearedTotal / 5);
          if (coinTicks > 0) {
            const bonusCoins = coinTicks * 2;
            if (!isDeveloper) updateGlobalInventory('coins', bonusCoins);
            petSkillToast =
              lang === 'zh'
                ? `✦ 焦糖聚寶 +${bonusCoins} 金幣！`
                : `✦ Caramel Mint +${bonusCoins} Coins!`;
          }
        }
        if (activePet === 'hangyodon' && nextMovesPlayed > 0 && nextMovesPlayed % 6 === 0) {
          handleAddMerit(2, false);
          petSkillToast =
            lang === 'zh' ? '✦ 幸運小百合 · 功德 +2！' : '✦ Sayuri Charm · +2 Merit!';
        }

        const finalNewScore = scoreAfterPlacement + earned;
        const infOutcome =
          gameMode === 'infinite'
            ? applyInfiniteTurnStep(
                resolution.grid,
                score,
                nextMovesPlayed,
                finalNewScore
              )
            : null;
        const finalPostGrid = infOutcome ? infOutcome.grid : resolution.grid;
        const finalPostScore = infOutcome ? finalNewScore + infOutcome.bonusScore : finalNewScore;

        let nextFeverCharge = feverCharge;
        let nextFeverTurnsLeft = feverTurnsLeft;
        let triggeredFeverNow = false;
        if (isFeverActive) {
          nextFeverTurnsLeft = Math.max(0, feverTurnsLeft - 1);
          nextFeverCharge = nextFeverTurnsLeft > 0 ? 100 : 0;
        } else {
          let gain =
            (totalClearedThisTurn === 1 ? 22 : totalClearedThisTurn === 2 ? 48 : 75) +
            Math.min(24, (newCombo - 1) * 8);
          if (activePet === 'pochacco') {
            gain = Math.round(gain * 1.25);
          }
          nextFeverCharge = Math.min(100, feverCharge + gain);
          if (nextFeverCharge >= 100) {
            nextFeverCharge = 100;
            nextFeverTurnsLeft = 5;
            triggeredFeverNow = true;
            if (activePet === 'pochacco') {
              petSkillToast =
                lang === 'zh' ? '✦ 活力充能！Fever 爆發！' : '✦ Dash Charge! Fever ON!';
            }
          }
        }
        setFeverCharge(nextFeverCharge);
        setFeverTurnsLeft(nextFeverTurnsLeft);

        const nextGraceTurns = activePet === 'cinnamoroll' ? 3 : 2;
        setComboCount(newCombo);
        setComboGrace(nextGraceTurns);
        setStreak(newStreak);
        setMaxCombo(nextMaxCombo);
        setMaxSingleClear(nextMaxSingle);
        setLinesClearedTotal(nextLinesTotal);
        playClearSound(totalLines, newCombo);

        {
          const todayKey = getTodayDateKey();
          setGachaStore((prev) => {
            const cur =
              prev.missions.dateKey === todayKey
                ? prev.missions
                : createEmptyDailyMissions(todayKey);
            return {
              ...prev,
              missions: {
                ...cur,
                linesClearedToday: cur.linesClearedToday + totalClearedThisTurn,
                comboOrDailyDone: cur.comboOrDailyDone || newCombo >= 2 || gameMode === 'daily',
              },
            };
          });
        }
        setPetReaction({
          id: Date.now(),
          type: perfectClear
            ? 'perfect'
            : triggeredFeverNow
            ? 'fever'
            : newCombo >= 2
            ? 'combo'
            : 'clear',
          skillToast: petSkillToast,
        });
        if (totalLines >= 2 || resolution.bombsTriggered > 0 || perfectClear) {
          triggerBoardBump();
        }

        setGrid(newGrid);
        setClearingLines({ rows: rowIndices, cols: colIndices });
        setAvailableShapes(nextShapes);

        const willHitThreeCrowns =
          gameMode === 'level' &&
          currentLevel &&
          calculateCrowns(finalPostScore, currentLevel) === 3;
        const willEndDaily = gameMode === 'daily' && finalRemainingMoves <= 0;
        const postClearShapes =
          nextShapes.length === 0 && !willHitThreeCrowns && !willEndDaily
            ? dealNextBatch(finalPostScore, finalPostGrid, nextMovesPlayed)
            : nextShapes;
        if (!willHitThreeCrowns && !willEndDaily) {
          activeSessionRef.current = {
            version: 1,
            savedAt: Date.now(),
            gameMode,
            dailyDateKey: gameMode === 'daily' ? dailyDateKey : null,
            dailyDealIndex: gameMode === 'daily' ? dailyDealIndexRef.current : 0,
            levelId: gameMode === 'level' ? currentLevel?.id ?? null : null,
            grid: finalPostGrid,
            score: finalPostScore,
            availableShapes: postClearShapes,
            heldShape,
            holdUsedThisTurn: false,
            feverCharge: nextFeverCharge,
            feverTurnsLeft: nextFeverTurnsLeft,
            comboCount: newCombo,
            comboGrace: nextGraceTurns,
            streak: newStreak,
            maxCombo: nextMaxCombo,
            maxSingleClear: nextMaxSingle,
            movesPlayed: nextMovesPlayed,
            blocksPlaced: nextBlocksPlaced,
            elapsedSeconds: runElapsedSecondsRef.current,
            movesLeft: finalRemainingMoves,
            linesClearedTotal: nextLinesTotal,
            infiniteInventory,
            history: nextHistory.slice(-3),
          };
        }

        if (clearAnimTimerRef.current !== null) {
          window.clearTimeout(clearAnimTimerRef.current);
        }
        clearAnimTimerRef.current = window.setTimeout(() => {
          clearAnimTimerRef.current = null;
          setGrid(finalPostGrid);
          if (nextShapes.length === 0 && !willHitThreeCrowns && !willEndDaily) {
            setAvailableShapes(postClearShapes);
          }

          if (perfectClear) {
            playPerfectClearSound();
            if (!isDeveloper) updateGlobalInventory('coins', 20);
            triggerCallout(t('perfectClearTitle', lang), `+${earned.toLocaleString()} · +20`, 'gold');
            triggerSpecialToast(t('perfectClearToast', lang));
          } else if (triggeredFeverNow) {
            playFeverSound();
            triggerCallout(
              t('feverActive', lang),
              `+${earned.toLocaleString()} · 5 ${t('feverTurnsUnit', lang)}`,
              'violet'
            );
          } else if (totalClearedThisTurn >= 2 || newCombo >= 2) {
            const label =
              totalClearedThisTurn >= 5
                ? t('calloutMega', lang)
                : totalClearedThisTurn === 4
                ? t('calloutQuadra', lang)
                : totalClearedThisTurn === 3
                ? t('calloutTriple', lang)
                : totalClearedThisTurn === 2
                ? t('calloutDouble', lang)
                : `COMBO ×${newCombo}!`;
            triggerCallout(
              label,
              `+${earned.toLocaleString()}${isFeverActive ? ' · ×1.5' : ''}`,
              isFeverActive ? 'violet' : totalClearedThisTurn >= 3 ? 'gold' : 'sky'
            );
          }

          if (infOutcome?.stageUpgraded && infOutcome.stageConfig.milestoneToast) {
            playLevelWinSound();
            triggerSpecialToast(infOutcome.stageConfig.milestoneToast[lang]);
          }

          if (resolution.stonesShattered > 0) {
            playBombSound();
            triggerSpecialToast(
              lang === 'zh'
                ? `💥 爆破擊碎岩柱 ×${resolution.stonesShattered}！+${resolution.stonesShattered * 1000}`
                : `💥 Stone Shattered ×${resolution.stonesShattered}! +${resolution.stonesShattered * 1000}`
            );
          } else if (resolution.bombsTriggered > 0) {
            playBombSound();
            triggerSpecialToast(lang === 'zh' ? '3×3 能量爆破！+1,500' : '3×3 Blast! +1,500');
          } else if (infOutcome?.gravityTriggered) {
            playClearSound(Math.max(1, infOutcome.gravityCascadeLines + 1), newCombo);
            triggerSpecialToast(
              infOutcome.gravityCascadeLines > 0
                ? lang === 'zh'
                  ? `重力波連鎖消除 ×${infOutcome.gravityCascadeLines}！`
                  : `Gravity Wave Cascade ×${infOutcome.gravityCascadeLines}!`
                : lang === 'zh'
                ? '🌀 重力波下墜！'
                : '🌀 Gravity Wave Shift!'
            );
          } else if (resolution.gravityCascades > 0) {
            playClearSound(resolution.gravityCascades + 1, newCombo);
            triggerSpecialToast(
              lang === 'zh'
                ? `重力連鎖消除 ×${resolution.gravityCascades}！`
                : `Gravity Cascade ×${resolution.gravityCascades}!`
            );
          } else if (resolution.bonusMoves > 0) {
            playBonusMoveSound();
            triggerSpecialToast(
              lang === 'zh'
                ? `+${resolution.bonusMoves} 額外步數！`
                : `+${resolution.bonusMoves} Bonus Moves!`
            );
          } else if (resolution.prismMultiplier > 1) {
            triggerSpecialToast(`◆ ×${resolution.prismMultiplier.toFixed(1)}`);
          } else if (!infOutcome?.stageUpgraded && infOutcome?.spawnedSpecial) {
            const sLabel =
              INFINITE_ELEMENT_LABELS[infOutcome.spawnedSpecial as keyof typeof INFINITE_ELEMENT_LABELS]?.[
                lang
              ] || infOutcome.spawnedSpecial;
            triggerSpecialToast(
              lang === 'zh' ? `盤面生變：${sLabel}出現！` : `Board Shift: ${sLabel} Spawned!`
            );
          } else if (gameMode === 'level' && currentLevel?.gimmick === 'gravity') {
            triggerSpecialToast(lang === 'zh' ? '重力下墜' : 'Gravity Shift');
          }

          if (gameMode === 'level' && resolution.bonusMoves > 0) {
            setMovesLeft(finalRemainingMoves);
          }

          setScore(finalPostScore);
          setClearingLines(null);

          if (gameMode === 'level' && currentLevel) {
            const crowns = calculateCrowns(finalPostScore, currentLevel);
            if (crowns === 3) {
              processLevelWin(3, finalPostScore, finalRemainingMoves);
            }
          }
        }, 250);
      } else {
        if (isFeverActive) {
          const nextTurns = Math.max(0, feverTurnsLeft - 1);
          setFeverTurnsLeft(nextTurns);
          if (nextTurns === 0) setFeverCharge(0);
        }
        if (comboGrace > 0) {
          setComboGrace(comboGrace - 1);
        } else {
          setComboCount(0);
          setStreak(0);
        }
        if (cosmeticLoadout.pet === 'hangyodon' && nextMovesPlayed > 0 && nextMovesPlayed % 6 === 0) {
          handleAddMerit(2, false);
          setPetReaction({
            id: Date.now(),
            type: 'skill',
            skillToast:
              lang === 'zh' ? '✦ 幸運小百合 · 功德 +2！' : '✦ Sayuri Charm · +2 Merit!',
          });
        }
        playPlaceSound();
        const infOutcome =
          gameMode === 'infinite'
            ? applyInfiniteTurnStep(
                newGrid,
                score,
                nextMovesPlayed,
                scoreAfterPlacement
              )
            : null;
        const finalNonClearGrid = infOutcome ? infOutcome.grid : newGrid;
        const finalNonClearScore = infOutcome
          ? scoreAfterPlacement + infOutcome.bonusScore
          : scoreAfterPlacement;

        if (infOutcome?.stageUpgraded && infOutcome.stageConfig.milestoneToast) {
          playLevelWinSound();
          triggerSpecialToast(infOutcome.stageConfig.milestoneToast[lang]);
        }
        if (infOutcome?.gravityTriggered) {
          playClearSound(Math.max(1, infOutcome.gravityCascadeLines + 1), 1);
          triggerSpecialToast(
            infOutcome.gravityCascadeLines > 0
              ? lang === 'zh'
                ? `重力波連鎖消除 ×${infOutcome.gravityCascadeLines}！`
                : `Gravity Wave Cascade ×${infOutcome.gravityCascadeLines}!`
              : lang === 'zh'
              ? '🌀 重力波下墜！'
              : '🌀 Gravity Wave Shift!'
          );
        } else if (!infOutcome?.stageUpgraded && infOutcome?.spawnedSpecial) {
          const sLabel =
            INFINITE_ELEMENT_LABELS[infOutcome.spawnedSpecial as keyof typeof INFINITE_ELEMENT_LABELS]?.[
              lang
            ] || infOutcome.spawnedSpecial;
          triggerSpecialToast(
            lang === 'zh' ? `盤面生變：${sLabel}出現！` : `Board Shift: ${sLabel} Spawned!`
          );
        }

        const willHitThreeCrowns =
          gameMode === 'level' &&
          currentLevel &&
          calculateCrowns(finalNonClearScore, currentLevel) === 3;
        const willEndDaily = gameMode === 'daily' && nextMovesAfterPlace <= 0;
        const finalNextShapes =
          nextShapes.length === 0 && !willHitThreeCrowns && !willEndDaily
            ? dealNextBatch(finalNonClearScore, finalNonClearGrid, nextMovesPlayed)
            : nextShapes;
        setScore(finalNonClearScore);
        setGrid(finalNonClearGrid);
        setAvailableShapes(finalNextShapes);

        if (willHitThreeCrowns) {
          processLevelWin(3, finalNonClearScore, nextMovesAfterPlace);
        }
      }
    },
    [
      grid,
      availableShapes,
      heldShape,
      holdUsedThisTurn,
      feverCharge,
      feverTurnsLeft,
      clearingLines,
      score,
      comboCount,
      comboGrace,
      streak,
      maxCombo,
      maxSingleClear,
      movesPlayed,
      blocksPlaced,
      infiniteInventory,
      history,
      isGameOver,
      isDeveloper,
      gameMode,
      dailyDateKey,
      currentLevel,
      levelResult,
      dailyResult,
      movesLeft,
      linesClearedTotal,
      showRevivePrompt,
      showBriefingModal,
      lang,
      processLevelWin,
      updateGlobalInventory,
      handleAddMerit,
      cosmeticLoadout.pet,
      cosmeticLoadout.blocks,
      triggerSpecialToast,
      triggerCallout,
      triggerBoardBump,
      vibrateIfEnabled,
    ]
  );

  // --- Tactical Hold Vault Swap (Stash awkward block or swap back into tray once per turn) ---
  const handleHoldSwap = useCallback(() => {
    if (isDragging || Date.now() - lastDragEndTimeRef.current < 220) {
      return;
    }
    if (
      holdUsedThisTurn ||
      isGameOver ||
      showResetConfirm ||
      clearingLines ||
      levelResult ||
      dailyResult ||
      showRevivePrompt ||
      showBriefingModal
    ) {
      return;
    }
    if (selectedShapeIdx === null && !heldShape) return;

    const currentState: GameState = {
      grid,
      score,
      availableShapes,
      isGameOver,
      comboCount,
      comboGrace,
      streak,
      maxCombo,
      maxSingleClear,
      movesPlayed,
      blocksPlaced,
      movesLeft,
      linesClearedTotal,
      heldShape,
      holdUsedThisTurn,
      feverCharge,
      feverTurnsLeft,
      dailyDealIndex: dailyDealIndexRef.current,
    };
    setHistory([...history.slice(-2), currentState]);

    if (selectedShapeIdx !== null && availableShapes[selectedShapeIdx]) {
      const picked = availableShapes[selectedShapeIdx];
      if (heldShape) {
        const updated = availableShapes.map((s, i) => (i === selectedShapeIdx ? heldShape : s));
        setAvailableShapes(updated);
        setHeldShape(picked);
      } else {
        const remaining = availableShapes.filter((_, i) => i !== selectedShapeIdx);
        setHeldShape(picked);
        if (remaining.length === 0) {
          const isAllStarsBlocks = cosmeticLoadout.blocks === 'sanrio_allstars';
          if (gameMode === 'daily') {
            const deal = generateDailyDeal(dailyDateKey, dailyDealIndexRef.current, grid, isAllStarsBlocks);
            dailyDealIndexRef.current += 1;
            setAvailableShapes(deal);
          } else {
            const chapterIdx = gameMode === 'level' ? currentLevel?.chapterIndex : undefined;
            const infStage = gameMode === 'infinite' ? getInfiniteStageConfig(score).stage : undefined;
            setAvailableShapes(generateSmartShapes(score, grid, chapterIdx, infStage, isAllStarsBlocks));
          }
        } else {
          setAvailableShapes(remaining);
          setSelectedShapeIdx(null);
        }
      }
    } else if (heldShape) {
      if (availableShapes.length < 3) {
        const nextArr = [...availableShapes, heldShape];
        setAvailableShapes(nextArr);
        setHeldShape(null);
        setSelectedShapeIdx(nextArr.length - 1);
      } else {
        const first = availableShapes[0];
        const nextArr = [heldShape, ...availableShapes.slice(1)];
        setAvailableShapes(nextArr);
        setHeldShape(first);
        setSelectedShapeIdx(0);
      }
    }

    setHoldUsedThisTurn(true);
    setHint(null);
    playHoldSound();
    vibrateIfEnabled(10);
  }, [
    holdUsedThisTurn,
    isGameOver,
    showResetConfirm,
    clearingLines,
    levelResult,
    dailyResult,
    showRevivePrompt,
    showBriefingModal,
    selectedShapeIdx,
    heldShape,
    grid,
    score,
    availableShapes,
    comboCount,
    comboGrace,
    streak,
    maxCombo,
    maxSingleClear,
    movesPlayed,
    blocksPlaced,
    movesLeft,
    linesClearedTotal,
    feverCharge,
    feverTurnsLeft,
    history,
    gameMode,
    dailyDateKey,
    currentLevel,
    cosmeticLoadout.blocks,
    isDragging,
    vibrateIfEnabled,
  ]);

  // --- Tap / Click Direct Placement (Instant Smart Snap · Zero Confirm Bar!) ---
  const handleSelectShape = useCallback(
    (index: number) => {
      if (Date.now() - lastDragEndTimeRef.current < 160) return;
      if (
        isGameOver ||
        showResetConfirm ||
        clearingLines ||
        levelResult ||
        dailyResult ||
        showRevivePrompt ||
        showBriefingModal
      )
        return;
      setHint(null);
      setSelectedShapeIdx((prev) => (prev === index ? null : index));
    },
    [
      isGameOver,
      showResetConfirm,
      clearingLines,
      levelResult,
      dailyResult,
      showRevivePrompt,
      showBriefingModal,
    ]
  );

  const handleMouseEnterCell = useCallback(
    (r: number, c: number) => {
      if (isDragging) return;
      if (selectedShapeIdx === null) {
        if (lastHoverPosRef.current !== null) {
          lastHoverPosRef.current = null;
          setHoverPos(null);
        }
        return;
      }
      const shape = availableShapes[selectedShapeIdx];
      if (!shape) return;
      // Use the EXACT same centered + snapped resolver as handleClickCell so preview === drop!
      const centeredR = r - Math.floor(shape.matrix.length / 2);
      const centeredC = c - Math.floor(shape.matrix[0].length / 2);
      const snapped = findMagneticPlacement(
        grid,
        shape.matrix,
        centeredR,
        centeredC,
        placementSettings.magneticSnap,
        false
      );
      const nextPos = { r: snapped.r, c: snapped.c };
      if (lastHoverPosRef.current?.r === nextPos.r && lastHoverPosRef.current?.c === nextPos.c) return;
      lastHoverPosRef.current = nextPos;
      setHoverPos(nextPos);
    },
    [isDragging, selectedShapeIdx, availableShapes, grid, placementSettings.magneticSnap]
  );

  const handleClickCell = useCallback(
    (r: number, c: number) => {
      if (isDragging) return;
      if (
        selectedShapeIdx === null ||
        isGameOver ||
        showResetConfirm ||
        clearingLines ||
        levelResult ||
        dailyResult ||
        showRevivePrompt ||
        showBriefingModal
      ) {
        return;
      }
      const shape = availableShapes[selectedShapeIdx];
      if (!shape) return;

      // Resolve exact same centered + snapped anchor as hover preview and commit immediately
      const centeredR = r - Math.floor(shape.matrix.length / 2);
      const centeredC = c - Math.floor(shape.matrix[0].length / 2);
      const snapped = findMagneticPlacement(
        grid,
        shape.matrix,
        centeredR,
        centeredC,
        placementSettings.magneticSnap,
        false
      );

      if (snapped.valid) {
        commitPlaceShape(selectedShapeIdx, snapped.r, snapped.c);
        return;
      }

      if (canPlaceShape(grid, shape.matrix, { r, c })) {
        commitPlaceShape(selectedShapeIdx, r, c);
      }
    },
    [
      isDragging,
      selectedShapeIdx,
      isGameOver,
      showResetConfirm,
      clearingLines,
      levelResult,
      dailyResult,
      showRevivePrompt,
      showBriefingModal,
      availableShapes,
      grid,
      placementSettings.magneticSnap,
      commitPlaceShape,
    ]
  );

  // Permanently stable refs for GridCell props so React.memo(GridCell) skips 95-98 unchanged cells on EVERY hover & placement!
  const handleClickCellRef = useRef(handleClickCell);
  handleClickCellRef.current = handleClickCell;
  const handleMouseEnterCellRef = useRef(handleMouseEnterCell);
  handleMouseEnterCellRef.current = handleMouseEnterCell;

  const stableCellClick = useCallback((r: number, c: number) => {
    handleClickCellRef.current(r, c);
  }, []);

  const stableCellMouseEnter = useCallback((r: number, c: number) => {
    handleMouseEnterCellRef.current(r, c);
  }, []);

  // Direct synchronous GPU transform updates for zero-latency 60-120fps mobile pointer tracking
  const scheduleFloatingStyle = useCallback(
    (x: number, y: number, scale: number, opacity: string) => {
      const rx = Math.round(x * 2) / 2;
      const ry = Math.round(y * 2) / 2;
      const rs = Math.round(scale * 100) / 100;
      const prev = lastDragStyleRef.current;
      if (prev && prev.x === rx && prev.y === ry && prev.scale === rs && prev.opacity === opacity) {
        return;
      }
      const next = { x: rx, y: ry, scale: rs, opacity };
      lastDragStyleRef.current = next;
      pendingDragStyleRef.current = next;
      if (floatingShapeRef.current) {
        floatingShapeRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${rs})`;
        floatingShapeRef.current.style.opacity = opacity;
      }
    },
    []
  );

  // --- Native High-Precision Drag & Drop (True 1:1 Pointer Tracking + Magnetic Board Shadow + Zero-Misdrop Guard) ---
  const handleDragStart = useCallback(
    (index: number, e: React.PointerEvent, trayCellSize: number) => {
      if (
        isGameOver ||
        showResetConfirm ||
        clearingLines ||
        levelResult ||
        dailyResult ||
        showRevivePrompt ||
        showBriefingModal
      )
        return;

      const gridRect = gridRef.current ? gridRef.current.getBoundingClientRect() : null;
      const trayRect = trayRef.current ? trayRef.current.getBoundingClientRect() : null;
      const gridCellSizeX = gridRect ? gridRect.width / BOARD_SIZE : 35;
      const gridCellSizeY = gridRect ? gridRect.height / BOARD_SIZE : gridCellSizeX;
      const gridCellSize = gridCellSizeX;

      const isTouch = e.pointerType === 'touch';
      const shape = availableShapes[index];
      if (!shape) return;
      const shapeCols = shape.matrix[0].length;
      const shapeRows = shape.matrix.length;
      const shapePixelWidth = shapeCols * trayCellSize;
      const shapePixelHeight = shapeRows * trayCellSize;

      const touchOffset = isTouch ? placementSettings.touchOffsetPx : 0;

      let grabOffsetX: number;
      let grabOffsetY: number;

      if (isTouch) {
        grabOffsetX = shapePixelWidth / 2;
        grabOffsetY = shapePixelHeight * 0.68;
      } else {
        // Center grabbed piece cleanly under desktop mouse pointer (prevents 3x tray-padding drift!)
        grabOffsetX = shapePixelWidth / 2;
        grabOffsetY = shapePixelHeight / 2;
      }

      dragInfoRef.current = {
        shapeIdx: index,
        gridCellSize,
        gridCellSizeX,
        gridCellSizeY,
        trayCellSize,
        touchOffset,
        pointerId: e.pointerId,
        grabOffsetX,
        grabOffsetY,
        isTouch,
        startX: e.clientX,
        startY: e.clientY,
        hasDragged: false,
        gridRect,
        trayRect,
      };
      lockedCellRef.current = null;
      pointerSamplesRef.current = [];
      lastHoverPosRef.current = null;
      lastCancelHoverRef.current = false;
      pendingDragStyleRef.current = null;

      document.documentElement.classList.add('is-dragging');
      setIsDragging(true);
      setIsCancelHover(false);
      setHint(null);

      if (floatingShapeRef.current) {
        floatingShapeRef.current.style.opacity = '0';
      }
    },
    [
      isGameOver,
      showResetConfirm,
      clearingLines,
      levelResult,
      dailyResult,
      showRevivePrompt,
      showBriefingModal,
      availableShapes,
      placementSettings.touchOffsetPx,
    ]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      const dragInfo = dragInfoRef.current;
      if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;
      e.preventDefault();

      if (!dragInfo.hasDragged) {
        const dist = Math.hypot(e.clientX - dragInfo.startX, e.clientY - dragInfo.startY);
        const dragThreshold = dragInfo.isTouch ? 4 : 3;
        if (dist < dragThreshold) return;
        dragInfo.hasDragged = true;
        setSelectedShapeIdx(dragInfo.shapeIdx);
      }

      const scaleRatio = dragInfo.gridCellSize / dragInfo.trayCellSize;
      const visualX = e.clientX - dragInfo.grabOffsetX * scaleRatio;
      const visualY = e.clientY - dragInfo.grabOffsetY * scaleRatio - dragInfo.touchOffset;
      const shape = availableShapes[dragInfo.shapeIdx];
      const shapeRows = shape ? shape.matrix.length : 1;

      // Mobile uses lifted piece bottom edge vs board bottom so Row 9 never false-cancels when thumb rests over tray!
      const tr = dragInfo.trayRect;
      const inCancelZone =
        tr !== null &&
        (dragInfo.isTouch
          ? isTouchDragInCancelZone(
              e.clientY,
              visualY,
              shapeRows,
              dragInfo.gridRect,
              tr,
              dragInfo.gridCellSizeY
            )
          : e.clientX >= tr.left - 12 &&
            e.clientX <= tr.right + 12 &&
            e.clientY >= tr.top - 12 &&
            e.clientY <= tr.bottom + 24);
      if (inCancelZone !== lastCancelHoverRef.current) {
        lastCancelHoverRef.current = inCancelZone;
        setIsCancelHover(inCancelZone);
      }

      const now = Date.now();
      const rect = dragInfo.gridRect;

      if (rect && !inCancelZone) {
        const rawC = (visualX - rect.left) / dragInfo.gridCellSizeX;
        const rawR = (visualY - rect.top) / dragInfo.gridCellSizeY;

        if (shape) {
          let targetR = Math.round(rawR);
          let targetC = Math.round(rawC);
          let valid = false;

          const hysteresis = dragInfo.isTouch ? 0.56 : 0.4;
          if (
            lockedCellRef.current &&
            Math.abs(rawR - lockedCellRef.current.r) <= hysteresis &&
            Math.abs(rawC - lockedCellRef.current.c) <= hysteresis &&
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
              placementSettings.magneticSnap,
              dragInfo.isTouch
            );
            targetR = magnetic.r;
            targetC = magnetic.c;
            valid = magnetic.valid;
          }

          const inRange =
            targetR >= -2 && targetR < BOARD_SIZE + 2 && targetC >= -2 && targetC < BOARD_SIZE + 2;

          if (inRange) {
            const samples = pointerSamplesRef.current;
            samples.push({ r: targetR, c: targetC, valid, time: now });
            while (samples.length > 0 && now - samples[0].time > 180) {
              samples.shift();
            }

            if (valid) {
              const changedCell =
                !lockedCellRef.current ||
                lockedCellRef.current.r !== targetR ||
                lockedCellRef.current.c !== targetC;
              if (changedCell) {
                lockedCellRef.current = { r: targetR, c: targetC, enteredAt: now };
                if (now - lastSnapTickTimeRef.current >= 28) {
                  lastSnapTickTimeRef.current = now;
                  playSnapTickSound();
                  if (dragInfo.isTouch) vibrateIfEnabled(6);
                }
              }
              scheduleFloatingStyle(visualX, visualY, 1.02, '1');
            } else {
              lockedCellRef.current = null;
              scheduleFloatingStyle(visualX, visualY, 0.98, '0.96');
            }

            if (lastHoverPosRef.current?.r !== targetR || lastHoverPosRef.current?.c !== targetC) {
              const nextHover = { r: targetR, c: targetC };
              lastHoverPosRef.current = nextHover;
              startTransition(() => setHoverPos(nextHover));
            }
            return;
          }
        }
      }

      lockedCellRef.current = null;
      scheduleFloatingStyle(visualX, visualY, inCancelZone ? 0.76 : 0.98, inCancelZone ? '0.45' : '1');
      if (lastHoverPosRef.current !== null) {
        lastHoverPosRef.current = null;
        startTransition(() => setHoverPos(null));
      }
    },
    [availableShapes, grid, placementSettings.magneticSnap, vibrateIfEnabled, scheduleFloatingStyle]
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent) => {
      const dragInfo = dragInfoRef.current;
      if (!dragInfo || e.pointerId !== dragInfo.pointerId) return;

      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }

      const didDrag = dragInfo.hasDragged;
      const shape = availableShapes[dragInfo.shapeIdx];
      let cancelled = false;
      if (trayRef.current) {
        const tr = trayRef.current.getBoundingClientRect();
        if (dragInfo.isTouch) {
          const scaleRatio = dragInfo.gridCellSize / dragInfo.trayCellSize;
          const visualY = e.clientY - dragInfo.grabOffsetY * scaleRatio - dragInfo.touchOffset;
          const activeGridRect =
            dragInfo.gridRect || (gridRef.current ? gridRef.current.getBoundingClientRect() : null);
          cancelled = isTouchDragInCancelZone(
            e.clientY,
            visualY,
            shape ? shape.matrix.length : 1,
            activeGridRect,
            tr,
            dragInfo.gridCellSizeY
          );
        } else if (
          e.clientX >= tr.left - 12 &&
          e.clientX <= tr.right + 12 &&
          e.clientY >= tr.top - 12 &&
          e.clientY <= tr.bottom + 24
        ) {
          cancelled = true;
        }
      }

      if (
        didDrag &&
        !cancelled &&
        !clearingLines &&
        !levelResult &&
        !dailyResult &&
        !showRevivePrompt &&
        !showBriefingModal &&
        gridRef.current &&
        shape
      ) {
        const now = Date.now();
        const samples = pointerSamplesRef.current.filter((s) => now - s.time <= 170);
        const currentLock = lockedCellRef.current;

        let resolvedDrop: Position | null = null;

        // 55ms finger-lift roll-off protection prevents unintended 1-cell jump during thumb lift
        if (dragInfo.isTouch && currentLock && now - currentLock.enteredAt < 55) {
          const preLiftSteady = [...samples]
            .reverse()
            .find(
              (s) =>
                s.valid &&
                now - s.time >= 55 &&
                now - s.time <= 165 &&
                (s.r !== currentLock.r || s.c !== currentLock.c) &&
                Math.abs(s.r - currentLock.r) <= 1 &&
                Math.abs(s.c - currentLock.c) <= 1 &&
                canPlaceShape(grid, shape.matrix, { r: s.r, c: s.c })
            );
          if (preLiftSteady) {
            resolvedDrop = { r: preLiftSteady.r, c: preLiftSteady.c };
          }
        }

        if (
          !resolvedDrop &&
          currentLock &&
          canPlaceShape(grid, shape.matrix, { r: currentLock.r, c: currentLock.c })
        ) {
          resolvedDrop = { r: currentLock.r, c: currentLock.c };
        }

        if (!resolvedDrop) {
          const scaleRatio = dragInfo.gridCellSize / dragInfo.trayCellSize;
          const visualX = e.clientX - dragInfo.grabOffsetX * scaleRatio;
          const visualY = e.clientY - dragInfo.grabOffsetY * scaleRatio - dragInfo.touchOffset;
          const rect = dragInfo.gridRect || gridRef.current.getBoundingClientRect();
          const dropC = Math.round((visualX - rect.left) / (rect.width / BOARD_SIZE));
          const dropR = Math.round((visualY - rect.top) / (rect.height / BOARD_SIZE));

          if (canPlaceShape(grid, shape.matrix, { r: dropR, c: dropC })) {
            resolvedDrop = { r: dropR, c: dropC };
          } else if (dragInfo.isTouch) {
            const recentValid = [...samples]
              .reverse()
              .find(
                (s) =>
                  s.valid &&
                  now - s.time <= 165 &&
                  Math.abs(s.r - dropR) <= 1 &&
                  Math.abs(s.c - dropC) <= 1 &&
                  canPlaceShape(grid, shape.matrix, { r: s.r, c: s.c })
              );
            if (recentValid) {
              resolvedDrop = { r: recentValid.r, c: recentValid.c };
            }
          }
        }

        if (resolvedDrop) {
          commitPlaceShape(dragInfo.shapeIdx, resolvedDrop.r, resolvedDrop.c);
        } else {
          playCancelDropSound();
        }

        lastDragEndTimeRef.current = Date.now();
        setSelectedShapeIdx(null);
      } else if (didDrag) {
        if (cancelled) playCancelDropSound();
        lastDragEndTimeRef.current = Date.now();
        setSelectedShapeIdx(null);
      }

      lastDragStyleRef.current = null;
      pendingDragStyleRef.current = null;
      if (floatingShapeRef.current) {
        floatingShapeRef.current.style.opacity = '0';
      }
      dragInfoRef.current = null;
      lockedCellRef.current = null;
      pointerSamplesRef.current = [];
      lastHoverPosRef.current = null;
      lastCancelHoverRef.current = false;
      document.documentElement.classList.remove('is-dragging');
      setIsDragging(false);
      setIsCancelHover(false);
      setHoverPos(null);
    },
    [
      availableShapes,
      grid,
      clearingLines,
      levelResult,
      dailyResult,
      showRevivePrompt,
      showBriefingModal,
      commitPlaceShape,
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
  const triggerUndoAction = useCallback(() => {
    if (
      history.length === 0 ||
      clearingLines ||
      showResetConfirm ||
      levelResult ||
      dailyResult ||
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
    setComboGrace(previousState.comboGrace ?? 0);
    setStreak(previousState.streak);
    if (typeof previousState.maxCombo === 'number') setMaxCombo(previousState.maxCombo);
    if (typeof previousState.maxSingleClear === 'number') {
      setMaxSingleClear(previousState.maxSingleClear);
    }
    if (typeof previousState.movesPlayed === 'number') setMovesPlayed(previousState.movesPlayed);
    if (typeof previousState.blocksPlaced === 'number') setBlocksPlaced(previousState.blocksPlaced);
    if ('heldShape' in previousState) setHeldShape(previousState.heldShape ?? null);
    if (typeof previousState.holdUsedThisTurn === 'boolean') {
      setHoldUsedThisTurn(previousState.holdUsedThisTurn);
    }
    if (typeof previousState.feverCharge === 'number') setFeverCharge(previousState.feverCharge);
    if (typeof previousState.feverTurnsLeft === 'number') {
      setFeverTurnsLeft(previousState.feverTurnsLeft);
    }
    if (typeof previousState.dailyDealIndex === 'number') {
      dailyDealIndexRef.current = previousState.dailyDealIndex;
    }
    setMovesLeft(previousState.movesLeft);
    setLinesClearedTotal(previousState.linesClearedTotal);
    setHistory(history.slice(0, -1));
    setSelectedShapeIdx(null);
    setHint(null);
    useInventoryItem('undos');
  }, [
    history,
    clearingLines,
    showResetConfirm,
    levelResult,
    dailyResult,
    showRevivePrompt,
    hasCurrentItem,
    useInventoryItem,
  ]);

  const handleUndo = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerUndoAction();
  };

  const handleRefresh = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      isGameOver ||
      showResetConfirm ||
      clearingLines ||
      levelResult ||
      dailyResult ||
      showRevivePrompt
    )
      return;
    if (!hasCurrentItem('refreshes')) return;
    playShuffleSound();
    generateNewShapes();
    useInventoryItem('refreshes');
    setSelectedShapeIdx(null);
    setHint(null);
  };

  const triggerRotateAction = useCallback(() => {
    if (
      isGameOver ||
      showResetConfirm ||
      clearingLines ||
      levelResult ||
      dailyResult ||
      showRevivePrompt
    )
      return;
    if (selectedShapeIdx === null) return;
    if (!hasCurrentItem('rotators')) return;

    playShuffleSound();
    const newShapes = availableShapes.map((s, idx) =>
      idx === selectedShapeIdx ? { ...s, matrix: rotateShapeMatrix(s.matrix) } : s
    );
    setAvailableShapes(newShapes);
    useInventoryItem('rotators');
    setHint(null);
  }, [
    isGameOver,
    showResetConfirm,
    clearingLines,
    levelResult,
    dailyResult,
    showRevivePrompt,
    selectedShapeIdx,
    availableShapes,
    hasCurrentItem,
    useInventoryItem,
  ]);

  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerRotateAction();
  };

  const hasKittyFreeHint = cosmeticLoadout.pet === 'hellokitty' && !kittyFreeHintUsed;

  const handleHint = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      isGameOver ||
      availableShapes.length === 0 ||
      showResetConfirm ||
      !!clearingLines ||
      levelResult ||
      dailyResult ||
      showRevivePrompt
    )
      return;
    if (!hasKittyFreeHint && !hasCurrentItem('hints')) return;
    const bestMove = findBestMove(grid, availableShapes);
    if (bestMove) {
      setHint(bestMove);
      if (hasKittyFreeHint) {
        setKittyFreeHintUsed(true);
        setPetReaction({
          id: Date.now(),
          type: 'skill',
          skillToast:
            lang === 'zh'
              ? '✦ 蝴蝶結祝福 · 本次提示免費！'
              : '✦ Ribbon Hint · Free Hint!',
        });
      } else {
        useInventoryItem('hints');
      }
    }
  };

  // Desktop Quick Keyboard Hotkeys (1/2/3 select block, H/C Hold swap, R Rotate, Z Undo)
  useEffect(() => {
    if (
      view !== 'game' ||
      isGameOver ||
      levelResult ||
      dailyResult ||
      showResetConfirm ||
      showBriefingModal ||
      showSettingsModal ||
      showBugReportModal ||
      showWardrobe ||
      showCompanionStudio ||
      showCoinShop ||
      showMailbox ||
      showMailAlertPopup ||
      showAccountModal
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        if (idx < availableShapes.length) {
          handleSelectShape(idx);
        }
      } else if (e.key === 'h' || e.key === 'H' || e.key === 'c' || e.key === 'C') {
        handleHoldSwap();
      } else if (e.key === 'r' || e.key === 'R') {
        triggerRotateAction();
      } else if (e.key === 'z' || e.key === 'Z') {
        triggerUndoAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    isGameOver,
    levelResult,
    dailyResult,
    showResetConfirm,
    showBriefingModal,
    showSettingsModal,
    showBugReportModal,
    showWardrobe,
    showCompanionStudio,
    showCoinShop,
    showMailbox,
    showMailAlertPopup,
    showAccountModal,
    availableShapes.length,
    handleSelectShape,
    handleHoldSwap,
    triggerRotateAction,
    triggerUndoAction,
  ]);

  // --- Render Views ---

  const renderThemeSwitcherPill = (compact = false, inGame = false) => (
    <button
      onClick={(e) => {
        e.stopPropagation();
        openWardrobe('themes');
      }}
      className={`${
        compact ? 'h-9 w-9 sm:h-11 sm:w-11 px-0 justify-center' : 'h-11 px-3.5 gap-2'
      } rounded-xl flex items-center text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
        inGame ? themeCls.gameIconBtn : themeCls.iconBtn
      }`}
      title={t('switchThemeBtn', lang)}
      aria-label={t('switchThemeBtn', lang)}
    >
      <Palette size={19} className="text-sky-500 dark:text-sky-400 shrink-0" />
      {!compact && (
        <>
          <span className="hidden xl:inline">{activeStyleThemeConfig.name[lang]}</span>
          <span className="hidden md:inline xl:hidden">{t('switchThemeBtn', lang)}</span>
          <span className="hidden sm:flex items-center gap-0.5">
            {activeStyleThemeConfig.previewColors.slice(0, 3).map((sw, idx) => (
              <span
                key={idx}
                className="w-2.5 h-2.5 rounded-[3px] border border-black/15"
                style={{ backgroundColor: sw }}
              />
            ))}
          </span>
        </>
      )}
    </button>
  );

  const renderHome = () => {
    const today = new Date().toDateString();
    const isCheckedIn = lastCheckIn === today;
    const todayDailyDate = getTodayDateKey();
    const todayDailyRec = dailyStore.records[todayDailyDate];
    const todayDailyMedal = todayDailyRec?.medal ?? 0;
    const bestScoreDisplay = isDeveloper
      ? 0
      : Math.max(
          cloudBestScore,
          localLeaderboard.length > 0 ? localLeaderboard[0].score : 0
        );
    const totalToolsCount =
      inventory.hints + inventory.undos + inventory.refreshes + inventory.rotators;
    const readyOnlineCount = ONLINE_REWARD_MILESTONES.filter(
      (m) => (isDeveloper || activeMinutes >= m.minutes) && !onlineClaimedMilestones.includes(m.minutes)
    ).length;

    const renderOnlineMilestoneGrid = () => (
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {ONLINE_REWARD_MILESTONES.map((m) => {
          const isClaimed = onlineClaimedMilestones.includes(m.minutes);
          const isReady = (isDeveloper || activeMinutes >= m.minutes) && !isClaimed;
          const PrimaryIcon = getItemIcon(m.rewards[0].item);
          const primaryColor = getItemColorClass(m.rewards[0].item);
          const isLegendary = m.rarity === 'legendary';

          return (
            <button
              key={m.minutes}
              onClick={() => handleClaimOnlineMilestone(m)}
              disabled={!isReady}
              className={`relative flex flex-col items-center justify-between gap-1.5 p-2.5 rounded-xl border text-center transition-all min-h-[92px] ${
                isClaimed
                  ? 'bg-slate-100/60 dark:bg-white/[0.03] border-slate-200/60 dark:border-white/[0.05] opacity-55 cursor-default'
                  : isReady
                  ? 'bg-gradient-to-b from-amber-400/20 to-amber-500/10 border-amber-400 ring-1 ring-amber-400/50 hover:brightness-110 active:scale-95 cursor-pointer shadow-[0_6px_16px_rgba(245,158,11,0.22)]'
                  : isLegendary
                  ? 'bg-amber-500/[0.05] border-amber-400/40 opacity-85 cursor-not-allowed'
                  : `${themeCls.subSurface} opacity-75 cursor-not-allowed`
              }`}
            >
              <span className="text-xs font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                {m.minutes}
                {t('minUnit', lang)}
              </span>

              <div className="flex items-center justify-center gap-1">
                {m.rewards.length > 1 ? (
                  m.rewards.map((rw, idx) => {
                    const Icon = getItemIcon(rw.item);
                    return (
                      <Icon key={idx} size={16} className={getItemColorClass(rw.item)} />
                    );
                  })
                ) : (
                  <PrimaryIcon size={20} className={primaryColor} />
                )}
              </div>

              <div className="text-xs font-bold leading-tight text-slate-800 dark:text-slate-100 line-clamp-1">
                {m.rewards.length > 1
                  ? `${t(getItemLabelKey(m.rewards[0].item), lang)}+${t(
                      getItemLabelKey(m.rewards[1].item),
                      lang
                    )}`
                  : `${t(getItemLabelKey(m.rewards[0].item), lang)} ×${m.rewards[0].amount}`}
              </div>

              <span
                className={`text-xs font-extrabold flex items-center gap-0.5 ${
                  isClaimed
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isReady
                    ? 'text-amber-600 dark:text-amber-300'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {isClaimed ? (
                  <>
                    <Check size={12} /> {t('claimedLabel', lang)}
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
    );

    return (
      <div className="min-h-[100dvh] w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-2.5 sm:pt-4 pb-24 md:pb-6 flex flex-col">
        {/* Airy 2-Row Responsive Top Bar on Mobile / Single Bar on Desktop */}
        <header
          className={`flex flex-col md:flex-row md:items-center md:justify-between gap-2 sm:gap-3 px-3 sm:px-5 py-2.5 rounded-2xl mb-3 sm:mb-5 ${themeCls.card}`}
        >
          {/* Row 1 on Mobile: Compact Logo Left + Account Pill Right */}
          <div className="flex items-center justify-between gap-2 w-full md:w-auto min-w-0">
            <Block10Logo
              paletteIndex={logoPaletteIndex}
              onCyclePalette={handleCycleLogoPalette}
              variant="compact"
              styleTheme={effectiveStyleTheme}
              hintText={t('logoRandomHint', lang)}
            />
            <button
              onClick={() => setShowAccountModal(true)}
              className="md:hidden h-10 px-2.5 rounded-xl bg-slate-900/5 dark:bg-white/[0.08] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-2 active:scale-95 transition-all max-w-[185px]"
            >
              {playerProfile ? (
                <>
                  <PlayerAvatar
                    uid={playerProfile.uid}
                    nickname={playerProfile.nickname}
                    avatarColor={playerProfile.avatarColor}
                    srcOverride={myAvatarUrl}
                    sizeClass="w-6 h-6"
                    textClass="text-[11px]"
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0 flex flex-col items-start leading-tight">
                    <span className="truncate max-w-[105px] text-xs font-extrabold">{playerProfile.nickname}</span>
                    {effectiveLoadout.title && (
                      <PlayerTitleBadge titleId={effectiveLoadout.title} lang={lang} size="xs" className="mt-0.5" />
                    )}
                  </div>
                </>
              ) : (
                <>
                  <UserCircle2 size={18} className="text-sky-500 shrink-0" />
                  <div className="min-w-0 flex flex-col items-start leading-tight">
                    <span className="truncate text-xs font-extrabold">{t('guestPlayer', lang)}</span>
                    {effectiveLoadout.title && (
                      <PlayerTitleBadge titleId={effectiveLoadout.title} lang={lang} size="xs" className="mt-0.5" />
                    )}
                  </div>
                </>
              )}
            </button>
          </div>

          {/* Row 2 on Mobile / Right Utility Cluster on Desktop: Coins, Star Tickets, Mailbox, Theme, Bug, Settings, Account */}
          <div className="flex items-center justify-between md:justify-end gap-1.5 sm:gap-2 w-full md:w-auto pt-2 md:pt-0 border-t border-slate-200/60 dark:border-white/10 md:border-t-0 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => openCoinShop('items')}
                className="gold-pill h-9 sm:h-11 px-2.5 sm:px-3.5 rounded-xl flex items-center gap-1.5 font-mono text-xs sm:text-sm font-extrabold tabular-nums hover:brightness-105 active:scale-95 transition-all"
                title={lang === 'zh' ? '金幣商店' : 'Coin Shop'}
              >
                <GoldCoinIcon size={17} />
                <span>{formatItemDisplay(inventory.coins)}</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenSanrioGacha(undefined, 'machine')}
                className="inline-flex relative h-9 sm:h-11 px-2.5 sm:px-3 rounded-xl border border-pink-400/45 bg-gradient-to-r from-pink-500/15 via-rose-500/10 to-amber-500/15 items-center gap-1.5 font-mono text-xs sm:text-sm font-extrabold tabular-nums text-pink-700 dark:text-pink-200 hover:brightness-105 active:scale-95 transition-all"
                title={lang === 'zh' ? '三麗鷗星願轉蛋機' : 'Sanrio Gacha Machine'}
              >
                <Ticket size={15} className="text-pink-500" />
                <span>{isDeveloper ? '∞' : gachaStore.tickets}</span>
                {countClaimableMissions(gachaStore.missions) > 0 && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowMailbox(true)}
                className={`relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border transition-all active:scale-95 ${
                  unclaimedMails.length > 0
                    ? 'border-rose-400/60 bg-rose-500/15 text-rose-600 dark:text-rose-300 shadow-sm'
                    : `${themeCls.subSurface} text-slate-600 dark:text-slate-300 hover:brightness-95`
                }`}
                title={lang === 'zh' ? '官方獎勵信箱' : 'Official Mailbox'}
              >
                {unclaimedMails.length > 0 ? <Mail size={17} /> : <MailOpen size={17} />}
                {unclaimedMails.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black flex items-center justify-center shadow-[0_0_8px_rgba(244,63,94,0.85)]">
                    {unclaimedMails.length}
                  </span>
                )}
              </button>

              <div className="hidden sm:block">{renderThemeSwitcherPill(false)}</div>
              <div className="sm:hidden">{renderThemeSwitcherPill(true)}</div>

              <button
                onClick={() => openBugReportModal(isDeveloper ? 'admin' : 'submit')}
                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all relative ${themeCls.iconBtn}`}
                title={
                  isDeveloper
                    ? lang === 'zh'
                      ? '開發者 Bug 後台'
                      : 'Developer Bug Inbox'
                    : lang === 'zh'
                    ? 'Bug 回報 / 建議'
                    : 'Bug Report'
                }
                aria-label={lang === 'zh' ? '問題回報' : 'Bug Report'}
              >
                {isDeveloper ? (
                  <ShieldCheck size={19} className="text-amber-500" />
                ) : (
                  <Bug size={18} className="text-rose-500" />
                )}
              </button>

              <button
                onClick={() => setShowSettingsModal(true)}
                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all ${themeCls.iconBtn}`}
                title={t('settingsTitle', lang)}
                aria-label={t('settingsTitle', lang)}
              >
                <Settings size={19} />
              </button>

              <button
                onClick={() => setShowAccountModal(true)}
                className={`hidden md:flex h-11 px-3.5 rounded-xl text-sm font-bold items-center gap-2 transition-all whitespace-nowrap shrink-0 ${themeCls.iconBtn}`}
              >
                {playerProfile ? (
                  <>
                    <PlayerAvatar
                      uid={playerProfile.uid}
                      nickname={playerProfile.nickname}
                      avatarColor={playerProfile.avatarColor}
                      srcOverride={myAvatarUrl}
                      sizeClass="w-7 h-7"
                      textClass="text-xs"
                      roundedClass="rounded-lg"
                    />
                    <span className="max-w-[96px] truncate">{playerProfile.nickname}</span>
                    {effectiveLoadout.title && (
                      <PlayerTitleBadge titleId={effectiveLoadout.title} lang={lang} size="xs" />
                    )}
                    <span className="hidden xl:inline font-mono text-xs text-sky-600 dark:text-sky-400">
                      {playerProfile.playerCode}
                    </span>
                  </>
                ) : (
                  <>
                    <UserCircle2 size={18} className="text-sky-500" />
                    <span>{t('signIn', lang)}</span>
                    {effectiveLoadout.title && (
                      <PlayerTitleBadge titleId={effectiveLoadout.title} lang={lang} size="xs" />
                    )}
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Flagship Responsive 2-Column Bento Game Hub */}
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 lg:gap-7 items-start">
          {/* Left Showcase Stage (7 cols): Even 3-Col Mobile Strip / Full Desktop Hero + Play Cards + Online Track */}
          <section className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
            {/* Mobile Clean 3-Column Quick Action Strip (Logo & Account live cleanly in Header above!) */}
            {!isMdUp ? (
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                <div className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-300 font-extrabold">
                  <Crown size={14} className="text-amber-500 fill-amber-500 shrink-0" />
                  <span>{totalCrowns}/300</span>
                </div>
                <button
                  type="button"
                  onClick={() => openCompanionStudio(effectiveLoadout.pet ?? undefined)}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-gradient-to-r from-pink-500/15 via-amber-400/15 to-sky-400/15 border border-pink-400/45 text-pink-700 dark:text-pink-200 font-extrabold active:scale-95 transition-transform"
                  aria-label={lang === 'zh' ? '陪伴角色造型館' : 'Companion Studio'}
                >
                  <Sparkles size={13} className="text-pink-500 shrink-0" />
                  <span className="truncate">{lang === 'zh' ? '陪伴造型' : 'Studio'}</span>
                </button>
                <button
                  onClick={() => setShowInventory(true)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-700 dark:text-sky-300 font-extrabold active:scale-95 transition-transform"
                  aria-label={t('myInventory', lang)}
                >
                  <Backpack size={14} className="shrink-0" />
                  <span>{isDeveloper ? '∞' : totalToolsCount}</span>
                </button>
              </div>
            ) : (
              /* Desktop & Tablet Full WOW Hero Brand Stage (Not mounted on phones!) */
              <div
                className={`flex relative overflow-visible rounded-3xl p-5 sm:p-6 flex-col gap-3.5 ${themeCls.card}`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Block10Logo
                      paletteIndex={logoPaletteIndex}
                      onCyclePalette={handleCycleLogoPalette}
                      variant="hero"
                      styleTheme={effectiveStyleTheme}
                      hintText={t('logoRandomHint', lang)}
                    />
                  </div>
                  {effectiveLoadout.pet ? (
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      <InteractiveCornerPet
                        petId={effectiveLoadout.pet}
                        petSkin={resolveEquippedPetSkin(effectiveLoadout, effectiveLoadout.pet)}
                        lang={lang}
                        placement="lobby-shelf"
                        sizeClass="w-20 h-20"
                      />
                      <button
                        type="button"
                        onClick={() => openCompanionStudio(effectiveLoadout.pet ?? undefined)}
                        className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400/20 via-pink-500/20 to-sky-400/20 border border-pink-400/45 text-[10px] font-black text-pink-700 dark:text-pink-200 hover:brightness-95 transition-all"
                      >
                        {lang === 'zh' ? '陪伴造型' : 'Costumes'}
                      </button>
                    </div>
                  ) : activeStyleThemeConfig.badgeImg ? (
                    <div className="shrink-0 flex flex-col items-center gap-1.5">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-slate-950 shadow-lg">
                        <img
                          src={activeStyleThemeConfig.badgeImg}
                          alt={activeStyleThemeConfig.name[lang]}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => openCompanionStudio()}
                        className="px-2.5 py-0.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-[10px] font-black text-pink-700 dark:text-pink-200 hover:brightness-95"
                      >
                        {lang === 'zh' ? '陪伴造型館' : 'Companions'}
                      </button>
                    </div>
                  ) : (
                    <div className="shrink-0 flex flex-col items-center gap-1.5">
                      <div className={`w-16 h-16 rounded-2xl border-2 p-2 grid grid-cols-2 gap-1 ${themeCls.subSurface}`}>
                        {activeStyleThemeConfig.previewColors.map((hex, i) => (
                          <span key={i} className="rounded-md" style={{ backgroundColor: hex }} />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => openCompanionStudio()}
                        className="px-2.5 py-0.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-[10px] font-black text-pink-700 dark:text-pink-200 hover:brightness-95"
                      >
                        {lang === 'zh' ? '陪伴造型館' : 'Companions'}
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300/90 text-left leading-relaxed">
                  {lang === 'zh'
                    ? '10×10 幾何策略消除 · 10 大創意主線章節 · 可解鎖全域主題與全服競技'
                    : '10×10 tactical block puzzle · 10 creative chapters · Unlockable themes & global ranks'}
                </p>

                {/* Refined Telemetry Ribbon */}
                <div className="flex flex-wrap items-center justify-start gap-2 pt-0.5 font-mono tabular-nums text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.09] text-slate-700 dark:text-slate-200 font-bold">
                    <Trophy size={15} className="text-sky-500" />
                    {isDeveloper
                      ? t('devExcludedRank', lang)
                      : `${t('best', lang)} ${bestScoreDisplay.toLocaleString()}`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-700 dark:text-amber-300 font-bold">
                    <Crown size={15} className="text-amber-500 fill-amber-500" />
                    {totalCrowns} / 300
                  </span>
                  {playerProfile && (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/10 border border-sky-400/25 text-sky-700 dark:text-sky-300 font-bold">
                      {playerProfile.playerCode}
                      {isDeveloper && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-amber-950 text-[10px] font-black">
                          DEV
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Grand Sculpted 3D Primary Play Mode Banners */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
              <button
                onClick={() => setView('world-select')}
                className={`group relative overflow-hidden flex flex-col justify-between text-left p-4 sm:p-5 min-h-[104px] sm:min-h-[136px] rounded-3xl transition-all ${themeCls.adventureCard}`}
              >
                {/* Decorative translucent polyomino accent */}
                <div className="pointer-events-none absolute -right-4 -bottom-4 opacity-15 group-hover:opacity-25 group-hover:scale-105 transition-all">
                  <MapIcon size={104} />
                </div>
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center shadow-inner">
                    <MapIcon size={21} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/15 text-xs font-mono font-bold tabular-nums text-amber-200">
                    <Crown size={13} className="fill-amber-300 text-amber-300" />
                    {totalCrowns} / 300
                  </span>
                </div>
                <div className="relative z-10 mt-3 sm:mt-4">
                  <div className={`text-xl sm:text-2xl font-black leading-tight ${themeCls.displayFont}`}>
                    {t('adventureMode', lang)}
                  </div>
                  <div className="text-xs sm:text-sm text-white/90 mt-1 font-medium">
                    {lang === 'zh' ? '3 大世界 · 100 創意特殊機制關卡' : '3 Worlds · 100 creative special stages'}
                  </div>
                </div>
              </button>

              <button
                onClick={() => startNewGame('infinite')}
                className={`group relative overflow-hidden flex flex-col justify-between text-left p-4 sm:p-5 min-h-[104px] sm:min-h-[136px] rounded-3xl transition-all ${themeCls.infiniteCard}`}
              >
                <div className="pointer-events-none absolute -right-4 -bottom-4 opacity-15 group-hover:opacity-25 group-hover:scale-105 transition-all">
                  <InfinityIcon size={108} />
                </div>
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center shadow-inner">
                    <Play size={21} fill="currentColor" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-black/25 border border-white/15 text-xs font-mono font-bold tabular-nums text-white/95">
                    {isDeveloper
                      ? t('devExcludedRank', lang)
                      : `${t('best', lang)} ${bestScoreDisplay.toLocaleString()}`}
                  </span>
                </div>
                <div className="relative z-10 mt-3 sm:mt-4">
                  <div className={`text-xl sm:text-2xl font-black leading-tight ${themeCls.displayFont}`}>
                    {t('infiniteMode', lang)}
                  </div>
                  <div className="text-xs sm:text-sm text-white/90 mt-1 font-medium">
                    {lang === 'zh'
                      ? '智慧配塊 · 成績即時同步全服排行'
                      : 'Smart deals · Live global leaderboard sync'}
                  </div>
                </div>
              </button>
            </div>

            {/* Daily Global Seeded Challenge Strip (Deterministic Board · 25 Moves · Medals & Streak) */}
            <button
              type="button"
              onClick={() => startNewGame('daily')}
              className={`group w-full text-left p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 active:scale-[0.99] transition-all ${themeCls.card}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-violet-500/20 to-amber-500/20 border border-violet-400/35 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Calendar size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-sm sm:text-base font-black text-slate-900 dark:text-white ${themeCls.displayFont}`}>
                      {t('dailyChallengeTitle', lang)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-[11px] font-mono font-bold text-violet-700 dark:text-violet-300">
                      {formatShortDateLabel(todayDailyDate)}
                    </span>
                    {dailyStore.streak > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[11px] font-mono font-extrabold text-amber-700 dark:text-amber-300">
                        <Flame size={11} className="fill-amber-500 text-amber-500" />
                        {t('dailyStreakLabel', lang)} {dailyStore.streak}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium line-clamp-1 mt-0.5">
                    {todayDailyRec?.bestScore
                      ? `${t('best', lang)} ${todayDailyRec.bestScore.toLocaleString()} · ${t('dailyChallengeDesc', lang)}`
                      : t('dailyChallengeDesc', lang)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto pl-13 sm:pl-0 shrink-0">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((mIdx) => (
                    <Award
                      key={mIdx}
                      size={16}
                      className={
                        todayDailyMedal >= mIdx
                          ? mIdx === 3
                            ? 'text-amber-400 fill-amber-400'
                            : mIdx === 2
                            ? 'text-slate-300 fill-slate-300'
                            : 'text-amber-700 fill-amber-600'
                          : 'text-slate-300 dark:text-slate-600'
                      }
                    />
                  ))}
                </div>
                <span className={`h-9 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 ${themeCls.primaryBtn}`}>
                  <span>{todayDailyRec?.bestScore ? t('dailyReplayBtn', lang) : t('dailyChallengeBtn', lang)}</span>
                  <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </button>

            {/* Sanrio Star Capsule Machine Pavilion Banner (Mobile + Desktop) */}
            <button
              type="button"
              onClick={() => handleOpenSanrioGacha(undefined, 'machine')}
              className={`group w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 border-pink-400/50 bg-gradient-to-r from-pink-500/10 via-rose-500/5 to-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 active:scale-[0.99] transition-all shadow-sm hover:shadow-md ${themeCls.card}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex -space-x-2 shrink-0">
                  <SanrioLive2DChar
                    charId="cinnamoroll"
                    skin={resolveEquippedPetSkin(effectiveLoadout, 'cinnamoroll')}
                    animated
                    className="w-10 h-10"
                  />
                  <SanrioLive2DChar
                    charId="kuromi"
                    skin={resolveEquippedPetSkin(effectiveLoadout, 'kuromi')}
                    animated
                    className="w-10 h-10"
                  />
                  <SanrioLive2DChar
                    charId="mymelody"
                    skin={resolveEquippedPetSkin(effectiveLoadout, 'mymelody')}
                    animated
                    className="hidden sm:block w-10 h-10"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-sm sm:text-base font-black ${themeCls.displayFont}`}>
                      {lang === 'zh' ? '三麗鷗星願轉蛋機館' : 'Sanrio Capsule Pavilion'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-[10px] font-black text-pink-600 dark:text-pink-300 tabular-nums">
                      {completedSanrioCount}/8 {allSanrioComplete ? (lang === 'zh' ? '全明星已收集' : 'All Stars!') : (lang === 'zh' ? '集齊送典藏賞' : 'Set Reward')}
                    </span>
                    {countClaimableMissions(gachaStore.missions) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black animate-pulse">
                        +{countClaimableMissions(gachaStore.missions)} {lang === 'zh' ? '可領券' : 'Ready'}
                      </span>
                    )}
                  </div>
                  <div className="text-xs opacity-75 font-medium line-clamp-1 mt-0.5">
                    {lang === 'zh'
                      ? '專屬扭蛋動畫 · 抽滿送 Live2D 寵物與框稱號，全 8 隻解鎖星耀全明星！'
                      : 'Animated Capsule Machine · Pets, Framed Titles & All-8 Collector Theme!'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                <span className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-black inline-flex items-center gap-1 ${themeCls.subSurface}`}>
                  <Ticket size={13} className="text-pink-500" />
                  <span>{isDeveloper ? '∞' : gachaStore.tickets}</span>
                </span>
                <span className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-500 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm">
                  <span>{lang === 'zh' ? '進入轉蛋館' : 'Pavilion'}</span>
                  <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </button>

            {/* Quick 1-Click Owned Full-Set Switcher Strip (Sanrio & Basic Sets right outside Wardrobe!) */}
            {(() => {
              const ownedSanrioSets = SANRIO_THEMES.filter((cfg) => {
                const cid = cfg.id as SanrioCharacterId;
                return (
                  isDeveloper ||
                  unlockedCosmetics.backgrounds.includes(cid) ||
                  unlockedCosmetics.boards.includes(cid) ||
                  unlockedCosmetics.blocks.includes(cid) ||
                  unlockedCosmetics.pets.includes(cid)
                );
              });
              const ownedBasicSets = BASIC_THEMES.filter(
                (cfg) => isDeveloper || unlockedCosmetics.boards.includes(cfg.id)
              );
              if (!allSanrioComplete && ownedSanrioSets.length === 0 && ownedBasicSets.length <= 1) return null;

              return (
                <div className={`p-2.5 sm:p-3 rounded-2xl flex flex-col gap-2 ${themeCls.card}`}>
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-black opacity-80">
                      <Palette size={13} className="text-pink-500" />
                      <span>
                        {lang === 'zh'
                          ? '已擁有套裝・一鍵換裝'
                          : 'Owned Full Sets · 1-Click Switch'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openCompanionStudio(effectiveLoadout.pet ?? undefined)}
                        className="px-2 py-0.5 rounded-lg bg-pink-500/15 border border-pink-400/35 text-[10px] font-black text-pink-700 dark:text-pink-200 hover:bg-pink-500/25"
                      >
                        {lang === 'zh' ? '陪伴造型' : 'Companions'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openAccountModal('titles')}
                        className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[10px] font-black text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
                      >
                        {lang === 'zh' ? '稱號' : 'Titles'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openWardrobe('themes')}
                        className="text-[10.5px] font-bold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        {lang === 'zh' ? '完整衣櫃 →' : 'Wardrobe →'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto visible-scrollbar pb-0.5">
                    {ownedSanrioSets.map((cfg) => {
                      const cid = cfg.id as SanrioCharacterId;
                      const meta = SANRIO_CHARACTER_META[cid];
                      const hasBg = isDeveloper || unlockedCosmetics.backgrounds.includes(cid);
                      const hasBoard = isDeveloper || unlockedCosmetics.boards.includes(cid);
                      const hasBlocks = isDeveloper || unlockedCosmetics.blocks.includes(cid);
                      const hasPet = isDeveloper || unlockedCosmetics.pets.includes(cid);
                      const isActiveSet =
                        (!hasBg || cosmeticLoadout.background === cid) &&
                        (!hasBoard || cosmeticLoadout.board === cid) &&
                        (!hasBlocks || cosmeticLoadout.blocks === cid) &&
                        (!hasPet || cosmeticLoadout.pet === cid);
                      return (
                        <button
                          key={`quick-sanrio-${cid}`}
                          type="button"
                          onClick={() => applySanrioCharacterSet(cid)}
                          className={`shrink-0 h-9 pl-1.5 pr-2.5 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                            isActiveSet
                              ? 'border-pink-500 bg-pink-500/15 text-pink-700 dark:text-pink-200 ring-1 ring-pink-400/40'
                              : `${themeCls.subSurface} hover:brightness-95`
                          }`}
                        >
                          <SanrioLive2DChar
                            charId={cid}
                            skin={resolveEquippedPetSkin(effectiveLoadout, cid)}
                            animated={false}
                            className="w-6 h-6 shrink-0"
                          />
                          <span>{lang === 'zh' ? meta.nameZh : meta.nameEn}</span>
                          {isActiveSet && <Check size={12} className="text-pink-500" />}
                        </button>
                      );
                    })}
                    {allSanrioComplete && (
                      <button
                        type="button"
                        onClick={applyAllStarsCollectorSet}
                        className={`shrink-0 h-9 px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                          cosmeticLoadout.background === 'sanrio_allstars' &&
                          cosmeticLoadout.board === 'sanrio_allstars' &&
                          cosmeticLoadout.blocks === 'sanrio_allstars'
                            ? 'border-amber-400 bg-gradient-to-r from-pink-500/25 via-amber-400/25 to-sky-400/25 text-slate-900 dark:text-white ring-1 ring-amber-400/60 shadow-sm'
                            : 'border-pink-400/45 bg-gradient-to-r from-pink-500/10 to-amber-500/10 text-pink-700 dark:text-pink-200 hover:brightness-95'
                        }`}
                      >
                        <Sparkles size={13} className="text-amber-500" />
                        <span>{lang === 'zh' ? '全明星典藏' : 'All-Stars'}</span>
                        {cosmeticLoadout.background === 'sanrio_allstars' &&
                          cosmeticLoadout.board === 'sanrio_allstars' &&
                          cosmeticLoadout.blocks === 'sanrio_allstars' && (
                            <Check size={12} className="text-amber-500" />
                          )}
                      </button>
                    )}

                    {ownedBasicSets.map((cfg) => {
                      const isActiveBasic =
                        cosmeticLoadout.background === cfg.id &&
                        cosmeticLoadout.board === cfg.id &&
                        cosmeticLoadout.blocks === cfg.id;
                      return (
                        <button
                          key={`quick-basic-${cfg.id}`}
                          type="button"
                          onClick={() => handleSelectFullBasicTheme(cfg.id)}
                          className={`shrink-0 h-9 px-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                            isActiveBasic
                              ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200 ring-1 ring-amber-400/40'
                              : `${themeCls.subSurface} hover:brightness-95`
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                            style={{ backgroundColor: cfg.previewColors[0] }}
                          />
                          <span>{lang === 'zh' ? cfg.name.zh.split('．')[0] : cfg.name.en}</span>
                          {isActiveBasic && <Check size={12} className="text-amber-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Mobile Clean Daily Check-In Strip + Online Rewards Capsule + Inline Wooden Fish (Unmounted on Desktop!) */}
            {!isMdUp ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowCalendar(true)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 border active:scale-[0.99] transition-all ${
                    isCheckedIn
                      ? themeCls.card
                      : 'border-emerald-400/50 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-pink-500/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCheckedIn
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-emerald-500 text-white shadow-sm'
                      }`}
                    >
                      <Calendar size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black truncate text-slate-900 dark:text-white">
                        {lang === 'zh' ? '每日簽到．月領 5 張星願券' : 'Daily Check-In · 5 Tickets/Mo'}
                      </div>
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                        {lang === 'zh'
                          ? `本月累積 ${currentMonthCheckInCount}/30 天（第 6·12·18·24·30 天贈券）`
                          : `Month ${currentMonthCheckInCount}/30 · Tickets at 6/12/18/24/30`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-black whitespace-nowrap ${
                      isCheckedIn
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-emerald-500 text-white shadow-sm'
                    }`}
                  >
                    {isCheckedIn ? (lang === 'zh' ? '已簽到 ✓' : 'Done ✓') : '+50 · +券'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowOnlineRewardsModal(true)}
                  className={`w-full text-left p-3.5 rounded-2xl flex flex-col gap-2.5 active:scale-[0.99] transition-transform ${themeCls.card}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center shrink-0">
                        <Timer size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {t('onlineReward', lang)}
                        </div>
                        <div className="text-xs font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span>{formattedOnlineTimer} / 120:00</span>
                          <span className={isOnlineActive ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-400'}>
                            · {isOnlineActive ? t('onlineTracking', lang) : t('onlinePaused', lang)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {readyOnlineCount > 0 ? (
                      <span className="gold-btn px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1">
                        <span>{t('claimableCount', lang)} ({readyOnlineCount})</span>
                        <ChevronRight size={14} />
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-900/5 dark:bg-white/[0.06] whitespace-nowrap shrink-0">
                        <span>{t('viewAllRewards', lang)}</span>
                        <ChevronRight size={14} />
                      </span>
                    )}
                  </div>

                  <div className="h-2 bg-slate-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 rounded-full"
                      style={{ width: `${onlineProgressPercent}%` }}
                    />
                  </div>
                </button>

                {/* Mobile Inline Luxury Wooden Fish Card (Zero Floating Overlap!) */}
                <WoodenFishWidget
                  merit={merit}
                  unconvertedMerit={unconvertedMerit}
                  autoTap={woodenFishAutoTap}
                  autoConvert={woodenFishAutoConvert}
                  bgSound={woodenFishBgSound}
                  isOnlineActive={isOnlineActive}
                  isSignedIn={Boolean(authUser)}
                  lastAutoPulse={lastAutoPulse}
                  lastCoinPulse={lastCoinPulse}
                  onToggleAutoTap={() => {
                    if (!authUser) {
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
                  styleTheme={effectiveStyleTheme}
                  inlineCard={true}
                  compactCorner={false}
                />
              </>
            ) : (
              /* Desktop & Tablet Full 120-Minute Active Online Item Rewards Track (Unmounted on phones!) */
              <div className={`flex p-5 rounded-3xl flex-col gap-3.5 ${themeCls.card}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center shrink-0">
                      <Timer size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {t('onlineReward', lang)}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {t('onlineHint', lang)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {formattedOnlineTimer} / 120:00
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        isOnlineActive ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {isOnlineActive ? t('onlineTracking', lang) : t('onlinePaused', lang)}
                    </div>
                  </div>
                </div>

                <div className="h-2.5 bg-slate-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 rounded-full"
                    style={{ width: `${onlineProgressPercent}%` }}
                  />
                </div>

                {renderOnlineMilestoneGrid()}
              </div>
            )}
          </section>

          {/* Right Command Hub (Mounted ONLY on Tablet/Desktop — eliminates duplicate WoodenFish & 60+ hidden DOM nodes on phones!) */}
          {isMdUp && (
            <aside className="flex lg:col-span-5 flex-col gap-4">
            {/* Backpack Summary Card */}
            <button
              onClick={() => setShowInventory(true)}
              className={`w-full p-4 rounded-3xl grid grid-cols-3 gap-2 transition-all text-left group ${themeCls.card} ${themeCls.cardHover}`}
            >
              <div className="flex flex-col items-center gap-1 py-1 rounded-2xl bg-amber-500/[0.08] border border-amber-400/25">
                <GoldCoinIcon size={20} />
                <span className="text-sm font-mono font-extrabold tabular-nums text-amber-700 dark:text-amber-300">
                  {formatItemDisplay(inventory.coins)}
                </span>
                <span className="text-[11px] font-semibold text-amber-800/70 dark:text-amber-200/70">
                  {t('coins', lang)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 py-1 rounded-2xl bg-rose-500/[0.07] border border-rose-400/20">
                <HeartPulse size={20} className="text-rose-500" />
                <span className="text-sm font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatItemDisplay(inventory.revives)}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('revive', lang)}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 py-1 rounded-2xl bg-sky-500/[0.08] border border-sky-400/20">
                <Backpack size={20} className="text-sky-500" />
                <span className="text-sm font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {isDeveloper ? '∞' : totalToolsCount.toLocaleString()}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('myInventory', lang)}
                </span>
              </div>
            </button>

            {/* 2x2 Sculpted Game Portal Tiles */}
            <div className="grid grid-cols-2 gap-3.5">
              <button
                onClick={() => setView('leaderboard')}
                className={`group flex flex-col justify-between text-left p-4 min-h-[112px] rounded-3xl transition-all ${themeCls.card} ${themeCls.cardHover}`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Trophy size={20} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {t('records', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'zh' ? '全球積分排行榜' : 'Global Top 100'}
                  </div>
                </div>
              </button>

              <button
                onClick={() => setView('friends')}
                className={`group relative flex flex-col justify-between text-left p-4 min-h-[112px] rounded-3xl transition-all ${themeCls.card} ${themeCls.cardHover}`}
              >
                {incomingFriendRequests.length > 0 && (
                  <span className="absolute top-3.5 right-3.5 min-w-[22px] h-5 px-1.5 rounded-full bg-sky-500 text-white text-[10px] font-mono font-black flex items-center justify-center shadow-md">
                    {incomingFriendRequests.length}
                  </span>
                )}
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Users size={20} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {t('friends', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'zh' ? '專屬 ID 好友對比' : 'Compare with friends'}
                  </div>
                </div>
              </button>

              <button
                onClick={() => openCoinShop('items')}
                className={`group relative flex flex-col justify-between text-left p-4 min-h-[112px] rounded-3xl transition-all ${themeCls.card} ${themeCls.cardHover}`}
              >
                <span className="absolute top-3.5 right-3.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 text-amber-950 text-[10px] font-black shadow-sm">
                  {lang === 'zh' ? '金幣補給' : 'GOLD'}
                </span>
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {lang === 'zh' ? '金幣商店' : 'Coin Shop'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'zh' ? '金幣道具補給與基礎主題' : 'Gold coin items & basic themes'}
                  </div>
                </div>
              </button>

              <button
                onClick={() => setView('souvenirs')}
                className={`group relative flex flex-col justify-between text-left p-4 min-h-[112px] rounded-3xl transition-all ${themeCls.card} ${themeCls.cardHover}`}
              >
                <span className="absolute top-3.5 right-3.5 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-300">
                  {unlockedSouvenirs.length}/{SOUVENIRS.length}
                </span>
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 text-violet-500 dark:text-violet-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Gem size={20} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {t('collection', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'zh' ? '10 大章節限定典藏' : '10 chapter relic artifacts'}
                  </div>
                </div>
              </button>
            </div>

            {/* Chunky Emerald 3D Daily Check-In CTA */}
            <button
              onClick={() => setShowCalendar(true)}
              className={`relative w-full min-h-[50px] px-5 py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2.5 transition-all ${
                !isCheckedIn
                  ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 text-white border-b-[4px] border-b-emerald-800 shadow-[0_12px_24px_rgba(16,185,129,0.3)] active:border-b-0 active:translate-y-[3px]'
                  : `${themeCls.card} text-slate-500 dark:text-slate-400`
              }`}
            >
              <Calendar size={18} />
              <span>{isCheckedIn ? t('checkedIn', lang) : t('dailyCheckIn', lang)}</span>
              {!isCheckedIn && (
                <span className="px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-black">
                  {lang === 'zh' ? '+50 · 月領 5 券' : '+50 · 5 Tickets'}
                </span>
              )}
            </button>

            {/* Desktop & Tablet Inline Luxury Wooden Fish Card (Zero Footer/Card Overlap!) */}
            <WoodenFishWidget
              merit={merit}
              unconvertedMerit={unconvertedMerit}
              autoTap={woodenFishAutoTap}
              autoConvert={woodenFishAutoConvert}
              bgSound={woodenFishBgSound}
              isOnlineActive={isOnlineActive}
              isSignedIn={Boolean(authUser)}
              lastAutoPulse={lastAutoPulse}
              lastCoinPulse={lastCoinPulse}
              onToggleAutoTap={() => {
                if (!authUser) {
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
              styleTheme={effectiveStyleTheme}
              inlineCard={true}
              compactCorner={false}
            />
          </aside>
          )}
        </main>

        {isMdUp ? (
          <footer className="flex pt-5 text-xs text-slate-500 dark:text-slate-500 items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="font-semibold">Block10 · XiaoMin</span>
              <button
                type="button"
                onClick={handleOpenChangelogManually}
                className="inline-flex items-center gap-1 hover:text-amber-500 dark:hover:text-amber-400 font-semibold transition-colors"
              >
                <ScrollText size={13} />
                <span>{t('changelogBtn', lang)} {LATEST_CHANGELOG_VERSION}</span>
              </button>
              <button
                type="button"
                onClick={() => openBugReportModal(isDeveloper ? 'admin' : 'submit')}
                className="inline-flex items-center gap-1 hover:text-rose-500 dark:hover:text-rose-400 font-semibold transition-colors"
              >
                <Bug size={13} />
                <span>
                  {isDeveloper
                    ? lang === 'zh'
                      ? 'Bug 回報與開發者後台'
                      : 'Bug Report & Dev Inbox'
                    : lang === 'zh'
                    ? 'Bug 回報箱'
                    : 'Bug Report'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setView('landing')}
                className="hover:text-sky-500 dark:hover:text-sky-400 font-semibold transition-colors"
              >
                {t('backToLanding', lang)}
              </button>
            </div>
            <span className="font-mono">10 Chapters · 100 Levels</span>
          </footer>
        ) : (
          /* Mobile Exclusive Flagship Bottom 5-Icon Navigation Dock */
          <nav
            className={`fixed bottom-0 inset-x-0 z-40 px-2 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 ${themeCls.dockBar}`}
          >
            <button
              onClick={() => handleOpenSanrioGacha(undefined, 'machine')}
              className="relative flex flex-col items-center justify-center gap-1 min-h-[56px] py-1.5 rounded-xl text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
            >
              {countClaimableMissions(gachaStore.missions) > 0 && (
                <span className="absolute top-1.5 right-3.5 w-2.5 h-2.5 rounded-full bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.95)]" />
              )}
              <Ticket size={22} className="text-pink-500" />
              <span className="text-xs font-bold truncate">
                {lang === 'zh' ? '轉蛋機' : 'Gacha'}
              </span>
            </button>

            <button
              onClick={() => openCoinShop('items')}
              className="relative flex flex-col items-center justify-center gap-1 min-h-[56px] py-1.5 rounded-xl text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
            >
              <ShoppingBag size={22} className="text-amber-500" />
              <span className="text-xs font-bold truncate">
                {lang === 'zh' ? '金幣商店' : 'Shop'}
              </span>
            </button>

            <button
              onClick={() => setView('souvenirs')}
              className="flex flex-col items-center justify-center gap-1 min-h-[56px] py-1.5 rounded-xl text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
            >
              <Gem size={22} className="text-violet-500 dark:text-violet-400" />
              <span className="text-xs font-bold truncate">{t('souvenirs', lang)}</span>
            </button>

            <button
              onClick={() => setView('leaderboard')}
              className="flex flex-col items-center justify-center gap-1 min-h-[56px] py-1.5 rounded-xl text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
            >
              <Trophy size={22} className="text-sky-500" />
              <span className="text-xs font-bold truncate">{t('records', lang)}</span>
            </button>

            <button
              onClick={() => setView('friends')}
              className="relative flex flex-col items-center justify-center gap-1 min-h-[56px] py-1.5 rounded-xl text-slate-700 dark:text-slate-200 active:scale-95 transition-transform"
            >
              {incomingFriendRequests.length > 0 && (
                <span className="absolute top-0.5 right-2.5 min-w-[18px] h-5 px-1 rounded-full bg-sky-500 text-white text-[10px] font-mono font-black flex items-center justify-center">
                  {incomingFriendRequests.length}
                </span>
              )}
              <Users size={22} className="text-emerald-500" />
              <span className="text-xs font-bold truncate">{t('friends', lang)}</span>
            </button>
          </nav>
        )}

        {/* Mobile Spacious Online Rewards Sheet Modal */}
        {showOnlineRewardsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3.5"
            onClick={() => setShowOnlineRewardsModal(false)}
          >
            <div
              className={`animate-modal-enter relative w-full max-w-md rounded-3xl p-5 flex flex-col gap-4 ${themeCls.modal}`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowOnlineRewardsModal(false)}
                className={`absolute top-3.5 right-3.5 z-20 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition-all ${themeCls.iconBtn}`}
                aria-label={t('close', lang)}
              >
                <X size={24} strokeWidth={2.5} />
              </button>

              <div className="pr-14 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-500 flex items-center justify-center shrink-0">
                  <Timer size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                    {t('onlineReward', lang)}
                  </h2>
                  <p className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                    {formattedOnlineTimer} / 120:00 ·{' '}
                    <span className={isOnlineActive ? 'text-emerald-500 dark:text-emerald-400' : ''}>
                      {isOnlineActive ? t('onlineTracking', lang) : t('onlinePaused', lang)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="h-2.5 bg-slate-200/80 dark:bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 rounded-full transition-all duration-500"
                  style={{ width: `${onlineProgressPercent}%` }}
                />
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t('onlineHint', lang)}
              </p>

              {renderOnlineMilestoneGrid()}
            </div>
          </div>
        )}

        {/* Inventory Modal */}
        {showInventory && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
            onClick={() => setShowInventory(false)}
          >
            <div
              className={`animate-modal-enter p-6 rounded-3xl flex flex-col gap-4 max-w-sm w-full ${themeCls.modal}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Backpack size={19} className="text-sky-500" /> {t('myInventory', lang)}
                </h2>
                <button
                  onClick={() => setShowInventory(false)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${themeCls.iconBtn}`}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-amber-500/[0.09] p-3.5 rounded-2xl flex items-center justify-between border border-amber-400/35">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <GoldCoinIcon size={17} /> {t('coins', lang)}
                  </div>
                  <span className="text-base font-mono font-extrabold tabular-nums text-amber-700 dark:text-amber-300">
                    {formatItemDisplay(inventory.coins)}
                  </span>
                </div>
                {[
                  { icon: HeartPulse, color: 'text-rose-500', label: 'revive', val: inventory.revives },
                  { icon: Lightbulb, color: 'text-amber-500', label: 'hint', val: inventory.hints },
                  { icon: RotateCcw, color: 'text-blue-500', label: 'undo', val: inventory.undos },
                  { icon: Shuffle, color: 'text-emerald-500', label: 'shuffle', val: inventory.refreshes },
                  { icon: RotateCw, color: 'text-violet-500', label: 'rotate', val: inventory.rotators },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`p-3.5 rounded-2xl flex items-center justify-between ${themeCls.subSurface}`}
                  >
                    <div className={`flex items-center gap-2 text-xs font-bold ${item.color}`}>
                      <item.icon size={16} /> {t(item.label, lang)}
                    </div>
                    <span className="text-base font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {formatItemDisplay(item.val)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowInventory(false);
                    openCoinShop('items');
                  }}
                  className="gold-btn flex-1 min-h-[44px] py-2.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag size={15} /> {t('shop', lang)}
                </button>
                <button
                  onClick={() => setShowInventory(false)}
                  className={`flex-1 min-h-[44px] py-2.5 rounded-xl font-bold text-sm transition-all ${themeCls.iconBtn}`}
                >
                  {t('close', lang)}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar Modal */}
        {showCalendar && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
            onClick={() => setShowCalendar(false)}
          >
            <div
              className={`animate-modal-enter p-6 rounded-3xl flex flex-col items-center gap-4 max-w-sm w-full ${themeCls.modal}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between w-full items-center">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar size={19} className="text-emerald-500" /> {t('dailyRewards', lang)}
                </h2>
                <button
                  onClick={() => setShowCalendar(false)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${themeCls.iconBtn}`}
                >
                  <X size={18} />
                </button>
              </div>
              {/* Monthly 5 Star-Wish-Ticket Milestone Strip */}
              <div className="w-full rounded-2xl border border-pink-400/35 bg-gradient-to-r from-pink-500/10 via-rose-500/5 to-emerald-500/10 px-3 py-2.5 mb-3">
                <div className="flex items-center justify-between text-[11px] font-black text-slate-700 dark:text-slate-200 mb-2">
                  <span className="inline-flex items-center gap-1 text-pink-600 dark:text-pink-300">
                    <Ticket size={13} />
                    {lang === 'zh' ? '每月累積簽到送 5 張星願券' : '5 Monthly Star Wish Tickets'}
                  </span>
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-300">
                    {currentMonthCheckInCount}/30 {lang === 'zh' ? '天' : 'days'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {MONTHLY_TICKET_CHECKIN_DAYS.map((milestoneDay) => {
                    const reached = currentMonthCheckInCount >= milestoneDay;
                    return (
                      <div
                        key={`checkin-ticket-${milestoneDay}`}
                        className={`py-1 px-1.5 rounded-xl border text-center text-[10px] font-extrabold transition-all ${
                          reached
                            ? 'bg-pink-500/20 border-pink-400/70 text-pink-700 dark:text-pink-200 shadow-sm'
                            : 'bg-white/60 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <div className="tabular-nums">
                          {lang === 'zh' ? `第${milestoneDay}天` : `Day ${milestoneDay}`}
                        </div>
                        <div className="inline-flex items-center justify-center gap-0.5 text-[10px] mt-0.5 text-pink-500 dark:text-pink-300">
                          <Ticket size={10} />
                          <span>{reached ? '✓' : '+1'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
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
                          ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50'
                          : isBigReward
                          ? 'border-amber-400/45 bg-amber-500/10'
                          : `${themeCls.subSurface}`
                      } ${isChecked ? 'opacity-50' : ''}`}
                    >
                      <span
                        className={
                          isToday
                            ? 'text-emerald-600 dark:text-emerald-300 font-extrabold'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {day}
                      </span>
                      {isChecked ? (
                        <CheckCircle2 size={11} className="text-emerald-500 mt-0.5" />
                      ) : isBigReward ? (
                        <Gift size={11} className="text-amber-500 mt-0.5" />
                      ) : (
                        <GoldCoinIcon size={10} className="mt-0.5" />
                      )}
                    </div>
                  );
                })}
              </div>
              {!isCheckedIn ? (
                <button
                  onClick={handleDailyCheckIn}
                  className="w-full min-h-[46px] py-2.5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-105 text-white border-b-[4px] border-emerald-800 active:border-b-0 active:translate-y-[3px] rounded-xl font-extrabold text-sm transition-all"
                >
                  {t('checkIn', lang)}
                </button>
              ) : (
                <div className="text-emerald-600 dark:text-emerald-400 text-sm font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> {t('checkedIn', lang)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Daily Reward Collected */}
        {showDailyReward && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
            <div
              className={`animate-modal-enter p-7 rounded-3xl flex flex-col items-center gap-4 max-w-xs w-full text-center ${themeCls.modal}`}
            >
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center">
                <Gift size={36} className="text-emerald-500" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {t('dailyRewards', lang)}
              </h2>
              <div className={`flex flex-col gap-1.5 w-full p-4 rounded-2xl ${themeCls.subSurface}`}>
                {dailyRewardItems.map((item, i) => (
                  <div
                    key={i}
                    className="font-extrabold text-sm text-amber-600 dark:text-amber-300"
                  >
                    {item}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowDailyReward(false)}
                className={`w-full min-h-[44px] rounded-xl font-extrabold text-sm ${themeCls.primaryBtn}`}
              >
                {t('collect', lang)}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- Campaign Views (Responsive PC / Tablet / Mobile with Theme Sync & Bespoke Souvenir Art) ---

  const renderWorldSelect = () => (
    <div className="min-h-[100dvh] w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          onClick={() => setView('home')}
          className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all ${themeCls.iconBtn}`}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className={`text-xl sm:text-2xl font-black text-slate-900 dark:text-white ${themeCls.displayFont}`}>
            {t('selectWorld', lang)}
          </h1>
          <p className="text-xs text-amber-600 dark:text-amber-400 font-mono font-bold tabular-nums flex items-center justify-center gap-1 mt-0.5">
            <Crown size={12} className="fill-amber-500" /> {totalCrowns} / 300
          </p>
        </div>
        {renderThemeSwitcherPill(true)}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WORLDS.map((world, idx) => {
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
              className={`group relative overflow-hidden flex flex-col justify-between gap-5 p-6 rounded-3xl text-left border transition-all min-h-[210px] ${
                unlocked
                  ? `${themeCls.card} ${themeCls.cardHover} active:scale-[0.99]`
                  : `${themeCls.subSurface} opacity-60 cursor-not-allowed`
              }`}
            >
              {unlocked && (
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-30 group-hover:opacity-45 transition-opacity"
                  style={{
                    background: `radial-gradient(circle, ${world.accentColor} 0%, transparent 70%)`,
                  }}
                />
              )}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    WORLD 0{idx + 1}
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {t(world.id, lang)}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {unlocked ? t(world.id + '_desc', lang) : t('unlockPrevWorld', lang)}
                  </p>
                </div>
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-white/15 shadow-md"
                  style={{
                    backgroundColor: unlocked ? `${world.accentColor}22` : undefined,
                    color: unlocked ? world.accentColor : '#64748b',
                  }}
                >
                  {unlocked ? <Globe2 size={24} /> : <Lock size={20} />}
                </div>
              </div>

              <div className="relative z-10 space-y-2">
                <div className="flex justify-between items-center text-xs font-mono font-bold tabular-nums">
                  <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Crown size={13} className="fill-amber-500" /> {t('crowns', lang)}
                  </span>
                  <span className="text-slate-900 dark:text-white">
                    {worldCrowns} / {maxCrowns}
                  </span>
                </div>
                <div className="h-2 bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden">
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
      <div className="min-h-[100dvh] w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            onClick={() => setView('world-select')}
            className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all ${themeCls.iconBtn}`}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="text-center min-w-0">
            <h1 className={`text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate ${themeCls.displayFont}`}>
              {t(world.id, lang)}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('selectChapter', lang)}
            </p>
          </div>
          {renderThemeSwitcherPill(true)}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          {displayedChapters.map((chapter) => {
            const unlocked = isChapterUnlocked(chapter.id);
            const clearedCount = chapter.levels.filter((l) => (levelProgress[l.id] || 0) > 0).length;
            const totalLevels = chapter.levels.length;
            const chapterCrowns = chapter.levels.reduce(
              (sum, l) => sum + (levelProgress[l.id] || 0),
              0
            );
            const isComplete = clearedCount === totalLevels;

            return (
              <button
                key={chapter.id}
                disabled={!unlocked}
                onClick={() => {
                  setCurrentChapterId(chapter.id);
                  setView('level-select');
                }}
                className={`group relative overflow-hidden w-full min-h-[196px] flex flex-col justify-between gap-3 p-5 rounded-3xl text-left border transition-all ${
                  unlocked
                    ? `${themeCls.card} ${themeCls.cardHover} active:scale-[0.99]`
                    : `${themeCls.subSurface} opacity-60 cursor-not-allowed`
                }`}
              >
                <div className="w-full flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                      CH.{String(chapter.index).padStart(2, '0')} · {t('levelsCount', lang)}
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                      {t(chapter.id, lang)}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2 min-h-[34px]">
                      {unlocked ? t(chapter.id + '_desc', lang) : t('unlockPrevChapter', lang)}
                    </p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-slate-900/5 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10">
                    {unlocked ? (
                      <Suspense fallback={<div className="w-[46px] h-[46px]" />}>
                        <SouvenirArt souvenirId={chapter.souvenirId} unlocked={true} size={46} />
                      </Suspense>
                    ) : (
                      <Lock size={20} className="text-slate-400 dark:text-slate-500" />
                    )}
                  </div>
                </div>

                <div className="w-full text-[11px] font-semibold text-sky-700 dark:text-sky-300 border-t border-slate-200/60 dark:border-white/[0.07] pt-2.5 truncate">
                  {unlocked ? t(chapter.id + '_rule', lang) : t('locked', lang)}
                </div>

                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono font-bold tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">
                      {clearedCount}/{totalLevels} {t('completed', lang)}
                    </span>
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      {isComplete && <CheckCircle2 size={13} className="text-emerald-500" />}
                      <Crown size={12} className="fill-amber-500" /> {chapterCrowns}/{totalLevels * 3}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden">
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
      <div className="min-h-[100dvh] w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            onClick={() => setView('chapter-select')}
            className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all shrink-0 ${themeCls.iconBtn}`}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="text-center min-w-0">
            <h1 className={`text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate ${themeCls.displayFont}`}>
              {t(chapter.id, lang)}
            </h1>
            <p className="text-xs text-sky-600 dark:text-sky-300 font-medium truncate">
              {t(chapter.id + '_rule', lang)}
            </p>
          </div>
          <button
            onClick={() => {
              setBriefingLevel(chapter.levels[0]);
              setShowBriefingModal(true);
            }}
            className={`w-11 h-11 flex items-center justify-center rounded-xl text-sky-500 dark:text-sky-400 transition-all shrink-0 ${themeCls.iconBtn}`}
            title={t('mechanicGuideTitle', lang)}
            aria-label={t('mechanicGuideTitle', lang)}
          >
            <HelpCircle size={20} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-3.5">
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
                className={`relative aspect-square flex flex-col items-center justify-center rounded-2xl border transition-all p-2.5 ${
                  isUnlocked
                    ? `${themeCls.card} ${themeCls.cardHover} active:scale-95`
                    : `${themeCls.subSurface} opacity-50 cursor-not-allowed`
                }`}
              >
                {isRewardLevel && (
                  <Gift
                    size={14}
                    className={`absolute top-2.5 right-2.5 ${
                      crowns > 0 ? 'text-slate-400' : 'text-emerald-500 animate-pulse'
                    }`}
                  />
                )}

                {!isUnlocked ? (
                  <Lock size={22} className="text-slate-400 dark:text-slate-600" />
                ) : (
                  <>
                    <span className="text-2xl sm:text-3xl font-mono font-black tabular-nums text-slate-900 dark:text-white">
                      {level.label}
                    </span>
                    {level.formationName && (
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-full px-1 mt-0.5">
                        {level.formationName[lang]}
                      </span>
                    )}
                    <div className="flex gap-1.5 mt-1.5">
                      {[1, 2, 3].map((c) => (
                        <Crown
                          key={c}
                          size={16}
                          className={
                            c <= crowns
                              ? 'text-amber-400 fill-amber-400 drop-shadow-sm'
                              : 'text-slate-300 dark:text-slate-700'
                          }
                        />
                      ))}
                    </div>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-amber-600 dark:text-amber-300">
                      <GoldCoinIcon size={13} /> +{level.coinReward}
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

  const renderSouvenirs = () => (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
          {lang === 'zh' ? '載入典藏室...' : 'Loading Vault...'}
        </div>
      }
    >
      <SouvenirsVaultView
        lang={lang}
        styleTheme={effectiveStyleTheme}
        unlockedSouvenirs={unlockedSouvenirs}
        coinsDisplay={formatItemDisplay(inventory.coins)}
        onBack={() => setView('home')}
        onOpenThemes={() => openWardrobe('themes')}
      />
    </Suspense>
  );

  // --- Gameplay Screen: Balanced 3-Column Centered PC Arcade Stage + 1-Screen Mobile Ergonomics ---

  const getActiveChapterLegend = (
    gimmick: LevelConfig['gimmick']
  ): { color: string | null; special?: SpecialCellType; hp?: number; labelKey: string }[] => {
    switch (gimmick) {
      case 'preset':
        return [{ color: '#eab308', labelKey: 'sample_preset' }];
      case 'prism':
        return [{ color: null, special: 'prism', labelKey: 'sample_prism' }];
      case 'stone':
        return [{ color: '#475569', special: 'stone', labelKey: 'sample_stone' }];
      case 'frost':
        return [
          { color: '#0ea5e9', special: 'frost', hp: 2, labelKey: 'sample_frost_2' },
          { color: '#7dd3fc', special: 'frost', hp: 1, labelKey: 'sample_frost_1' },
        ];
      case 'void':
        return [{ color: '#7c3aed', special: 'void', labelKey: 'sample_void' }];
      case 'hourglass':
        return [{ color: null, special: 'hourglass', labelKey: 'sample_hourglass' }];
      case 'bomb':
        return [{ color: '#ef4444', special: 'bomb', labelKey: 'sample_bomb' }];
      case 'master':
        return [
          { color: null, special: 'prism', labelKey: 'sample_prism' },
          { color: '#475569', special: 'stone', labelKey: 'sample_stone' },
          { color: '#0ea5e9', special: 'frost', hp: 2, labelKey: 'sample_frost_2' },
          { color: '#7c3aed', special: 'void', labelKey: 'sample_void' },
          { color: null, special: 'hourglass', labelKey: 'sample_hourglass' },
          { color: '#ef4444', special: 'bomb', labelKey: 'sample_bomb' },
        ];
      default:
        return [];
    }
  };

  const renderGame = () => {
    const historicalBest = isDeveloper
      ? 0
      : Math.max(
          cloudBestScore,
          localLeaderboard.length > 0 ? localLeaderboard[0].score : 0
        );
    const currentBestScore = Math.max(score, historicalBest);

    const isLevelMode = gameMode === 'level' && currentLevel;
    const isDailyMode = gameMode === 'daily';
    const isMoveLimited = Boolean(isLevelMode || isDailyMode);
    const is25D = false;
    const isFeverActive = feverTurnsLeft > 0;
    const feverBarPercent = isFeverActive
      ? Math.min(100, Math.round((feverTurnsLeft / 5) * 100))
      : Math.min(100, feverCharge);
    const dailyTargets = DAILY_MEDAL_TARGETS;
    const dailyProgressPercent = isDailyMode
      ? Math.min((score / dailyTargets[2]) * 100, 100)
      : 0;
    const earnedDailyMedalNow = isDailyMode ? getDailyMedalForScore(score) : 0;
    const [target1, target2, target3] = isLevelMode
      ? getCrownThresholds(currentLevel)
      : ([0, 0, 0] as [number, number, number]);
    const progressPercent = isLevelMode && target3 > 0 ? Math.min((score / target3) * 100, 100) : 0;
    const tickRatio1 = isLevelMode && target3 > 0 ? target1 / target3 : 0.36;
    const tickRatio2 = isLevelMode && target3 > 0 ? target2 / target3 : 0.68;
    const earnedCrownsNow = isLevelMode ? calculateCrowns(score, currentLevel) : 0;
    const legendSamples = isLevelMode ? getActiveChapterLegend(currentLevel.gimmick) : [];

    const activePreviewShapeIdx = selectedShapeIdx;
    const activePreviewPos = hoverPos;

    const previewMap = new Map<number, { color: string; valid: boolean }>();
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
            const pr = activePreviewPos.r + dr;
            const pc = activePreviewPos.c + dc;
            if (pr >= 0 && pr < BOARD_SIZE && pc >= 0 && pc < BOARD_SIZE) {
              previewMap.set(pr * BOARD_SIZE + pc, {
                color: shape.color,
                valid: isValid,
              });
            }
          }
        });
      });

      if (isValid && placementSettings.showClearPreview) {
        // Zero-allocation anticipated clear check (avoids cloning 100 grid cells per hover frame!)
        const simClears = findAnticipatedClearedLines(grid, shape.matrix, activePreviewPos);
        anticipatedClearRows = simClears.rowIndices;
        anticipatedClearCols = simClears.colIndices;
      }
    }

    const totalAnticipatedLines = anticipatedClearRows.length + anticipatedClearCols.length;
    const anticipatedRowSet = anticipatedClearRows.length > 0 ? new Set(anticipatedClearRows) : null;
    const anticipatedColSet = anticipatedClearCols.length > 0 ? new Set(anticipatedClearCols) : null;
    const clearingRowSet = clearingLines ? new Set(clearingLines.rows) : null;
    const clearingColSet = clearingLines ? new Set(clearingLines.cols) : null;
    const placedSet =
      placedAnimationCells.length > 0
        ? new Set(placedAnimationCells.map((p) => p.r * BOARD_SIZE + p.c))
        : null;

    const hintMap = new Map<number, string>();
    if (hint && availableShapes[hint.shapeIdx]) {
      const shape = availableShapes[hint.shapeIdx];
      shape.matrix.forEach((row, dr) => {
        row.forEach((val, dc) => {
          if (val === 1) {
            const hr = hint.r + dr;
            const hc = hint.c + dc;
            if (hr >= 0 && hr < BOARD_SIZE && hc >= 0 && hc < BOARD_SIZE) {
              hintMap.set(hr * BOARD_SIZE + hc, shape.color);
            }
          }
        });
      });
    }

    const nextLevelConfig = isLevelMode ? getNextLevelConfig() : null;

    return (
      <div
        className="min-h-[100dvh] w-full max-w-7xl mx-auto px-2 sm:px-5 py-1.5 sm:py-3.5 flex flex-col justify-between lg:justify-start gap-1.5 lg:gap-4 relative"
        onClick={() => {
          if (!isDragging) {
            setSelectedShapeIdx(null);
          }
        }}
      >
        {/* Top Slim Capsule Header Bar (Desktop full telemetry controls + Mobile compact HUD) */}
        <header
          className={`w-full flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-4 py-1.5 sm:py-2 rounded-2xl ${themeCls.gameCard}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {isDesktop && (
              <div className="mr-1.5">
                <Block10Logo
                  paletteIndex={logoPaletteIndex}
                  onCyclePalette={handleCycleLogoPalette}
                  variant="compact"
                  styleTheme={effectiveStyleTheme}
                />
              </div>
            )}
            <button
              onClick={() => setShowResetConfirm(true)}
              className={`w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl transition-transform ${themeCls.gameIconBtn}`}
              aria-label={t('quitGame', lang)}
            >
              <Home size={18} />
            </button>
            <button
              onClick={() => setShowSettingsModal(true)}
              className={`w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl transition-transform ${themeCls.gameIconBtn}`}
              title={t('settingsTitle', lang)}
              aria-label={t('settingsTitle', lang)}
            >
              <Settings size={18} />
            </button>
            {isLevelMode && (
              <button
                onClick={() => {
                  setBriefingLevel(currentLevel);
                  setShowBriefingModal(true);
                }}
                className={`w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl text-sky-500 dark:text-sky-400 transition-transform ${themeCls.gameIconBtn}`}
                title={t('mechanicGuideTitle', lang)}
                aria-label={t('mechanicGuideTitle', lang)}
              >
                <HelpCircle size={18} />
              </button>
            )}
            {/* Desktop Chapter / Mode Pill */}
            {isDesktop && (
              <div className="inline-flex items-center gap-1.5 ml-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-700 dark:text-sky-300 text-xs font-extrabold">
                {isDailyMode ? (
                  <Calendar size={13} className="text-violet-500" />
                ) : (
                  <Sparkles size={13} className="text-amber-500" />
                )}
                {isLevelMode
                  ? `${t(currentLevel.chapterId, lang)} · ${t('level', lang)} ${currentLevel.label}${
                      currentLevel.formationName ? ` (${currentLevel.formationName[lang]})` : ''
                    }`
                  : isDailyMode
                  ? `${t('dailyChallengeTitle', lang)} · ${formatShortDateLabel(dailyDateKey)}`
                  : t('infiniteMode', lang)}
              </div>
            )}
          </div>

          {/* Mobile/Tablet Center Score Display */}
          {!isDesktop && (
            <div className="flex flex-col items-center min-w-0 flex-1 px-1 overflow-hidden">
              <span className="max-w-full truncate text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                {isLevelMode
                  ? `${t(currentLevel.chapterId, lang).split(/[：:]/)[0]} · ${t('level', lang)} ${currentLevel.label}`
                  : isDailyMode
                  ? `${lang === 'zh' ? '每日' : 'Daily'} · ${formatShortDateLabel(dailyDateKey)}`
                  : t('score', lang)}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-xl sm:text-3xl font-mono font-black tabular-nums text-slate-900 dark:text-white leading-none">
                  {score.toLocaleString()}
                </span>
                {comboCount > 1 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 text-[11px] font-mono font-black">
                    ×{comboCount}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Right Controls: Mobile Moves/Best + Theme Switcher | Desktop Gold Coins + Theme Switcher */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {isDesktop ? (
              <>
                <button
                  onClick={() => openCoinShop('items')}
                  className="gold-pill h-11 px-3.5 rounded-xl flex items-center gap-1.5 font-mono text-sm font-extrabold"
                >
                  <GoldCoinIcon size={18} />
                  <span>{formatItemDisplay(inventory.coins)}</span>
                </button>
                {renderThemeSwitcherPill(false, true)}
              </>
            ) : (
              <>
                {renderThemeSwitcherPill(true, true)}
                {/* Mobile/Tablet Moves or Best Pill */}
                <div
                  className={`flex flex-col items-end px-2 sm:px-3 py-1 rounded-xl min-w-[54px] sm:min-w-[70px] ${themeCls.gameSubSurface}`}
                >
                  {isMoveLimited ? (
                    <>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-none">
                        {t('moves', lang)}
                      </span>
                      <span
                        className={`text-base sm:text-lg font-mono font-black tabular-nums leading-tight ${
                          movesLeft <= 4 ? 'text-rose-500 animate-pulse' : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {movesLeft}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5 leading-none">
                        <Crown size={10} className="fill-amber-500" /> {t('best', lang)}
                      </span>
                      <span className="text-sm sm:text-base font-mono font-extrabold tabular-nums leading-tight text-slate-900 dark:text-white">
                        {currentBestScore.toLocaleString()}
                      </span>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Mobile/Tablet Compact Level 3-Crown Progress Strip */}
        {!isDesktop && isLevelMode && (
          <div className="w-full max-w-md mx-auto px-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-sky-600 dark:text-sky-300">
                {t(currentLevel.chapterId + '_rule', lang)}
              </span>
              <span className="flex items-center gap-1.5 font-mono font-bold tabular-nums shrink-0 text-slate-600 dark:text-slate-300">
                {[target1, target2, target3].map((val, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-0.5 ${
                      score >= val ? 'text-amber-500 dark:text-amber-300' : 'opacity-65'
                    }`}
                  >
                    <Crown size={12} className={score >= val ? 'fill-amber-400' : ''} />
                    {val.toLocaleString()}
                  </span>
                ))}
              </span>
            </div>
            <div className="relative h-2.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
              {[tickRatio1, tickRatio2].map((marker, i) => (
                <div
                  key={i}
                  className="absolute top-0 bottom-0 w-0.5 bg-white/80 dark:bg-slate-950/75"
                  style={{ left: `${marker * 100}%` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Mobile/Tablet Compact Daily 3-Medal Progress Strip */}
        {!isDesktop && isDailyMode && (
          <div className="w-full max-w-md mx-auto px-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 truncate font-semibold text-violet-600 dark:text-violet-300">
                <Flame size={12} className="fill-amber-500 text-amber-500 shrink-0" />
                {t('dailyStreakLabel', lang)} {dailyStore.streak}
              </span>
              <span className="flex items-center gap-1.5 font-mono font-bold tabular-nums shrink-0 text-slate-600 dark:text-slate-300">
                {dailyTargets.map((val, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-0.5 ${
                      score >= val ? 'text-amber-500 dark:text-amber-300' : 'opacity-65'
                    }`}
                  >
                    <Award size={12} className={score >= val ? 'fill-amber-400' : ''} />
                    {val.toLocaleString()}
                  </span>
                ))}
              </span>
            </div>
            <div className="relative h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-400 rounded-full"
                style={{ width: `${dailyProgressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Responsive 3-Column Arcade Workspace (Single Grid + Single Tray for 100% Exact Drag Refs!) */}
        <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-6 items-center">
          {/* LEFT TELEMETRY COLUMN (Mounted ONLY on Desktop ≥ 1024px — saves ~150 hidden DOM nodes on mobile!) */}
          {isDesktop && (
            <aside className="flex lg:col-span-3 flex-col gap-3.5 self-center">
            {/* Score & Combo Card */}
            <div className={`p-5 rounded-3xl flex flex-col gap-2.5 ${themeCls.gameCard}`}>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>{t('score', lang)}</span>
                {isLevelMode ? (
                  <span className="font-mono text-sky-600 dark:text-sky-400">
                    {t('goal', lang)} {target3.toLocaleString()}
                  </span>
                ) : isDailyMode ? (
                  <span className="font-mono text-violet-600 dark:text-violet-300">
                    {t('goal', lang)} {dailyTargets[2].toLocaleString()}
                  </span>
                ) : (
                  <span className="font-mono text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Crown size={12} className="fill-amber-500" /> {currentBestScore.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="text-4xl font-mono font-black tabular-nums text-slate-900 dark:text-white tracking-tight leading-none">
                {score.toLocaleString()}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border inline-flex items-center gap-1.5 ${
                    comboCount >= 1
                      ? 'bg-amber-400/20 border-amber-400/60 text-amber-600 dark:text-amber-300'
                      : 'bg-slate-500/10 border-slate-400/20 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span>Combo ×{Math.max(1, comboCount)}</span>
                  {comboCount >= 1 && (
                    <span className="inline-flex items-center gap-0.5" title={lang === 'zh' ? '連擊保持步數' : 'Combo grace turns'}>
                      {(cosmeticLoadout.pet === 'cinnamoroll' ? [0, 1, 2] : [0, 1]).map((dot) => (
                        <span
                          key={dot}
                          className={`w-1.5 h-1.5 rounded-full ${
                            dot < comboGrace ? 'bg-amber-400' : 'bg-slate-400/35'
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border ${
                    streak > 1
                      ? 'bg-rose-500/15 border-rose-400/50 text-rose-600 dark:text-rose-300'
                      : 'bg-slate-500/10 border-slate-400/20 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Streak ×{streak}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border inline-flex items-center gap-1 ${
                    isFeverActive
                      ? 'bg-amber-400/25 border-amber-400 text-amber-600 dark:text-amber-300'
                      : 'bg-violet-500/10 border-violet-400/25 text-violet-600 dark:text-violet-300'
                  }`}
                >
                  <Flame size={11} className={isFeverActive ? 'fill-amber-400 text-amber-500' : ''} />
                  {isFeverActive ? `${t('feverActive', lang)} · ${feverTurnsLeft}` : `${t('feverLabel', lang)} ${feverCharge}%`}
                </span>
              </div>
            </div>

            {/* Moves Left / Best Trophy Card */}
            <div className={`p-4 rounded-3xl flex items-center justify-between gap-3 ${themeCls.gameCard}`}>
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isMoveLimited
                      ? 'bg-sky-500/15 text-sky-500 border border-sky-400/30'
                      : 'bg-amber-500/15 text-amber-500 border border-amber-400/30'
                  }`}
                >
                  {isMoveLimited ? <RotateCw size={19} /> : <Crown size={19} className="fill-amber-500" />}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {isMoveLimited ? t('moves', lang) : t('best', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isDailyMode
                      ? lang === 'zh'
                        ? `${DAILY_CHALLENGE_MAX_MOVES} 步全域同盤`
                        : `${DAILY_CHALLENGE_MAX_MOVES}-move seeded run`
                      : isLevelMode
                      ? lang === 'zh'
                        ? '剩餘可用步數'
                        : 'Turns remaining'
                      : lang === 'zh'
                      ? '個人歷史最高'
                      : 'Personal best'}
                  </div>
                </div>
              </div>
              <div
                className={`px-3.5 py-1.5 rounded-xl font-mono text-2xl font-black tabular-nums ${
                  isMoveLimited && movesLeft <= 4
                    ? 'bg-rose-500/15 text-rose-500 animate-pulse border border-rose-400/40'
                    : isMoveLimited
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/30'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-400/30'
                }`}
              >
                {isMoveLimited ? movesLeft : currentBestScore.toLocaleString()}
              </div>
            </div>

            {/* 3-Medal Milestone Progress Card (Daily Challenge Mode) */}
            {isDailyMode && (
              <div className={`p-4 rounded-3xl flex flex-col gap-3 ${themeCls.gameCard}`}>
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-slate-800 dark:text-slate-100">{t('dailyChallengeTitle', lang)}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-amber-600 dark:text-amber-300">
                    <Flame size={12} className="fill-amber-400 text-amber-500" />
                    {earnedDailyMedalNow}/3 · {t('dailyStreakLabel', lang)} {dailyStore.streak}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {dailyTargets.map((val, i) => {
                    const reached = score >= val;
                    const medalKeys = ['dailyMedalBronze', 'dailyMedalSilver', 'dailyMedalGold'];
                    return (
                      <div
                        key={i}
                        className={`flex flex-col items-center py-1.5 px-1 rounded-xl border ${
                          reached
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-600 dark:text-amber-300'
                            : `${themeCls.gameSubSurface} text-slate-500 dark:text-slate-400`
                        }`}
                      >
                        <Award
                          size={15}
                          className={
                            reached
                              ? i === 2
                                ? 'text-amber-400 fill-amber-400'
                                : i === 1
                                ? 'text-slate-300 fill-slate-300'
                                : 'text-amber-700 fill-amber-600'
                              : 'opacity-40'
                          }
                        />
                        <span className="text-[10px] font-bold mt-0.5">{t(medalKeys[i], lang)}</span>
                        <span className="text-[11px] font-mono font-bold tabular-nums">
                          {val.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="relative h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-400 rounded-full transition-all duration-300"
                    style={{ width: `${dailyProgressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* 3-Crown Milestone Progress Card (Level Mode) */}
            {isLevelMode && (
              <div className={`p-4 rounded-3xl flex flex-col gap-3 ${themeCls.gameCard}`}>
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-slate-800 dark:text-slate-100">{t('crowns', lang)}</span>
                  <span className="font-mono text-amber-600 dark:text-amber-300">
                    {earnedCrownsNow} / 3
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[target1, target2, target3].map((val, i) => {
                    const reached = score >= val;
                    return (
                      <div
                        key={i}
                        className={`flex flex-col items-center py-1.5 px-1 rounded-xl border ${
                          reached
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-600 dark:text-amber-300'
                            : `${themeCls.gameSubSurface} text-slate-500 dark:text-slate-400`
                        }`}
                      >
                        <Crown
                          size={15}
                          className={reached ? 'text-amber-400 fill-amber-400' : 'opacity-40'}
                        />
                        <span className="text-[11px] font-mono font-bold tabular-nums mt-0.5">
                          {val.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="relative h-2.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                  {[tickRatio1, tickRatio2].map((m, i) => (
                    <div
                      key={i}
                      className="absolute top-0 bottom-0 w-0.5 bg-white/80 dark:bg-slate-950/75"
                      style={{ left: `${m * 100}%` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Active Chapter Special Mechanics Live Square Legend */}
            {isLevelMode && (legendSamples.length > 0 || currentLevel.gimmick === 'gravity') && (
              <div className={`p-4 rounded-3xl flex flex-col gap-3 ${themeCls.gameCard}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {t('chapterMechanicsTitle', lang)}
                  </span>
                  <button
                    onClick={() => {
                      setBriefingLevel(currentLevel);
                      setShowBriefingModal(true);
                    }}
                    className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    {t('mechanicGuideTitle', lang)}
                  </button>
                </div>

                {currentLevel.gimmick === 'gravity' ? (
                  <div
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl ${themeCls.gameSubSurface}`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-500 flex items-center justify-center shrink-0">
                      <ArrowDown size={16} className="animate-gravity-arrow" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                      {t('sample_gravity', lang)}
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {legendSamples.map((s, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 p-1.5 rounded-xl ${themeCls.gameSubSurface}`}
                      >
                        <div className="w-7 h-7 shrink-0">
                          <GridCell
                            color={s.color}
                            special={s.special}
                            hp={s.hp}
                            styleTheme={effectiveLoadout.blocks}
                          boardTheme={effectiveLoadout.board}
                            onClick={NOOP}
                            onMouseEnter={NOOP}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 leading-tight line-clamp-2">
                          {t(s.labelKey, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {/* Desktop Dedicated Large Companion Stage (100% outside board & tray — zero placement interference!) */}
            {effectiveLoadout.pet && (
              <div
                className={`p-4 rounded-3xl flex flex-col items-center gap-1 ${themeCls.gameCard}`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-full flex items-center justify-between text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1">
                  <span>{lang === 'zh' ? '陪伴寵物' : 'Companion'}</span>
                  <span className="text-[10px] font-semibold opacity-75">
                    {lang === 'zh' ? '點擊互動' : 'Tap to cheer'}
                  </span>
                </div>
                <InteractiveCornerPet
                  petId={effectiveLoadout.pet}
                  petSkin={resolveEquippedPetSkin(effectiveLoadout, effectiveLoadout.pet)}
                  lang={lang}
                  reaction={petReaction}
                  gazeContainerRef={petGazeRef}
                  placement="desktop-stage"
                  showSkillBadge={true}
                />
              </div>
            )}
          </aside>
          )}

          {/* CENTER PRIMARY STAGE: 100% CRISP SQUARE 10×10 BOARD */}
          <main className="lg:col-span-6 flex flex-col items-center justify-center w-full">
            {/* Mobile Dedicated Status + Sleek Non-Blocking Companion Perch ABOVE Board (Zero board/tray squeeze!) */}
            <div
              className={`w-full max-w-[396px] sm:max-w-[468px] lg:max-w-none flex items-end ${
                !isDesktop && effectiveLoadout.pet
                  ? 'justify-between min-h-[84px] sm:min-h-[96px] px-1.5 mb-1.5'
                  : 'justify-center h-6 sm:h-7 mb-0.5'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center min-h-[30px] pb-1">
                {specialToast ? (
                  <span className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/45 text-xs font-extrabold text-amber-600 dark:text-amber-300 flex items-center gap-1.5 animate-modal-enter">
                    <Sparkles size={13} /> {specialToast}
                  </span>
                ) : totalAnticipatedLines > 0 ? (
                  <span className="px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/45 text-xs font-extrabold text-amber-600 dark:text-amber-300">
                    {t('willClearLines', lang)} {totalAnticipatedLines} {t('linesUnit', lang)}
                  </span>
                ) : isFeverActive ? (
                  <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400 text-xs font-mono font-extrabold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                    <Flame size={13} className="fill-amber-400 text-amber-500" />
                    {t('feverActive', lang)} · {feverTurnsLeft}
                  </span>
                ) : hint !== null && !isDragging ? (
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1">
                    <Lightbulb size={13} /> {t('hint', lang)} · {t('checkBoard', lang)}
                  </span>
                ) : isLevelMode && currentLevel.gimmick === 'gravity' ? (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ArrowDown size={12} className="animate-gravity-arrow" />
                    {t('ch9_rule', lang)}
                  </span>
                ) : !isDesktop && effectiveLoadout.pet ? (
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-extrabold border inline-flex items-center gap-1 bg-white/70 dark:bg-slate-900/70"
                    style={{
                      borderColor: `${SANRIO_CHARACTER_META[effectiveLoadout.pet].accentHex}55`,
                      color: SANRIO_CHARACTER_META[effectiveLoadout.pet].accentHex,
                    }}
                  >
                    <span>✦</span>
                    <span>
                      {lang === 'zh'
                        ? SANRIO_CHARACTER_META[effectiveLoadout.pet].skillNameZh
                        : SANRIO_CHARACTER_META[effectiveLoadout.pet].skillNameEn}
                    </span>
                  </span>
                ) : null}
              </div>

              {!isDesktop && effectiveLoadout.pet && (
                <InteractiveCornerPet
                  petId={effectiveLoadout.pet}
                  petSkin={resolveEquippedPetSkin(effectiveLoadout, effectiveLoadout.pet)}
                  lang={lang}
                  reaction={petReaction}
                  gazeContainerRef={petGazeRef}
                  placement="mobile-perch"
                />
              )}
            </div>

            {/* 10x10 SQUARE BOARD CHASSIS (100% unobstructed placement grid!) */}
            <div className={is25D ? 'board-stage-25d' : ''}>
              <div
                className={`relative p-2 sm:p-3 lg:p-3.5 rounded-3xl touch-none ${themeCls.boardFrame} ${
                  is25D ? 'board-chassis-25d' : ''
                } ${isFeverActive ? 'fever-board-glow' : ''} ${
                  isBoardBumping ? 'animate-board-bump' : ''
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Slim Fever Energy Bar (Zero layout shift · 4px edge bar) */}
                <div
                  className="h-1 w-full rounded-full bg-slate-900/15 dark:bg-white/10 mb-1.5 overflow-hidden"
                  title={`${t('feverLabel', lang)}: ${isFeverActive ? `${feverTurnsLeft} turns` : `${feverCharge}%`}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isFeverActive
                        ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400'
                        : 'bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-400'
                    }`}
                    style={{ width: `${feverBarPercent}%` }}
                  />
                </div>

                {/* Floating Arcade Callout Banner (GPU transform+opacity only) */}
                {callout && (
                  <div
                    key={callout.id}
                    className="pointer-events-none absolute top-[18%] left-1/2 z-30 animate-callout-pop"
                  >
                    <div
                      className={`px-4 py-1.5 rounded-2xl border shadow-lg text-center whitespace-nowrap ${
                        callout.tone === 'gold'
                          ? 'bg-amber-400 text-amber-950 border-amber-200'
                          : callout.tone === 'violet'
                          ? 'bg-violet-600 text-white border-violet-300'
                          : callout.tone === 'emerald'
                          ? 'bg-emerald-500 text-white border-emerald-200'
                          : 'bg-sky-500 text-white border-sky-200'
                      }`}
                    >
                      <div className={`text-sm sm:text-base font-black tracking-wide leading-tight ${themeCls.displayFont}`}>
                        {callout.title}
                      </div>
                      {callout.subtitle && (
                        <div className="text-[11px] font-mono font-extrabold opacity-90">
                          {callout.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="relative">
                <div
                  ref={gridRef}
                  className="board-grid-size board-contain grid gap-[2.5px] sm:gap-[4px]"
                  style={{
                    gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                  }}
                  onMouseLeave={() => !isDragging && setHoverPos(null)}
                >
                  {grid.map((row, r) =>
                    row.map((cell, c) => {
                      const cellKey = r * BOARD_SIZE + c;
                      const isClearing = Boolean(
                        clearingRowSet?.has(r) || clearingColSet?.has(c)
                      );
                      const isPlacement = Boolean(placedSet?.has(cellKey));
                      const preview = previewMap.size > 0 ? previewMap.get(cellKey) : undefined;
                      const hintColor = hintMap.size > 0 ? hintMap.get(cellKey) : undefined;
                      const willClear = Boolean(
                        anticipatedRowSet?.has(r) || anticipatedColSet?.has(c)
                      );

                      let displayColor = cell.color;
                      let isGhost = false;
                      let isHint = false;
                      let isValid = true;

                      if (preview) {
                        if (!cell.color && cell.special !== 'stone') {
                          displayColor = preview.color;
                          isGhost = true;
                          isValid = preview.valid;
                        } else if (!preview.valid) {
                          isGhost = true;
                          isValid = false;
                        }
                      } else if (
                        hintColor &&
                        !cell.color &&
                        cell.special !== 'stone' &&
                        selectedShapeIdx === null &&
                        !isDragging
                      ) {
                        displayColor = hintColor;
                        isHint = true;
                      }

                      return (
                        <GridCell
                          key={cellKey}
                          row={r}
                          col={c}
                          color={displayColor}
                          special={cell.special}
                          hp={cell.hp}
                          isGhost={isGhost}
                          isHint={isHint}
                          isPlacement={isPlacement}
                          isClearing={isClearing}
                          isValid={isValid}
                          willClear={willClear}
                          styleTheme={effectiveLoadout.blocks}
                          boardTheme={effectiveLoadout.board}
                          uiMode={theme}
                          is25D={is25D}
                          onCellClick={stableCellClick}
                          onCellMouseEnter={stableCellMouseEnter}
                        />
                      );
                    })
                  )}
                </div>

                {/* GPU-Only Luminous Starlight Sweep Ribbons on Line Clear (Strictly outside 100-node grid!) */}
                {clearingLines && (
                  <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-xl">
                    {clearingLines.rows.map((r) => (
                      <div
                        key={`sweep-r-${r}`}
                        className="animate-clear-sweep-row absolute left-0 right-0 rounded-full"
                        style={{
                          top: `${r * 10 + 0.9}%`,
                          height: '8.2%',
                          background:
                            effectiveLoadout.blocks === 'nebula'
                              ? 'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.68) 18%, rgba(254,240,138,0.98) 50%, rgba(192,132,252,0.68) 82%, transparent 100%)'
                              : 'linear-gradient(90deg, transparent 0%, rgba(253,224,71,0.58) 16%, rgba(255,255,255,0.96) 50%, rgba(251,191,36,0.58) 84%, transparent 100%)',
                          boxShadow: '0 0 18px rgba(254,240,138,0.85)',
                        }}
                      />
                    ))}
                    {clearingLines.cols.map((c) => (
                      <div
                        key={`sweep-c-${c}`}
                        className="animate-clear-sweep-col absolute top-0 bottom-0 rounded-full"
                        style={{
                          left: `${c * 10 + 0.9}%`,
                          width: '8.2%',
                          background:
                            effectiveLoadout.blocks === 'nebula'
                              ? 'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.68) 18%, rgba(254,240,138,0.98) 50%, rgba(192,132,252,0.68) 82%, transparent 100%)'
                              : 'linear-gradient(180deg, transparent 0%, rgba(253,224,71,0.58) 16%, rgba(255,255,255,0.96) 50%, rgba(251,191,36,0.58) 84%, transparent 100%)',
                          boxShadow: '0 0 18px rgba(254,240,138,0.85)',
                        }}
                      />
                    ))}
                  </div>
                )}
                </div>

                {/* Daily Seeded Challenge Complete Overlay */}
                {isDailyMode && dailyResult && (
                  <div className="animate-modal-enter absolute inset-0 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl z-20 p-6 text-center">
                    <div className="flex gap-2.5 mb-3">
                      {[1, 2, 3].map((mIdx) => (
                        <Award
                          key={mIdx}
                          size={38}
                          className={
                            dailyResult.medal >= mIdx
                              ? mIdx === 3
                                ? 'text-amber-400 fill-amber-400'
                                : mIdx === 2
                                ? 'text-slate-300 fill-slate-300'
                                : 'text-amber-700 fill-amber-600'
                              : 'text-slate-300 dark:text-slate-700'
                          }
                        />
                      ))}
                    </div>
                    <h2 className={`text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-1 ${themeCls.displayFont}`}>
                      {t('dailyCompletedTitle', lang)}
                    </h2>
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono font-bold text-slate-600 dark:text-slate-300 mb-3">
                      <span>{formatShortDateLabel(dailyDateKey)}</span>
                      {dailyResult.isNewBest && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-600 dark:text-amber-300 font-extrabold">
                          {t('dailyNewBestTag', lang)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-600 dark:text-violet-300">
                        <Flame size={11} className="fill-amber-400 text-amber-500" />
                        {t('dailyStreakLabel', lang)} {dailyResult.streak}
                      </span>
                    </div>
                    <div className={`px-5 py-3 rounded-2xl mb-4 w-full max-w-xs ${themeCls.subSurface}`}>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {t('finalScore', lang)}
                      </div>
                      <div className="text-3xl font-mono font-black tabular-nums text-slate-900 dark:text-white">
                        {dailyResult.score.toLocaleString()}
                      </div>
                      {dailyResult.coinsEarned > 0 && (
                        <div className="mt-2 inline-flex items-center gap-1 gold-pill px-3 py-1 rounded-full text-xs font-mono font-extrabold">
                          <GoldCoinIcon size={13} /> +{dailyResult.coinsEarned}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2.5 w-full max-w-xs">
                      <button
                        onClick={() => startNewGame('daily')}
                        className={`min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm ${themeCls.primaryBtn}`}
                      >
                        <RefreshCw size={16} />
                        {t('dailyReplayBtn', lang)}
                      </button>
                      <button
                        onClick={() => setView('home')}
                        className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm ${themeCls.iconBtn}`}
                      >
                        <Home size={16} />
                        {t('backToMenu', lang)}
                      </button>
                    </div>
                  </div>
                )}

              {/* Level Victory Overlay */}
              {levelResult && levelResult.success && (
                <div className="animate-modal-enter absolute inset-0 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl z-20 p-6 text-center">
                  <div className="flex gap-2.5 mb-3">
                    {[1, 2, 3].map((i) => (
                      <Crown
                        key={i}
                        size={40}
                        className={
                          i <= levelResult.crowns
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_4px_12px_rgba(251,191,36,0.6)]'
                            : 'text-slate-300 dark:text-slate-700'
                        }
                      />
                    ))}
                  </div>
                  <h2 className={`text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-1 ${themeCls.displayFont}`}>
                    {t('levelCleared', lang)}
                  </h2>
                  <div className="flex items-center justify-center gap-2 text-sm font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200 mb-2">
                    <span>
                      {t('score', lang)} {score.toLocaleString()}
                    </span>
                    {levelResult.coinsEarned ? (
                      <span className="gold-pill px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-xs">
                        <GoldCoinIcon size={13} /> +{levelResult.coinsEarned}
                      </span>
                    ) : null}
                  </div>
                  {levelResult.moveBonus && (
                    <div className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400 mb-2">
                      {t('moveBonus', lang)}: +{levelResult.moveBonus.toLocaleString()}
                    </div>
                  )}
                  {levelResult.rewards && (
                    <div className="mb-4 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                      {t('rewardsClaimed', lang)}: {levelResult.rewards.join(' · ')}
                    </div>
                  )}
                  <div className="flex flex-col gap-2.5 w-full max-w-xs mt-1">
                    {nextLevelConfig && (
                      <button
                        onClick={() => startNewGame('level', nextLevelConfig)}
                        className={`min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm transition-all ${themeCls.primaryBtn}`}
                      >
                        {t('nextLevel', lang)} <ArrowRight size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => setView('level-select')}
                      className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${themeCls.iconBtn}`}
                    >
                      <ListOrdered size={16} /> {t('selectLevel', lang)}
                    </button>
                    <button
                      onClick={() => startNewGame('level', currentLevel)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white py-1.5"
                    >
                      {t('replay', lang)}
                    </button>
                  </div>
                </div>
              )}

              {/* Revive Prompt Overlay */}
              {showRevivePrompt && (
                <div className="animate-modal-enter absolute inset-0 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl z-30 p-6 text-center">
                  <HeartPulse size={48} className="text-rose-500 animate-pulse mb-3" />
                  <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1.5">
                    {t('outOfMoves', lang)}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-5 max-w-xs">
                    {t('revivePrompt', lang)}
                  </p>
                  <div className="flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      onClick={handleUseRevive}
                      disabled={!isDeveloper && inventory.revives <= 0}
                      className="w-full min-h-[48px] bg-gradient-to-b from-rose-500 to-rose-600 border-b-[4px] border-rose-800 active:border-b-0 active:translate-y-[3px] text-white rounded-xl font-extrabold text-sm disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                      <HeartPulse size={18} /> {t('useRevive', lang)} ({formatItemDisplay(inventory.revives)})
                    </button>
                    <button
                      onClick={() => {
                        setShowRevivePrompt(false);
                        setIsGameOver(true);
                        playLevelFailSound();
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white py-2"
                    >
                      {t('giveUp', lang)}
                    </button>
                  </div>
                </div>
              )}

              {/* Game Over Overlay */}
              {isGameOver && !levelResult && !dailyResult && !showRevivePrompt && (
                <div className="animate-modal-enter absolute inset-0 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl z-20 p-6 text-center">
                  {isNewHighScore ? (
                    <div className="flex flex-col items-center mb-2">
                      <Crown size={44} className="text-amber-400 fill-amber-400 drop-shadow" />
                      <span className="text-amber-500 dark:text-amber-300 font-black text-sm tracking-wider">
                        {t('newBest', lang)}!
                      </span>
                    </div>
                  ) : (
                    <AlertCircle size={42} className="text-rose-500 mb-2" />
                  )}

                  <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                    {isLevelMode ? t('levelFailed', lang) : t('gameOver', lang)}
                  </h2>

                  <div className={`px-5 py-3 rounded-2xl mb-4 w-full max-w-xs ${themeCls.subSurface}`}>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {t('finalScore', lang)}
                    </div>
                    <div className="text-3xl font-mono font-black tabular-nums text-slate-900 dark:text-white">
                      {score.toLocaleString()}
                    </div>
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 dark:border-white/10 grid grid-cols-3 gap-2 text-center font-mono">
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {t('statMaxCombo', lang)}
                        </div>
                        <div className="text-xs font-extrabold text-amber-600 dark:text-amber-300">
                          {maxCombo > 0 ? `×${maxCombo}` : '--'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {t('linesCleared', lang)}
                        </div>
                        <div className="text-xs font-extrabold text-sky-600 dark:text-sky-300">
                          {linesClearedTotal}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {t('statMovesPlayed', lang)}
                        </div>
                        <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                          {movesPlayed}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      onClick={handleUndo}
                      disabled={history.length === 0 || !hasCurrentItem('undos') || !!dailyResult}
                      className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm disabled:opacity-40 ${themeCls.iconBtn}`}
                    >
                      <RotateCcw size={16} />
                      {t('undoLastMove', lang)} ({formatItemDisplay(getCurrentInventory('undos'))})
                    </button>
                    <button
                      onClick={() => startNewGame(gameMode, currentLevel)}
                      className={`min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm ${themeCls.primaryBtn}`}
                    >
                      <RefreshCw size={16} />
                      {t('tryAgain', lang)}
                    </button>
                    <button
                      onClick={() => (isLevelMode ? setView('level-select') : setView('home'))}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white py-1.5"
                    >
                      {isLevelMode ? t('backToLevels', lang) : t('backToMenu', lang)}
                    </button>
                  </div>
                </div>
              )}

              {/* Quit Confirm Overlay */}
              {showResetConfirm && (
                <div className="animate-modal-enter absolute inset-0 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl z-30 p-6 text-center">
                  <h2 className="text-xl font-black text-slate-900 dark:text-white mb-1">
                    {t('quitGame', lang)}?
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                    {t('progressLost', lang)}
                  </p>
                  <div className="flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      onClick={() => startNewGame(gameMode, currentLevel)}
                      className={`min-h-[44px] rounded-xl font-extrabold text-sm ${themeCls.primaryBtn}`}
                    >
                      {t('restart', lang)}
                    </button>
                    <button
                      onClick={() => {
                        clearActiveGameSession();
                        activeSessionRef.current = null;
                        setView('home');
                      }}
                      className={`min-h-[44px] rounded-xl font-bold text-sm ${themeCls.iconBtn}`}
                    >
                      {t('exitToHome', lang)}
                    </button>
                    <button
                      onClick={() => setShowResetConfirm(false)}
                      className="min-h-[40px] text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      {t('cancel', lang)}
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </main>

          {/* RIGHT COMMAND COLUMN (Desktop) / BOTTOM THUMB-ZONE (Mobile & Tablet) */}
          <aside
            className="lg:col-span-3 w-full max-w-md lg:max-w-none mx-auto mt-1.5 lg:mt-0 flex flex-col gap-2 lg:gap-4 self-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Shape Tray (Immediately beneath board on Mobile order-1 + Desktop top right order-1!) */}
            <div className={`order-1 rounded-2xl lg:rounded-3xl p-0.5 lg:p-3 ${isDesktop ? themeCls.gameCard : ''}`}>
              {isDesktop && (
                <div className="flex items-center justify-between px-2 pb-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <span>{lang === 'zh' ? '方塊托盤' : 'Piece Tray'}</span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {lang === 'zh' ? '拖曳 · 點擊 · 暫存 (H)' : 'Drag · Tap · Hold (H)'}
                  </span>
                </div>
              )}
              <ShapeTray
                shapes={availableShapes}
                selectedIndex={selectedShapeIdx}
                draggingIndex={
                  isDragging && dragInfoRef.current?.hasDragged ? dragInfoRef.current.shapeIdx : null
                }
                isCancelHover={isCancelHover}
                isAnyDragging={isDragging}
                showHoldInTray={isDesktop}
                styleTheme={effectiveLoadout.blocks}
                uiMode={theme}
                onSelectShape={handleSelectShape}
                onDragStart={handleDragStart}
                trayRef={trayRef}
                compactDesktop={false}
                heldShape={heldShape}
                holdUsed={
                  holdUsedThisTurn ||
                  !!dailyResult ||
                  !!levelResult ||
                  isGameOver ||
                  showRevivePrompt ||
                  !!clearingLines ||
                  showResetConfirm
                }
                onHoldSwap={handleHoldSwap}
                holdLabel={t('holdSlot', lang)}
              />
            </div>

            {/* Tactical Hold (Mobile Only) + 4 Tactical Power-Up Tools */}
            <div className={`order-2 lg:p-4 lg:rounded-3xl ${isDesktop ? themeCls.gameCard : ''}`}>
              {isDesktop && (
                <div className="flex items-center justify-between mb-3 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <span>{lang === 'zh' ? '戰術道具' : 'Power-Ups'}</span>
                  <button
                    onClick={() => openCoinShop('items')}
                    className="text-[11px] font-bold text-amber-600 dark:text-amber-300 hover:underline"
                  >
                    +{lang === 'zh' ? '金幣商店' : 'Shop'}
                  </button>
                </div>
              )}
              <div
                className={`grid ${
                  isDesktop ? 'lg:grid-cols-2' : 'grid-cols-5'
                } gap-1.5 sm:gap-2 lg:gap-2.5 ${isDragging ? 'pointer-events-none' : ''}`}
              >
                {/* Dedicated Mobile Hold Slot Button (safely below ShapeTray to eliminate accidental Hold when dragging pieces!) */}
                {!isDesktop && (
                  <button
                    type="button"
                    onClick={handleHoldSwap}
                    disabled={
                      holdUsedThisTurn ||
                      isDragging ||
                      !!dailyResult ||
                      !!levelResult ||
                      isGameOver ||
                      showRevivePrompt ||
                      !!clearingLines ||
                      showResetConfirm ||
                      (selectedShapeIdx === null && !heldShape)
                    }
                    className={`relative h-10 sm:h-11 px-1.5 rounded-xl border-b-[3px] active:border-b-0 active:translate-y-[2px] disabled:opacity-40 flex items-center justify-center gap-1 text-[11px] sm:text-xs font-extrabold transition-all shadow-sm ${
                      heldShape
                        ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-amber-950 border-amber-700'
                        : 'bg-slate-800/85 dark:bg-slate-800 text-amber-300 border-slate-950'
                    }`}
                    aria-label={t('holdAction', lang)}
                    title={holdUsedThisTurn ? t('holdLocked', lang) : t('holdHint', lang)}
                  >
                    {heldShape ? (
                      <>
                        <ShapeRenderer
                          matrix={heldShape.matrix}
                          color={heldShape.color}
                          cellSize={
                            Math.max(heldShape.matrix.length, heldShape.matrix[0].length) >= 5
                              ? 4.5
                              : Math.max(heldShape.matrix.length, heldShape.matrix[0].length) === 4
                              ? 5.5
                              : Math.max(heldShape.matrix.length, heldShape.matrix[0].length) === 3
                              ? 6.5
                              : 8
                          }
                          styleTheme={effectiveLoadout.blocks}
                          uiMode={theme}
                        />
                        {holdUsedThisTurn && <Lock size={9} className="shrink-0 opacity-80" />}
                      </>
                    ) : (
                      <>
                        {holdUsedThisTurn ? (
                          <Lock size={12} className="shrink-0" />
                        ) : (
                          <ArrowLeftRight size={13} className="shrink-0" />
                        )}
                        <span className="truncate">{t('holdSlot', lang)}</span>
                      </>
                    )}
                  </button>
                )}
                {/* Undo */}
                <button
                  onClick={handleUndo}
                  disabled={
                    history.length === 0 ||
                    !!clearingLines ||
                    showResetConfirm ||
                    !hasCurrentItem('undos') ||
                    !!levelResult ||
                    !!dailyResult ||
                    showRevivePrompt
                  }
                  className="relative h-10 sm:h-11 lg:h-12 px-2 sm:px-2.5 rounded-xl bg-gradient-to-b from-blue-500 to-blue-600 hover:brightness-105 text-white border-b-[3px] border-blue-800 active:border-b-0 active:translate-y-[2px] disabled:opacity-35 disabled:grayscale flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all shadow-sm"
                  title={t('undo', lang)}
                >
                  <RotateCcw size={15} />
                  <span className="hidden lg:inline">{t('undo', lang)}</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-black/25 font-mono text-[11px] sm:text-xs font-extrabold tabular-nums">
                    {formatItemDisplay(getCurrentInventory('undos'))}
                  </span>
                </button>

                {/* Rotate */}
                <button
                  onClick={handleRotate}
                  disabled={
                    selectedShapeIdx === null ||
                    !!clearingLines ||
                    showResetConfirm ||
                    isGameOver ||
                    !hasCurrentItem('rotators') ||
                    !!levelResult ||
                    !!dailyResult ||
                    showRevivePrompt
                  }
                  className="relative h-10 sm:h-11 lg:h-12 px-2 sm:px-2.5 rounded-xl bg-gradient-to-b from-violet-500 to-purple-600 hover:brightness-105 text-white border-b-[3px] border-purple-900 active:border-b-0 active:translate-y-[2px] disabled:opacity-35 disabled:grayscale flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all shadow-sm"
                  title={t('rotate', lang)}
                >
                  <RotateCw size={15} />
                  <span className="hidden lg:inline">{t('rotate', lang)}</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-black/25 font-mono text-[11px] sm:text-xs font-extrabold tabular-nums">
                    {formatItemDisplay(getCurrentInventory('rotators'))}
                  </span>
                </button>

                {/* Refresh / Shuffle */}
                <button
                  onClick={handleRefresh}
                  disabled={
                    !!clearingLines ||
                    showResetConfirm ||
                    isGameOver ||
                    !hasCurrentItem('refreshes') ||
                    !!levelResult ||
                    !!dailyResult ||
                    showRevivePrompt
                  }
                  className="relative h-10 sm:h-11 lg:h-12 px-2 sm:px-2.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:brightness-105 text-white border-b-[3px] border-emerald-800 active:border-b-0 active:translate-y-[2px] disabled:opacity-35 disabled:grayscale flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all shadow-sm"
                  title={t('shuffle', lang)}
                >
                  <Shuffle size={15} />
                  <span className="hidden lg:inline">{t('shuffle', lang)}</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-black/25 font-mono text-[11px] sm:text-xs font-extrabold tabular-nums">
                    {formatItemDisplay(getCurrentInventory('refreshes'))}
                  </span>
                </button>

                {/* Hint (Pure 24K Gold!) */}
                <button
                  onClick={handleHint}
                  disabled={
                    isGameOver ||
                    availableShapes.length === 0 ||
                    showResetConfirm ||
                    !!clearingLines ||
                    !!levelResult ||
                    !!dailyResult ||
                    showRevivePrompt ||
                    (!hasCurrentItem('hints') && !hasKittyFreeHint)
                  }
                  className="gold-btn relative h-10 sm:h-11 lg:h-12 px-2 sm:px-2.5 rounded-xl disabled:opacity-35 disabled:grayscale flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all"
                  title={
                    hasKittyFreeHint
                      ? lang === 'zh'
                        ? '凱蒂貓蝴蝶結祝福：本次提示免費！'
                        : 'Hello Kitty Ribbon Hint: Free!'
                      : t('hint', lang)
                  }
                >
                  <Lightbulb size={15} />
                  <span className="hidden lg:inline">{t('hint', lang)}</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-amber-950/20 font-mono text-[11px] sm:text-xs font-extrabold tabular-nums">
                    {hasKittyFreeHint
                      ? lang === 'zh'
                        ? '免費'
                        : 'FREE'
                      : formatItemDisplay(getCurrentInventory('hints'))}
                  </span>
                </button>
              </div>
            </div>

            {/* Desktop Inline Luxury Carved Rosewood Wooden Fish Mini Dock (Mounted ONLY on Desktop!) */}
            {isDesktop && (
              <div className="order-3">
                <WoodenFishWidget
                  merit={merit}
                  unconvertedMerit={unconvertedMerit}
                  autoTap={woodenFishAutoTap}
                  autoConvert={woodenFishAutoConvert}
                  bgSound={woodenFishBgSound}
                  isOnlineActive={isOnlineActive}
                  isSignedIn={Boolean(authUser)}
                  lastAutoPulse={lastAutoPulse}
                  lastCoinPulse={lastCoinPulse}
                  onToggleAutoTap={() => {
                    if (!authUser) {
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
                  styleTheme={effectiveStyleTheme}
                  inlineCard={true}
                  compactCorner={false}
                />
              </div>
            )}
          </aside>
        </div>

        {/* Floating Dragged Shape (rAF-coalesced 1:1 pointer tracking + scale, zero filter blur!) */}
        <div
          ref={floatingShapeRef}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            transformOrigin: 'center center',
            transform: 'translate3d(0,0,0)',
            willChange: isDragging ? 'transform' : 'auto',
            contain: 'layout style',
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
                styleTheme={effectiveLoadout.blocks}
                uiMode={theme}
                isDraggingFloating={true}
              />
            )}
        </div>
      </div>
    );
  };

  return (
    <div className="app-canvas overflow-x-hidden text-slate-900 dark:text-slate-100">
      {view !== 'gacha' && (
        <AnimatedSceneBackdrop
          bgTheme={effectiveLoadout.background}
          uiMode={theme}
          viewMode={view === 'game' ? 'game' : view === 'landing' ? 'landing' : 'home'}
        />
      )}
      <div className="relative z-10 min-h-[100dvh]">
        {view === 'landing' && (
        <LandingView
          lang={lang}
          styleTheme={effectiveStyleTheme}
          logoPaletteIndex={logoPaletteIndex}
          onCycleLogoPalette={handleCycleLogoPalette}
          isSignedIn={Boolean(authUser)}
          isDeveloper={isDeveloper}
          profile={playerProfile}
          myAvatarUrl={myAvatarUrl}
          totalCrowns={totalCrowns}
          authBusy={authBusy}
          authError={authError}
          onGoogleSignIn={() => handleGoogleSignIn(true)}
          onEnterAsGuest={() => setView('home')}
          onEnterLobby={() => setView('home')}
          onOpenOnboarding={() => {
            pendingEnterAfterSignInRef.current = true;
            setShowAccountModal(true);
          }}
          onSignOut={handleSignOut}
          onOpenChangelog={handleOpenChangelogManually}
          onOpenBugReport={openBugReportModal}
        />
      )}
      {view === 'home' && renderHome()}
      {view === 'leaderboard' && (
        <Suspense
          fallback={
            <div className="min-h-[100dvh] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
              {lang === 'zh' ? '載入排行榜...' : 'Loading Leaderboard...'}
            </div>
          }
        >
          <LeaderboardView
            lang={lang}
            profile={playerProfile}
            isDeveloper={isDeveloper}
            localScores={isDeveloper ? [] : localLeaderboard}
            friendships={friendships}
            incomingRequests={incomingFriendRequests}
            outgoingRequests={outgoingFriendRequests}
            onBack={() => setView('home')}
            onOpenAccount={() => setShowAccountModal(true)}
            onClearLocalScores={clearLocalLeaderboard}
          />
        </Suspense>
      )}
      {view === 'friends' && (
        <Suspense
          fallback={
            <div className="min-h-[100dvh] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
              {lang === 'zh' ? '載入好友名單...' : 'Loading Friends...'}
            </div>
          }
        >
          <FriendsView
            lang={lang}
            profile={playerProfile}
            friendships={friendships}
            incomingRequests={incomingFriendRequests}
            outgoingRequests={outgoingFriendRequests}
            onBack={() => setView('home')}
            onOpenAccount={() => setShowAccountModal(true)}
          />
        </Suspense>
      )}
      {view === 'world-select' && renderWorldSelect()}
      {view === 'chapter-select' && renderChapterSelect()}
      {view === 'level-select' && renderLevelSelect()}
      {view === 'souvenirs' && renderSouvenirs()}
      {view === 'gacha' && (
        <Suspense
          fallback={
            <div className="min-h-[100dvh] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
              {lang === 'zh' ? '載入星願轉蛋機館...' : 'Loading Capsule Pavilion...'}
            </div>
          }
        >
          <SanrioGachaView
            onBack={() => setView('home')}
            lang={lang}
            uiMode={theme}
            styleTheme={effectiveStyleTheme}
            store={gachaStore}
            coins={inventory.coins}
            isDeveloper={isDeveloper}
            initialPool={gachaInitialPool}
            initialTab={gachaInitialTab}
            onSelectPool={handleSelectGachaPool}
            onSpinPool={handleSpinGachaPool}
            onClaimMission={handleClaimGachaMission}
            onExchangeCoinTicket={handleExchangeCoinTicket}
            onEquipCharacterSet={handleEquipSanrioCharacterSet}
            onEquipAllStarsSet={applyAllStarsCollectorSet}
            onOpenCompanionStudio={openCompanionStudio}
            onOpenCalendar={() => {
              setView('home');
              setShowCalendar(true);
            }}
          />
        </Suspense>
      )}
      {view === 'game' && renderGame()}

      {/* Pinned Corner Wooden Fish Merit Mini-Game (only mounted on screens where corner dock is visible!) */}
      {view !== 'landing' && view !== 'game' && view !== 'home' && view !== 'gacha' && (
        <WoodenFishWidget
          merit={merit}
          unconvertedMerit={unconvertedMerit}
          autoTap={woodenFishAutoTap}
          autoConvert={woodenFishAutoConvert}
          bgSound={woodenFishBgSound}
          isOnlineActive={isOnlineActive}
          isSignedIn={Boolean(authUser)}
          lastAutoPulse={lastAutoPulse}
          lastCoinPulse={lastCoinPulse}
          onToggleAutoTap={() => {
            if (!authUser) {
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
          styleTheme={effectiveStyleTheme}
          elevateOnMobile={false}
          compactCorner={true}
        />
      )}

      {/* Cosmetics Wardrobe Modal (Pure Cosmetics Only: Themes, Backdrops, Boards, Blocks, Pets + All-Stars Collector Set) */}
      {showWardrobe && (
        <Suspense fallback={null}>
          <ThemeWardrobeModal
            isOpen={showWardrobe}
            initialTab={wardrobeTab}
            onClose={() => {
              setShowWardrobe(false);
              setPreviewLoadout(null);
            }}
            lang={lang}
            uiMode={theme}
            loadout={cosmeticLoadout}
            previewLoadout={previewLoadout}
            unlockedCosmetics={unlockedCosmetics}
            coins={inventory.coins}
            isDeveloper={isDeveloper}
            completedSanrioCount={completedSanrioCount}
            onSelectFullBasicTheme={handleSelectFullBasicTheme}
            onSelectSanrioSet={applySanrioCharacterSet}
            onSelectAllStarsSet={applyAllStarsCollectorSet}
            onBuyBasicTheme={handleBuyBasicTheme}
            onEquipSlot={handleEquipCosmeticSlot}
            onSetPreviewLoadout={setPreviewLoadout}
            onOpenSanrioGacha={handleOpenSanrioGacha}
            onOpenCompanionStudio={openCompanionStudio}
          />
        </Suspense>
      )}

      {/* Dedicated Extensible Companion Characters & Costumes Studio */}
      {showCompanionStudio && (
        <Suspense fallback={null}>
          <CompanionStudioModal
            isOpen={showCompanionStudio}
            initialCharId={studioInitialChar}
            initialSkin={studioInitialSkin}
            onClose={() => setShowCompanionStudio(false)}
            lang={lang}
            uiMode={theme}
            loadout={cosmeticLoadout}
            unlockedCosmetics={unlockedCosmetics}
            isDeveloper={isDeveloper}
            completedSanrioCount={completedSanrioCount}
            onEquipPet={(petId) => handleEquipCosmeticSlot('pet', petId)}
            onEquipCharSkin={handleEquipCharPetSkin}
            onApplySkinToAll={handleApplyPetSkinToAll}
            onOpenSanrioGacha={handleOpenSanrioGacha}
          />
        </Suspense>
      )}

      {/* Gold Coin Shop Modal (Power-Up Supplies & Gold-Coin Basic Themes Only) */}
      {showCoinShop && (
        <Suspense fallback={null}>
          <CoinShopModal
            isOpen={showCoinShop}
            initialTab={coinShopTab}
            onClose={() => setShowCoinShop(false)}
            lang={lang}
            uiMode={theme}
            loadout={cosmeticLoadout}
            unlockedCosmetics={unlockedCosmetics}
            inventory={inventory}
            isDeveloper={isDeveloper}
            onBuyItem={handleBuyItem}
            onBuyBasicTheme={handleBuyBasicTheme}
            onSelectFullBasicTheme={handleSelectFullBasicTheme}
            formatItemDisplay={formatItemDisplay}
          />
        </Suspense>
      )}

      {/* Official Reward Mailbox Modal */}
      {showMailbox && (
        <Suspense fallback={null}>
          <MailboxModal
            isOpen={showMailbox}
            onClose={() => setShowMailbox(false)}
            lang={lang}
            uiMode={theme}
            styleTheme={effectiveStyleTheme}
            isSignedIn={Boolean(authUser)}
            mails={mailboxItems}
            onClaimMail={handleClaimMail}
            onClaimAll={handleClaimAllMails}
            onOpenAccount={() => {
              setShowMailbox(false);
              openAccountModal('profile');
            }}
          />
        </Suspense>
      )}

      {/* Auto-Popup Official Unread Reward Mail Alert */}
      {showMailAlertPopup && unclaimedMails.length > 0 && view !== 'landing' && view !== 'game' && (
        <div className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400/70 shadow-2xl p-5 sm:p-6 relative overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMailAlertPopup(false)}
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center hover:brightness-95"
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 mb-3 pr-8">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 via-amber-500 to-orange-500 text-white flex items-center justify-center shadow-lg shrink-0">
                <Mail size={24} />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-black uppercase tracking-wider">
                  {lang === 'zh' ? '官方獎勵送達' : 'Official Mail Delivered'}
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {lang === 'zh'
                    ? `你有 ${unclaimedMails.length} 件未領取的官方獎勵郵件！`
                    : `You have ${unclaimedMails.length} unclaimed mail reward(s)!`}
                </h3>
              </div>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto visible-scrollbar pr-1 mb-4">
              {unclaimedMails.map((mail) => (
                <div
                  key={`alert-mail-${mail.id}`}
                  className="p-2.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/50 dark:border-amber-500/30 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {lang === 'zh' ? mail.titleZh : mail.titleEn}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                      {lang === 'zh' ? mail.bodyZh : mail.bodyEn}
                    </div>
                  </div>
                  <Gift size={16} className="text-amber-500 shrink-0 mt-0.5" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowMailAlertPopup(false);
                  setShowMailbox(true);
                }}
                className="h-11 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-white/[0.08] text-slate-800 dark:text-slate-100 font-extrabold text-xs sm:text-sm hover:brightness-95 active:scale-95 transition-all"
              >
                {lang === 'zh' ? '查看信箱詳情' : 'Open Mailbox'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClaimAllMails();
                  setShowMailAlertPopup(false);
                }}
                className="h-11 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-black text-xs sm:text-sm shadow-md hover:brightness-105 active:scale-95 transition-all"
              >
                {lang === 'zh' ? '一鍵全部領取' : 'Claim All Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Level Chapter Mechanic Briefing Modal */}
      {showBriefingModal && (
        <Suspense fallback={null}>
          <ChapterBriefingModal
            level={briefingLevel}
            isOpen={showBriefingModal}
            lang={lang}
            styleTheme={effectiveStyleTheme}
            onStart={handleCloseBriefing}
          />
        </Suspense>
      )}

      {/* Account, Sequential Player ID & Profile Title Modal */}
      {showAccountModal && (
        <Suspense fallback={null}>
          <AccountModal
            isOpen={showAccountModal}
            initialTab={accountModalTab}
            isOnboarding={isOnboardingProfile}
            isSignedIn={Boolean(authUser)}
            isDeveloper={isDeveloper}
            profile={playerProfile}
            currentAvatarUrl={myAvatarUrl}
            equippedTitle={cosmeticLoadout.title ?? null}
            unlockedCosmetics={unlockedCosmetics}
            totalCrowns={totalCrowns}
            merit={merit}
            activeBestScore={
              isDeveloper
                ? 0
                : Math.max(
                    cloudBestScore,
                    localLeaderboard.length > 0 ? localLeaderboard[0].score : 0
                  )
            }
            souvenirCount={unlockedSouvenirs.length}
            allSanrioComplete={allSanrioComplete}
            cloudSyncStatus={cloudSyncStatus}
            lastSyncedAt={lastSyncedAt}
            lang={lang}
            authBusy={authBusy}
            authError={authError}
            onClose={() => {
              setShowAccountModal(false);
              setAccountModalTab('profile');
              setAuthError(null);
            }}
            onEquipTitle={(titleId) => {
              setCosmeticLoadout((prev) => ({ ...prev, title: titleId }));
              setPreviewLoadout(null);
            }}
            onOpenSanrioGacha={() => {
              setShowAccountModal(false);
              handleOpenSanrioGacha(undefined, 'collector');
            }}
            onForceCloudSync={handleForceCloudSync}
            onGoogleSignIn={() => handleGoogleSignIn(false)}
            onCreateProfile={handleCreateProfile}
            onUpdateProfile={handleUpdateProfile}
            onSignOut={handleSignOut}
          />
        </Suspense>
      )}

      {/* Audio Volume & Placement Settings Modal (Zero Duplicate Theme Shortcut) */}
      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
            lang={lang}
            theme={theme}
            styleTheme={effectiveStyleTheme}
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
            isDeveloper={isDeveloper}
            onOpenBugReport={openBugReportModal}
          />
        </Suspense>
      )}

      {/* Player Bug Report Box & Developer Cloud Admin Inbox */}
      {showBugReportModal && (
        <Suspense fallback={null}>
          <BugReportModal
            isOpen={showBugReportModal}
            onClose={() => setShowBugReportModal(false)}
            lang={lang}
            styleTheme={effectiveStyleTheme}
            isDeveloper={isDeveloper}
            profile={playerProfile}
            currentView={view}
            loadout={effectiveLoadout}
            initialTab={bugReportInitialTab}
          />
        </Suspense>
      )}

      {/* Auto-Popup & Corner-Accessible Update Changelog Modal */}
      {showChangelog && (
        <Suspense fallback={null}>
          <ChangelogModal
            isOpen={showChangelog}
            onClose={handleCloseChangelog}
            lang={lang}
            styleTheme={effectiveStyleTheme}
            showDontShowOption={changelogAutoMode}
          />
        </Suspense>
      )}
      </div>
    </div>
  );
};

export default App;
