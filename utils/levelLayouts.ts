import { BoardCell, ChapterGimmick, GridType, LevelConfig, Position } from '../types';

const BOARD_DIM = 10;

export interface BilingualLabel {
  zh: string;
  en: string;
}

const GOLD = '#eab308';
const AMBER = '#f59e0b';
const SKY = '#3b82f6';
const TEAL = '#06b6d4';
const EMERALD = '#10b981';
const ROSE = '#f43f5e';
const ORANGE = '#f97316';
const VIOLET = '#8b5cf6';
const STONE_COLOR = '#475569';
const FROST_COLOR = '#0ea5e9';
const VOID_COLOR = '#7c3aed';
const BOMB_COLOR = '#ef4444';

const WARM_MOSAIC_COLORS = [GOLD, AMBER];
const GRAVITY_COLORS = [SKY, EMERALD, AMBER, VIOLET, ROSE, TEAL];

type PatternCoords = readonly [number, number][];

const CH1_CLASSIC_FORMATIONS: readonly { name: BilingualLabel; cells: PatternCoords }[] = [
  { name: { zh: '純白起點', en: 'Pure Blank' }, cells: [] },
  { name: { zh: '雙星初現', en: 'Twin Sparks' }, cells: [[4, 4], [5, 5]] },
  { name: { zh: '對角步階', en: 'Diagonal Steps' }, cells: [[2, 2], [3, 3], [6, 6], [7, 7]] },
  { name: { zh: '四隅徽印', en: 'Corner Anchors' }, cells: [[1, 1], [1, 8], [8, 1], [8, 8]] },
  { name: { zh: '雙翼展開', en: 'Twin Wings' }, cells: [[4, 1], [4, 2], [5, 7], [5, 8]] },
  { name: { zh: '中軸門柱', en: 'Center Pillars' }, cells: [[2, 4], [2, 5], [7, 4], [7, 5]] },
  { name: { zh: '交錯浮島', en: 'Drift Islands' }, cells: [[1, 3], [3, 7], [6, 2], [8, 6], [4, 4], [5, 5]] },
  { name: { zh: '微型菱心', en: 'Mini Diamond' }, cells: [[3, 4], [4, 3], [4, 6], [5, 3], [5, 6], [6, 5]] },
  { name: { zh: '雙軌序陣', en: 'Twin Rails' }, cells: [[2, 2], [2, 3], [2, 6], [2, 7], [7, 2], [7, 3], [7, 6], [7, 7]] },
  { name: { zh: '初章凱旋門', en: 'Genesis Arch' }, cells: [[1, 4], [1, 5], [3, 1], [3, 8], [6, 1], [6, 8], [8, 4], [8, 5]] },
];

const CH2_PRESET_FORMATIONS: readonly { name: BilingualLabel; cells: PatternCoords }[] = [
  { name: { zh: '黃金方印', en: 'Gold Stamp' }, cells: [[4, 4], [4, 5], [5, 4], [5, 5]] },
  { name: { zh: '十字星輝', en: 'Cross Star' }, cells: [[3, 4], [3, 5], [6, 4], [6, 5], [4, 3], [5, 3], [4, 6], [5, 6]] },
  { name: { zh: '四隅寶箱', en: 'Four Coffers' }, cells: [[1, 1], [1, 2], [2, 1], [1, 7], [1, 8], [2, 8], [7, 1], [8, 1], [8, 2], [7, 8], [8, 7], [8, 8]] },
  { name: { zh: '雙橋列陣', en: 'Twin Bridges' }, cells: [[4, 0], [4, 1], [4, 2], [4, 7], [4, 8], [4, 9], [5, 0], [5, 1], [5, 8], [5, 9]] },
  { name: { zh: '金羽折翼', en: 'Golden Chevron' }, cells: [[2, 3], [2, 6], [3, 4], [3, 5], [6, 2], [6, 7], [7, 1], [7, 8]] },
  { name: { zh: '蝶翼沙漏', en: 'Butterfly Mosaic' }, cells: [[2, 2], [2, 7], [3, 3], [3, 6], [4, 4], [5, 5], [6, 3], [6, 6], [7, 2], [7, 7]] },
  { name: { zh: '迴旋風車', en: 'Gold Pinwheel' }, cells: [[1, 4], [2, 4], [4, 7], [4, 8], [7, 5], [8, 5], [5, 1], [5, 2], [4, 4], [5, 5]] },
  { name: { zh: '雙塔壁壘', en: 'Twin Bastions' }, cells: [[2, 2], [3, 2], [4, 2], [5, 2], [4, 7], [5, 7], [6, 7], [7, 7], [1, 5], [8, 4]] },
  { name: { zh: '斜階金浪', en: 'Staircase Wave' }, cells: [[1, 1], [1, 2], [3, 3], [3, 4], [5, 5], [5, 6], [7, 7], [7, 8], [6, 1], [2, 8]] },
  { name: { zh: '皇家太陽紋', en: 'Royal Sun Crest' }, cells: [[1, 4], [1, 5], [4, 1], [5, 1], [4, 8], [5, 8], [8, 4], [8, 5], [3, 3], [3, 6], [6, 3], [6, 6]] },
];

