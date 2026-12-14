import { BOARD_SIZE, SHAPES_TIER_1, SHAPES_TIER_2, SHAPES_TIER_3, SHAPE_COLORS } from '../constants';
import { GridType, BoardCell, ShapeDefinition, Position, ShapeObj, LevelConfig } from '../types';
import { drawEqualAllStarsColor, SANRIO_BALANCED_COLOR_BUCKETS } from './sanrioBlockIcons';
import { buildLevelGridFromLayout, getLevelFormationName } from './levelLayouts';

export { getLevelFormationName };

export const createEmptyCell = (): BoardCell => ({ color: null });

export const createEmptyGrid = (): GridType => {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => createEmptyCell())
  );
};

export const cloneGrid = (grid: GridType): GridType =>
  grid.map((row) => row.map((cell) => ({ ...cell })));

export const isValidPos = (r: number, c: number): boolean => {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
};

// A cell is occupied if it has a placed color or is an indestructible stone pillar
export const isCellFilled = (cell: BoardCell): boolean => {
  return cell.color !== null || cell.special === 'stone';
};

// Check if a shape can be placed at board[r][c] (top-left of shape)
export const canPlaceShape = (
  grid: GridType,
  shape: ShapeDefinition,
  pos: Position
): boolean => {
  const { r: startR, c: startC } = pos;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 1) {
        const boardR = startR + r;
        const boardC = startC + c;
        if (!isValidPos(boardR, boardC)) return false;
        if (isCellFilled(grid[boardR][boardC])) return false;
      }
    }
  }
  return true;
};

export const canShapeFitAnywhere = (grid: GridType, shape: ShapeDefinition): boolean => {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (canPlaceShape(grid, shape, { r, c })) {
        return true;
      }
    }
  }
  return false;
};

// Place shape on grid while preserving empty-tile modifiers like 'prism' or 'hourglass'
export const placeShapeOnGrid = (
  grid: GridType,
  shape: ShapeDefinition,
  pos: Position,
  color: string
): GridType => {
  const newGrid = cloneGrid(grid);
  const { r: startR, c: startC } = pos;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 1) {
        const existing = newGrid[startR + r][startC + c];
        newGrid[startR + r][startC + c] = {
          ...existing,
          color,
        };
      }
    }
  }
  return newGrid;
};

// Check for full lines to clear (stone pillars count as filled!)
export const findClearedLines = (grid: GridType): { rowIndices: number[]; colIndices: number[] } => {
  const rowIndices: number[] = [];
  const colIndices: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (grid[r].every((cell) => isCellFilled(cell))) {
      rowIndices.push(r);
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!isCellFilled(grid[r][c])) {
        full = false;
        break;
      }
    }
    if (full) colIndices.push(c);
  }

  return { rowIndices, colIndices };
};

// Zero-allocation anticipated line-clear check for hover/drag preview (avoids cloning 100 cells per hover frame!)
export const findAnticipatedClearedLines = (
  grid: GridType,
  shape: ShapeDefinition,
  pos: Position
): { rowIndices: number[]; colIndices: number[] } => {
  const rowIndices: number[] = [];
  const colIndices: number[] = [];
  const shapeRows = shape.length;
  const shapeCols = shape[0].length;
  const { r: startR, c: startC } = pos;

  const isFilledWithShape = (r: number, c: number): boolean => {
    if (isCellFilled(grid[r][c])) return true;
    const dr = r - startR;
    const dc = c - startC;
    return dr >= 0 && dr < shapeRows && dc >= 0 && dc < shapeCols && shape[dr][dc] === 1;
  };

  // Only rows touched by the shape can newly become full
  const minR = Math.max(0, startR);
  const maxR = Math.min(BOARD_SIZE - 1, startR + shapeRows - 1);
  for (let r = minR; r <= maxR; r++) {
    let full = true;
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!isFilledWithShape(r, c)) {
        full = false;
        break;
      }
    }
    if (full) rowIndices.push(r);
  }

  // Only columns touched by the shape can newly become full
  const minC = Math.max(0, startC);
  const maxC = Math.min(BOARD_SIZE - 1, startC + shapeCols - 1);
  for (let c = minC; c <= maxC; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!isFilledWithShape(r, c)) {
        full = false;
        break;
      }
    }
    if (full) colIndices.push(c);
  }

  return { rowIndices, colIndices };
};

