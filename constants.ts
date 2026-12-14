import {
  ShapeDefinition,
  ChapterData,
  Souvenir,
  WorldData,
  ChapterGimmick,
  LevelConfig,
  Inventory,
  OnlineMilestoneConfig,
} from './types';

import { SanrioCharacterId } from './types';
import { getLevelFormationName } from './utils/levelLayouts';

export const BOARD_SIZE = 10;
export const MAX_ONLINE_REWARD_SECONDS = 120 * 60; // 120 minutes cap
export const MERIT_PER_COIN = 10; // Every 10 merit = 1 coin
export const LATEST_CHANGELOG_VERSION = 'v0.7.1-alpha';
export const CHANGELOG_SKIP_KEY = `blockfit-changelog-skip-${LATEST_CHANGELOG_VERSION}`;
export const CHANGELOG_SESSION_KEY = `blockfit-changelog-seen-${LATEST_CHANGELOG_VERSION}`;

// Season 2 Fair Leaderboard Reset (post-Infinite-Escalation cutoff)
export const LEADERBOARD_SEASON_ID = 'S2';
export const LEADERBOARD_SEASON_NAME = {
  zh: 'S2 星界演進季',
  en: 'Season 2 · Astral Evolution',
} as const;
export const LEADERBOARD_SEASON_START_MS = 1797239500000;
export const LOCAL_LEADERBOARD_STORAGE_KEY = 'blockfit-leaderboard-s2';

// Sanrio Boutique Escalating Roulette & Daily Star Ticket Settings
export const SANRIO_CHARACTER_IDS: readonly SanrioCharacterId[] = [
  'cinnamoroll',
  'mymelody',
  'kuromi',
  'pompompurin',
  'pochacco',
  'hangyodon',
  'hellokitty',
  'badtzmaru',
] as const;
export const GACHA_ESCALATING_COSTS = [1, 2, 3, 4, 5, 6] as const;
export const GACHA_COIN_TICKET_PRICE = 800;
export const STARTER_GACHA_TICKETS = 3;

// Daily Seeded Global Challenge Settings
export const DAILY_CHALLENGE_MAX_MOVES = 25;
export const DAILY_MEDAL_TARGETS = [8000, 16000, 26000] as const; // Bronze, Silver, Gold
export const DAILY_MEDAL_COINS = [60, 120, 220] as const;

// All new accounts start with 3 of every item!
export const DEFAULT_NEW_ACCOUNT_INVENTORY: Inventory = {
  hints: 3,
  undos: 3,
  refreshes: 3,
  rotators: 3,
  revives: 3,
  coins: 500,
};

// Developer-only full-access inventory (strictly gated to verified developer account)
export const DEVELOPER_INVENTORY: Inventory = {
  hints: 999,
  undos: 999,
  refreshes: 999,
  rotators: 999,
  revives: 999,
  coins: 999999,
};

export const buildDeveloperFullProgress = (): Record<string, number> => {
  const allCleared: Record<string, number> = {};
  for (let ch = 1; ch <= 10; ch++) {
    for (let lv = 1; lv <= 10; lv++) {
      allCleared[`ch${ch}-${lv}`] = 3;
    }
  }
  return allCleared;
};

// 120-minute Active Online Reward Track (0, 10, 30, 60, 90, 120 min) scaled by item rarity & importance
export const ONLINE_REWARD_MILESTONES: OnlineMilestoneConfig[] = [
  {
    minutes: 0,
    rarity: 'common',
    rewards: [{ item: 'hints', amount: 1 }],
  },
  {
    minutes: 10,
    rarity: 'common',
    rewards: [{ item: 'refreshes', amount: 1 }],
  },
  {
    minutes: 30,
    rarity: 'uncommon',
    rewards: [{ item: 'rotators', amount: 1 }],
  },
  {
    minutes: 60,
    rarity: 'rare',
    rewards: [{ item: 'undos', amount: 1 }],
  },
  {
    minutes: 90,
    rarity: 'epic',
    rewards: [
      { item: 'refreshes', amount: 1 },
      { item: 'undos', amount: 1 },
    ],
  },
  {
    minutes: 120,
    rarity: 'legendary',
    rewards: [{ item: 'revives', amount: 1 }],
  },
];