const CH3_PRISM_FORMATIONS: readonly {
  name: BilingualLabel;
  prisms: PatternCoords;
  blocks: PatternCoords;
}[] = [
  { name: { zh: '三角稜鏡', en: 'Triad Prism' }, prisms: [[2, 2], [2, 7], [7, 5]], blocks: [[4, 4], [5, 5]] },
  { name: { zh: '對角星陣', en: 'Diagonal Matrix' }, prisms: [[1, 1], [4, 4], [5, 5], [8, 8]], blocks: [[1, 8], [8, 1]] },
  { name: { zh: '鑽石焦點', en: 'Diamond Lens' }, prisms: [[2, 4], [4, 2], [5, 7], [7, 5]], blocks: [[4, 5], [5, 4]] },
  { name: { zh: '雙線折射', en: 'Twin Refraction' }, prisms: [[2, 2], [2, 7], [7, 2], [7, 7]], blocks: [[4, 1], [4, 8], [5, 1], [5, 8]] },
  { name: { zh: '中心星環', en: 'Center Ring' }, prisms: [[3, 3], [3, 6], [6, 3], [6, 6], [4, 5]], blocks: [[1, 4], [8, 5]] },
  { name: { zh: '馬蹄光軌', en: 'Horseshoe Ray' }, prisms: [[1, 2], [4, 1], [7, 2], [4, 8], [7, 7]], blocks: [[2, 5], [3, 5], [6, 5]] },
  { name: { zh: '棋盤聚光', en: 'Chess Focus' }, prisms: [[2, 1], [2, 8], [5, 4], [5, 5], [8, 2], [8, 7]], blocks: [[0, 4], [0, 5], [9, 4], [9, 5]] },
  { name: { zh: '折線萬花筒', en: 'Kaleidoscope' }, prisms: [[1, 3], [3, 6], [5, 2], [7, 7], [4, 5]], blocks: [[2, 2], [6, 6], [1, 7], [8, 2]] },
  { name: { zh: '雙翼稜彩', en: 'Prism Wings' }, prisms: [[1, 4], [2, 2], [2, 7], [7, 2], [7, 7], [8, 5]], blocks: [[4, 4], [4, 5], [5, 4], [5, 5]] },
  { name: { zh: '星耀八角陣', en: 'Octagon Array' }, prisms: [[1, 2], [1, 7], [4, 4], [5, 5], [8, 2], [8, 7]], blocks: [[2, 4], [2, 5], [7, 4], [7, 5], [4, 1], [5, 8]] },
];

