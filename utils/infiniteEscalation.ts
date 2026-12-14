import { BOARD_SIZE } from '../constants';
import { GridType, Position, SpecialCellType } from '../types';
import {
  applyGravity,
  cloneGrid,
  findClearedLines,
  isCellFilled,
  resolveClearedLines,
} from './gameLogic';

export type InfiniteStageNumber = 0 | 1 | 2 | 3 | 4 | 5;

export type InfiniteMechanicElement =
  | 'frost'
  | 'prism'
  | 'void'
  | 'stone'
  | 'bomb'
  | 'gravity';

export interface InfiniteStageConfig {
  stage: InfiniteStageNumber;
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
  milestoneToast: { zh: string; en: string } | null;
}

export interface InfiniteTurnOutcome {
  grid: GridType;
  stageConfig: InfiniteStageConfig;
  stageUpgraded: boolean;
  spawnedSpecial: SpecialCellType | null;
  gravityTriggered: boolean;
  gravityCascadeLines: number;
  bonusScore: number;
}

export const INFINITE_STAGES: readonly InfiniteStageConfig[] = [
  {
    stage: 0,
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
    milestoneToast: null,
  },
  {
    stage: 1,
    minScore: 100_000,
    spawnEveryMoves: 15,
    gravityEveryMoves: null,
    maxFrost: 1,
    maxVoid: 0,
    maxStone: 0,
    maxBomb: 0,
    maxPrism: 2,
    maxTotalHazards: 1,
    elements: ['frost', 'prism'],
    milestoneToast: {
      zh: '❄️ 突破 10 萬分！寒冰與稜鏡加入盤面',
      en: '❄️ 100K Reached! Frost & Prism join the board',
    },
  },
  {
    stage: 2,
    minScore: 200_000,
    spawnEveryMoves: 13,
    gravityEveryMoves: null,
    maxFrost: 2,
    maxVoid: 1,
    maxStone: 0,
    maxBomb: 0,
    maxPrism: 2,
    maxTotalHazards: 3,
    elements: ['frost', 'prism', 'void'],
    milestoneToast: {
      zh: '✦ 突破 20 萬分！虛空結晶開始浮現',
      en: '✦ 200K Reached! Void Seals awaken',
    },
  },
  {
    stage: 3,
    minScore: 300_000,
    spawnEveryMoves: 11,
    gravityEveryMoves: null,
    maxFrost: 2,
    maxVoid: 2,
    maxStone: 1,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 4,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb'],
    milestoneToast: {
      zh: '💥 突破 30 萬分！岩柱與破岩炸彈降臨',
      en: '💥 300K Reached! Stone Pillars & Bombs arrive',
    },
  },
  {
    stage: 4,
    minScore: 400_000,
    spawnEveryMoves: 10,
    gravityEveryMoves: 16,
    maxFrost: 2,
    maxVoid: 2,
    maxStone: 2,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 5,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb', 'gravity'],
    milestoneToast: {
      zh: '🌀 突破 40 萬分！重力墜落波啟動',
      en: '🌀 400K Reached! Gravity Waves active',
    },
  },
  {
    stage: 5,
    minScore: 500_000,
    spawnEveryMoves: 9,
    gravityEveryMoves: 14,
    maxFrost: 3,
    maxVoid: 2,
    maxStone: 2,
    maxBomb: 2,
    maxPrism: 2,
    maxTotalHazards: 6,
    elements: ['frost', 'prism', 'void', 'stone', 'bomb', 'gravity'],
    milestoneToast: {
      zh: '👑 突破 50 萬分！盤面進入巔峰極限挑戰',
      en: '👑 500K Reached! Peak board challenge unlocked',
    },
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

export function getInfiniteStageConfig(score: number): InfiniteStageConfig {
  const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
  for (let i = INFINITE_STAGES.length - 1; i >= 0; i--) {
    if (safeScore >= INFINITE_STAGES[i].minScore) {
      return INFINITE_STAGES[i];
    }
  }
  return INFINITE_STAGES[0];
}

/**
 * Moderate Infinite-Mode-only score pacing multiplier (scales +0.06x every 100k stage):
 * 1.22x (0k) -> 1.28x (100k) -> 1.34x (200k) -> 1.40x (300k) -> 1.46x (400k) -> 1.52x (500k+).
 */
export function getInfiniteScoreMultiplier(score: number): number {
  const stage = getInfiniteStageConfig(score).stage;
  return Number((1.22 + stage * 0.06).toFixed(2));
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

function countOpen3x3Pockets(grid: GridType): number {
  let count = 0;
  for (let r = 0; r <= BOARD_SIZE - 3; r++) {
    for (let c = 0; c <= BOARD_SIZE - 3; c++) {
      let open = true;
      for (let dr = 0; dr < 3 && open; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (isCellFilled(grid[r + dr][c + dc])) {
            open = false;
            break;
          }
        }
      }
      if (open) count++;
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
  const existingHazards: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const sp = grid[r][c].special;
      if (sp === 'frost' || sp === 'void' || sp === 'stone') {
        existingHazards.push({ r, c });
      }
    }
  }

  const pockets = countOpen2x2Pockets(grid);
  const outerSpaced: Position[] = [];
  const nonAdjacent: Position[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = grid[r][c];
      if (isCellFilled(cell) || cell.special) continue;
      if (pockets < 4 && isPartOfOpen2x2Pocket(grid, r, c)) continue;

      const minDist = existingHazards.reduce(
        (m, h) => Math.min(m, Math.abs(h.r - r) + Math.abs(h.c - c)),
        99
      );
      if (minDist < 2) continue;

      const isCenterCore = r >= 3 && r <= 6 && c >= 3 && c <= 6;
      if (!isCenterCore && minDist >= 3) {
        outerSpaced.push({ r, c });
      } else {
        nonAdjacent.push({ r, c });
      }
    }
  }

  return outerSpaced.length > 0 ? outerSpaced : nonAdjacent;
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

/**
 * When Stone Pillars exist on the board, prefer spawning Bombs inside their 3x3 blast reach
 * (Chebyshev distance === 1) so careful human play can reliably counter stones at 300k-500k+.
 */
function findBombCandidates(grid: GridType): Position[] {
  const stones: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (grid[r][c].special === 'stone') {
        stones.push({ r, c });
      }
    }
  }
  if (stones.length > 0) {
    const blastReachable: Position[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = grid[r][c];
        if (isCellFilled(cell) || cell.special) continue;
        const nearStone = stones.some(
          (s) => Math.max(Math.abs(r - s.r), Math.abs(c - s.c)) === 1
        );
        if (nearStone) {
          blastReachable.push({ r, c });
        }
      }
    }
    if (blastReachable.length > 0) {
      return blastReachable;
    }
  }
  return findHelperCandidates(grid);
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