export const SHAPE_COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // amber-gold
  '#22c55e', // emerald
  '#06b6d4', // cyan
  '#3b82f6', // royal blue
  '#8b5cf6', // violet
  '#ec4899', // rose
];

export const AVATAR_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
];

// Tier 1: Small & flexible rescue-friendly shapes (1–4 compact cells)
export const SHAPES_TIER_1: ShapeDefinition[] = [
  [[1]], // 1x1
  [[1, 1]], // 2h
  [[1], [1]], // 2v
  [[1, 1], [1, 1]], // 2x2 square
  [[1, 0], [1, 1]], // small L
  [[0, 1], [1, 1]],
  [[1, 1], [1, 0]],
  [[1, 1], [0, 1]],
  [[1, 1, 1]], // 3h
  [[1], [1], [1]], // 3v
];

// Tier 2: Medium tactical shapes (4 cells — clean lines, T, Z/S)
export const SHAPES_TIER_2: ShapeDefinition[] = [
  [[1, 1, 1, 1]], // 4h
  [[1], [1], [1], [1]], // 4v
  // T-shapes
  [[1, 1, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0], [1, 1], [1, 0]],
  [[0, 1], [1, 1], [0, 1]],
  // Z-shapes / S-shapes
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 0], [1, 1], [0, 1]],
  [[0, 1], [1, 1], [1, 0]],
];

// Tier 3: Large heavyweight shapes (5–9 cells — intentionally rare to avoid unfair deaths)
export const SHAPES_TIER_3: ShapeDefinition[] = [
  [[1, 1, 1, 1, 1]], // 5h
  [[1], [1], [1], [1], [1]], // 5v
  [[1, 1, 1], [1, 1, 1]], // 2x3 rect
  [[1, 1], [1, 1], [1, 1]], // 3x2 rect
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]], // 3x3 square
  [[1, 0, 0], [1, 0, 0], [1, 1, 1]], // Big L
  [[0, 0, 1], [0, 0, 1], [1, 1, 1]],
  [[1, 1, 1], [1, 0, 0], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1], [0, 0, 1]],
];

export const SHAPES = [...SHAPES_TIER_1, ...SHAPES_TIER_2, ...SHAPES_TIER_3];

// --- 10-Chapter Campaign Builder (10 Chapters x 10 Levels = 100 Unique Levels) ---

const generateChapterLevels = (
  chapterId: string,
  chapterIndex: number,
  gimmick: ChapterGimmick,
  movesRange: [number, number],
  targetRange: [number, number],
  startCoinValue: number,
  crownMults: [number, number] = [1.85, 2.75]
): LevelConfig[] => {
  const levels: LevelConfig[] = [];
  const count = 10;
  let prevTarget = 0;

  for (let i = 0; i < count; i++) {
    const ratio = i / (count - 1);
    const maxMoves = Math.max(
      15,
      Math.round(movesRange[0] + (movesRange[1] - movesRange[0]) * ratio)
    );
    let targetScore =
      Math.round((targetRange[0] + (targetRange[1] - targetRange[0]) * ratio) / 100) * 100;
    if (i > 0 && targetScore <= prevTarget) {
      targetScore = prevTarget + 200;
    }
    prevTarget = targetScore;

    const target2 = Math.max(
      targetScore + 800,
      Math.round((targetScore * crownMults[0]) / 100) * 100
    );
    const target3 = Math.max(
      target2 + 1000,
      Math.round((targetScore * crownMults[1]) / 100) * 100
    );

    levels.push({
      id: `${chapterId}-${i + 1}`,
      chapterId,
      chapterIndex,
      levelIndex: i + 1,
      label: `${i + 1}`,
      targetScore,
      crownThresholds: [targetScore, target2, target3],
      formationName: getLevelFormationName(chapterIndex, i + 1),
      maxMoves,
      coinReward: startCoinValue + i * 3,
      gimmick,
    });
  }
  return levels;
};

