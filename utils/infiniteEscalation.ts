import { BOARD_SIZE } from '../constants';
import { GridType, Position, SpecialCellType } from '../types';
import {
  applyGravity,
  cloneGrid,
  createEmptyCell,
  findClearedLines,
  isCellFilled,
  resolveClearedLines,
} from './gameLogic';

export type InfiniteTierNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type InfiniteMechanicElement =
  | 'frost'
  | 'prism'
  | 'void'
  | 'stone'
  | 'bomb'
  | 'gravity';

export interface InfiniteTierConfig {
  tier: InfiniteTierNumber;
  id: string;
  name: { zh: string; en: string };
  subtitle: { zh: string; en: string };
  badgeColor: string;
  minMoves: number;
  minScore: number;
  spawnEveryMoves: number | null;
  gravityEveryMoves: number | null;
  maxFrost: number;
  maxVoid: number;
  maxStone: number;
  maxBomb: number;
  maxPrism: number;
  maxTotalHazards: number;
  elements: InfiniteMechanicElement[];
}

export interface InfiniteTurnOutcome {
  grid: GridType;
  tierConfig: InfiniteTierConfig;
  tierUpgraded: boolean;
  spawnedSpecial: SpecialCellType | null;
  gravityTriggered: boolean;
  gravityCascadeLines: number;
  bonusScore: number;
}

export const INFINITE_TIERS: readonly InfiniteTierConfig[] = [
  {
    tier: 1,
    id: 'tier1',
    name: { zh: '暖身初啟', en: 'Warm-Up' },
    subtitle: { zh: '經典幾何暖身，建立消除節奏', en: 'Clean board warm-up & rhythm building' },
    badgeColor: '#0EA5E9',
    minMoves: 0,
    minScore: 0,
    spawnEveryMoves: null,
    gravityEveryMoves: null,
    maxFrost: 0,
    maxVoid: 0,
    maxStone: 0,
    maxBomb: 0,
    maxPrism: 0,
    maxTotalHazards: 0,
    elements: [],
  },
  {
    tier: 2,
    id: 'tier2',
    name: { zh: '寒冰稜鏡', en: 'Frost & Prism' },
    subtitle: { zh: '雙層霜凍與稜鏡倍乘格介入盤面', en: 'Double-hit Frost & Prism multipliers' },
    badgeColor: '#0284C7',
    minMoves: 12,
    minScore: 5000,
    spawnEveryMoves: 6,
    gravityEveryMoves: null,
    maxFrost: 4,
    maxVoid: 0,
    maxStone: 0,
    maxBomb: 0,
    maxPrism: 2,
    maxTotalHazards: 4,
    elements: ['frost', 'prism'],
  },
  {
    tier: 3,
    id: 'tier3',
    name: { zh: '虛空侵蝕', en: 'Void Rift' },
    subtitle: { zh: '虛空結晶佔位阻斷，淨空可額外加分', en: 'Void seals occupy space (+600 on clear)' },
    badgeColor: '#7C3AED',
    minMoves: 28,
    minScore: 16000,
    spawnEveryMoves: 5,
    gravityEveryMoves: null,
    maxFrost: 4,
    maxVoid: 3,
    maxStone: 0,
    maxBomb: 0,
    maxPrism: 2,
    maxTotalHazards: 7,
    elements: ['frost', 'prism', 'void'],
  },
  {
    tier: 4,
    id: 'tier4',
    name: { zh: '岩柱爆破', en: 'Pillars & Blast' },
    subtitle: { zh: '磐石岩柱降臨，善用 3×3 炸彈連鎖擊碎！', en: 'Stone pillars arrive — 3×3 Bombs shatter stones!' },
    badgeColor: '#EA580C',
    minMoves: 48,
    minScore: 35000,
    spawnEveryMoves: 5,
    gravityEveryMoves: null,
    maxFrost: 4,
    maxVoid: 3,
    maxStone: 2,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 9,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb'],
  },
  {
    tier: 5,
    id: 'tier5',
    name: { zh: '重力異變', en: 'Gravity Surge' },
    subtitle: { zh: '每 9 步觸發全域重力墜落波，謹防壓頂', en: 'Gravity drops every 9 moves with cascade combos' },
    badgeColor: '#DC2626',
    minMoves: 72,
    minScore: 65000,
    spawnEveryMoves: 4,
    gravityEveryMoves: 9,
    maxFrost: 5,
    maxVoid: 3,
    maxStone: 3,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 10,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb', 'gravity'],
  },
  {
    tier: 6,
    id: 'tier6',
    name: { zh: '星界極限', en: 'Astral Apex' },
    subtitle: { zh: '終極可解上限（每 4 步生變．8 步重力波）', en: 'Max solvable cap (spawn every 4 · gravity every 8)' },
    badgeColor: '#D97706',
    minMoves: 100,
    minScore: 110000,
    spawnEveryMoves: 4,
    gravityEveryMoves: 8,
    maxFrost: 5,
    maxVoid: 3,
    maxStone: 3,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 11,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb', 'gravity'],
  },
] as const;