const CH4_STONE_FORMATIONS: readonly {
  name: BilingualLabel;
  stones: PatternCoords;
  blocks?: PatternCoords;
}[] = [
  { name: { zh: '雙柱古門', en: 'Twin Pillars' }, stones: [[4, 4], [5, 5]] },
  { name: { zh: '四方石塔', en: 'Four Towers' }, stones: [[2, 2], [2, 7], [7, 2], [7, 7]] },
  { name: { zh: '外環鎖鑰', en: 'Outer Anchors' }, stones: [[0, 4], [4, 0], [5, 9], [9, 5]], blocks: [[4, 4], [5, 5]] },
  { name: { zh: '內殿迴廊', en: 'Inner Cloister' }, stones: [[3, 3], [3, 6], [6, 3], [6, 6]], blocks: [[1, 4], [8, 5]] },
  { name: { zh: '斜谷岩壁', en: 'Diagonal Ridge' }, stones: [[1, 2], [3, 4], [6, 5], [8, 7]], blocks: [[2, 7], [7, 2]] },
  { name: { zh: '分裂中庭', en: 'Split Courtyard' }, stones: [[1, 4], [2, 4], [7, 5], [8, 5]], blocks: [[4, 1], [5, 8]] },
  { name: { zh: '錯落遺蹟', en: 'Offset Ruins' }, stones: [[1, 1], [1, 8], [4, 5], [5, 4], [8, 1], [8, 8]] },
  { name: { zh: '雙翼要塞', en: 'Twin Bastions' }, stones: [[2, 1], [2, 8], [4, 4], [5, 5], [7, 1], [7, 8]], blocks: [[0, 4], [9, 5]] },
  { name: { zh: '鑽石石碑', en: 'Diamond Monolith' }, stones: [[1, 4], [4, 1], [4, 8], [8, 5], [5, 5]] },
  { name: { zh: '失落神殿', en: 'Sunken Temple' }, stones: [[1, 2], [1, 7], [3, 5], [6, 4], [8, 2], [8, 7]], blocks: [[4, 4], [5, 5]] },
];

const CH5_FROST_FORMATIONS: readonly {
  name: BilingualLabel;
  frosts: PatternCoords;
  blocks?: PatternCoords;
}[] = [
  { name: { zh: '初霜核心', en: 'Frost Core' }, frosts: [[4, 4], [4, 5], [5, 4], [5, 5]] },
  { name: { zh: '寒冰十字', en: 'Glacial Cross' }, frosts: [[2, 4], [2, 5], [4, 2], [5, 7], [7, 4], [7, 5]] },
  { name: { zh: '四角冰川', en: 'Corner Glaciers' }, frosts: [[1, 1], [1, 8], [8, 1], [8, 8], [4, 4], [5, 5]] },
  { name: { zh: '雙峰冰山', en: 'Twin Icebergs' }, frosts: [[2, 2], [2, 3], [3, 2], [6, 7], [7, 6], [7, 7]], blocks: [[4, 5], [5, 4]] },
  { name: { zh: '冰封之橋', en: 'Frozen Bridge' }, frosts: [[4, 1], [4, 3], [4, 6], [4, 8], [5, 4], [5, 5]], blocks: [[1, 4], [8, 5]] },
  { name: { zh: '折線冰紋', en: 'Zigzag Frost' }, frosts: [[1, 3], [2, 4], [4, 5], [6, 4], [7, 5], [8, 6]], blocks: [[2, 7], [7, 2]] },
  { name: { zh: '雪花結晶', en: 'Snowflake Ring' }, frosts: [[2, 4], [4, 2], [4, 7], [7, 5], [3, 3], [3, 6], [6, 3], [6, 6]] },
  { name: { zh: '極地雙欄', en: 'Polar Twin Rows' }, frosts: [[2, 2], [2, 4], [2, 6], [7, 3], [7, 5], [7, 7], [4, 4], [5, 5]] },
  { name: { zh: '裂谷冰牆', en: 'Crevasse Wall' }, frosts: [[1, 2], [2, 2], [3, 2], [6, 7], [7, 7], [8, 7], [4, 5], [5, 4]], blocks: [[1, 7], [8, 2]] },
  { name: { zh: '永凍皇冠', en: 'Permafrost Crown' }, frosts: [[1, 1], [1, 4], [1, 8], [4, 3], [4, 6], [5, 3], [5, 6], [8, 1], [8, 5], [8, 8]] },
];

