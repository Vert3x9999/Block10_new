export type SpecialCellType = 'stone' | 'frost' | 'prism' | 'void' | 'hourglass' | 'bomb';

export type BasicThemeId = 'toybox' | 'nordic' | 'matcha' | 'sunset' | 'nebula';

export type CollectorThemeId = 'sanrio_allstars';

export type SanrioCharacterId =
  | 'cinnamoroll'
  | 'mymelody'
  | 'kuromi'
  | 'pompompurin'
  | 'pochacco'
  | 'hangyodon'
  | 'hellokitty'
  | 'badtzmaru';

export type StyleThemeId = BasicThemeId | SanrioCharacterId | CollectorThemeId;

export type LegacyStyleThemeId =
  | StyleThemeId
  | 'cinnacloud'
  | 'mecha'
  | 'knight'
  | 'imperial'
  | 'matte'
  | 'prism'
  | 'sakura'
  | 'cyber'
  | 'pixel';

export type PetSkinMode = 'classic' | 'collector';

export type CosmeticSlot = 'background' | 'board' | 'blocks' | 'pet' | 'petSkin' | 'title';

export interface CosmeticLoadout {
  background: StyleThemeId;
  board: StyleThemeId;
  blocks: StyleThemeId;
  pet: SanrioCharacterId | null;
  petSkin?: PetSkinMode;
  petSkinsByChar?: Partial<Record<SanrioCharacterId, PetSkinMode>>;
  title?: string | null;
}

export interface UnlockedCosmetics {
  backgrounds: StyleThemeId[];
  boards: StyleThemeId[];
  blocks: StyleThemeId[];
  pets: SanrioCharacterId[];
  titles: string[];
  claimedMails?: string[];
}

export type GachaSliceId =
  | 'background'
  | 'board'
  | 'blocks'
  | 'title'
  | 'ticket_refund'
  | 'powerup_pack';

export interface SanrioPoolProgress {
  claimedSlices: GachaSliceId[];
  finalPetClaimed: boolean;
}

export interface DailyTicketMissionState {
  dateKey: string;
  loginClaimed: boolean;
  linesClearedToday: number;
  linesMissionClaimed: boolean;
  comboOrDailyDone: boolean;
  comboMissionClaimed: boolean;
  blocksPlacedToday: number;
  blocksMissionClaimed: boolean;
  coinExchangeBought: boolean;
}

export interface SanrioGachaStore {
  tickets: number;
  selectedPool: SanrioCharacterId;
  pools: Record<SanrioCharacterId, SanrioPoolProgress>;
  missions: DailyTicketMissionState;
}

export type BoardViewMode = '2.5d' | '2d';

export interface StyleThemeConfig {
  id: StyleThemeId;
  category: 'basic' | 'sanrio' | 'collector';
  cost: number;
  isDark: boolean;
  name: { en: string; zh: string };
  subtitle: { en: string; zh: string };
  description: { en: string; zh: string };
  previewColors: [string, string, string, string];
  artBg?: string;
  badgeImg?: string;
  petImg?: string;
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
  crownThresholds?: [number, number, number];
  formationName?: { zh: string; en: string };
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

export interface UserCrossDeviceSyncPayload {
  uid: string;
  deviceId: string;
  updatedAtMs: number;
  uiTheme: 'light' | 'dark';
  equippedTitle: string;
  cosmeticLoadoutJson: string;
  unlockedCosmeticsJson: string;
  gachaStoreJson: string;
  dailyStoreJson: string;
  activeSessionJson: string;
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

// --- Bug Report & Developer Admin Inbox Types ---

export type BugReportCategory =
  | 'visual_ui'
  | 'gameplay_feel'
  | 'theme_gacha'
  | 'level_record'
  | 'suggestion';

export type BugReportStatus = 'open' | 'in_progress' | 'resolved';

export interface BugReportDiagnostics {
  appVersion: string;
  view: string;
  styleSummary: string;
  viewport: string;
  userAgent: string;
  lang: 'zh' | 'en';
}

export interface BugReportEntry {
  id: string;
  category: BugReportCategory;
  title: string;
  description: string;
  status: BugReportStatus;
  reporterUid: string;
  reporterCode: string;
  reporterNickname: string;
  contact?: string;
  diagnostics: BugReportDiagnostics;
  devNote?: string;
  createdAtMs: number;
  updatedAtMs?: number;
  localOnly?: boolean;
}

export interface AdminAccountRecord {
  uid: string;
  playerCode: string;
  nickname: string;
  avatarColor: string;
  email: string;
  displayName: string;
  provider: string;
  createdAtMs: number;
  lastLoginAtMs: number;
  loginCount: number;
  platform: string;
  appVersion: string;
  bestScore: number;
  totalCrowns: number;
  totalMerit: number;
  hasRegistryRecord: boolean;
}

// --- Mailbox & Retroactive / Milestone Rewards ---

export interface MailReward {
  tickets?: number;
  coins?: number;
  hints?: number;
  undos?: number;
  refreshes?: number;
  rotators?: number;
  revives?: number;
  titleId?: string;
  collectorThemeId?: CollectorThemeId;
}

export interface MailItem {
  id: string;
  category: 'pioneer' | 'world_clear' | 'collector';
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  badgeZh: string;
  badgeEn: string;
  accentHex: string;
  rewards: MailReward;
  claimed: boolean;
}