/**
 * Escalates Infinite Mode strictly every 100,000 points:
 * - 0 .. 99,999 pts: Stage 0 (pure classic board, zero hazards or gravity shifts)
 * - 100k+ / 200k+ / 300k+ / 400k+ / 500k+ (fair cap): progressively introduces Campaign elements
 */
export function applyInfiniteTurnStep(
  grid: GridType,
  prevScore: number,
  nextMovesPlayed: number,
  nextScore: number
): InfiniteTurnOutcome {
  let nextGrid = cloneGrid(grid);
  const prevStage = getInfiniteStageConfig(prevScore);
  const stageConfig = getInfiniteStageConfig(nextScore);
  const stageUpgraded = stageConfig.stage > prevStage.stage;

  let bonusScore = 0;
  let gravityTriggered = false;
  let gravityCascadeLines = 0;
  let spawnedSpecial: SpecialCellType | null = null;

  // 1. Periodic Gravity Wave (400k+ & 500k+ only)
  if (
    stageConfig.gravityEveryMoves &&
    nextMovesPlayed > 0 &&
    nextMovesPlayed % stageConfig.gravityEveryMoves === 0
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

  // 2. Periodic Campaign Element Spawn (100k+ only)
  if (
    stageConfig.spawnEveryMoves &&
    nextMovesPlayed > 0 &&
    nextMovesPlayed % stageConfig.spawnEveryMoves === 0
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
    const open3x3 = countOpen3x3Pockets(nextGrid);
    const totalHazards = counts.stone + counts.frost + counts.void;
    const helperPositions = findHelperCandidates(nextGrid);
    const bombPositions = findBombCandidates(nextGrid);

    if (fillRatio >= 0.56 || open3x3 < 2) {
      // Fairness Relief: when board is crowded or open 3x3 pockets dwindle, NEVER spawn blocking hazards — deal Bomb or Prism instead!
      const reliefPool = [
        {
          type: 'bomb' as const,
          weight:
            stageConfig.elements.includes('bomb') && counts.bomb < stageConfig.maxBomb ? 50 : 0,
          positions: bombPositions,
        },
        {
          type: 'prism' as const,
          weight:
            stageConfig.elements.includes('prism') && counts.prism < stageConfig.maxPrism ? 50 : 0,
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
      const canSpawnHazard = totalHazards < stageConfig.maxTotalHazards;
      const isStage1 = stageConfig.stage === 1;

      const candidatePool = [
        {
          type: 'frost' as const,
          weight:
            canSpawnHazard &&
            stageConfig.elements.includes('frost') &&
            counts.frost < stageConfig.maxFrost
              ? 22
              : 0,
          positions: hazardPositions,
        },
        {
          type: 'void' as const,
          weight:
            canSpawnHazard &&
            stageConfig.elements.includes('void') &&
            counts.void < stageConfig.maxVoid
              ? 20
              : 0,
          positions: hazardPositions,
        },
        {
          type: 'stone' as const,
          weight:
            canSpawnHazard &&
            stageConfig.elements.includes('stone') &&
            counts.stone < stageConfig.maxStone
              ? 14
              : 0,
          positions: stonePositions,
        },
        {
          type: 'bomb' as const,
          weight:
            stageConfig.elements.includes('bomb') && counts.bomb < stageConfig.maxBomb ? 22 : 0,
          positions: bombPositions,
        },
        {
          type: 'prism' as const,
          weight:
            stageConfig.elements.includes('prism') && counts.prism < stageConfig.maxPrism
              ? isStage1
                ? 28
                : 22
              : 0,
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
    stageConfig,
    stageUpgraded,
    spawnedSpecial,
    gravityTriggered,
    gravityCascadeLines,
    bonusScore,
  };
}