export interface ClearResolution {
  grid: GridType;
  bonusScore: number;
  prismMultiplier: number;
  bonusMoves: number;
  bombsTriggered: number;
  stonesShattered: number;
  frostCracked: number;
  voidBroken: number;
  hourglassClaimed: number;
  gravityCascades: number;
}

const spawnRandomEmptyModifier = (grid: GridType, special: 'hourglass' | 'prism'): void => {
  const emptyCoords: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!isCellFilled(grid[r][c]) && !grid[r][c].special) {
        emptyCoords.push({ r, c });
      }
    }
  }
  if (emptyCoords.length > 0) {
    const pick = emptyCoords[Math.floor(Math.random() * emptyCoords.length)];
    grid[pick.r][pick.c] = { color: null, special };
  }
};

const spawnRandomInteriorSpecial = (
  grid: GridType,
  special: 'bomb' | 'void',
  color: string
): void => {
  const emptyCoords: Position[] = [];
  for (let r = 1; r < BOARD_SIZE - 1; r++) {
    for (let c = 1; c < BOARD_SIZE - 1; c++) {
      if (!isCellFilled(grid[r][c]) && !grid[r][c].special) {
        emptyCoords.push({ r, c });
      }
    }
  }
  if (emptyCoords.length > 0) {
    const pick = emptyCoords[Math.floor(Math.random() * emptyCoords.length)];
    grid[pick.r][pick.c] = { color, special };
  }
};

const countSpecialTiles = (grid: GridType, special: BoardCell['special']): number => {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (grid[r][c].special === special) count++;
    }
  }
  return count;
};

// Apply gravity downward per column (Chapter 9), keeping stone pillars anchored in place
export const applyGravity = (grid: GridType): GridType => {
  const next = cloneGrid(grid);
  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeR = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const cell = next[r][c];
      if (cell.special === 'stone') {
        writeR = r - 1;
        continue;
      }
      if (cell.color !== null) {
        if (r !== writeR) {
          // Move block down while keeping destination empty-tile modifier if any
          const destSpecial = next[writeR][c].special;
          next[writeR][c] = {
            ...cell,
            special: cell.special || destSpecial,
          };
          next[r][c] = createEmptyCell();
        }
        writeR--;
      }
    }
  }
  return next;
};

