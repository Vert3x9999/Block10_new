import {
  BOARD_SIZE,
  DAILY_MEDAL_COINS,
  DAILY_MEDAL_TARGETS,
  SHAPE_COLORS,
  SHAPES_TIER_1,
  SHAPES_TIER_2,
  SHAPES_TIER_3,
} from '../constants';
import {
  DailyChallengeRecord,
  DailyChallengeStore,
  GridType,
  ShapeDefinition,
  ShapeObj,
} from '../types';
import { canShapeFitAnywhere, createEmptyGrid, isCellFilled } from './gameLogic';
import { ALLSTARS_8_COLORS, SANRIO_BALANCED_COLOR_BUCKETS } from './sanrioBlockIcons';

const DAILY_STORAGE_KEY = 'blockfit-daily-challenge-v1';

/** Returns local calendar YYYY-MM-DD key so every player gets the same seed on that day. */
export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDateLabel(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[1]}/${parts[2]}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const prev = new Date(y, m - 1, d - 1);
  return getTodayDateKey(prev);
}

/** Deterministic FNV-1a 32-bit string hash */
export function hashStringToSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fast deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic daily tactical 10x10 opening grid:
 * - 2 symmetrical Prism (2×) modifier wells
 * - 1 tactical Bomb core in the central 4x4 ring
 * - 4–6 symmetrical starter blocks for immediate clearing angles
 */
export function createDailyGrid(dateKey: string): GridType {
  const grid = createEmptyGrid();
  const rng = createSeededRng(hashStringToSeed(`block10-daily-board-${dateKey}`));

  // 2 symmetrical Prism 2x wells
  const prismPairs: [{ r: number; c: number }, { r: number; c: number }][] = [
    [{ r: 2, c: 2 }, { r: 7, c: 7 }],
    [{ r: 2, c: 7 }, { r: 7, c: 2 }],
    [{ r: 1, c: 4 }, { r: 8, c: 5 }],
    [{ r: 4, c: 1 }, { r: 5, c: 8 }],
  ];
  const prismChoice = prismPairs[Math.floor(rng() * prismPairs.length)];
  prismChoice.forEach((p) => {
    grid[p.r][p.c] = { color: null, special: 'prism' };
  });

  // 1 tactical center bomb core
  const bombSpots = [
    { r: 4, c: 4 },
    { r: 4, c: 5 },
    { r: 5, c: 4 },
    { r: 5, c: 5 },
  ];
  const bombPos = bombSpots[Math.floor(rng() * bombSpots.length)];
  grid[bombPos.r][bombPos.c] = { color: '#ef4444', special: 'bomb' };

  // 2–3 symmetrical color starter pairs
  const pairCount = 2 + Math.floor(rng() * 2);
  let placed = 0;
  let attempts = 0;
  while (placed < pairCount && attempts < 24) {
    attempts++;
    const r = 1 + Math.floor(rng() * 4);
    const c = 1 + Math.floor(rng() * 8);
    const mr = BOARD_SIZE - 1 - r;
    const mc = BOARD_SIZE - 1 - c;
    if (
      (r === mr && c === mc) ||
      isCellFilled(grid[r][c]) ||
      grid[r][c].special ||
      isCellFilled(grid[mr][mc]) ||
      grid[mr][mc].special
    ) {
      continue;
    }
    const color = SHAPE_COLORS[Math.floor(rng() * SHAPE_COLORS.length)];
    grid[r][c] = { color };
    grid[mr][mc] = { color };
    placed++;
  }

  return grid;
}

/**
 * Generates a deterministic 3-piece tray sequence keyed by (dateKey, dealIndex)
 * with board-fit safety so every player worldwide faces the exact same fair puzzle cadence.
 */