const CH6_VOID_FORMATIONS: readonly {
  name: BilingualLabel;
  voids: PatternCoords;
  blocks?: PatternCoords;
}[] = [
  { name: { zh: '邊緣傳送門', en: 'Edge Portals' }, voids: [[1, 4], [4, 1], [5, 8], [8, 5]] },
  { name: { zh: '內核菱封', en: 'Inner Void' }, voids: [[2, 4], [4, 2], [5, 7], [7, 5]], blocks: [[4, 4], [5, 5]] },
  { name: { zh: '螺旋裂隙', en: 'Spiral Rift' }, voids: [[1, 2], [2, 7], [4, 4], [7, 2], [8, 7]], blocks: [[3, 6], [6, 3]] },
  { name: { zh: '雙通道封印', en: 'Twin Corridors' }, voids: [[2, 2], [2, 7], [7, 2], [7, 7], [4, 5]], blocks: [[4, 1], [4, 8], [5, 1], [5, 8]] },
  { name: { zh: '對角時空門', en: 'Diagonal Rift' }, voids: [[1, 1], [3, 3], [6, 6], [8, 8], [4, 7]], blocks: [[2, 6], [7, 2]] },
  { name: { zh: '星界十字', en: 'Astral Cross' }, voids: [[1, 4], [4, 1], [4, 8], [5, 4], [8, 5]], blocks: [[2, 2], [2, 7], [7, 2], [7, 7]] },
  { name: { zh: '軌道封環', en: 'Orbit Seal' }, voids: [[2, 3], [3, 6], [5, 2], [6, 7], [7, 4], [4, 5]], blocks: [[1, 1], [8, 8]] },
  { name: { zh: '斷橋虛空', en: 'Rift Bridge' }, voids: [[4, 2], [4, 7], [5, 2], [5, 7], [1, 5], [8, 4]], blocks: [[3, 4], [6, 5]] },
  { name: { zh: '雙渦流陣', en: 'Twin Vortex' }, voids: [[1, 2], [2, 1], [4, 4], [5, 5], [7, 8], [8, 7]], blocks: [[1, 7], [8, 2], [3, 6], [6, 3]] },
  { name: { zh: '深淵終焉門', en: 'Abyssal Gate' }, voids: [[0, 4], [1, 7], [2, 7], [4, 4], [5, 5], [7, 2], [7, 7], [8, 5]], blocks: [[4, 1], [5, 8]] },
];

const CH7_HOURGLASS_FORMATIONS: readonly {
  name: BilingualLabel;
  hourglasses: PatternCoords;
  blocks?: PatternCoords;
}[] = [
  { name: { zh: '時光四隅', en: 'Chronos Corners' }, hourglasses: [[3, 3], [3, 6], [6, 3], [6, 6]] },
  { name: { zh: '雙沙漏對軸', en: 'Split Sands' }, hourglasses: [[2, 4], [4, 2], [5, 7], [7, 5]], blocks: [[4, 4], [5, 5]] },
  { name: { zh: '外圍計時器', en: 'Outer Clock' }, hourglasses: [[1, 2], [1, 7], [8, 2], [8, 7]], blocks: [[3, 3], [3, 6], [6, 3], [6, 6]] },
  { name: { zh: '斜影沙流', en: 'Tilted Hourglass' }, hourglasses: [[1, 1], [3, 6], [6, 3], [8, 8]], blocks: [[4, 4], [4, 5], [5, 4], [5, 5]] },
  { name: { zh: '鐘擺雙門', en: 'Pendulum Gate' }, hourglasses: [[2, 2], [4, 7], [5, 2], [7, 7]], blocks: [[1, 4], [1, 5], [8, 4], [8, 5]] },
  { name: { zh: '中環急行', en: 'Chrono Ring' }, hourglasses: [[2, 4], [4, 7], [5, 2], [7, 5], [4, 4]], blocks: [[1, 1], [1, 8], [8, 1], [8, 8]] },
  { name: { zh: '交錯時軌', en: 'Crossed Tracks' }, hourglasses: [[1, 3], [3, 8], [6, 1], [8, 6]], blocks: [[2, 4], [2, 5], [4, 2], [5, 7], [7, 4], [7, 5]] },
  { name: { zh: '風暴計時點', en: 'Tempo Nodes' }, hourglasses: [[2, 2], [2, 7], [5, 5], [7, 2], [7, 7]], blocks: [[3, 4], [4, 3], [4, 6], [6, 4], [6, 5]] },
  { name: { zh: '加速迴廊', en: 'Sprint Hall' }, hourglasses: [[1, 5], [4, 1], [5, 8], [8, 4]], blocks: [[2, 2], [2, 7], [3, 3], [3, 6], [6, 3], [6, 6], [7, 2], [7, 7]] },
  { name: { zh: '永恆星鐘', en: 'Astral Clockwork' }, hourglasses: [[2, 2], [2, 7], [4, 5], [7, 2], [7, 7]], blocks: [[1, 4], [1, 5], [4, 1], [5, 1], [4, 8], [5, 8], [8, 4], [8, 5]] },
];