export const CHAPTERS: ChapterData[] = [
  {
    id: 'ch1',
    index: 1,
    worldId: 'world1',
    title: 'Chapter 1: Genesis',
    description: 'Clean 10x10 board. Learn rhythm and multi-line combos.',
    gimmick: 'classic',
    accentColor: '#3b82f6',
    souvenirId: 's_genesis_cube',
    levels: generateChapterLevels('ch1', 1, 'classic', [29, 25], [2400, 6600], 15, [1.75, 2.55]),
  },
  {
    id: 'ch2',
    index: 2,
    worldId: 'world1',
    title: 'Chapter 2: Golden Mosaic',
    description: 'Pre-placed geometric formations await swift dismantling.',
    gimmick: 'preset',
    accentColor: '#eab308',
    souvenirId: 's_golden_compass',
    levels: generateChapterLevels('ch2', 2, 'preset', [28, 24], [3800, 7400], 25, [1.75, 2.55]),
  },
  {
    id: 'ch3',
    index: 3,
    worldId: 'world1',
    title: 'Chapter 3: Crystal Prism',
    description: 'Clear lines across Prism tiles for 1.5x–3x score amplification.',
    gimmick: 'prism',
    accentColor: '#a855f7',
    souvenirId: 's_crystal_prism',
    levels: generateChapterLevels('ch3', 3, 'prism', [27, 23], [5200, 9600], 35, [1.75, 2.55]),
  },
  {
    id: 'ch4',
    index: 4,
    worldId: 'world2',
    title: 'Chapter 4: Ancient Ruins',
    description: 'Indestructible stone pillars anchor the board and count toward lines.',
    gimmick: 'stone',
    accentColor: '#64748b',
    souvenirId: 's_placeholder_4',
    levels: generateChapterLevels('ch4', 4, 'stone', [27, 23], [5000, 8600], 45, [1.85, 2.75]),
  },
  {
    id: 'ch5',
    index: 5,
    worldId: 'world2',
    title: 'Chapter 5: Starlight Frost',
    description: 'Double-layered ice blocks crack on first clear and shatter on second.',
    gimmick: 'frost',
    accentColor: '#06b6d4',
    souvenirId: 's_placeholder_5',
    levels: generateChapterLevels('ch5', 5, 'frost', [28, 24], [6200, 10800], 55, [1.85, 2.75]),
  },
  {
    id: 'ch6',
    index: 6,
    worldId: 'world2',
    title: 'Chapter 6: Void Rift',
    description: 'Shatter Void Seals inside cleared lines to harvest +1 extra move.',
    gimmick: 'void',
    accentColor: '#7c3aed',
    souvenirId: 's_placeholder_6',
    levels: generateChapterLevels('ch6', 6, 'void', [23, 19], [5800, 9000], 65, [1.85, 2.75]),
  },
  {
    id: 'ch7',
    index: 7,
    worldId: 'world2',
    title: 'Chapter 7: Time Hourglass',
    description: 'Tight turn budget. Clear Hourglass tiles to gain +2 moves and respawn time.',
    gimmick: 'hourglass',
    accentColor: '#f97316',
    souvenirId: 's_placeholder_7',
    levels: generateChapterLevels('ch7', 7, 'hourglass', [21, 18], [5800, 8800], 75, [1.85, 2.75]),
  },
  {
    id: 'ch8',
    index: 8,
    worldId: 'world3',
    title: 'Chapter 8: Blast Arena',
    description: 'Trigger Energy Bomb cores in line clears to detonate a 3x3 blast radius.',
    gimmick: 'bomb',
    accentColor: '#ef4444',
    souvenirId: 's_placeholder_8',
    levels: generateChapterLevels('ch8', 8, 'bomb', [25, 21], [7400, 11400], 90, [1.95, 2.95]),
  },
  {
    id: 'ch9',
    index: 9,
    worldId: 'world3',
    title: 'Chapter 9: Infinity Gravity',
    description: 'Blocks cascade downward under gravity after every line clear.',
    gimmick: 'gravity',
    accentColor: '#10b981',
    souvenirId: 's_placeholder_9',
    levels: generateChapterLevels('ch9', 9, 'gravity', [26, 22], [7000, 10600], 105, [1.95, 2.95]),
  },
  {
    id: 'ch10',
    index: 10,
    worldId: 'world3',
    title: 'Chapter 10: Master Crucible',
    description: 'Prisms, Frost, Hourglasses, and Bombs collide in the ultimate trial.',
    gimmick: 'master',
    accentColor: '#f59e0b',
    souvenirId: 's_placeholder_10',
    levels: generateChapterLevels('ch10', 10, 'master', [24, 21], [8600, 12600], 130, [1.95, 2.95]),
  },
];