export const INFINITE_ELEMENT_LABELS: Record<
  InfiniteMechanicElement,
  { zh: string; en: string; color: string }
> = {
  frost: { zh: '寒冰', en: 'Frost', color: '#0ea5e9' },
  prism: { zh: '稜鏡', en: 'Prism', color: '#ec4899' },
  void: { zh: '虛空', en: 'Void', color: '#7c3aed' },
  stone: { zh: '岩柱', en: 'Stone', color: '#64748b' },
  bomb: { zh: '破岩彈', en: 'Bomb', color: '#ef4444' },
  gravity: { zh: '重力波', en: 'Gravity', color: '#f59e0b' },
};

export function getInfiniteTierConfig(movesPlayed: number, score: number): InfiniteTierConfig {
  for (let i = INFINITE_TIERS.length - 1; i >= 0; i--) {
    const cfg = INFINITE_TIERS[i];
    if (movesPlayed >= cfg.minMoves || score >= cfg.minScore) {
      return cfg;
    }
  }
  return INFINITE_TIERS[0];
}

export function getNextInfiniteTierConfig(tier: InfiniteTierNumber): InfiniteTierConfig | null {
  return INFINITE_TIERS.find((t) => t.tier === tier + 1) ?? null;
}

export function getInfiniteCountdowns(
  movesPlayed: number,
  score: number
): {
  tierConfig: InfiniteTierConfig;
  nextSpawnIn: number | null;
  nextGravityIn: number | null;
} {
  const tierConfig = getInfiniteTierConfig(movesPlayed, score);
  const nextSpawnIn = tierConfig.spawnEveryMoves
    ? (() => {
        const rem = movesPlayed % tierConfig.spawnEveryMoves;
        return rem === 0 ? tierConfig.spawnEveryMoves : tierConfig.spawnEveryMoves - rem;
      })()
    : null;
  const nextGravityIn = tierConfig.gravityEveryMoves
    ? (() => {
        const rem = movesPlayed % tierConfig.gravityEveryMoves;
        return rem === 0 ? tierConfig.gravityEveryMoves : tierConfig.gravityEveryMoves - rem;
      })()
    : null;
  return { tierConfig, nextSpawnIn, nextGravityIn };
}

function countOpen2x2Pockets(grid: GridType): number {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE - 1; r++) {
    for (let c = 0; c < BOARD_SIZE - 1; c++) {
      if (
        !isCellFilled(grid[r][c]) &&
        !isCellFilled(grid[r][c + 1]) &&
        !isCellFilled(grid[r + 1][c]) &&
        !isCellFilled(grid[r + 1][c + 1])
      ) {
        count++;
      }
    }
  }
  return count;
}

function isPartOfOpen2x2Pocket(grid: GridType, r: number, c: number): boolean {
  for (let dr = -1; dr <= 0; dr++) {
    for (let dc = -1; dc <= 0; dc++) {
      const pr = r + dr;
      const pc = c + dc;
      if (pr < 0 || pc < 0 || pr >= BOARD_SIZE - 1 || pc >= BOARD_SIZE - 1) continue;
      if (
        !isCellFilled(grid[pr][pc]) &&
        !isCellFilled(grid[pr][pc + 1]) &&
        !isCellFilled(grid[pr + 1][pc]) &&
        !isCellFilled(grid[pr + 1][pc + 1])
      ) {
        return true;
      }
    }
  }
  return false;
}