const CH8_BOMB_FORMATIONS: readonly {
  name: BilingualLabel;
  bombs: PatternCoords;
  clusters: PatternCoords;
}[] = [
  { name: { zh: '雙核引信', en: 'Twin Cores' }, bombs: [[3, 3], [6, 6]], clusters: [[3, 4], [4, 3], [6, 5], [5, 6]] },
  { name: { zh: '對角火線', en: 'Crossed Fuses' }, bombs: [[2, 7], [7, 2]], clusters: [[2, 6], [3, 7], [6, 2], [7, 3], [4, 4], [5, 5]] },
  { name: { zh: '三核心三角', en: 'Triad Blast' }, bombs: [[2, 4], [6, 2], [6, 7]], clusters: [[2, 5], [3, 4], [6, 3], [7, 2], [6, 6], [7, 7]] },
  { name: { zh: '四隅炸點', en: 'Corner Charges' }, bombs: [[2, 2], [2, 7], [7, 7]], clusters: [[2, 3], [3, 2], [2, 6], [3, 7], [6, 7], [7, 6]] },
  { name: { zh: '中心反應爐', en: 'Central Reactor' }, bombs: [[4, 4], [5, 5], [2, 2]], clusters: [[4, 5], [5, 4], [3, 4], [6, 5], [2, 3], [3, 2]] },
  { name: { zh: '環狀引爆帶', en: 'Ring Detonator' }, bombs: [[2, 5], [5, 2], [7, 6]], clusters: [[2, 4], [3, 5], [4, 2], [5, 3], [6, 6], [7, 5]] },
  { name: { zh: '分裂彈藥庫', en: 'Split Silos' }, bombs: [[1, 2], [4, 7], [7, 3]], clusters: [[1, 3], [2, 2], [4, 6], [5, 7], [7, 4], [8, 3], [4, 2], [6, 6]] },
  { name: { zh: '連鎖星芒陣', en: 'Chain Star' }, bombs: [[1, 4], [4, 1], [5, 8], [8, 5]], clusters: [[1, 5], [2, 4], [4, 2], [5, 7], [7, 5]] },
  { name: { zh: '要塞破壁組', en: 'Fortress Breakers' }, bombs: [[3, 2], [3, 7], [6, 2], [6, 7]], clusters: [[3, 3], [3, 6], [6, 3], [6, 6], [4, 4], [5, 5]] },
  { name: { zh: '超新星反應堆', en: 'Supernova Core' }, bombs: [[2, 4], [4, 7], [5, 2], [7, 5]], clusters: [[2, 5], [3, 4], [4, 6], [5, 3], [6, 5], [7, 4], [4, 4], [5, 5]] },
];

