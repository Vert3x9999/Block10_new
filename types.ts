export type SpecialCellType = 'stone' | 'frost' | 'prism' | 'void' | 'hourglass' | 'bomb';

export type StyleThemeId =
  | 'toybox'
  | 'nebula'
  | 'mecha'
  | 'knight'
  | 'cinnacloud'
  | 'imperial';

export type LegacyStyleThemeId =
  | StyleThemeId
  | 'matte'
  | 'prism'
  | 'sakura'
  | 'cyber'
  | 'pixel';

export type BoardViewMode = '2.5d' | '2d';

export interface StyleThemeConfig {
  id: StyleThemeId;
  price: number;
  nameKey: string;
  tagKey: string;
  descKey: string;
  swatches: [string, string, string, string];
  artBg: string;
  badgeImg: string;
  mascotImg?: string;
}

export interface BoardCell {
  color: string | null;
  special?: SpecialCellType;
  hp?: number; // e.g., frost starts at 2, cracks to 1
}

export type GridType = BoardCell[][];

export type ShapeDefinition = number[][]; // 1 for block, 0 for empty

export interface ShapeObj {
  id: string;
  matrix: ShapeDefinition;
  color: string;
}

export interface Position {
  r: number;
  c: number;
}

export interface GameState {
  grid: GridType;
  score: number;
  availableShapes: ShapeObj[];
  isGameOver: boolean;
  comboCount: number;
  comboGrace?: number;
  streak: number;
  maxCombo?: number;
  maxSingleClear?: number;
  movesPlayed?: number;
  blocksPlaced?: number;
  movesLeft: number;
  linesClearedTotal: number;
  heldShape?: ShapeObj | null;
  holdUsedThisTurn?: boolean;
  feverCharge?: number;
  feverTurnsLeft?: number;
  dailyDealIndex?: number;
}

export interface DailyChallengeRecord {
  dateKey: string;
  bestScore: number;
  medal: 0 | 1 | 2 | 3;
  claimedMedals: number[];
  completed: boolean;
}

export interface DailyChallengeStore {
  streak: number;
  lastCompletedDate: string | null;
  records: Record<string, DailyChallengeRecord>;
}

// --- Level & Campaign Mode Types ---

export type ChapterGimmick =
  | 'classic'
  | 'preset'
  | 'prism'
  | 'stone'
  | 'frost'
  | 'void'
  | 'hourglass'
  | 'bomb'
  | 'gravity'
  | 'master';

export interface LevelConfig {
  id: string;
  chapterId: string;
  chapterIndex: number; // 1..10
  levelIndex: number;   // 1..10
  label: string;
  targetScore: number;  // Score needed for 1 Crown (Pass)
  maxMoves: number;     // Turn limit
  coinReward: number;   // Coins awarded on completion
  gimmick: ChapterGimmick;
}

export interface ChapterData {
  id: string;
  index: number;
  worldId: string;
  title: string;
  description: string;
  gimmick: ChapterGimmick;
  accentColor: string;
  levels: LevelConfig[];
  souvenirId: string;
}

export interface WorldData {
  id: string;
  title: string;
  description: string;
  accentColor: string;
  chapterIds: string[];
}

export interface LevelProgress {
  [levelId: string]: number; // number of crowns (1-3)
}

// --- Inventory & Meta Types ---

export interface Inventory {
  hints: number;
  undos: number;
  refreshes: number;
  rotators: number;
  coins: number;
  revives: number;
}

export interface Souvenir {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

// --- Cloud Account & Leaderboard Types ---

export interface PlayerProfile {
  uid: string;
  playerCode: string; // e.g., B10-7K9P2A
  nickname: string;
  avatarColor: string;
  bestScore: number;
  totalMerit: number;
  totalCrowns: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RunTelemetry {
  linesCleared: number;
  maxCombo: number;
  maxSingleClear: number;
  movesPlayed: number;
  blocksPlaced: number;
  durationSec: number;
  styleTheme?: StyleThemeId;
}

export interface GlobalScoreEntry {
  id: string;
  uid: string;
  playerCode: string;
  nickname: string;
  avatarColor: string;
  score: number;
  mode: 'infinite' | 'level';
  linesCleared: number;
  maxCombo?: number;
  maxSingleClear?: number;
  movesPlayed?: number;
  blocksPlaced?: number;
  durationSec?: number;
  styleTheme?: StyleThemeId;
  timestampMs: number;
}

export interface LocalScoreRecord {
  score: number;
  linesCleared?: number;
  maxCombo?: number;
  maxSingleClear?: number;
  movesPlayed?: number;
  blocksPlaced?: number;
  durationSec?: number;
  styleTheme?: StyleThemeId;
  timestamp: number;
}

export interface OnlineMilestoneReward {
  item: Exclude<keyof Inventory, 'coins'>;
  amount: number;
}

export interface OnlineMilestoneConfig {
  minutes: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  rewards: OnlineMilestoneReward[];
}

export interface CloudSavePayload {
  uid: string;
  coins: number;
  hints: number;
  undos: number;
  refreshes: number;
  rotators: number;
  revives: number;
  onlineActiveSeconds: number;
  onlineClaimedMilestones: number[];
  onlineRewardDate: string;
  totalMerit: number;
  levelProgress: LevelProgress;
  unlockedSouvenirs: string[];
  claimedLevelRewards: string[];
  checkInHistory: string[];
  lastCheckIn: string;
}

export type MagneticSnapLevel = 'off' | 'normal' | 'strong';

export interface PlacementSettings {
  magneticSnap: MagneticSnapLevel;
  touchOffsetPx: number;
  showClearPreview: boolean;
  hapticsEnabled: boolean;
  boardViewMode: BoardViewMode;
}

// --- Friends & Custom Avatar Types ---

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  fromCode: string;
  toCode: string;
  fromNickname: string;
  fromAvatarColor: string;
  toNickname: string;
  toAvatarColor: string;
  status: 'pending';
  createdAt?: unknown;
}

export interface Friendship {
  id: string;
  uidA: string;
  uidB: string;
  members: [string, string];
  createdAt?: unknown;
}

export interface FriendProfileEntry {
  friendshipId: string;
  profile: PlayerProfile;
  avatarUrl: string | null;
}