// Resolve line clears with all 10-chapter special tile interactions
export const resolveClearedLines = (
  grid: GridType,
  rowIndices: number[],
  colIndices: number[],
  gimmick?: LevelConfig['gimmick'],
  options?: { bombShattersStone?: boolean; infiniteMode?: boolean }
): ClearResolution => {
  let nextGrid = cloneGrid(grid);
  const affectedKeys = new Set<string>();

  rowIndices.forEach((r) => {
    for (let c = 0; c < BOARD_SIZE; c++) affectedKeys.add(`${r},${c}`);
  });
  colIndices.forEach((c) => {
    for (let r = 0; r < BOARD_SIZE; r++) affectedKeys.add(`${r},${c}`);
  });

  let bonusScore = 0;
  let prismCount = 0;
  let bonusMoves = 0;
  let bombsTriggered = 0;
  let stonesShattered = 0;
  let frostCracked = 0;
  let voidBroken = 0;
  let hourglassClaimed = 0;
  const bombCenters: Position[] = [];

  affectedKeys.forEach((key) => {
    const [r, c] = key.split(',').map(Number);
    const cell = nextGrid[r][c];

    if (cell.special === 'stone') {
      // Indestructible stone pillar stays intact!
      return;
    }

    if (cell.special === 'frost' && (cell.hp ?? 2) > 1) {
      // Crack ice layer 2 -> 1 (turns into regular clearable block)
      nextGrid[r][c] = { color: '#7dd3fc', special: 'frost', hp: 1 };
      frostCracked++;
      bonusScore += 300;
      return;
    }

    if (cell.special === 'frost' && (cell.hp ?? 1) === 1) {
      bonusScore += 600;
      frostCracked++;
    }

    if (cell.special === 'prism') {
      prismCount++;
    }

    if (cell.special === 'void') {
      voidBroken++;
      if (options?.infiniteMode) {
        bonusScore += 600;
      } else {
        bonusMoves += 1;
        bonusScore += 400;
      }
    }

    if (cell.special === 'hourglass') {
      hourglassClaimed++;
      bonusMoves += 2;
      bonusScore += 500;
    }

    if (cell.special === 'bomb') {
      bombsTriggered++;
      bombCenters.push({ r, c });
      bonusScore += 1500;
    }

    nextGrid[r][c] = createEmptyCell();
  });

  // Detonate 3x3 bomb blasts (in Infinite Mode, bombs can shatter surrounding Stone Pillars!)
  bombCenters.forEach(({ r: br, c: bc }) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = br + dr;
        const nc = bc + dc;
        if (!isValidPos(nr, nc)) continue;
        const target = nextGrid[nr][nc];
        if (target.special === 'stone') {
          if (options?.bombShattersStone) {
            bonusScore += 1000;
            stonesShattered++;
            nextGrid[nr][nc] = createEmptyCell();
          }
          continue;
        }
        if (isCellFilled(target)) {
          bonusScore += 200;
          nextGrid[nr][nc] = createEmptyCell();
        }
      }
    }
  });

  // Gravity gimmick (Chapter 9) with thrilling automatic Gravity Cascade clears!
  let gravityCascades = 0;
  if (gimmick === 'gravity') {
    nextGrid = applyGravity(nextGrid);
    const cascade = findClearedLines(nextGrid);
    const cascadeLines = cascade.rowIndices.length + cascade.colIndices.length;
    if (cascadeLines > 0) {
      gravityCascades = cascadeLines;
      bonusScore += cascadeLines * 1800;
      cascade.rowIndices.forEach((r) => {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (nextGrid[r][c].special !== 'stone') nextGrid[r][c] = createEmptyCell();
        }
      });
      cascade.colIndices.forEach((c) => {
        for (let r = 0; r < BOARD_SIZE; r++) {
          if (nextGrid[r][c].special !== 'stone') nextGrid[r][c] = createEmptyCell();
        }
      });
      nextGrid = applyGravity(nextGrid);
    }
  }

  // Respawn dynamic chapter tiles to reward skillful chaining without requiring items
  if (hourglassClaimed > 0 && (gimmick === 'hourglass' || gimmick === 'master')) {
    spawnRandomEmptyModifier(nextGrid, 'hourglass');
  }
  if (prismCount > 0 && (gimmick === 'prism' || gimmick === 'master')) {
    spawnRandomEmptyModifier(nextGrid, 'prism');
  }
  if (voidBroken > 0 && gimmick === 'void' && countSpecialTiles(nextGrid, 'void') < 3) {
    spawnRandomInteriorSpecial(nextGrid, 'void', '#7c3aed');
  }
  if (
    bombsTriggered > 0 &&
    (gimmick === 'bomb' || gimmick === 'master') &&
    countSpecialTiles(nextGrid, 'bomb') < 2
  ) {
    spawnRandomInteriorSpecial(nextGrid, 'bomb', '#ef4444');
  }

  const prismMultiplier = prismCount > 0 ? Math.min(3, 1 + prismCount * 0.5) : 1;

  return {
    grid: nextGrid,
    bonusScore,
    prismMultiplier,
    bonusMoves,
    bombsTriggered,
    stonesShattered,
    frostCracked,
    voidBroken,
    hourglassClaimed,
    gravityCascades,
  };
};

// Deterministic board generator for all 100 unique hand-crafted campaign stages!
export const createLevelGrid = (level: LevelConfig): GridType => {
  return buildLevelGridFromLayout(level);
};

// Check if game over
export const checkGameOver = (grid: GridType, shapes: ShapeDefinition[]): boolean => {
  if (shapes.length === 0) return false;

  for (const shape of shapes) {
    if (canShapeFitAnywhere(grid, shape)) {
      return false;
    }
  }
  return true;
};

// Check if game over accounting for an unused Tactical Hold Vault piece
export const checkGameOverWithHold = (
  grid: GridType,
  shapes: ShapeDefinition[],
  heldShape: ShapeDefinition | null,
  holdUsedThisTurn: boolean
): boolean => {
  if (shapes.length === 0) return false;
  for (const shape of shapes) {
    if (canShapeFitAnywhere(grid, shape)) {
      return false;
    }
  }
  if (!holdUsedThisTurn && heldShape && canShapeFitAnywhere(grid, heldShape)) {
    return false;
  }
  return true;
};