const CH9_GRAVITY_FORMATIONS: readonly {
  name: BilingualLabel;
  cells: PatternCoords;
}[] = [
  { name: { zh: '錯落降落傘', en: 'Staggered Drop' }, cells: [[6, 1], [7, 3], [6, 5], [7, 7], [8, 9]] },
  { name: { zh: '雙層階梯', en: 'Twin Terraces' }, cells: [[5, 2], [5, 3], [7, 2], [7, 6], [7, 7], [5, 7]] },
  { name: { zh: '天空拱橋', en: 'Sky Archway' }, cells: [[3, 4], [3, 5], [5, 2], [5, 7], [7, 1], [7, 8]] },
  { name: { zh: '倒金字塔', en: 'Inverted Pyramid' }, cells: [[2, 2], [2, 4], [2, 5], [2, 7], [4, 3], [4, 6], [6, 4], [6, 5]] },
  { name: { zh: 'Z字滑道', en: 'Zigzag Chute' }, cells: [[2, 1], [3, 3], [4, 5], [5, 7], [6, 8], [7, 6], [8, 4]] },
  { name: { zh: '懸空雙橋', en: 'Suspended Spans' }, cells: [[3, 1], [3, 2], [3, 7], [3, 8], [6, 4], [6, 5], [8, 2], [8, 7]] },
  { name: { zh: '星雨列隊', en: 'Starfall Columns' }, cells: [[2, 1], [4, 3], [2, 5], [4, 7], [2, 8], [6, 2], [6, 6], [7, 4]] },
  { name: { zh: '峽谷岩層', en: 'Canyon Strata' }, cells: [[3, 1], [5, 1], [7, 1], [3, 8], [5, 8], [7, 8], [6, 4], [6, 5]] },
  { name: { zh: '螺旋墜落', en: 'Spiral Cascade' }, cells: [[2, 2], [2, 7], [4, 4], [5, 5], [6, 2], [7, 7], [8, 4], [8, 5]] },
  { name: { zh: '天際尖塔', en: 'Skyward Spire' }, cells: [[2, 4], [2, 5], [4, 3], [4, 6], [6, 2], [6, 7], [7, 4], [7, 5], [8, 1], [8, 8]] },
];

interface MasterLayoutDef {
  name: BilingualLabel;
  prisms?: PatternCoords;
  hourglasses?: PatternCoords;
  frosts?: PatternCoords;
  bombs?: PatternCoords;
  voids?: PatternCoords;
  stones?: PatternCoords;
  blocks?: PatternCoords;
}

