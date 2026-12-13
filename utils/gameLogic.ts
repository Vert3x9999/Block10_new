import { BOARD_SIZE, SHAPES_TIER_1, SHAPES_TIER_2, SHAPES_TIER_3, SHAPE_COLORS } from '../constants';
import { GridType, BoardCell, ShapeDefinition, Position, ShapeObj, LevelConfig } from '../types';
import { SANRIO_BALANCED_COLOR_BUCKETS } from './sanrioBlockIcons';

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
  gimmick?: LevelConfig['gimmick']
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
      bonusMoves += 1;
      bonusScore += 400;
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

  // Detonate 3x3 bomb blasts
  bombCenters.forEach(({ r: br, c: bc }) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = br + dr;
        const nc = bc + dc;
        if (!isValidPos(nr, nc)) continue;
        const target = nextGrid[nr][nc];
        if (target.special === 'stone') continue;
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
    frostCracked,
    voidBroken,
    hourglassClaimed,
    gravityCascades,
  };
};

// Deterministic board generator for all 10 creative campaign chapters!
export const createLevelGrid = (level: LevelConfig): GridType => {
  const grid = createEmptyGrid();
  const idx = level.levelIndex; // 1..10

  switch (level.gimmick) {
    case 'classic':
      // Pure clean board
      break;

    case 'preset': {
      // Chapter 2: Symmetrical golden mosaic formations (progressively richer)
      const gold = '#eab308';
      const amber = '#f59e0b';
      const patterns: Position[][] = [
        [{ r: 4, c: 4 }, { r: 4, c: 5 }, { r: 5, c: 4 }, { r: 5, c: 5 }],
        [{ r: 3, c: 4 }, { r: 3, c: 5 }, { r: 6, c: 4 }, { r: 6, c: 5 }, { r: 4, c: 3 }, { r: 5, c: 3 }, { r: 4, c: 6 }, { r: 5, c: 6 }],
        [{ r: 2, c: 2 }, { r: 2, c: 7 }, { r: 7, c: 2 }, { r: 7, c: 7 }, { r: 4, c: 4 }, { r: 5, c: 5 }],
        [{ r: 4, c: 1 }, { r: 4, c: 2 }, { r: 4, c: 7 }, { r: 4, c: 8 }, { r: 5, c: 1 }, { r: 5, c: 2 }, { r: 5, c: 7 }, { r: 5, c: 8 }],
      ];
      const chosen = patterns[(idx - 1) % patterns.length];
      chosen.forEach(({ r, c }, i) => {
        grid[r][c] = { color: i % 2 === 0 ? gold : amber };
      });
      if (idx >= 6) {
        grid[1][4] = { color: gold };
        grid[1][5] = { color: amber };
        grid[8][4] = { color: amber };
        grid[8][5] = { color: gold };
      }
      break;
    }

    case 'prism': {
      // Chapter 3: 2x Prism multiplier tiles scattered strategically
      const spots: Position[] = [
        { r: 2, c: 2 },
        { r: 2, c: 7 },
        { r: 7, c: 2 },
        { r: 7, c: 7 },
        { r: 4, c: 5 },
        { r: 5, c: 4 },
      ];
      const count = Math.min(spots.length, 3 + Math.floor(idx / 3));
      for (let i = 0; i < count; i++) {
        const p = spots[(i + idx) % spots.length];
        grid[p.r][p.c] = { color: null, special: 'prism' };
      }
      break;
    }

    case 'stone': {
      // Chapter 4: Indestructible ancient stone pillars (help complete lines, constrain layout)
      const pillarSets: Position[][] = [
        [{ r: 4, c: 4 }, { r: 5, c: 5 }],
        [{ r: 2, c: 2 }, { r: 7, c: 7 }, { r: 2, c: 7 }, { r: 7, c: 2 }],
        [{ r: 0, c: 4 }, { r: 9, c: 5 }, { r: 4, c: 0 }, { r: 5, c: 9 }],
        [{ r: 3, c: 3 }, { r: 3, c: 6 }, { r: 6, c: 3 }, { r: 6, c: 6 }],
        [{ r: 1, c: 1 }, { r: 1, c: 8 }, { r: 4, c: 4 }, { r: 5, c: 5 }, { r: 8, c: 1 }, { r: 8, c: 8 }],
      ];
      const pillars = pillarSets[(idx - 1) % pillarSets.length];
      pillars.forEach(({ r, c }) => {
        grid[r][c] = { color: '#475569', special: 'stone' };
      });
      break;
    }

    case 'frost': {
      // Chapter 5: 2-layer frosted ice blocks
      const frostCount = 4 + Math.min(6, Math.floor(idx * 0.7));
      const candidates: Position[] = [
        { r: 4, c: 4 }, { r: 4, c: 5 }, { r: 5, c: 4 }, { r: 5, c: 5 },
        { r: 2, c: 4 }, { r: 2, c: 5 }, { r: 7, c: 4 }, { r: 7, c: 5 },
        { r: 4, c: 2 }, { r: 5, c: 7 },
      ];
      for (let i = 0; i < frostCount; i++) {
        const p = candidates[i % candidates.length];
        grid[p.r][p.c] = { color: '#0ea5e9', special: 'frost', hp: 2 };
      }
      break;
    }

    case 'void': {
      // Chapter 6: Void Seals (+1 move when shattered)
      const voidSpots: Position[] = [
        { r: 1, c: 4 }, { r: 8, c: 5 }, { r: 4, c: 1 }, { r: 5, c: 8 },
        { r: 2, c: 2 }, { r: 7, c: 7 }, { r: 2, c: 7 }, { r: 7, c: 2 },
      ];
      const count = 4 + (idx % 4);
      for (let i = 0; i < count; i++) {
        const p = voidSpots[i % voidSpots.length];
        grid[p.r][p.c] = { color: '#7c3aed', special: 'void' };
      }
      break;
    }

    case 'hourglass': {
      // Chapter 7: Four symmetrical Hourglass time-extension tiles + light pre-placed blocks
      const hgSpots: Position[] = [
        { r: 3, c: 3 }, { r: 6, c: 6 }, { r: 3, c: 6 }, { r: 6, c: 3 },
      ];
      hgSpots.forEach(({ r, c }) => {
        grid[r][c] = { color: null, special: 'hourglass' };
      });
      if (idx >= 5) {
        grid[4][4] = { color: '#f97316' };
        grid[5][5] = { color: '#f97316' };
      }
      break;
    }

    case 'bomb': {
      // Chapter 8: Energy bomb cores surrounded by clusters ready to explode
      const bombSpots: Position[] = [
        { r: 3, c: 3 }, { r: 6, c: 6 }, { r: 3, c: 6 }, { r: 6, c: 3 },
      ];
      const numBombs = idx <= 4 ? 2 : 3;
      for (let i = 0; i < numBombs; i++) {
        const b = bombSpots[i];
        grid[b.r][b.c] = { color: '#ef4444', special: 'bomb' };
        // Place two neighboring blocks so the blast feels impactful
        if (isValidPos(b.r, b.c + 1) && !isCellFilled(grid[b.r][b.c + 1])) {
          grid[b.r][b.c + 1] = { color: '#f97316' };
        }
        if (isValidPos(b.r + 1, b.c) && !isCellFilled(grid[b.r + 1][b.c])) {
          grid[b.r + 1][b.c] = { color: '#eab308' };
        }
      }
      break;
    }

    case 'gravity': {
      // Chapter 9: Floating starter blocks at upper rows to showcase cascading gravity
      const seedCols = [1, 3, 5, 6, 8];
      seedCols.forEach((c, i) => {
        const r = 7 + ((i + idx) % 3);
        grid[r][c] = { color: SHAPE_COLORS[(i + idx) % SHAPE_COLORS.length] };
      });
      if (idx >= 5) {
        grid[5][4] = { color: '#10b981' };
        grid[5][5] = { color: '#06b6d4' };
      }
      break;
    }

    case 'master': {
      // Chapter 10: Master Crucible — Prisms + Frost + Hourglass + Bombs + Stones!
      grid[2][2] = { color: null, special: 'prism' };
      grid[7][7] = { color: null, special: 'prism' };
      grid[2][7] = { color: null, special: 'hourglass' };
      grid[7][2] = { color: null, special: 'hourglass' };
      grid[4][4] = { color: '#0ea5e9', special: 'frost', hp: 2 };
      grid[5][5] = { color: '#0ea5e9', special: 'frost', hp: 2 };
      grid[4][5] = { color: '#ef4444', special: 'bomb' };
      grid[5][4] = { color: '#7c3aed', special: 'void' };
      if (idx >= 5) {
        grid[0][4] = { color: '#475569', special: 'stone' };
        grid[9][5] = { color: '#475569', special: 'stone' };
      }
      break;
    }
  }

  return grid;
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

// Smart Shape Generation with Low Large-Block Rate & Crowded-Board Relief
export const generateSmartShapes = (
  currentScore: number,
  grid: GridType,
  chapterIndex?: number
): ShapeObj[] => {
  const newShapes: ShapeObj[] = [];

  // Measure board fill ratio to prevent unfair large-piece deaths on crowded boards
  let filledCount = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isCellFilled(grid[r][c])) filledCount++;
    }
  }
  const fillRatio = filledCount / (BOARD_SIZE * BOARD_SIZE);

  // Much fairer weights: small & medium blocks dominate, large Tier-3 blocks stay genuinely rare
  let w1 = 0.64;
  let w2 = 0.30;
  let w3 = 0.06;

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
  }

  // Dynamic danger relief: drastically cut large blocks when the board is >= 48% full
  if (fillRatio >= 0.62) {
    w3 = 0;
    w1 = Math.min(0.84, w1 + 0.22);
    w2 = 1 - w1;
  } else if (fillRatio >= 0.48) {
    w3 *= 0.35;
    w1 = Math.min(0.75, w1 + 0.12);
    w2 = Math.max(0.15, 1 - w1 - w3);
  }

  const pickRandom = (pool: ShapeDefinition[]): ShapeDefinition =>
    pool[Math.floor(Math.random() * pool.length)];

  // Guarantee exact 1:1:1 balanced variant distribution (head / friend / emblem) in every 3-piece hand!
  const bucketOrder = [0, 1, 2];
  for (let i = bucketOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bucketOrder[i], bucketOrder[j]] = [bucketOrder[j], bucketOrder[i]];
  }
  let colorCursor = 0;
  const pickBalancedColor = (): string => {
    const bucket = SANRIO_BALANCED_COLOR_BUCKETS[bucketOrder[colorCursor % 3]];
    colorCursor += 1;
    return bucket[Math.floor(Math.random() * bucket.length)] || SHAPE_COLORS[0];
  };

  const createShape = (matrix: ShapeDefinition, fixedColor?: string): ShapeObj => ({
    id: Math.random().toString(36).slice(2, 11),
    matrix,
    color: fixedColor ?? pickBalancedColor(),
  });

  // Always include at least one Tier 1 piece (and two when the board is very tight)
  const guaranteedSmallCount = fillRatio >= 0.62 ? 2 : 1;
  for (let i = 0; i < guaranteedSmallCount; i++) {
    newShapes.push(createShape(pickRandom(SHAPES_TIER_1)));
  }

  // Cap at most ONE large (Tier 3) block per 3-piece deal, and never deal a Tier 3 that doesn't fit
  let hasLargePiece = false;
  while (newShapes.length < 3) {
    const r = Math.random();
    if (r < w1) {
      newShapes.push(createShape(pickRandom(SHAPES_TIER_1)));
    } else if (r < w1 + w2 || hasLargePiece) {
      newShapes.push(createShape(pickRandom(SHAPES_TIER_2)));
    } else {
      const candidate = pickRandom(SHAPES_TIER_3);
      if (canShapeFitAnywhere(grid, candidate)) {
        newShapes.push(createShape(candidate));
        hasLargePiece = true;
      } else {
        // Don't hand the player an unplaceable giant piece—swap for a tactical medium piece
        newShapes.push(createShape(pickRandom(SHAPES_TIER_2)));
      }
    }
  }

  // Shuffle tray order
  for (let i = newShapes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newShapes[i], newShapes[j]] = [newShapes[j], newShapes[i]];
  }

  // Impossible Hand Prevention: if empty cells exist, guarantee at least 1 fitting piece
  const hasEmptyCell = filledCount < BOARD_SIZE * BOARD_SIZE;
  if (hasEmptyCell) {
    const fittingCount = newShapes.filter((s) => canShapeFitAnywhere(grid, s.matrix)).length;
    if (fittingCount === 0) {
      const fittingSmall = SHAPES_TIER_1.filter((m) => canShapeFitAnywhere(grid, m));
      newShapes[0] = createShape(
        fittingSmall.length > 0 ? pickRandom(fittingSmall) : [[1]],
        newShapes[0].color
      );
    }
  }

  return newShapes;
};
