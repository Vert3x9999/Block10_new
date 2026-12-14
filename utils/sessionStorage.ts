import { BOARD_SIZE, CHAPTERS, LEADERBOARD_SEASON_START_MS } from '../constants';
import { GameState, GridType, Inventory, LevelConfig, ShapeObj } from '../types';
import { getTodayDateKey } from './dailyChallenge';

export const ACTIVE_SESSION_STORAGE_KEY = 'blockfit-active-session-v1';

export interface SavedActiveSession {
  version: 1;
  savedAt: number;
  gameMode: 'infinite' | 'level' | 'daily';
  dailyDateKey?: string | null;
  dailyDealIndex?: number;
  levelId: string | null;
  grid: GridType;
  score: number;
  availableShapes: ShapeObj[];
  heldShape?: ShapeObj | null;
  holdUsedThisTurn?: boolean;
  feverCharge?: number;
  feverTurnsLeft?: number;
  comboCount: number;
  comboGrace: number;
  streak: number;
  maxCombo: number;
  maxSingleClear: number;
  movesPlayed: number;
  blocksPlaced: number;
  elapsedSeconds: number;
  movesLeft: number;
  linesClearedTotal: number;
  infiniteInventory: Inventory;
  history: GameState[];
}

export interface RestoredActiveSession extends SavedActiveSession {
  levelConfig: LevelConfig | null;
  chapterId: string | null;
  worldId: string | null;
}

const isValidGrid = (grid: unknown): grid is GridType => {
  if (!Array.isArray(grid) || grid.length !== BOARD_SIZE) return false;
  return grid.every(
    (row) =>
      Array.isArray(row) &&
      row.length === BOARD_SIZE &&
      row.every(
        (cell) =>
          cell &&
          typeof cell === 'object' &&
          ('color' in cell) &&
          (cell.color === null || typeof cell.color === 'string')
      )
  );
};

const isValidShapeObj = (s: unknown): s is ShapeObj =>
  Boolean(
    s &&
      typeof s === 'object' &&
      typeof (s as ShapeObj).id === 'string' &&
      typeof (s as ShapeObj).color === 'string' &&
      Array.isArray((s as ShapeObj).matrix) &&
      (s as ShapeObj).matrix.length > 0 &&
      (s as ShapeObj).matrix.every((r: unknown) => Array.isArray(r) && r.length > 0)
  );

const isValidShapes = (shapes: unknown): shapes is ShapeObj[] => {
  if (!Array.isArray(shapes) || shapes.length > 3) return false;
  return shapes.every(isValidShapeObj);
};

const sanitizeInventory = (inv: unknown): Inventory => {
  const safeNum = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
  const obj = (inv && typeof inv === 'object' ? inv : {}) as Partial<Inventory>;
  return {
    hints: safeNum(obj.hints, 3),
    undos: safeNum(obj.undos, 3),
    refreshes: safeNum(obj.refreshes, 3),
    rotators: safeNum(obj.rotators, 3),
    coins: safeNum(obj.coins, 0),
    revives: safeNum(obj.revives, 0),
  };
};

export const findLevelById = (
  levelId: string | null
): { level: LevelConfig; chapterId: string; worldId: string } | null => {
  if (!levelId) return null;
  for (const ch of CHAPTERS) {
    const found = ch.levels.find((l) => l.id === levelId);
    if (found) {
      return { level: found, chapterId: ch.id, worldId: ch.worldId };
    }
  }
  return null;
};

export const saveActiveGameSession = (session: SavedActiveSession): void => {
  if (typeof window === 'undefined') return;
  try {
    // Persist at most 3 recent undo snapshots (keeps JSON compact & fast on mobile Flash storage)
    const compact: SavedActiveSession = {
      ...session,
      version: 1,
      savedAt: Date.now(),
      history: session.history.slice(-3),
    };
    localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Fallback without undo history if storage quota is tight
    try {
      const minimal: SavedActiveSession = {
        ...session,
        version: 1,
        savedAt: Date.now(),
        history: [],
      };
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(minimal));
    } catch {
      // Ignore storage failures
    }
  }
};

export const clearActiveGameSession = (): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
};

export const loadActiveGameSession = (): RestoredActiveSession | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedActiveSession>;
    if (parsed.version !== 1) return null;
    if (parsed.gameMode !== 'infinite' && parsed.gameMode !== 'level' && parsed.gameMode !== 'daily') {
      return null;
    }
    if (parsed.gameMode === 'daily' && parsed.dailyDateKey !== getTodayDateKey()) {
      return null;
    }
    if (
      parsed.gameMode === 'infinite' &&
      (typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt)
        ? parsed.savedAt
        : 0) < LEADERBOARD_SEASON_START_MS
    ) {
      return null;
    }
    if (!isValidGrid(parsed.grid)) return null;
    if (!isValidShapes(parsed.availableShapes)) return null;
    if (typeof parsed.score !== 'number' || !Number.isFinite(parsed.score) || parsed.score < 0) {
      return null;
    }

    let levelConfig: LevelConfig | null = null;
    let chapterId: string | null = null;
    let worldId: string | null = null;
    if (parsed.gameMode === 'level') {
      const resolved = findLevelById(parsed.levelId ?? null);
      if (!resolved) return null;
      levelConfig = resolved.level;
      chapterId = resolved.chapterId;
      worldId = resolved.worldId;
    }

    const safeNonNeg = (v: unknown, fallback = 0) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;

    return {
      version: 1,
      savedAt: safeNonNeg(parsed.savedAt, Date.now()),
      gameMode: parsed.gameMode,
      dailyDateKey: typeof parsed.dailyDateKey === 'string' ? parsed.dailyDateKey : null,
      dailyDealIndex: safeNonNeg(parsed.dailyDealIndex, 0),
      levelId: parsed.levelId ?? null,
      grid: parsed.grid,
      score: safeNonNeg(parsed.score),
      availableShapes: parsed.availableShapes,
      heldShape: isValidShapeObj(parsed.heldShape) ? parsed.heldShape : null,
      holdUsedThisTurn: Boolean(parsed.holdUsedThisTurn),
      feverCharge: Math.min(100, safeNonNeg(parsed.feverCharge, 0)),
      feverTurnsLeft: Math.min(5, safeNonNeg(parsed.feverTurnsLeft, 0)),
      comboCount: safeNonNeg(parsed.comboCount),
      comboGrace: safeNonNeg(parsed.comboGrace),
      streak: safeNonNeg(parsed.streak),
      maxCombo: safeNonNeg(parsed.maxCombo),
      maxSingleClear: safeNonNeg(parsed.maxSingleClear),
      movesPlayed: safeNonNeg(parsed.movesPlayed),
      blocksPlaced: safeNonNeg(parsed.blocksPlaced),
      elapsedSeconds: safeNonNeg(parsed.elapsedSeconds),
      movesLeft: safeNonNeg(parsed.movesLeft),
      linesClearedTotal: safeNonNeg(parsed.linesClearedTotal),
      infiniteInventory: sanitizeInventory(parsed.infiniteInventory),
      history: Array.isArray(parsed.history) ? parsed.history.slice(-3) : [],
      levelConfig,
      chapterId,
      worldId,
    };
  } catch {
    return null;
  }
};