const CH10_MASTER_FORMATIONS: readonly MasterLayoutDef[] = [
  {
    name: { zh: '融合初試', en: 'Hybrid Trial' },
    prisms: [[2, 2], [7, 7]],
    hourglasses: [[2, 7], [7, 2]],
    frosts: [[4, 4], [5, 5]],
    bombs: [[4, 5]],
    voids: [[5, 4]],
  },
  {
    name: { zh: '雙核冰晶', en: 'Frosted Reactors' },
    prisms: [[1, 4], [8, 5]],
    hourglasses: [[4, 1], [5, 8]],
    frosts: [[3, 3], [3, 6], [6, 3], [6, 6]],
    bombs: [[4, 4], [5, 5]],
  },
  {
    name: { zh: '四隅星界陣', en: 'Corner Crucible' },
    prisms: [[2, 4], [7, 5]],
    hourglasses: [[4, 2], [5, 7]],
    frosts: [[4, 5], [5, 4]],
    voids: [[2, 2], [7, 7]],
    bombs: [[2, 7], [7, 2]],
    stones: [[0, 4], [9, 5]],
  },
  {
    name: { zh: '對角元素道', en: 'Elemental Diagonal' },
    prisms: [[1, 1], [8, 8]],
    hourglasses: [[1, 8], [8, 1]],
    frosts: [[3, 4], [6, 5], [4, 3], [5, 6]],
    bombs: [[4, 4]],
    voids: [[5, 5]],
    stones: [[2, 6], [7, 3]],
  },
  {
    name: { zh: '石柱封時陣', en: 'Monolith Clock' },
    prisms: [[3, 3], [6, 6]],
    hourglasses: [[3, 6], [6, 3]],
    frosts: [[2, 4], [2, 5], [7, 4], [7, 5]],
    bombs: [[4, 5], [5, 4]],
    stones: [[1, 1], [8, 8]],
  },
  {
    name: { zh: '虛空極光環', en: 'Void Aurora' },
    prisms: [[2, 2], [7, 7], [4, 4]],
    hourglasses: [[1, 5], [8, 4]],
    frosts: [[3, 6], [6, 3]],
    voids: [[2, 7], [7, 2], [5, 5]],
    bombs: [[4, 2], [5, 7]],
    stones: [[0, 0], [9, 9]],
  },
  {
    name: { zh: '爆炎冰淵', en: 'Thermal Abyss' },
    prisms: [[4, 1], [5, 8]],
    hourglasses: [[1, 4], [8, 5]],
    frosts: [[2, 2], [2, 7], [7, 2], [7, 7]],
    bombs: [[3, 3], [6, 6]],
    voids: [[3, 6], [6, 3]],
    stones: [[4, 4], [5, 5]],
  },
  {
    name: { zh: '星雲雙城堡', en: 'Twin Citadels' },
    prisms: [[2, 3], [7, 6]],
    hourglasses: [[2, 6], [7, 3]],
    frosts: [[1, 2], [1, 7], [8, 2], [8, 7]],
    bombs: [[4, 4], [5, 5]],
    voids: [[4, 7], [5, 2]],
    stones: [[3, 1], [6, 8]],
  },
  {
    name: { zh: '交錯終章盤', en: 'Interlace Matrix' },
    prisms: [[1, 3], [4, 7], [5, 2], [8, 6]],
    hourglasses: [[2, 2], [7, 7]],
    frosts: [[3, 4], [3, 5], [6, 4], [6, 5]],
    bombs: [[2, 7], [7, 2]],
    voids: [[4, 4], [5, 5]],
    stones: [[0, 5], [9, 4]],
  },
  {
    name: { zh: '王者大熔爐', en: 'Grand Crucible' },
    prisms: [[2, 2], [4, 7], [5, 2], [7, 7]],
    hourglasses: [[1, 5], [4, 1], [5, 8], [8, 4]],
    frosts: [[3, 3], [3, 6], [6, 3], [6, 6]],
    bombs: [[4, 4], [5, 5]],
    voids: [[2, 7], [7, 2]],
    stones: [[0, 4], [9, 5]],
  },
];

export function getLevelFormationName(
  chapterIndex: number,
  levelIndex: number
): BilingualLabel {
  const i = Math.max(0, Math.min(9, levelIndex - 1));
  switch (chapterIndex) {
    case 1: return CH1_CLASSIC_FORMATIONS[i].name;
    case 2: return CH2_PRESET_FORMATIONS[i].name;
    case 3: return CH3_PRISM_FORMATIONS[i].name;
    case 4: return CH4_STONE_FORMATIONS[i].name;
    case 5: return CH5_FROST_FORMATIONS[i].name;
    case 6: return CH6_VOID_FORMATIONS[i].name;
    case 7: return CH7_HOURGLASS_FORMATIONS[i].name;
    case 8: return CH8_BOMB_FORMATIONS[i].name;
    case 9: return CH9_GRAVITY_FORMATIONS[i].name;
    case 10: return CH10_MASTER_FORMATIONS[i].name;
    default: return { zh: `第 ${levelIndex} 關`, en: `Stage ${levelIndex}` };
  }
}

function emptyBoard(): GridType {
  return Array.from({ length: BOARD_DIM }, () =>
    Array.from({ length: BOARD_DIM }, (): BoardCell => ({ color: null }))
  );
}