// Check if every non-stone cell on the 10x10 board is completely empty (Perfect Clear!)
export const isBoardPerfectClear = (grid: GridType): boolean => {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = grid[r][c];
      if (cell.special === 'stone') continue;
      if (cell.color !== null) return false;
    }
  }
  return true;
};

// Rotate Matrix 90 degrees clockwise
export const rotateShapeMatrix = (matrix: ShapeDefinition): ShapeDefinition => {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const newMatrix: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      newMatrix[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return newMatrix;
};

// AI Logic for Hints (accounts for line clears + prism/hourglass/bomb priority)
export const findBestMove = (
  grid: GridType,
  shapes: ShapeObj[]
): { shapeIdx: number; r: number; c: number } | null => {
  let bestScore = -1;
  let bestMove: { shapeIdx: number; r: number; c: number } | null = null;

  shapes.forEach((shape, shapeIdx) => {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlaceShape(grid, shape.matrix, { r, c })) {
          const tempGrid = placeShapeOnGrid(grid, shape.matrix, { r, c }, shape.color);
          const { rowIndices, colIndices } = findClearedLines(tempGrid);

          const linesCleared = rowIndices.length + colIndices.length;
          const blocksPlaced = shape.matrix.flat().reduce((a, b) => a + b, 0);

          let specialBonus = 0;
          if (linesCleared > 0) {
            const res = resolveClearedLines(tempGrid, rowIndices, colIndices);
            specialBonus = res.bonusMoves * 25 + res.bombsTriggered * 20 + (res.prismMultiplier > 1 ? 15 : 0);
          }

          const score = linesCleared * 30 + specialBonus + blocksPlaced;
          if (score > bestScore) {
            bestScore = score;
            bestMove = { shapeIdx, r, c };
          }
        }
      }
    }
  });

  return bestMove;
};

// Smart Shape Generation with 100k-Milestone Infinite Escalation, Equal 1/8 Collector Odds & Sequential Solvability Engine

export const countShapeCells = (shape: ShapeDefinition): number => {
  let count = 0;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 1) count++;
    }
  }
  return count;
};

const SHAPES_TINY: ShapeDefinition[] = SHAPES_TIER_1.filter((s) => countShapeCells(s) <= 3);

const simulatePlaceAndClear = (
  grid: GridType,
  shape: ShapeDefinition,
  pos: Position,
  infiniteMode: boolean
): { grid: GridType; linesCleared: number } => {
  const placed = placeShapeOnGrid(grid, shape, pos, '#3b82f6');
  const { rowIndices, colIndices } = findClearedLines(placed);
  const linesCleared = rowIndices.length + colIndices.length;
  if (linesCleared === 0) {
    return { grid: placed, linesCleared: 0 };
  }
  const resolved = resolveClearedLines(placed, rowIndices, colIndices, undefined, {
    bombShattersStone: true,
    infiniteMode,
  });
  return { grid: resolved.grid, linesCleared };
};

const countNeighborContacts = (grid: GridType, shape: ShapeDefinition, pos: Position): number => {
  let contacts = 0;
  const rows = shape.length;
  const cols = shape[0].length;
  for (let dr = 0; dr < rows; dr++) {
    for (let dc = 0; dc < cols; dc++) {
      if (shape[dr][dc] !== 1) continue;
      const r = pos.r + dr;
      const c = pos.c + dc;
      if (r === 0 || isCellFilled(grid[r - 1][c])) contacts++;
      if (r === BOARD_SIZE - 1 || isCellFilled(grid[r + 1][c])) contacts++;
      if (c === 0 || isCellFilled(grid[r][c - 1])) contacts++;
      if (c === BOARD_SIZE - 1 || isCellFilled(grid[r][c + 1])) contacts++;
    }
  }
  return contacts;
};