export function generateDailyDeal(
  dateKey: string,
  dealIndex: number,
  grid: GridType,
  equalAll8Colors = false
): ShapeObj[] {
  const rng = createSeededRng(hashStringToSeed(`block10-daily-${dateKey}-deal-${dealIndex}`));
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const bucketOrder = [0, 1, 2];
  for (let i = bucketOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [bucketOrder[i], bucketOrder[j]] = [bucketOrder[j], bucketOrder[i]];
  }
  const makeShape = (matrix: ShapeDefinition, slotIdx: number): ShapeObj => {
    let color: string;
    if (equalAll8Colors) {
      const flatIdx = dealIndex * 3 + slotIdx;
      const cycle = Math.floor(flatIdx / ALLSTARS_8_COLORS.length);
      const posInCycle = flatIdx % ALLSTARS_8_COLORS.length;
      const bagRng = createSeededRng(hashStringToSeed(`block10-daily-${dateKey}-all8-cycle-${cycle}`));
      const bag = [...ALLSTARS_8_COLORS];
      for (let k = bag.length - 1; k > 0; k--) {
        const j = Math.floor(bagRng() * (k + 1));
        [bag[k], bag[j]] = [bag[j], bag[k]];
      }
      color = bag[posInCycle];
    } else {
      const bucket = SANRIO_BALANCED_COLOR_BUCKETS[bucketOrder[slotIdx % 3]];
      color = pick(bucket);
    }
    return {
      id: `d-${dealIndex}-${slotIdx}-${Math.floor(rng() * 1e6).toString(36)}`,
      matrix,
      color,
    };
  };

  let filledCount = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isCellFilled(grid[r][c])) filledCount++;
    }
  }
  const fillRatio = filledCount / (BOARD_SIZE * BOARD_SIZE);

  const shapes: ShapeObj[] = [];
  // Always ensure 1 agile Tier-1 piece (2 if crowded)
  const smallCount = fillRatio >= 0.58 ? 2 : 1;
  for (let i = 0; i < smallCount; i++) {
    shapes.push(makeShape(pick(SHAPES_TIER_1), i));
  }

  let hasLarge = false;
  while (shapes.length < 3) {
    const roll = rng();
    const slot = shapes.length;
    if (roll < 0.56) {
      shapes.push(makeShape(pick(SHAPES_TIER_1), slot));
    } else if (roll < 0.88 || hasLarge || fillRatio >= 0.6) {
      shapes.push(makeShape(pick(SHAPES_TIER_2), slot));
    } else {
      const candidate = pick(SHAPES_TIER_3);
      if (canShapeFitAnywhere(grid, candidate)) {
        shapes.push(makeShape(candidate, slot));
        hasLarge = true;
      } else {
        shapes.push(makeShape(pick(SHAPES_TIER_2), slot));
      }
    }
  }

  // Deterministic Fisher-Yates shuffle
  for (let i = shapes.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shapes[i], shapes[j]] = [shapes[j], shapes[i]];
  }

  // Guarantee at least 1 shape fits if any space exists
  if (filledCount < BOARD_SIZE * BOARD_SIZE) {
    const anyFits = shapes.some((s) => canShapeFitAnywhere(grid, s.matrix));
    if (!anyFits) {
      const rescue = SHAPES_TIER_1.filter((m) => canShapeFitAnywhere(grid, m));
      shapes[0] = makeShape(rescue.length > 0 ? pick(rescue) : [[1]], 0);
    }
  }

  return shapes;
}

export function getDailyMedalForScore(score: number): 0 | 1 | 2 | 3 {
  if (score >= DAILY_MEDAL_TARGETS[2]) return 3;
  if (score >= DAILY_MEDAL_TARGETS[1]) return 2;
  if (score >= DAILY_MEDAL_TARGETS[0]) return 1;
  return 0;
}

export function loadDailyChallengeStore(): DailyChallengeStore {
  if (typeof window === 'undefined') {
    return { streak: 0, lastCompletedDate: null, records: {} };
  }
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return { streak: 0, lastCompletedDate: null, records: {} };
    const parsed = JSON.parse(raw) as Partial<DailyChallengeStore>;
    const streak =
      typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) && parsed.streak >= 0
        ? Math.floor(parsed.streak)
        : 0;
    const lastCompletedDate =
      typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null;
    const records =
      parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
    return { streak, lastCompletedDate, records };
  } catch {
    return { streak: 0, lastCompletedDate: null, records: {} };
  }
}