function findStoneCandidates(grid: GridType): Position[] {
  const existingStones: Position[] = [];
  const rowCounts = Array(BOARD_SIZE).fill(0) as number[];
  const colCounts = Array(BOARD_SIZE).fill(0) as number[];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (grid[r][c].special === 'stone') {
        existingStones.push({ r, c });
        rowCounts[r]++;
        colCounts[c]++;
      }
    }
  }

  const pockets = countOpen2x2Pockets(grid);
  const candidates: Position[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (rowCounts[r] >= 2) continue;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (colCounts[c] >= 2) continue;
      // Reserve center 2x2 so 3x3 pieces always retain central flexibility
      if (r >= 4 && r <= 5 && c >= 4 && c <= 5) continue;
      const cell = grid[r][c];
      if (isCellFilled(cell) || cell.special) continue;
      if (pockets < 3 && isPartOfOpen2x2Pocket(grid, r, c)) continue;

      const farEnough = existingStones.every(
        (s) => Math.abs(s.r - r) + Math.abs(s.c - c) >= 3
      );
      if (farEnough) {
        candidates.push({ r, c });
      }
    }
  }
  return candidates;
}

function findHazardCandidates(grid: GridType): Position[] {
  const pockets = countOpen2x2Pockets(grid);
  const candidates: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = grid[r][c];
      if (isCellFilled(cell) || cell.special) continue;
      if (pockets < 3 && isPartOfOpen2x2Pocket(grid, r, c)) continue;
      candidates.push({ r, c });
    }
  }
  return candidates;
}

function findHelperCandidates(grid: GridType): Position[] {
  const interior: Position[] = [];
  const anyEmpty: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = grid[r][c];
      if (isCellFilled(cell) || cell.special) continue;
      const pos = { r, c };
      anyEmpty.push(pos);
      if (r >= 1 && r <= BOARD_SIZE - 2 && c >= 1 && c <= BOARD_SIZE - 2) {
        interior.push(pos);
      }
    }
  }
  return interior.length > 0 ? interior : anyEmpty;
}

function pickWeightedElement(
  entries: { type: Exclude<SpecialCellType, 'hourglass'>; weight: number; positions: Position[] }[]
): { type: Exclude<SpecialCellType, 'hourglass'>; pos: Position } | null {
  const eligible = entries.filter((e) => e.weight > 0 && e.positions.length > 0);
  if (eligible.length === 0) return null;
  const totalWeight = eligible.reduce((acc, e) => acc + e.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of eligible) {
    roll -= item.weight;
    if (roll <= 0) {
      const pos = item.positions[Math.floor(Math.random() * item.positions.length)];
      return { type: item.type, pos };
    }
  }
  const last = eligible[eligible.length - 1];
  return {
    type: last.type,
    pos: last.positions[Math.floor(Math.random() * last.positions.length)],
  };
}