function setCell(grid: GridType, r: number, c: number, cell: BoardCell) {
  if (r >= 0 && r < BOARD_DIM && c >= 0 && c < BOARD_DIM) {
    grid[r][c] = cell;
  }
}

export function buildLevelGridFromLayout(level: Pick<LevelConfig, 'levelIndex' | 'gimmick'>): GridType {
  const grid = emptyBoard();
  const idx = Math.max(0, Math.min(9, level.levelIndex - 1));

  switch (level.gimmick as ChapterGimmick) {
    case 'classic': {
      const def = CH1_CLASSIC_FORMATIONS[idx];
      def.cells.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? SKY : TEAL });
      });
      break;
    }

    case 'preset': {
      const def = CH2_PRESET_FORMATIONS[idx];
      def.cells.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: WARM_MOSAIC_COLORS[i % 2] });
      });
      break;
    }

    case 'prism': {
      const def = CH3_PRISM_FORMATIONS[idx];
      def.prisms.forEach(([r, c]) => {
        setCell(grid, r, c, { color: null, special: 'prism' });
      });
      def.blocks.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? VIOLET : SKY });
      });
      break;
    }

    case 'stone': {
      const def = CH4_STONE_FORMATIONS[idx];
      def.stones.forEach(([r, c]) => {
        setCell(grid, r, c, { color: STONE_COLOR, special: 'stone' });
      });
      def.blocks?.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? AMBER : ORANGE });
      });
      break;
    }

    case 'frost': {
      const def = CH5_FROST_FORMATIONS[idx];
      def.frosts.forEach(([r, c]) => {
        setCell(grid, r, c, { color: FROST_COLOR, special: 'frost', hp: 2 });
      });
      def.blocks?.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? SKY : TEAL });
      });
      break;
    }

    case 'void': {
      const def = CH6_VOID_FORMATIONS[idx];
      def.voids.forEach(([r, c]) => {
        setCell(grid, r, c, { color: VOID_COLOR, special: 'void' });
      });
      def.blocks?.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? EMERALD : SKY });
      });
      break;
    }

    case 'hourglass': {
      const def = CH7_HOURGLASS_FORMATIONS[idx];
      def.hourglasses.forEach(([r, c]) => {
        setCell(grid, r, c, { color: null, special: 'hourglass' });
      });
      def.blocks?.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? ORANGE : AMBER });
      });
      break;
    }

    case 'bomb': {
      const def = CH8_BOMB_FORMATIONS[idx];
      def.clusters.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: i % 2 === 0 ? ORANGE : GOLD });
      });
      def.bombs.forEach(([r, c]) => {
        setCell(grid, r, c, { color: BOMB_COLOR, special: 'bomb' });
      });
      break;
    }

    case 'gravity': {
      const def = CH9_GRAVITY_FORMATIONS[idx];
      def.cells.forEach(([r, c], i) => {
        setCell(grid, r, c, { color: GRAVITY_COLORS[(i + idx) % GRAVITY_COLORS.length] });
      });
      break;
    }

    case 'master': {
      const def = CH10_MASTER_FORMATIONS[idx];
      def.prisms?.forEach(([r, c]) => setCell(grid, r, c, { color: null, special: 'prism' }));
      def.hourglasses?.forEach(([r, c]) => setCell(grid, r, c, { color: null, special: 'hourglass' }));
      def.frosts?.forEach(([r, c]) => setCell(grid, r, c, { color: FROST_COLOR, special: 'frost', hp: 2 }));
      def.voids?.forEach(([r, c]) => setCell(grid, r, c, { color: VOID_COLOR, special: 'void' }));
      def.bombs?.forEach(([r, c]) => setCell(grid, r, c, { color: BOMB_COLOR, special: 'bomb' }));
      def.stones?.forEach(([r, c]) => setCell(grid, r, c, { color: STONE_COLOR, special: 'stone' }));
      def.blocks?.forEach(([r, c]) => setCell(grid, r, c, { color: GOLD }));
      break;
    }
  }

  return grid;
}

export type LevelGridPosition = Position;