export const WORLDS: WorldData[] = [
  {
    id: 'world1',
    title: 'World 1: Geometric Awakening',
    description: 'Chapters 1–3 · Master fundamentals, mosaics, and crystal multipliers.',
    accentColor: '#4f46e5',
    chapterIds: ['ch1', 'ch2', 'ch3'],
  },
  {
    id: 'world2',
    title: 'World 2: Elemental Trials',
    description: 'Chapters 4–7 · Conquer stone pillars, frost, void seals, and hourglasses.',
    accentColor: '#0891b2',
    chapterIds: ['ch4', 'ch5', 'ch6', 'ch7'],
  },
  {
    id: 'world3',
    title: 'World 3: Astral Mastery',
    description: 'Chapters 8–10 · Explosive cores, shifting gravity, and the Master Crucible.',
    accentColor: '#d97706',
    chapterIds: ['ch8', 'ch9', 'ch10'],
  },
];

// --- Shop Data ---
export const SHOP_PRICES = {
  hints: 1000,
  undos: 1000,
  refreshes: 1000,
  rotators: 1000,
  revives: 10000,
};

// --- Souvenirs (All 10 Now Unlockable Across Chapters 1-10!) ---
export const SOUVENIRS: Souvenir[] = [
  {
    id: 's_genesis_cube',
    name: 'Genesis Cube',
    description: 'A glowing cube representing your first steps into the grid.',
    icon: 'box',
    color: '#3b82f6',
  },
  {
    id: 's_golden_compass',
    name: 'Golden Compass',
    description: 'Awarded for dismantling the geometric mosaics of Chapter 2.',
    icon: 'compass',
    color: '#eab308',
  },
  {
    id: 's_crystal_prism',
    name: 'Crystal Prism',
    description: 'Refracts combo light into multiplied brilliance. Reward for Chapter 3.',
    icon: 'gem',
    color: '#a855f7',
  },
  {
    id: 's_placeholder_4',
    name: 'Ancient Tablet',
    description: 'Carved from the immovable stone pillars of Chapter 4.',
    icon: 'scroll',
    color: '#64748b',
  },
  {
    id: 's_placeholder_5',
    name: 'Star Fragment',
    description: 'A crystalline shard thawed from the Starlight Frost of Chapter 5.',
    icon: 'star',
    color: '#06b6d4',
  },
  {
    id: 's_placeholder_6',
    name: 'Void Key',
    description: 'Unlocks extra turns from the Void Rifts of Chapter 6.',
    icon: 'key',
    color: '#7c3aed',
  },
  {
    id: 's_placeholder_7',
    name: 'Time Hourglass',
    description: 'Golden sands harvested by outrunning time in Chapter 7.',
    icon: 'hourglass',
    color: '#f97316',
  },
  {
    id: 's_placeholder_8',
    name: 'Victory Cup',
    description: 'Forged in the chain explosions of Chapter 8 Blast Arena.',
    icon: 'trophy',
    color: '#ef4444',
  },
  {
    id: 's_placeholder_9',
    name: 'Infinity Loop',
    description: 'Emblem of mastery over Chapter 9 cascading gravity.',
    icon: 'infinity',
    color: '#10b981',
  },
  {
    id: 's_placeholder_10',
    name: 'Master Crown',
    description: 'The supreme insignia for conquering Chapter 10 Master Crucible.',
    icon: 'crown',
    color: '#f59e0b',
  },
];