const listScoredPlacements = (
  grid: GridType,
  shape: ShapeDefinition,
  limitCount: number
): (Position & { linesCleared: number; score: number })[] => {
  const candidates: (Position & { linesCleared: number; score: number })[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!canPlaceShape(grid, shape, { r, c })) continue;
      const anticipated = findAnticipatedClearedLines(grid, shape, { r, c });
      const linesCleared = anticipated.rowIndices.length + anticipated.colIndices.length;
      const contacts = countNeighborContacts(grid, shape, { r, c });
      candidates.push({
        r,
        c,
        linesCleared,
        score: linesCleared * 120 + contacts,
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, limitCount);
};

const shapeSignature = (shape: ShapeDefinition): string =>
  shape.map((row) => row.join('')).join('/');

/**
 * Bounded recursive DFS solver verifying that ANY permutation of `matrices`
 * (typically 3 pieces) can be sequentially placed onto `grid`, accounting for line clears.
 */
export const canSolveTraySequence = (
  grid: GridType,
  matrices: ShapeDefinition[],
  options?: { infiniteMode?: boolean; maxNodes?: number }
): boolean => {
  if (matrices.length === 0) return true;
  if (matrices.length === 1) return canShapeFitAnywhere(grid, matrices[0]);

  const infiniteMode = Boolean(options?.infiniteMode);
  const budget = { left: options?.maxNodes ?? 260 };

  const dfs = (curGrid: GridType, remIndices: number[]): boolean => {
    if (remIndices.length === 0) return true;
    if (remIndices.length === 1) {
      return canShapeFitAnywhere(curGrid, matrices[remIndices[0]]);
    }
    if (budget.left <= 0) return false;

    const kLimit = remIndices.length >= 3 ? 14 : 12;
    const seenSigs = new Set<string>();

    for (let i = 0; i < remIndices.length; i++) {
      const idx = remIndices[i];
      const mat = matrices[idx];
      const sig = shapeSignature(mat);
      if (seenSigs.has(sig)) continue;
      seenSigs.add(sig);

      const placements = listScoredPlacements(curGrid, mat, kLimit);
      if (placements.length === 0) continue;

      const nextRem = remIndices.filter((_, pos) => pos !== i);
      for (let p = 0; p < placements.length; p++) {
        budget.left -= 1;
        if (budget.left < 0) return false;
        const sim = simulatePlaceAndClear(curGrid, mat, placements[p], infiniteMode);
        if (dfs(sim.grid, nextRem)) return true;
      }
    }
    return false;
  };

  return dfs(
    grid,
    matrices.map((_, i) => i)
  );
};

const buildConstructiveSolvableMatrices = (
  initialGrid: GridType,
  fillRatio: number,
  preferGentle: boolean,
  infiniteMode: boolean,
  maxTrayCells: number
): ShapeDefinition[] => {
  let simGrid = cloneGrid(initialGrid);
  const chosen: ShapeDefinition[] = [];
  let usedCells = 0;

  for (let slot = 0; slot < 3; slot++) {
    const reserveRemaining = 2 - slot;
    const cellCap = Math.max(1, maxTrayCells - usedCells - reserveRemaining);
    const orderedPools: ShapeDefinition[][] =
      !preferGentle && fillRatio < 0.56
        ? [
            SHAPES_TIER_2.filter((s) => countShapeCells(s) <= cellCap),
            SHAPES_TIER_1.filter((s) => countShapeCells(s) <= cellCap),
            SHAPES_TINY,
            [[[1]]],
          ]
        : [
            SHAPES_TIER_1.filter((s) => countShapeCells(s) <= cellCap),
            SHAPES_TINY,
            [[[1]]],
          ];

    let placedSlot = false;
    for (const pool of orderedPools) {
      if (pool.length === 0) continue;
      const fittingOptions: {
        shape: ShapeDefinition;
        placement: Position & { linesCleared: number; score: number };
      }[] = [];

      for (const shape of pool) {
        const bestPlacements = listScoredPlacements(simGrid, shape, 3);
        if (bestPlacements.length > 0) {
          fittingOptions.push({ shape, placement: bestPlacements[0] });
        }
      }
      if (fittingOptions.length === 0) continue;

      const clearers = fittingOptions.filter((opt) => opt.placement.linesCleared > 0);
      const sourceList =
        clearers.length > 0 && fillRatio >= 0.5 ? clearers : fittingOptions;
      const picked = sourceList[Math.floor(Math.random() * sourceList.length)];
      chosen.push(picked.shape);
      usedCells += countShapeCells(picked.shape);
      simGrid = simulatePlaceAndClear(
        simGrid,
        picked.shape,
        picked.placement,
        infiniteMode
      ).grid;
      placedSlot = true;
      break;
    }

    if (!placedSlot) {
      break;
    }
  }

  while (chosen.length < 3) {
    chosen.push([[1]]);
  }

  // Shuffle order so players still solve sequence organically
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
};

export const generateSmartShapes = (
  currentScore: number,
  grid: GridType,
  chapterIndex?: number,
  infiniteStage?: number,
  equalAll8Colors = false
): ShapeObj[] => {
  // Measure board fill ratio
  let filledCount = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isCellFilled(grid[r][c])) filledCount++;
    }
  }
  const fillRatio = filledCount / (BOARD_SIZE * BOARD_SIZE);

  // Calibrate Piece Size Weights cleanly per mode
  let w1 = 0.64;
  let w2 = 0.30;
  let w3 = 0.06;
  const isInfiniteStaged = typeof infiniteStage === 'number' && typeof chapterIndex !== 'number';
  const clampedStage = isInfiniteStaged ? Math.max(0, Math.min(5, Math.floor(infiniteStage!))) : 0;

  if (typeof chapterIndex === 'number') {
    if (chapterIndex <= 2) {
      w1 = 0.72;
      w2 = 0.25;
      w3 = 0.03;
    } else if (chapterIndex <= 6) {
      w1 = 0.58;
      w2 = 0.34;
      w3 = 0.08;
    } else {
      w1 = 0.50;
      w2 = 0.38;
      w3 = 0.12;
    }

    if (fillRatio >= 0.62) {
      w3 = 0;
      w1 = Math.min(0.84, w1 + 0.22);
      w2 = 1 - w1;
    } else if (fillRatio >= 0.48) {
      w3 *= 0.35;
      w1 = Math.min(0.75, w1 + 0.12);
      w2 = Math.max(0.15, 1 - w1 - w3);
    }
  } else if (isInfiniteStaged) {
    const STAGE_WEIGHTS: Record<number, [number, number, number]> = {
      0: [0.60, 0.34, 0.06], // 0 - 99,999
      1: [0.54, 0.36, 0.10], // 100k+
      2: [0.48, 0.40, 0.12], // 200k+
      3: [0.44, 0.42, 0.14], // 300k+
      4: [0.40, 0.44, 0.16], // 400k+
      5: [0.36, 0.46, 0.18], // 500k+
    };
    [w1, w2, w3] = STAGE_WEIGHTS[clampedStage];

    if (fillRatio >= 0.56) {
      w3 = 0;
      w1 = Math.min(0.84, w1 + 0.24);
      w2 = Math.max(0.16, 1 - w1);
    } else if (fillRatio >= 0.45) {
      const reducedW3 = w3 * 0.4;
      w1 = Math.min(0.76, w1 + (w3 - reducedW3));
      w2 = Math.max(0.18, 1 - w1 - reducedW3);
      w3 = reducedW3;
    }
  } else {
    if (currentScore < 3000) {
      w1 = 0.74;
      w2 = 0.24;
      w3 = 0.02;
    } else if (currentScore < 12000) {
      w1 = 0.58;
      w2 = 0.34;
      w3 = 0.08;
    } else {
      w1 = 0.48;
      w2 = 0.40;
      w3 = 0.12;
    }
    if (fillRatio >= 0.62) {
      w3 = 0;
      w1 = Math.min(0.84, w1 + 0.22);
      w2 = 1 - w1;
    } else if (fillRatio >= 0.48) {
      w3 *= 0.35;
      w1 = Math.min(0.75, w1 + 0.12);
      w2 = Math.max(0.15, 1 - w1 - w3);
    }
  }

  const pickRandom = <T,>(pool: T[]): T =>
    pool[Math.floor(Math.random() * pool.length)];

  // Enforce fair per-tray cell budget & prevent early/crowded large-block floods
  const isEarlyGentle =
    (isInfiniteStaged && clampedStage === 0 && currentScore < 20000) ||
    (typeof chapterIndex === 'number' && chapterIndex <= 3);
  const allowTier3 = fillRatio < 0.56 && !isEarlyGentle;
  const maxTrayCells =
    fillRatio >= 0.56
      ? 10
      : (isInfiniteStaged && clampedStage === 0 && currentScore < 30000) || isEarlyGentle
      ? 11
      : 13;

  const buildCandidateMatrices = (): ShapeDefinition[] => {
    const mats: ShapeDefinition[] = [];
    let usedCells = 0;

    // Guarantee at least 1 crisp small anchor (2 tiny pieces if dangerously full)
    const smallCount = fillRatio >= 0.68 ? 2 : 1;
    for (let i = 0; i < smallCount; i++) {
      const pool =
        fillRatio >= 0.56 || isEarlyGentle ? SHAPES_TINY : SHAPES_TIER_1;
      const m = pickRandom(pool);
      mats.push(m);
      usedCells += countShapeCells(m);
    }

    let hasLargePiece = false;
    while (mats.length < 3) {
      const remSlotsAfter = 2 - mats.length;
      const budgetLeft = Math.max(1, maxTrayCells - usedCells - remSlotsAfter);
      const t1Pool = SHAPES_TIER_1.filter((s) => countShapeCells(s) <= budgetLeft);
      const t2Pool = SHAPES_TIER_2.filter((s) => countShapeCells(s) <= budgetLeft);
      const t3Pool = SHAPES_TIER_3.filter((s) => countShapeCells(s) <= budgetLeft);

      const roll = Math.random();
      let picked: ShapeDefinition;
      if (roll < w1 || (t2Pool.length === 0 && (hasLargePiece || !allowTier3 || t3Pool.length === 0))) {
        picked = pickRandom(t1Pool.length > 0 ? t1Pool : SHAPES_TINY);
      } else if (
        roll < w1 + w2 ||
        hasLargePiece ||
        !allowTier3 ||
        t3Pool.length === 0
      ) {
        picked = pickRandom(
          t2Pool.length > 0 ? t2Pool : t1Pool.length > 0 ? t1Pool : SHAPES_TINY
        );
      } else {
        picked = pickRandom(t3Pool);
        hasLargePiece = true;
      }

      mats.push(picked);
      usedCells += countShapeCells(picked);
    }

    for (let i = mats.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mats[i], mats[j]] = [mats[j], mats[i]];
    }
    return mats;
  };

  // Sample up to 14 budget-respecting hands & validate full 3-piece sequential solvability!
  let finalMatrices: ShapeDefinition[] | null = null;
  const solverOptions = { infiniteMode: isInfiniteStaged, maxNodes: 260 };
  const hasAnyEmpty = filledCount < BOARD_SIZE * BOARD_SIZE;

  if (hasAnyEmpty) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const cand = buildCandidateMatrices();
      if (canSolveTraySequence(grid, cand, solverOptions)) {
        finalMatrices = cand;
        break;
      }
    }
    if (!finalMatrices) {
      finalMatrices = buildConstructiveSolvableMatrices(
        grid,
        fillRatio,
        !allowTier3,
        isInfiniteStaged,
        maxTrayCells
      );
    }
  } else {
    finalMatrices = buildCandidateMatrices();
  }

  // Draw colors ONLY ONCE per finalized shape so uniform 1/8 All-Stars bag odds stay exact!
  const bucketOrder = [0, 1, 2];
  for (let i = bucketOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bucketOrder[i], bucketOrder[j]] = [bucketOrder[j], bucketOrder[i]];
  }
  let colorCursor = 0;
  const usedTrayColors = new Set<string>();
  const pickBalancedColor = (): string => {
    if (equalAll8Colors) {
      const c = drawEqualAllStarsColor(usedTrayColors);
      usedTrayColors.add(c);
      return c;
    }
    const bucket = SANRIO_BALANCED_COLOR_BUCKETS[bucketOrder[colorCursor % 3]];
    colorCursor += 1;
    return bucket[Math.floor(Math.random() * bucket.length)] || SHAPE_COLORS[0];
  };

  return finalMatrices.map((matrix) => ({
    id: Math.random().toString(36).slice(2, 11),
    matrix,
    color: pickBalancedColor(),
  }));
};

/**
 * Determines whether an active touch drag has genuinely moved below the playable 10x10 board
 * into the cancel zone. Uses the lifted floating piece's bottom edge (`visualBottom`) relative
 * to `gridRect.bottom` so placing any shape height (1x1..5x1) onto Row 9 (the last row) NEVER
 * false-cancels even when the player's thumb rests over the tray below the board.
 */
export function isTouchDragInCancelZone(
  clientY: number,
  visualY: number,
  shapeRows: number,
  gridRect: { top: number; bottom: number } | null,
  trayRect: { top: number; bottom: number } | null,
  gridCellSizeY: number
): boolean {
  if (!trayRect) return false;
  if (clientY < trayRect.top + 8) return false;
  if (!gridRect) return true;
  const cellY = Math.max(12, gridCellSizeY);
  const visualBottom = visualY + shapeRows * cellY;
  return visualBottom > gridRect.bottom + cellY * 0.85;
}