export function applyInfiniteTurnStep(
  grid: GridType,
  prevMovesPlayed: number,
  prevScore: number,
  nextMovesPlayed: number,
  nextScore: number
): InfiniteTurnOutcome {
  let nextGrid = cloneGrid(grid);
  const prevTier = getInfiniteTierConfig(prevMovesPlayed, prevScore);
  const tierConfig = getInfiniteTierConfig(nextMovesPlayed, nextScore);
  const tierUpgraded = tierConfig.tier > prevTier.tier;

  let bonusScore = 0;
  let gravityTriggered = false;
  let gravityCascadeLines = 0;
  let spawnedSpecial: SpecialCellType | null = null;

  // 1. Periodic Gravity Wave (Tier 5 & Tier 6)
  if (
    tierConfig.gravityEveryMoves &&
    nextMovesPlayed > 0 &&
    nextMovesPlayed % tierConfig.gravityEveryMoves === 0
  ) {
    gravityTriggered = true;
    nextGrid = applyGravity(nextGrid);
    const cascade = findClearedLines(nextGrid);
    const lines = cascade.rowIndices.length + cascade.colIndices.length;
    if (lines > 0) {
      gravityCascadeLines = lines;
      const res = resolveClearedLines(nextGrid, cascade.rowIndices, cascade.colIndices, undefined, {
        bombShattersStone: true,
        infiniteMode: true,
      });
      nextGrid = applyGravity(res.grid);
      bonusScore += lines * 1800 + res.bonusScore;
    }
  }

  // 2. Periodic Campaign Element Spawn (Tier 2+)
  if (
    tierConfig.spawnEveryMoves &&
    nextMovesPlayed > 0 &&
    nextMovesPlayed % tierConfig.spawnEveryMoves === 0
  ) {
    let filledCount = 0;
    const counts = {
      stone: 0,
      frost: 0,
      void: 0,
      bomb: 0,
      prism: 0,
    };
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = nextGrid[r][c];
        if (isCellFilled(cell)) filledCount++;
        if (cell.special === 'stone') counts.stone++;
        else if (cell.special === 'frost') counts.frost++;
        else if (cell.special === 'void') counts.void++;
        else if (cell.special === 'bomb') counts.bomb++;
        else if (cell.special === 'prism') counts.prism++;
      }
    }

    const fillRatio = filledCount / (BOARD_SIZE * BOARD_SIZE);
    const totalHazards = counts.stone + counts.frost + counts.void;
    const helperPositions = findHelperCandidates(nextGrid);

    if (fillRatio >= 0.68) {
      // Fairness Relief: when board is crowded, NEVER spawn blocking hazards — deal Bomb or Prism instead!
      const reliefPool = [
        {
          type: 'bomb' as const,
          weight:
            tierConfig.elements.includes('bomb') && counts.bomb < tierConfig.maxBomb ? 50 : 0,
          positions: helperPositions,
        },
        {
          type: 'prism' as const,
          weight:
            tierConfig.elements.includes('prism') && counts.prism < tierConfig.maxPrism ? 50 : 0,
          positions: helperPositions,
        },
      ];
      const chosen = pickWeightedElement(reliefPool);
      if (chosen) {
        spawnedSpecial = chosen.type;
        if (chosen.type === 'bomb') {
          nextGrid[chosen.pos.r][chosen.pos.c] = { color: '#ef4444', special: 'bomb' };
        } else {
          nextGrid[chosen.pos.r][chosen.pos.c] = { color: null, special: 'prism' };
        }
      }
    } else {
      const hazardPositions = findHazardCandidates(nextGrid);
      const stonePositions = findStoneCandidates(nextGrid);
      const canSpawnHazard = totalHazards < tierConfig.maxTotalHazards;

      const candidatePool = [
        {
          type: 'frost' as const,
          weight:
            canSpawnHazard &&
            tierConfig.elements.includes('frost') &&
            counts.frost < tierConfig.maxFrost
              ? 30
              : 0,
          positions: hazardPositions,
        },
        {
          type: 'void' as const,
          weight:
            canSpawnHazard &&
            tierConfig.elements.includes('void') &&
            counts.void < tierConfig.maxVoid
              ? 24
              : 0,
          positions: hazardPositions,
        },
        {
          type: 'stone' as const,
          weight:
            canSpawnHazard &&
            tierConfig.elements.includes('stone') &&
            counts.stone < tierConfig.maxStone
              ? 16
              : 0,
          positions: stonePositions,
        },
        {
          type: 'bomb' as const,
          weight:
            tierConfig.elements.includes('bomb') && counts.bomb < tierConfig.maxBomb ? 18 : 0,
          positions: helperPositions,
        },
        {
          type: 'prism' as const,
          weight:
            tierConfig.elements.includes('prism') && counts.prism < tierConfig.maxPrism ? 20 : 0,
          positions: helperPositions,
        },
      ];

      const chosen = pickWeightedElement(candidatePool);
      if (chosen) {
        spawnedSpecial = chosen.type;
        if (chosen.type === 'frost') {
          nextGrid[chosen.pos.r][chosen.pos.c] = {
            color: '#0ea5e9',
            special: 'frost',
            hp: 2,
          };
        } else if (chosen.type === 'void') {
          nextGrid[chosen.pos.r][chosen.pos.c] = {
            color: '#7c3aed',
            special: 'void',
          };
        } else if (chosen.type === 'stone') {
          nextGrid[chosen.pos.r][chosen.pos.c] = {
            color: '#475569',
            special: 'stone',
          };
        } else if (chosen.type === 'bomb') {
          nextGrid[chosen.pos.r][chosen.pos.c] = {
            color: '#ef4444',
            special: 'bomb',
          };
        } else if (chosen.type === 'prism') {
          nextGrid[chosen.pos.r][chosen.pos.c] = {
            color: null,
            special: 'prism',
          };
        }
      }
    }
  }

  return {
    grid: nextGrid,
    tierConfig,
    tierUpgraded,
    spawnedSpecial,
    gravityTriggered,
    gravityCascadeLines,
    bonusScore,
  };
}