export function saveDailyChallengeStore(store: DailyChallengeStore): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep only the most recent 30 days to keep localStorage tiny
    const sortedKeys = Object.keys(store.records).sort().slice(-30);
    const trimmedRecords: Record<string, DailyChallengeRecord> = {};
    sortedKeys.forEach((k) => {
      trimmedRecords[k] = store.records[k];
    });
    const compact: DailyChallengeStore = {
      streak: store.streak,
      lastCompletedDate: store.lastCompletedDate,
      records: trimmedRecords,
    };
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage errors
  }
}

export function recordDailyChallengeResult(
  dateKey: string,
  score: number,
  persist = true,
  baseStore?: DailyChallengeStore
): {
  store: DailyChallengeStore;
  newlyEarnedCoins: number;
  medal: 0 | 1 | 2 | 3;
  isNewBest: boolean;
} {
  const store = baseStore ?? (persist ? loadDailyChallengeStore() : { streak: 0, lastCompletedDate: null, records: {} });
  const prev = store.records[dateKey];
  const medal = getDailyMedalForScore(score);
  const prevBest = prev?.bestScore ?? 0;
  const isNewBest = score > prevBest;
  const bestScore = Math.max(prevBest, score);
  const bestMedal = Math.max(prev?.medal ?? 0, medal) as 0 | 1 | 2 | 3;
  const claimedSet = new Set<number>(prev?.claimedMedals ?? []);

  let newlyEarnedCoins = 0;
  for (let tier = 1; tier <= medal; tier++) {
    if (!claimedSet.has(tier)) {
      claimedSet.add(tier);
      newlyEarnedCoins += DAILY_MEDAL_COINS[tier - 1];
    }
  }

  let nextStreak = store.streak;
  let nextLastCompleted = store.lastCompletedDate;
  if (!prev?.completed && score > 0) {
    const yesterdayKey = getPreviousDateKey(dateKey);
    if (store.lastCompletedDate === yesterdayKey) {
      nextStreak = Math.max(1, store.streak + 1);
    } else if (store.lastCompletedDate !== dateKey) {
      nextStreak = 1;
    }
    nextLastCompleted = dateKey;
  }

  const nextStore: DailyChallengeStore = {
    streak: nextStreak,
    lastCompletedDate: nextLastCompleted,
    records: {
      ...store.records,
      [dateKey]: {
        dateKey,
        bestScore,
        medal: bestMedal,
        claimedMedals: Array.from(claimedSet).sort((a, b) => a - b),
        completed: (prev?.completed ?? false) || score > 0,
      },
    },
  };

  if (persist) {
    saveDailyChallengeStore(nextStore);
  }
  return { store: nextStore, newlyEarnedCoins, medal, isNewBest };
}

export function mergeDailyChallengeStores(
  local: DailyChallengeStore,
  remote: DailyChallengeStore
): DailyChallengeStore {
  const keys = Array.from(
    new Set([...Object.keys(local.records || {}), ...Object.keys(remote.records || {})])
  )
    .sort()
    .slice(-30);
  const records: Record<string, DailyChallengeRecord> = {};
  for (const k of keys) {
    const lr = local.records?.[k];
    const rr = remote.records?.[k];
    if (lr && rr) {
      records[k] = {
        dateKey: k,
        bestScore: Math.max(lr.bestScore || 0, rr.bestScore || 0),
        medal: Math.max(lr.medal || 0, rr.medal || 0) as 0 | 1 | 2 | 3,
        claimedMedals: Array.from(
          new Set([...(lr.claimedMedals || []), ...(rr.claimedMedals || [])])
        ).sort((a, b) => a - b),
        completed: Boolean(lr.completed || rr.completed),
      };
    } else if (rr) {
      records[k] = rr;
    } else if (lr) {
      records[k] = lr;
    }
  }
  const lastDates = [local.lastCompletedDate, remote.lastCompletedDate].filter(
    (d): d is string => Boolean(d)
  );
  const lastCompletedDate = lastDates.length > 0 ? lastDates.sort().slice(-1)[0] : null;
  return {
    streak: Math.max(local.streak || 0, remote.streak || 0),
    lastCompletedDate,
    records,
  };
}
