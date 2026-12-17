import { createClient, SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';
import {
  PlayerProfile,
  GlobalScoreEntry,
  RunTelemetry,
  StyleThemeId,
  CloudSavePayload,
  UserCrossDeviceSyncPayload,
  FriendRequest,
  Friendship,
  FriendProfileEntry,
  BugReportCategory,
  BugReportDiagnostics,
  BugReportEntry,
  BugReportStatus,
  AdminAccountRecord,
  LevelProgress,
} from '../types';
import { LEADERBOARD_RESET_MS } from '../constants';
import { isValidAvatarDataUrl } from './avatarUtils';
import { isValidStyleTheme } from './themes';

// --- Safe Env Bootstrap (Works in Vite Browser & Node Test Bundles) ---
const rawEnv: Record<string, string | undefined> =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env: Record<string, string | undefined> }).env
    : {};

const SUPABASE_URL = (rawEnv.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (rawEnv.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured: boolean = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export type Unsubscribe = () => void;

export interface AppAuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  createdAtMs: number;
  provider: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

let currentAuthUser: AppAuthUser | null = null;
let lastLocalCloudSaveAtMs = 0;

function toAppAuthUser(user: SupabaseUser | null | undefined): AppAuthUser | null {
  if (!user || !user.id) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const appMeta = (user.app_metadata || {}) as Record<string, unknown>;
  const emailVerified = Boolean(
    user.email_confirmed_at ||
      user.confirmed_at ||
      meta.email_verified === true
  );
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    null;
  const parsedCreated = user.created_at ? Date.parse(user.created_at) : NaN;
  const provider =
    typeof appMeta.provider === 'string' && appMeta.provider
      ? appMeta.provider
      : 'google';

  return {
    uid: user.id,
    email: user.email ?? null,
    emailVerified,
    displayName,
    createdAtMs: Number.isFinite(parsedCreated) && parsedCreated > 0 ? parsedCreated : Date.now(),
    provider,
  };
}

export function getCurrentAuthUser(): AppAuthUser | null {
  return currentAuthUser;
}

function getErrorCodeAndMessage(error: unknown): { code: string; message: string } {
  if (typeof error === 'object' && error !== null) {
    const rec = error as { code?: unknown; status?: unknown; message?: unknown; details?: unknown };
    const code = rec.code ? String(rec.code) : rec.status ? String(rec.status) : '';
    const message = rec.message ? String(rec.message) : String(error);
    return { code, message };
  }
  return { code: '', message: error instanceof Error ? error.message : String(error || '') };
}

function isSchemaOrPermissionError(error: unknown): boolean {
  const { code, message } = getErrorCodeAndMessage(error);
  const lower = message.toLowerCase();
  return (
    code === '42P01' ||
    code === '42501' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    lower.includes('permission denied') ||
    lower.includes('row-level security') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache')
  );
}

function handleSupabaseError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const { code, message } = getErrorCodeAndMessage(error);
  const errInfo = {
    error: message,
    code,
    operationType,
    path,
    authInfo: {
      userId: currentAuthUser?.uid ?? null,
      email: currentAuthUser?.email ?? null,
      emailVerified: currentAuthUser?.emailVerified ?? null,
      provider: currentAuthUser?.provider ?? null,
    },
  };
  console.error('Supabase Error: ', JSON.stringify(errInfo));
  const err = new Error(message || JSON.stringify(errInfo)) as Error & { code?: string };
  if (code) err.code = code;
  throw err;
}

function requireClient(path: string): SupabaseClient {
  if (!supabase) {
    throw new Error(`SUPABASE_NOT_CONFIGURED (${path})`);
  }
  return supabase;
}

// --- Developer Identity (Strictly Scoped to Verified Developer Email) ---
export const DEVELOPER_EMAIL = 'henry80717630@gmail.com';
export const DEVELOPER_PLAYER_CODE = 'B10-000000';

export function isDeveloperUser(user: AppAuthUser | null | undefined): boolean {
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === DEVELOPER_EMAIL
  );
}

export function isDeveloperProfileOrUser(
  profile?: Pick<PlayerProfile, 'playerCode' | 'uid'> | null,
  user: AppAuthUser | null | undefined = currentAuthUser
): boolean {
  if (profile?.playerCode === DEVELOPER_PLAYER_CODE) return true;
  if (isDeveloperUser(user) && (!profile || profile.uid === user?.uid)) return true;
  return false;
}

// --- Blueprint-Synchronized Sanitization Helpers ---
const NICKNAME_MAX = 20;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const PLAYER_CODE_REGEX = /^B10-[A-Z0-9]{6}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val: string | null | undefined): boolean {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned.slice(0, NICKNAME_MAX);
}

export function sanitizeHexColor(raw: string): string {
  return HEX_COLOR_REGEX.test(raw) ? raw : '#4f46e5';
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

export function formatSequentialPlayerCode(num: number): string {
  const safe = clampInt(num, 0, 999999);
  return `B10-${String(safe).padStart(6, '0')}`;
}

export function isValidPlayerCodeFormat(code: string): boolean {
  return PLAYER_CODE_REGEX.test(code.trim().toUpperCase());
}

// --- Row Mappers (PostgreSQL snake_case <-> TypeScript camelCase) ---
interface PlayerRow {
  uid: string;
  player_code: string;
  nickname: string;
  avatar_color: string;
  best_score: number;
  total_merit: number;
  total_crowns: number;
  created_at?: string;
  updated_at?: string;
}

interface ScoreRow {
  id: string;
  uid: string;
  player_code: string;
  nickname: string;
  avatar_color: string;
  score: number;
  mode: 'infinite' | 'level';
  lines_cleared: number;
  max_combo?: number | null;
  max_single_clear?: number | null;
  moves_played?: number | null;
  blocks_placed?: number | null;
  duration_sec?: number | null;
  style_theme?: string | null;
  timestamp_ms: number;
}

interface UserSaveRow {
  uid: string;
  coins: number;
  hints: number;
  undos: number;
  refreshes: number;
  rotators: number;
  revives: number;
  online_active_seconds: number;
  online_claimed_milestones: number[] | null;
  online_reward_date: string;
  total_merit: number;
  level_progress: Record<string, number> | null;
  unlocked_souvenirs: string[] | null;
  claimed_level_rewards: string[] | null;
  check_in_history: string[] | null;
  last_check_in: string;
}

interface UserSyncRow {
  uid: string;
  device_id: string;
  updated_at_ms: number;
  ui_theme: 'light' | 'dark';
  equipped_title: string;
  cosmetic_loadout_json: string;
  unlocked_cosmetics_json: string;
  gacha_store_json: string;
  daily_store_json: string;
  active_session_json: string;
}

interface FriendRequestRow {
  id: string;
  from_uid: string;
  to_uid: string;
  from_code: string;
  to_code: string;
  from_nickname: string;
  from_avatar_color: string;
  to_nickname: string;
  to_avatar_color: string;
  status: 'pending';
  created_at?: string;
}

interface FriendshipRow {
  id: string;
  uid_a: string;
  uid_b: string;
  members: string[];
  created_at?: string;
}

interface BugReportRow {
  id: string;
  category: string;
  title: string;
  description: string;
  status: string;
  reporter_uid: string;
  reporter_code: string;
  reporter_nickname: string;
  contact?: string | null;
  diagnostics?: BugReportDiagnostics | null;
  dev_note?: string | null;
  created_at_ms: number;
  updated_at_ms?: number | null;
}

interface AccountRegistryRow {
  uid: string;
  email: string;
  display_name: string;
  nickname: string;
  player_code: string;
  avatar_color: string;
  provider: string;
  platform: string;
  app_version: string;
  created_at_ms: number;
  last_login_at_ms: number;
  login_count: number;
  last_login_at?: string;
}

function mapPlayerRow(row: PlayerRow): PlayerProfile {
  return {
    uid: row.uid,
    playerCode: row.player_code,
    nickname: row.nickname,
    avatarColor: row.avatar_color,
    bestScore: Number(row.best_score || 0),
    totalMerit: Number(row.total_merit || 0),
    totalCrowns: Number(row.total_crowns || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapScoreRow(row: ScoreRow): GlobalScoreEntry {
  return {
    id: row.id,
    uid: row.uid,
    playerCode: row.player_code,
    nickname: row.nickname,
    avatarColor: row.avatar_color,
    score: Number(row.score || 0),
    mode: row.mode === 'level' ? 'level' : 'infinite',
    linesCleared: Number(row.lines_cleared || 0),
    maxCombo: typeof row.max_combo === 'number' ? row.max_combo : undefined,
    maxSingleClear: typeof row.max_single_clear === 'number' ? row.max_single_clear : undefined,
    movesPlayed: typeof row.moves_played === 'number' ? row.moves_played : undefined,
    blocksPlaced: typeof row.blocks_placed === 'number' ? row.blocks_placed : undefined,
    durationSec: typeof row.duration_sec === 'number' ? row.duration_sec : undefined,
    styleTheme:
      typeof row.style_theme === 'string' && isValidStyleTheme(row.style_theme)
        ? row.style_theme
        : undefined,
    timestampMs: Number(row.timestamp_ms || 0),
  };
}

function mapUserSaveRow(row: UserSaveRow): CloudSavePayload {
  return {
    uid: row.uid,
    coins: Number(row.coins || 0),
    hints: Number(row.hints || 0),
    undos: Number(row.undos || 0),
    refreshes: Number(row.refreshes || 0),
    rotators: Number(row.rotators || 0),
    revives: Number(row.revives || 0),
    onlineActiveSeconds: Number(row.online_active_seconds || 0),
    onlineClaimedMilestones: Array.isArray(row.online_claimed_milestones)
      ? row.online_claimed_milestones
      : [],
    onlineRewardDate: row.online_reward_date || '',
    totalMerit: Number(row.total_merit || 0),
    levelProgress: (row.level_progress || {}) as LevelProgress,
    unlockedSouvenirs: Array.isArray(row.unlocked_souvenirs) ? row.unlocked_souvenirs : [],
    claimedLevelRewards: Array.isArray(row.claimed_level_rewards) ? row.claimed_level_rewards : [],
    checkInHistory: Array.isArray(row.check_in_history) ? row.check_in_history : [],
    lastCheckIn: row.last_check_in || '',
  };
}

function mapUserSyncRow(row: UserSyncRow): UserCrossDeviceSyncPayload {
  return {
    uid: row.uid,
    deviceId: row.device_id || 'web',
    updatedAtMs: Number(row.updated_at_ms || 0),
    uiTheme: row.ui_theme === 'dark' ? 'dark' : 'light',
    equippedTitle: row.equipped_title || '',
    cosmeticLoadoutJson: row.cosmetic_loadout_json || '{}',
    unlockedCosmeticsJson: row.unlocked_cosmetics_json || '{}',
    gachaStoreJson: row.gacha_store_json || '{}',
    dailyStoreJson: row.daily_store_json || '{}',
    activeSessionJson: row.active_session_json || '',
  };
}

function mapFriendRequestRow(row: FriendRequestRow): FriendRequest {
  return {
    id: row.id,
    fromUid: row.from_uid,
    toUid: row.to_uid,
    fromCode: row.from_code,
    toCode: row.to_code,
    fromNickname: row.from_nickname,
    fromAvatarColor: row.from_avatar_color,
    toNickname: row.to_nickname,
    toAvatarColor: row.to_avatar_color,
    status: 'pending',
    createdAt: row.created_at,
  };
}

function mapFriendshipRow(row: FriendshipRow): Friendship {
  const members: [string, string] =
    Array.isArray(row.members) && row.members.length >= 2
      ? [row.members[0], row.members[1]]
      : [row.uid_a, row.uid_b];
  return {
    id: row.id,
    uidA: row.uid_a,
    uidB: row.uid_b,
    members,
    createdAt: row.created_at,
  };
}

function mapBugReportRow(row: BugReportRow): BugReportEntry {
  return {
    id: row.id,
    category: (row.category as BugReportCategory) || 'visual_ui',
    title: String(row.title || ''),
    description: String(row.description || ''),
    status: (row.status as BugReportStatus) || 'open',
    reporterUid: String(row.reporter_uid || 'guest'),
    reporterCode: String(row.reporter_code || 'GUEST'),
    reporterNickname: String(row.reporter_nickname || 'Guest'),
    contact: typeof row.contact === 'string' && row.contact ? row.contact : undefined,
    diagnostics: (row.diagnostics as BugReportDiagnostics) || {
      appVersion: 'unknown',
      view: 'unknown',
      styleSummary: 'unknown',
      viewport: 'unknown',
      userAgent: 'unknown',
      lang: 'zh',
    },
    devNote: typeof row.dev_note === 'string' ? row.dev_note : undefined,
    createdAtMs: Number(row.created_at_ms || 0),
    updatedAtMs: typeof row.updated_at_ms === 'number' ? Number(row.updated_at_ms) : undefined,
  };
}

// --- Authentication ---
export function subscribeAuthState(
  callback: (user: AppAuthUser | null) => void
): Unsubscribe {
  if (!supabase) {
    currentAuthUser = null;
    queueMicrotask(() => callback(null));
    return () => {};
  }

  let disposed = false;
  let initialized = false;
  let lastKey: string | null = null;

  const emit = (nextUser: AppAuthUser | null) => {
    if (disposed) return;
    currentAuthUser = nextUser;
    const nextKey = nextUser ? `${nextUser.uid}|${nextUser.emailVerified}` : 'SIGNED_OUT';
    if (initialized && nextKey === lastKey) return;
    initialized = true;
    lastKey = nextKey;
    callback(nextUser);
  };

  supabase.auth
    .getSession()
    .then(({ data }) => {
      emit(toAppAuthUser(data.session?.user ?? null));
    })
    .catch(() => {
      emit(null);
    });

  const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
    emit(toAppAuthUser(session?.user ?? null));
  });

  return () => {
    disposed = true;
    sub.subscription.unsubscribe();
  };
}

export async function signInWithGoogle(): Promise<void> {
  if (!supabase) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    throw error;
  }
}

export async function signOutPlayer(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  currentAuthUser = null;
  if (error) throw error;
}

export function formatAuthError(error: unknown, lang: 'zh' | 'en'): string | null {
  const { code, message } = getErrorCodeAndMessage(error);
  const lower = message.toLowerCase();
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (lower.includes('supabase_not_configured')) {
    return lang === 'zh'
      ? '尚未設定 Supabase 連線環境變數（VITE_SUPABASE_URL 與 VITE_SUPABASE_ANON_KEY）。請先至 .env.local 或 Vercel 環境變數完成設定。'
      : 'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured yet.';
  }

  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return lang === 'zh'
      ? 'Supabase 尚未啟用 Google 登入。請至 Supabase Dashboard → Authentication → Providers 開啟 Google 並填入 OAuth Client ID/Secret。'
      : 'Google provider is not enabled in Supabase yet. Enable it under Supabase Dashboard → Authentication → Providers.';
  }

  if (lower.includes('redirect') && (lower.includes('not allowed') || lower.includes('invalid'))) {
    return lang === 'zh'
      ? `此網址（${host || '目前網域'}）尚未加入 Supabase 允許的 Redirect URLs。請至 Supabase Dashboard → Authentication → URL Configuration 新增後再試。`
      : `This domain (${host || 'current host'}) is not in Supabase Allowed Redirect URLs. Add it under Authentication → URL Configuration.`;
  }

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return lang === 'zh'
      ? '網路連線不穩，無法連線至 Supabase 驗證服務，請確認網路狀態後再試。'
      : 'Network error while connecting to Supabase Auth. Please check your connection and try again.';
  }

  if (lower.includes('rate limit') || code === '429') {
    return lang === 'zh'
      ? '登入或請求過於頻繁，請稍候一分鐘後再試。'
      : 'Too many requests. Please wait a moment and try again.';
  }

  if (isSchemaOrPermissionError(error)) {
    return lang === 'zh'
      ? '資料庫權限或資料表尚未初始化，請先至 Supabase SQL Editor 執行專案內的 supabase/schema.sql 後再試。'
      : 'Database schema or RLS policy is not ready yet. Run supabase/schema.sql in Supabase SQL Editor and retry.';
  }

  return lang === 'zh'
    ? `驗證或同步失敗，請稍後再試${code ? `（${code}）` : ''}。`
    : `Authentication or sync failed. Please try again${code ? ` (${code})` : ''}.`;
}

// --- Player Profile & Unique Player ID ---
export async function fetchPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  if (!supabase || !isUuid(uid)) return null;
  const path = `players/${uid}`;
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('uid', uid)
    .maybeSingle();

  if (error) {
    handleSupabaseError(error, OperationType.GET, path);
  }
  return data ? mapPlayerRow(data as PlayerRow) : null;
}

export async function claimLegacyFirebaseAccount(): Promise<PlayerProfile | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('claim_legacy_firebase_account');
    if (error || !data) return null;
    const row = Array.isArray(data) ? (data[0] as PlayerRow | undefined) : (data as PlayerRow);
    if (!row || !row.uid) return null;
    return mapPlayerRow(row);
  } catch {
    return null;
  }
}

export async function createPlayerProfile(
  uid: string,
  rawNickname: string,
  rawAvatarColor: string,
  initialStats: { bestScore: number; totalMerit: number; totalCrowns: number }
): Promise<PlayerProfile> {
  const client = requireClient(`players/${uid}`);
  const nickname = sanitizeNickname(rawNickname) || 'BlockPlayer';
  const avatarColor = sanitizeHexColor(rawAvatarColor);
  const isDev = isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid;
  const safeBest = isDev ? 0 : clampInt(initialStats.bestScore, 0, 100000000);
  const safeMerit = isDev ? 0 : clampInt(initialStats.totalMerit, 0, 100000000);
  const safeCrowns = isDev ? 300 : clampInt(initialStats.totalCrowns, 0, 450);

  const { data, error } = await client.rpc('create_player_profile', {
    p_nickname: nickname,
    p_avatar_color: avatarColor,
    p_best_score: safeBest,
    p_total_merit: safeMerit,
    p_total_crowns: safeCrowns,
  });

  if (error || !data) {
    handleSupabaseError(error || new Error('Empty RPC response'), OperationType.CREATE, `players/${uid}`);
  }
  return mapPlayerRow(data as PlayerRow);
}

export async function purgeDeveloperScores(uid: string): Promise<number> {
  if (!supabase || !isDeveloperUser(currentAuthUser) || currentAuthUser?.uid !== uid) {
    return 0;
  }
  try {
    const { data, error } = await supabase
      .from('scores')
      .delete()
      .eq('uid', uid)
      .select('id');
    if (error) return 0;
    return Array.isArray(data) ? data.length : 0;
  } catch {
    return 0;
  }
}

export async function migrateDeveloperAccountToZero(uid: string): Promise<PlayerProfile | null> {
  if (!supabase || !isDeveloperUser(currentAuthUser) || currentAuthUser?.uid !== uid) {
    return null;
  }
  const { data, error } = await supabase.rpc('ensure_developer_zero_account');
  if (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${uid}`);
  }
  return data ? mapPlayerRow(data as PlayerRow) : null;
}

export async function updatePlayerDisplay(
  uid: string,
  rawNickname: string,
  rawAvatarColor: string
): Promise<{ nickname: string; avatarColor: string }> {
  const client = requireClient(`players/${uid}`);
  const nickname = sanitizeNickname(rawNickname);
  if (!nickname) throw new Error('Nickname cannot be empty');
  const avatarColor = sanitizeHexColor(rawAvatarColor);

  const { error } = await client
    .from('players')
    .update({
      nickname,
      avatar_color: avatarColor,
      updated_at: new Date().toISOString(),
    })
    .eq('uid', uid);

  if (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${uid}`);
  }
  return { nickname, avatarColor };
}

export async function syncPlayerStats(
  profile: PlayerProfile,
  nextStats: { bestScore: number; totalMerit: number; totalCrowns: number }
): Promise<PlayerProfile> {
  if (!supabase || isDeveloperProfileOrUser(profile)) {
    return profile;
  }

  const bestScore = Math.max(profile.bestScore, clampInt(nextStats.bestScore, 0, 100000000));
  const totalMerit = Math.max(profile.totalMerit, clampInt(nextStats.totalMerit, 0, 100000000));
  const totalCrowns = Math.max(profile.totalCrowns, clampInt(nextStats.totalCrowns, 0, 450));

  if (
    bestScore === profile.bestScore &&
    totalMerit === profile.totalMerit &&
    totalCrowns === profile.totalCrowns
  ) {
    return profile;
  }

  const { error } = await supabase
    .from('players')
    .update({
      best_score: bestScore,
      total_merit: totalMerit,
      total_crowns: totalCrowns,
      updated_at: new Date().toISOString(),
    })
    .eq('uid', profile.uid);

  if (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${profile.uid}`);
  }
  return { ...profile, bestScore, totalMerit, totalCrowns };
}

// --- Global Cross-Device Scores & Leaderboard ---
export type LeaderboardMetricKey = 'score' | 'maxCombo' | 'linesCleared';

function compareLeaderboardEntries(
  a: GlobalScoreEntry,
  b: GlobalScoreEntry,
  sortBy: LeaderboardMetricKey = 'score'
): number {
  if (sortBy === 'maxCombo') {
    return (
      (b.maxCombo || 0) - (a.maxCombo || 0) ||
      b.score - a.score ||
      b.linesCleared - a.linesCleared ||
      b.timestampMs - a.timestampMs
    );
  }
  if (sortBy === 'linesCleared') {
    return (
      b.linesCleared - a.linesCleared ||
      b.score - a.score ||
      (b.maxCombo || 0) - (a.maxCombo || 0) ||
      b.timestampMs - a.timestampMs
    );
  }
  return (
    b.score - a.score ||
    (b.maxCombo || 0) - (a.maxCombo || 0) ||
    b.linesCleared - a.linesCleared ||
    b.timestampMs - a.timestampMs
  );
}

/**
 * Strictly keeps ONLY the single highest record per player ID (uid) for the chosen metric.
 */
export function deduplicateBestScoresByUid(
  entries: GlobalScoreEntry[],
  sortBy: LeaderboardMetricKey = 'score'
): GlobalScoreEntry[] {
  const bestByPlayer = new Map<string, GlobalScoreEntry>();
  for (const entry of entries) {
    const playerKey = entry.uid || entry.playerCode || entry.id;
    const existing = bestByPlayer.get(playerKey);
    if (!existing || compareLeaderboardEntries(entry, existing, sortBy) < 0) {
      bestByPlayer.set(playerKey, entry);
    }
  }
  return Array.from(bestByPlayer.values()).sort((a, b) =>
    compareLeaderboardEntries(a, b, sortBy)
  );
}

export async function submitGlobalScore(
  profile: PlayerProfile,
  score: number,
  mode: 'infinite' | 'level',
  telemetry: number | RunTelemetry
): Promise<GlobalScoreEntry | null> {
  if (!supabase || isDeveloperProfileOrUser(profile)) {
    return null;
  }

  const stats: RunTelemetry =
    typeof telemetry === 'number'
      ? {
          linesCleared: telemetry,
          maxCombo: 0,
          maxSingleClear: 0,
          movesPlayed: 0,
          blocksPlaced: 0,
          durationSec: 0,
        }
      : telemetry;

  const safeScore = clampInt(score, 0, 100000000);
  const safeLines = clampInt(stats.linesCleared, 0, 100000);
  const safeMaxCombo = clampInt(stats.maxCombo, 0, 9999);
  const safeMaxSingle = clampInt(stats.maxSingleClear, 0, 20);
  const safeMoves = clampInt(stats.movesPlayed, 0, 100000);
  const safeBlocks = clampInt(stats.blocksPlaced, 0, 500000);
  const safeDuration = clampInt(stats.durationSec, 0, 86400);
  const safeTheme: StyleThemeId | undefined = isValidStyleTheme(stats.styleTheme)
    ? stats.styleTheme
    : undefined;

  let existingPostReset: GlobalScoreEntry[] = [];
  try {
    const { data } = await supabase
      .from('scores')
      .select('*')
      .eq('uid', profile.uid)
      .eq('mode', mode)
      .gte('timestamp_ms', LEADERBOARD_RESET_MS)
      .order('score', { ascending: false })
      .limit(50);

    if (Array.isArray(data)) {
      existingPostReset = (data as ScoreRow[])
        .map(mapScoreRow)
        .sort((a, b) => compareLeaderboardEntries(a, b, 'score'));
    }
  } catch {
    existingPostReset = [];
  }

  const existingBest = existingPostReset[0];
  if (
    existingBest &&
    (safeScore < existingBest.score ||
      (safeScore === existingBest.score &&
        safeMaxCombo <= (existingBest.maxCombo || 0) &&
        safeLines <= existingBest.linesCleared))
  ) {
    if (existingPostReset.length > 1) {
      const redundantIds = existingPostReset.slice(1).map((d) => d.id);
      await supabase.from('scores').delete().in('id', redundantIds);
    }
    return existingBest;
  }

  const timestampMs = Date.now();
  const scoreId = `${profile.uid.slice(0, 12)}_${timestampMs}_${Math.random().toString(36).slice(2, 6)}`;
  const nickname = sanitizeNickname(profile.nickname) || 'BlockPlayer';
  const avatarColor = sanitizeHexColor(profile.avatarColor);

  const rowToInsert = {
    id: scoreId,
    uid: profile.uid,
    player_code: profile.playerCode,
    nickname,
    avatar_color: avatarColor,
    score: safeScore,
    mode,
    lines_cleared: safeLines,
    max_combo: safeMaxCombo,
    max_single_clear: safeMaxSingle,
    moves_played: safeMoves,
    blocks_placed: safeBlocks,
    duration_sec: safeDuration,
    style_theme: safeTheme ?? null,
    timestamp_ms: timestampMs,
  };

  const { error } = await supabase.from('scores').insert(rowToInsert);
  if (error) {
    handleSupabaseError(error, OperationType.CREATE, `scores/${scoreId}`);
  }

  if (existingPostReset.length > 0) {
    const oldIds = existingPostReset.map((d) => d.id);
    await supabase.from('scores').delete().in('id', oldIds);
  }

  return {
    id: scoreId,
    uid: profile.uid,
    playerCode: profile.playerCode,
    nickname,
    avatarColor,
    score: safeScore,
    mode,
    linesCleared: safeLines,
    maxCombo: safeMaxCombo,
    maxSingleClear: safeMaxSingle,
    movesPlayed: safeMoves,
    blocksPlaced: safeBlocks,
    durationSec: safeDuration,
    styleTheme: safeTheme,
    timestampMs,
  };
}

async function fetchUnclaimedLegacyScores(): Promise<GlobalScoreEntry[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.rpc('get_unclaimed_legacy_scores');
    if (error || !Array.isArray(data)) return [];
    return (data as ScoreRow[])
      .map(mapScoreRow)
      .filter(
        (entry) =>
          entry.playerCode !== DEVELOPER_PLAYER_CODE &&
          (entry.timestampMs || 0) >= LEADERBOARD_RESET_MS
      );
  } catch {
    return [];
  }
}

export function subscribeGlobalTopScores(
  onData: (entries: GlobalScoreEntry[]) => void,
  onError?: (err: Error) => void,
  maxCount = 50
): Unsubscribe {
  if (!supabase) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const fetchLimit = Math.max(maxCount * 4, 300);

  const load = async () => {
    if (disposed || !supabase) return;
    const [{ data, error }, legacyEntries] = await Promise.all([
      supabase
        .from('scores')
        .select('*')
        .gte('timestamp_ms', LEADERBOARD_RESET_MS)
        .neq('player_code', DEVELOPER_PLAYER_CODE)
        .order('score', { ascending: false })
        .limit(fetchLimit),
      fetchUnclaimedLegacyScores(),
    ]);

    if (disposed) return;
    if (error) {
      onError?.(new Error(error.message));
      return;
    }
    const entries = [...(data as ScoreRow[]).map(mapScoreRow), ...legacyEntries];
    onData(deduplicateBestScoresByUid(entries, 'score').slice(0, maxCount));
  };

  void load();

  const channel = supabase
    .channel(`scores-top-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'scores' },
      () => {
        if (disposed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          void load();
        }, 180);
      }
    )
    .subscribe();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    if (supabase) {
      void supabase.removeChannel(channel);
    }
  };
}

export async function fetchRecentGlobalScores(maxCount = 50): Promise<GlobalScoreEntry[]> {
  if (!supabase) return [];
  const fetchLimit = Math.max(maxCount * 3, 150);
  const [{ data, error }, legacyEntries] = await Promise.all([
    supabase
      .from('scores')
      .select('*')
      .gte('timestamp_ms', LEADERBOARD_RESET_MS)
      .neq('player_code', DEVELOPER_PLAYER_CODE)
      .order('timestamp_ms', { ascending: false })
      .limit(fetchLimit),
    fetchUnclaimedLegacyScores(),
  ]);

  if (error) {
    handleSupabaseError(error, OperationType.LIST, 'scores');
  }
  const entries = [...(data as ScoreRow[]).map(mapScoreRow), ...legacyEntries];
  return deduplicateBestScoresByUid(entries, 'score')
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .slice(0, maxCount);
}

export async function fetchMyCloudScores(uid: string): Promise<GlobalScoreEntry[]> {
  if (!supabase || (isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid)) {
    return [];
  }
  const { data, error } = await supabase
    .from('scores')
    .select('*')
    .eq('uid', uid)
    .gte('timestamp_ms', LEADERBOARD_RESET_MS)
    .neq('player_code', DEVELOPER_PLAYER_CODE)
    .order('score', { ascending: false })
    .limit(100);

  if (error) {
    handleSupabaseError(error, OperationType.LIST, 'scores');
  }
  return deduplicateBestScoresByUid((data as ScoreRow[]).map(mapScoreRow), 'score');
}

export async function deleteMyCloudScore(scoreId: string): Promise<void> {
  const client = requireClient(`scores/${scoreId}`);
  const { error } = await client.from('scores').delete().eq('id', scoreId);
  if (error) {
    handleSupabaseError(error, OperationType.DELETE, `scores/${scoreId}`);
  }
}

export async function purgePreResetScores(): Promise<number> {
  if (!supabase || !isDeveloperUser(currentAuthUser)) {
    return 0;
  }
  const { data, error } = await supabase
    .from('scores')
    .delete()
    .lt('timestamp_ms', LEADERBOARD_RESET_MS)
    .select('id');

  if (error) {
    handleSupabaseError(error, OperationType.DELETE, 'scores');
  }
  return Array.isArray(data) ? data.length : 0;
}

export async function deduplicateGlobalScoresAdmin(): Promise<number> {
  if (!supabase || !isDeveloperUser(currentAuthUser)) {
    return 0;
  }
  const { data, error } = await supabase
    .from('scores')
    .select('*')
    .gte('timestamp_ms', LEADERBOARD_RESET_MS)
    .order('timestamp_ms', { ascending: false })
    .limit(400);

  if (error) {
    handleSupabaseError(error, OperationType.LIST, 'scores');
  }

  const byPlayerMode = new Map<string, GlobalScoreEntry[]>();
  (data as ScoreRow[]).forEach((row) => {
    const entry = mapScoreRow(row);
    const groupKey = `${entry.uid || entry.playerCode || entry.id}::${entry.mode || 'infinite'}`;
    const bucket = byPlayerMode.get(groupKey);
    if (bucket) bucket.push(entry);
    else byPlayerMode.set(groupKey, [entry]);
  });

  const toDelete: string[] = [];
  byPlayerMode.forEach((group) => {
    if (group.length <= 1) return;
    group.sort((a, b) => compareLeaderboardEntries(a, b, 'score'));
    for (let i = 1; i < group.length; i++) {
      toDelete.push(group[i].id);
    }
  });

  if (toDelete.length === 0) return 0;
  const { error: delError } = await supabase.from('scores').delete().in('id', toDelete);
  if (delError) {
    handleSupabaseError(delError, OperationType.DELETE, 'scores');
  }
  return toDelete.length;
}

export async function fetchPostResetBestScoresMap(maxDocs = 300): Promise<Map<string, number>> {
  const bestByUid = new Map<string, number>();
  if (!supabase) return bestByUid;
  try {
    const [{ data, error }, legacyEntries] = await Promise.all([
      supabase
        .from('scores')
        .select('uid, player_code, score')
        .gte('timestamp_ms', LEADERBOARD_RESET_MS)
        .neq('player_code', DEVELOPER_PLAYER_CODE)
        .order('score', { ascending: false })
        .limit(maxDocs),
      fetchUnclaimedLegacyScores(),
    ]);

    if (!error && Array.isArray(data)) {
      (data as { uid?: string; player_code?: string; score?: number }[]).forEach((s) => {
        if (!s.uid || s.player_code === DEVELOPER_PLAYER_CODE) return;
        const val = clampInt(s.score ?? 0, 0, 100000000);
        const prev = bestByUid.get(s.uid) ?? 0;
        if (val > prev) {
          bestByUid.set(s.uid, val);
        }
      });
    }
    legacyEntries.forEach((s) => {
      if (!s.uid || s.playerCode === DEVELOPER_PLAYER_CODE) return;
      const val = clampInt(s.score ?? 0, 0, 100000000);
      const prev = bestByUid.get(s.uid) ?? 0;
      if (val > prev) bestByUid.set(s.uid, val);
    });
  } catch {
    // Non-fatal
  }
  return bestByUid;
}

export async function lookupPlayerByCode(
  rawCode: string
): Promise<{ profile: PlayerProfile; scores: GlobalScoreEntry[] } | null> {
  if (!supabase) return null;
  const code = rawCode.trim().toUpperCase();
  if (!isValidPlayerCodeFormat(code)) return null;

  const { data: playerData, error } = await supabase
    .from('players')
    .select('*')
    .eq('player_code', code)
    .maybeSingle();

  if (error) {
    handleSupabaseError(error, OperationType.GET, `players?player_code=${code}`);
  }
  if (!playerData) return null;

  const profile = mapPlayerRow(playerData as PlayerRow);
  if (profile.playerCode === DEVELOPER_PLAYER_CODE) {
    return { profile: { ...profile, bestScore: 0 }, scores: [] };
  }

  const { data: scoresData } = await supabase
    .from('scores')
    .select('*')
    .eq('uid', profile.uid)
    .gte('timestamp_ms', LEADERBOARD_RESET_MS)
    .neq('player_code', DEVELOPER_PLAYER_CODE)
    .order('score', { ascending: false })
    .limit(50);

  const scores = Array.isArray(scoresData) ? (scoresData as ScoreRow[]).map(mapScoreRow) : [];
  const postResetBest = scores.reduce((m, s) => Math.max(m, s.score), 0);
  return { profile: { ...profile, bestScore: postResetBest }, scores };
}

// --- Private Owner-Only Cloud Save ---
export async function loadUserCloudSave(uid: string): Promise<CloudSavePayload | null> {
  if (!supabase || !uid) return null;
  const { data, error } = await supabase
    .from('user_saves')
    .select('*')
    .eq('uid', uid)
    .maybeSingle();

  if (error) {
    handleSupabaseError(error, OperationType.GET, `user_saves/${uid}`);
  }
  return data ? mapUserSaveRow(data as UserSaveRow) : null;
}

export async function saveUserCloudSave(
  uid: string,
  data: Omit<CloudSavePayload, 'uid'>
): Promise<void> {
  if (!supabase || (isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid)) {
    return;
  }

  const cleanLevelProgress: Record<string, number> = {};
  const entries = Object.entries(data.levelProgress).slice(0, 150);
  for (const [k, v] of entries) {
    cleanLevelProgress[k.slice(0, 20)] = clampInt(v, 0, 3);
  }

  lastLocalCloudSaveAtMs = Date.now();
  const payload = {
    uid,
    coins: clampInt(data.coins, 0, 100000000),
    hints: clampInt(data.hints, 0, 9999),
    undos: clampInt(data.undos, 0, 9999),
    refreshes: clampInt(data.refreshes, 0, 9999),
    rotators: clampInt(data.rotators, 0, 9999),
    revives: clampInt(data.revives, 0, 9999),
    online_active_seconds: clampInt(data.onlineActiveSeconds, 0, 7200),
    online_claimed_milestones: (data.onlineClaimedMilestones || [])
      .slice(0, 10)
      .map((m) => clampInt(m, 0, 120)),
    online_reward_date: (data.onlineRewardDate || '').slice(0, 40),
    total_merit: clampInt(data.totalMerit, 0, 100000000),
    level_progress: cleanLevelProgress,
    unlocked_souvenirs: data.unlockedSouvenirs.slice(0, 20).map((s) => String(s).slice(0, 40)),
    claimed_level_rewards: data.claimedLevelRewards.slice(0, 150).map((s) => String(s).slice(0, 40)),
    check_in_history: data.checkInHistory.slice(-60).map((s) => String(s).slice(0, 40)),
    last_check_in: (data.lastCheckIn || '').slice(0, 40),
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('user_saves').upsert(payload, { onConflict: 'uid' });
  if (error) {
    handleSupabaseError(error, OperationType.WRITE, `user_saves/${uid}`);
  }
}

export function subscribeUserCloudSave(
  uid: string,
  onData: (save: CloudSavePayload) => void
): Unsubscribe {
  if (!supabase || !uid) return () => {};

  let disposed = false;
  const channel = supabase
    .channel(`user-save-${uid.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_saves',
        filter: `uid=eq.${uid}`,
      },
      (payload) => {
        if (disposed) return;
        if (Date.now() - lastLocalCloudSaveAtMs < 1500) return;
        const nextRow = payload.new as UserSaveRow | undefined;
        if (nextRow && nextRow.uid === uid) {
          onData(mapUserSaveRow(nextRow));
        }
      }
    )
    .subscribe();

  return () => {
    disposed = true;
    if (supabase) {
      void supabase.removeChannel(channel);
    }
  };
}

// --- Private Owner-Only Cross-Device Sync (Cosmetics, Titles, Gacha, Daily, Active Match) ---
export async function loadUserCrossDeviceSync(
  uid: string
): Promise<{ data: UserCrossDeviceSyncPayload | null; permissionPending?: boolean }> {
  if (!supabase || !uid) return { data: null };
  const { data, error } = await supabase
    .from('user_sync')
    .select('*')
    .eq('uid', uid)
    .maybeSingle();

  if (error) {
    return { data: null, permissionPending: isSchemaOrPermissionError(error) };
  }
  return { data: data ? mapUserSyncRow(data as UserSyncRow) : null };
}

export async function saveUserCrossDeviceSync(
  uid: string,
  data: Omit<UserCrossDeviceSyncPayload, 'uid'>
): Promise<{ ok: boolean; permissionPending?: boolean }> {
  if (!supabase || !uid) return { ok: false };
  const payload = {
    uid,
    device_id: String(data.deviceId || 'web').slice(0, 64),
    updated_at_ms: clampInt(data.updatedAtMs || Date.now(), 0, 4102444800000),
    ui_theme: data.uiTheme === 'dark' ? 'dark' : 'light',
    equipped_title: String(data.equippedTitle || '').slice(0, 40),
    cosmetic_loadout_json: String(data.cosmeticLoadoutJson || '{}').slice(0, 2000),
    unlocked_cosmetics_json: String(data.unlockedCosmeticsJson || '{}').slice(0, 8000),
    gacha_store_json: String(data.gachaStoreJson || '{}').slice(0, 12000),
    daily_store_json: String(data.dailyStoreJson || '{}').slice(0, 32000),
    active_session_json:
      data.activeSessionJson && data.activeSessionJson.length <= 64000
        ? data.activeSessionJson
        : '',
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('user_sync').upsert(payload, { onConflict: 'uid' });
  if (error) {
    return { ok: false, permissionPending: isSchemaOrPermissionError(error) };
  }
  return { ok: true };
}

export function subscribeUserCrossDeviceSync(
  uid: string,
  onData: (payload: UserCrossDeviceSyncPayload) => void,
  onPermissionPending?: () => void
): Unsubscribe {
  if (!supabase || !uid) return () => {};

  let disposed = false;
  const channel = supabase
    .channel(`user-sync-${uid.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_sync',
        filter: `uid=eq.${uid}`,
      },
      (payload) => {
        if (disposed) return;
        const nextRow = payload.new as UserSyncRow | undefined;
        if (nextRow && nextRow.uid === uid) {
          onData(mapUserSyncRow(nextRow));
        }
      }
    )
    .subscribe((status, err) => {
      if (status === 'CHANNEL_ERROR' && err && isSchemaOrPermissionError(err)) {
        onPermissionPending?.();
      }
    });

  return () => {
    disposed = true;
    if (supabase) {
      void supabase.removeChannel(channel);
    }
  };
}

// --- Custom Player Avatars (Compact, LRU-Bounded, Reactive) ---
const MAX_AVATAR_CACHE_ENTRIES = 40;
const avatarCache = new Map<string, string | null>();
const inflightAvatarFetches = new Map<string, Promise<string | null>>();
const avatarListeners = new Map<string, Set<(url: string | null) => void>>();

function setCachedAvatar(uid: string, url: string | null) {
  if (avatarCache.has(uid)) {
    avatarCache.delete(uid);
  } else if (avatarCache.size >= MAX_AVATAR_CACHE_ENTRIES) {
    const oldestKey = avatarCache.keys().next().value;
    if (oldestKey !== undefined) avatarCache.delete(oldestKey);
  }
  avatarCache.set(uid, url);
}

function notifyAvatarListeners(uid: string, url: string | null) {
  const listeners = avatarListeners.get(uid);
  if (!listeners) return;
  listeners.forEach((cb) => {
    try {
      cb(url);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

export function getCachedPlayerAvatar(uid: string): string | null | undefined {
  if (!avatarCache.has(uid)) return undefined;
  const val = avatarCache.get(uid);
  avatarCache.delete(uid);
  avatarCache.set(uid, val ?? null);
  return val;
}

export function subscribeAvatarUpdate(
  uid: string,
  listener: (url: string | null) => void
): () => void {
  let set = avatarListeners.get(uid);
  if (!set) {
    set = new Set();
    avatarListeners.set(uid, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      avatarListeners.delete(uid);
    }
  };
}

export async function fetchPlayerAvatar(uid: string, forceRefresh = false): Promise<string | null> {
  if (!uid || !supabase || !isUuid(uid)) return null;
  if (!forceRefresh && avatarCache.has(uid)) {
    return getCachedPlayerAvatar(uid) ?? null;
  }
  const existingPromise = inflightAvatarFetches.get(uid);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    const path = `player_avatars/${uid}`;
    try {
      const { data, error } = await supabase
        .from('player_avatars')
        .select('avatar_data_url')
        .eq('uid', uid)
        .maybeSingle();

      if (error) throw error;
      const dataUrl =
        data && typeof (data as { avatar_data_url?: string }).avatar_data_url === 'string'
          ? (data as { avatar_data_url: string }).avatar_data_url
          : null;
      const safeUrl = isValidAvatarDataUrl(dataUrl) ? dataUrl : null;
      setCachedAvatar(uid, safeUrl);
      notifyAvatarListeners(uid, safeUrl);
      return safeUrl;
    } catch (error) {
      console.warn(`Avatar load skipped for ${path}:`, error);
      setCachedAvatar(uid, null);
      return null;
    } finally {
      inflightAvatarFetches.delete(uid);
    }
  })();

  inflightAvatarFetches.set(uid, promise);
  return promise;
}

export async function savePlayerAvatar(uid: string, avatarDataUrl: string): Promise<string> {
  if (!isValidAvatarDataUrl(avatarDataUrl)) {
    throw new Error('INVALID_AVATAR_DATA');
  }
  const client = requireClient(`player_avatars/${uid}`);
  const { error } = await client.from('player_avatars').upsert(
    {
      uid,
      avatar_data_url: avatarDataUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'uid' }
  );

  if (error) {
    handleSupabaseError(error, OperationType.WRITE, `player_avatars/${uid}`);
  }
  setCachedAvatar(uid, avatarDataUrl);
  notifyAvatarListeners(uid, avatarDataUrl);
  return avatarDataUrl;
}

export async function deletePlayerAvatar(uid: string): Promise<void> {
  const client = requireClient(`player_avatars/${uid}`);
  const { error } = await client.from('player_avatars').delete().eq('uid', uid);
  if (error) {
    handleSupabaseError(error, OperationType.DELETE, `player_avatars/${uid}`);
  }
  setCachedAvatar(uid, null);
  notifyAvatarListeners(uid, null);
}

// --- Friend System (Deterministic IDs + Atomic RPC Acceptance) ---
export function buildFriendshipId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
}

export function buildFriendRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

export async function sendFriendRequest(
  myProfile: PlayerProfile,
  targetProfile: PlayerProfile
): Promise<'sent' | 'accepted' | 'already_friends' | 'already_sent'> {
  if (myProfile.uid === targetProfile.uid) {
    throw new Error('SELF_ADD');
  }

  const client = requireClient('friend_requests');
  const friendshipId = buildFriendshipId(myProfile.uid, targetProfile.uid);
  const outgoingId = buildFriendRequestId(myProfile.uid, targetProfile.uid);
  const incomingId = buildFriendRequestId(targetProfile.uid, myProfile.uid);

  const [existingFriendRes, existingOutgoingRes, existingIncomingRes] = await Promise.all([
    client.from('friendships').select('id').eq('id', friendshipId).maybeSingle(),
    client.from('friend_requests').select('id').eq('id', outgoingId).maybeSingle(),
    client.from('friend_requests').select('*').eq('id', incomingId).maybeSingle(),
  ]);

  if (existingFriendRes.data) {
    return 'already_friends';
  }
  if (existingOutgoingRes.data) {
    return 'already_sent';
  }

  if (existingIncomingRes.data) {
    await acceptFriendRequest(mapFriendRequestRow(existingIncomingRes.data as FriendRequestRow));
    return 'accepted';
  }

  const { error } = await client.from('friend_requests').insert({
    id: outgoingId,
    from_uid: myProfile.uid,
    to_uid: targetProfile.uid,
    from_code: myProfile.playerCode,
    to_code: targetProfile.playerCode,
    from_nickname: sanitizeNickname(myProfile.nickname) || 'BlockPlayer',
    from_avatar_color: sanitizeHexColor(myProfile.avatarColor),
    to_nickname: sanitizeNickname(targetProfile.nickname) || 'BlockPlayer',
    to_avatar_color: sanitizeHexColor(targetProfile.avatarColor),
    status: 'pending',
  });

  if (error) {
    handleSupabaseError(error, OperationType.CREATE, `friend_requests/${outgoingId}`);
  }
  return 'sent';
}

export async function acceptFriendRequest(request: FriendRequest): Promise<void> {
  const client = requireClient(`friend_requests/${request.id}`);
  const incomingReqId = request.id || buildFriendRequestId(request.fromUid, request.toUid);
  const { error } = await client.rpc('accept_friend_request', {
    p_request_id: incomingReqId,
  });
  if (error) {
    handleSupabaseError(error, OperationType.WRITE, `accept_friend_request(${incomingReqId})`);
  }
}

export async function declineOrCancelFriendRequest(requestId: string): Promise<void> {
  const client = requireClient(`friend_requests/${requestId}`);
  const { error } = await client.from('friend_requests').delete().eq('id', requestId);
  if (error) {
    handleSupabaseError(error, OperationType.DELETE, `friend_requests/${requestId}`);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const friendshipId = buildFriendshipId(myUid, friendUid);
  const client = requireClient(`friendships/${friendshipId}`);
  const { error } = await client.from('friendships').delete().eq('id', friendshipId);
  if (error) {
    handleSupabaseError(error, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}

export function subscribeIncomingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!supabase || !myUid) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const load = async () => {
    if (disposed || !supabase) return;
    const { data, error } = await supabase
      .from('friend_requests')
      .select('*')
      .eq('to_uid', myUid)
      .order('created_at', { ascending: false })
      .limit(50);

    if (disposed) return;
    if (error) {
      onError?.(new Error(error.message));
      return;
    }
    onData((data as FriendRequestRow[]).map(mapFriendRequestRow));
  };

  void load();

  const channel = supabase
    .channel(`friend-req-in-${myUid.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'friend_requests', filter: `to_uid=eq.${myUid}` },
      () => {
        if (disposed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void load(), 150);
      }
    )
    .subscribe();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    if (supabase) void supabase.removeChannel(channel);
  };
}

export function subscribeOutgoingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!supabase || !myUid) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const load = async () => {
    if (disposed || !supabase) return;
    const { data, error } = await supabase
      .from('friend_requests')
      .select('*')
      .eq('from_uid', myUid)
      .order('created_at', { ascending: false })
      .limit(50);

    if (disposed) return;
    if (error) {
      onError?.(new Error(error.message));
      return;
    }
    onData((data as FriendRequestRow[]).map(mapFriendRequestRow));
  };

  void load();

  const channel = supabase
    .channel(`friend-req-out-${myUid.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'friend_requests', filter: `from_uid=eq.${myUid}` },
      () => {
        if (disposed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void load(), 150);
      }
    )
    .subscribe();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    if (supabase) void supabase.removeChannel(channel);
  };
}

export function subscribeFriendships(
  myUid: string,
  onData: (friendships: Friendship[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!supabase || !myUid) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const load = async () => {
    if (disposed || !supabase) return;
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .contains('members', [myUid])
      .limit(100);

    if (disposed) return;
    if (error) {
      onError?.(new Error(error.message));
      return;
    }
    onData((data as FriendshipRow[]).map(mapFriendshipRow));
  };

  void load();

  const channel = supabase
    .channel(`friendships-${myUid.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'friendships' },
      () => {
        if (disposed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void load(), 150);
      }
    )
    .subscribe();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    if (supabase) void supabase.removeChannel(channel);
  };
}

export async function fetchFriendProfiles(
  myUid: string,
  friendships: Friendship[]
): Promise<FriendProfileEntry[]> {
  if (friendships.length === 0) return [];
  const postResetBestMap = await fetchPostResetBestScoresMap();
  const entries = await Promise.all(
    friendships.map(async (f) => {
      const otherUid = f.uidA === myUid ? f.uidB : f.uidA;
      try {
        const [profile, avatarUrl] = await Promise.all([
          fetchPlayerProfile(otherUid),
          fetchPlayerAvatar(otherUid),
        ]);
        if (!profile) return null;
        const cleanBest =
          profile.playerCode === DEVELOPER_PLAYER_CODE
            ? 0
            : (postResetBestMap.get(otherUid) ?? 0);
        return {
          friendshipId: f.id,
          profile: { ...profile, bestScore: cleanBest },
          avatarUrl,
        } satisfies FriendProfileEntry;
      } catch {
        return null;
      }
    })
  );
  return entries
    .filter((item): item is FriendProfileEntry => item !== null)
    .sort((a, b) => b.profile.bestScore - a.profile.bestScore);
}

// --- Player Bug Reports & Developer Admin Backend ---
const LOCAL_BUG_REPORTS_KEY = 'blockfit-bug-reports-local-v1';

export function loadLocalBugReports(): BugReportEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_BUG_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BugReportEntry[]) : [];
  } catch {
    return [];
  }
}

function saveLocalBugReports(list: BugReportEntry[]): void {
  try {
    localStorage.setItem(LOCAL_BUG_REPORTS_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // Ignore storage quota error
  }
}

export function deleteLocalBugReport(id: string): void {
  saveLocalBugReports(loadLocalBugReports().filter((r) => r.id !== id));
}

export interface SubmitBugReportInput {
  category: BugReportCategory;
  title: string;
  description: string;
  contact?: string;
  reporterUid: string;
  reporterCode: string;
  reporterNickname: string;
  diagnostics: BugReportDiagnostics;
}

export interface SubmitBugReportResult {
  entry: BugReportEntry;
  syncedToCloud: boolean;
  permissionPending?: boolean;
}

export async function submitBugReport(
  input: SubmitBugReportInput
): Promise<SubmitBugReportResult> {
  const title = input.title.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 1200);
  const contact = (input.contact || '').trim().slice(0, 80);
  if (!title || !description) {
    throw new Error('Title and description are required');
  }

  const createdAtMs = Date.now();
  const reportId = `bug_${createdAtMs}_${Math.random().toString(36).slice(2, 8)}`;
  const reporterUid =
    currentAuthUser?.uid && input.reporterUid === currentAuthUser.uid
      ? currentAuthUser.uid
      : 'guest';
  const reporterCode = (input.reporterCode || 'GUEST').trim().slice(0, 16) || 'GUEST';
  const reporterNickname = (input.reporterNickname || 'Guest').trim().slice(0, 30) || 'Guest';

  const cleanDiagnostics: BugReportDiagnostics = {
    appVersion: (input.diagnostics.appVersion || 'unknown').slice(0, 32),
    view: (input.diagnostics.view || 'home').slice(0, 40),
    styleSummary: (input.diagnostics.styleSummary || 'toybox').slice(0, 140),
    viewport: (input.diagnostics.viewport || 'unknown').slice(0, 40),
    userAgent: (input.diagnostics.userAgent || 'unknown').slice(0, 240),
    lang: input.diagnostics.lang === 'en' ? 'en' : 'zh',
  };

  const entry: BugReportEntry = {
    id: reportId,
    category: input.category,
    title,
    description,
    status: 'open',
    reporterUid,
    reporterCode,
    reporterNickname,
    ...(contact ? { contact } : {}),
    diagnostics: cleanDiagnostics,
    createdAtMs,
  };

  if (!supabase) {
    const localEntry: BugReportEntry = { ...entry, localOnly: true };
    saveLocalBugReports([localEntry, ...loadLocalBugReports()]);
    return { entry: localEntry, syncedToCloud: false, permissionPending: true };
  }

  const { error } = await supabase.from('bug_reports').insert({
    id: reportId,
    category: input.category,
    title,
    description,
    status: 'open',
    reporter_uid: reporterUid,
    reporter_code: reporterCode,
    reporter_nickname: reporterNickname,
    contact: contact || null,
    diagnostics: cleanDiagnostics,
    created_at_ms: createdAtMs,
  });

  if (!error) {
    return { entry, syncedToCloud: true };
  }

  const localEntry: BugReportEntry = { ...entry, localOnly: true };
  saveLocalBugReports([localEntry, ...loadLocalBugReports()]);
  return {
    entry: localEntry,
    syncedToCloud: false,
    permissionPending: isSchemaOrPermissionError(error),
  };
}

export async function fetchBugReportsAdmin(maxCount = 120): Promise<{
  entries: BugReportEntry[];
  cloudError?: string;
  permissionPending?: boolean;
}> {
  const localItems = loadLocalBugReports();
  if (!supabase || !isDeveloperUser(currentAuthUser)) {
    return { entries: [], cloudError: 'Developer authentication required' };
  }

  const { data, error } = await supabase
    .from('bug_reports')
    .select('*')
    .order('created_at_ms', { ascending: false })
    .limit(maxCount);

  if (error) {
    return {
      entries: localItems.sort((a, b) => b.createdAtMs - a.createdAtMs),
      cloudError: error.message,
      permissionPending: isSchemaOrPermissionError(error),
    };
  }

  const cloudEntries = (data as BugReportRow[]).map(mapBugReportRow);
  const seen = new Set(cloudEntries.map((e) => e.id));
  const merged = [
    ...cloudEntries,
    ...localItems.filter((item) => !seen.has(item.id)),
  ].sort((a, b) => b.createdAtMs - a.createdAtMs);
  return { entries: merged };
}

export async function updateBugReportAdmin(
  reportId: string,
  patch: { status: BugReportStatus; devNote?: string },
  isLocalOnly = false
): Promise<void> {
  const cleanNote = (patch.devNote ?? '').trim().slice(0, 500);
  const updatedAtMs = Date.now();
  if (isLocalOnly) {
    const next = loadLocalBugReports().map((r) =>
      r.id === reportId ? { ...r, status: patch.status, devNote: cleanNote, updatedAtMs } : r
    );
    saveLocalBugReports(next);
    return;
  }
  if (!isDeveloperUser(currentAuthUser)) {
    throw new Error('Developer authentication required');
  }
  const client = requireClient(`bug_reports/${reportId}`);
  const { error } = await client
    .from('bug_reports')
    .update({
      status: patch.status,
      dev_note: cleanNote,
      updated_at_ms: updatedAtMs,
    })
    .eq('id', reportId);

  if (error) {
    handleSupabaseError(error, OperationType.UPDATE, `bug_reports/${reportId}`);
  }
}

export async function deleteBugReportAdmin(
  reportId: string,
  isLocalOnly = false
): Promise<void> {
  if (isLocalOnly) {
    deleteLocalBugReport(reportId);
    return;
  }
  if (!isDeveloperUser(currentAuthUser)) {
    throw new Error('Developer authentication required');
  }
  const client = requireClient(`bug_reports/${reportId}`);
  const { error } = await client.from('bug_reports').delete().eq('id', reportId);
  if (error) {
    handleSupabaseError(error, OperationType.DELETE, `bug_reports/${reportId}`);
  }
}

// --- Private Developer-Readable Google Login & Account Registry ---
function detectCompactPlatform(): string {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(ua);
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
    ? 'Android'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X|Macintosh/i.test(ua)
    ? 'macOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'Web';
  return `${isMobile ? 'Mobile' : 'Desktop'} (${os})`;
}

export async function recordAccountLoginSession(
  user: AppAuthUser,
  profile: PlayerProfile | null,
  appVersion: string,
  incrementLoginCount = true
): Promise<void> {
  if (!supabase || !user || !user.uid || !user.emailVerified) return;
  try {
    const { data: existingData } = await supabase
      .from('account_registry')
      .select('created_at_ms, login_count')
      .eq('uid', user.uid)
      .maybeSingle();

    const existing = existingData as { created_at_ms?: number; login_count?: number } | null;
    const nowMs = Date.now();
    const createdAtMs =
      typeof existing?.created_at_ms === 'number' && existing.created_at_ms > 0
        ? existing.created_at_ms
        : user.createdAtMs > 0
        ? user.createdAtMs
        : nowMs;
    const prevCount =
      typeof existing?.login_count === 'number' && existing.login_count > 0
        ? existing.login_count
        : 0;
    const loginCount = clampInt(
      incrementLoginCount ? prevCount + 1 : Math.max(1, prevCount),
      1,
      1000000
    );

    const rawEmail = (user.email || '').trim().slice(0, 160);
    const rawDisplay = (user.displayName || '').trim().slice(0, 80);
    const nickname =
      sanitizeNickname(profile?.nickname || rawDisplay || 'BlockPlayer') || 'BlockPlayer';
    const playerCode = (profile?.playerCode || 'ONBOARDING').slice(0, 16);
    const avatarColor = sanitizeHexColor(profile?.avatarColor || '#4f46e5');

    await supabase.from('account_registry').upsert(
      {
        uid: user.uid,
        email: rawEmail,
        display_name: rawDisplay,
        nickname,
        player_code: playerCode,
        avatar_color: avatarColor,
        provider: String(user.provider || 'google').slice(0, 40),
        platform: detectCompactPlatform().slice(0, 60),
        app_version: String(appVersion || 'unknown').slice(0, 32),
        created_at_ms: createdAtMs,
        last_login_at_ms: nowMs,
        login_count: loginCount,
        last_login_at: new Date(nowMs).toISOString(),
      },
      { onConflict: 'uid' }
    );
  } catch {
    // Gracefully skip if schema is not initialized yet
  }
}

export async function fetchAllAccountsAdmin(maxCount = 200): Promise<{
  accounts: AdminAccountRecord[];
  registryPermissionPending?: boolean;
  cloudError?: string;
}> {
  if (!supabase || !isDeveloperUser(currentAuthUser)) {
    return { accounts: [], cloudError: 'Developer authentication required' };
  }

  const byUid = new Map<string, AdminAccountRecord>();
  let registryPermissionPending = false;
  let cloudError: string | undefined;

  const toMs = (ts: unknown): number => {
    if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
    if (typeof ts === 'string') {
      const parsed = Date.parse(ts);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const postResetBestMap = await fetchPostResetBestScoresMap(300);

  const { data: playersData, error: playersErr } = await supabase
    .from('players')
    .select('*')
    .limit(maxCount);

  if (playersErr) {
    cloudError = playersErr.message;
  } else if (Array.isArray(playersData)) {
    (playersData as PlayerRow[]).forEach((p) => {
      const uid = p.uid;
      const pCode = p.player_code || '-';
      const createdMs = toMs(p.created_at);
      const updatedMs = toMs(p.updated_at);
      const cleanBest = pCode === DEVELOPER_PLAYER_CODE ? 0 : (postResetBestMap.get(uid) ?? 0);
      byUid.set(uid, {
        uid,
        playerCode: pCode,
        nickname: p.nickname || 'Unknown',
        avatarColor: p.avatar_color || '#4f46e5',
        email: '',
        displayName: '',
        provider: 'google',
        createdAtMs: createdMs,
        lastLoginAtMs: updatedMs || createdMs,
        loginCount: 0,
        platform: '-',
        appVersion: '-',
        bestScore: cleanBest,
        totalCrowns: Number(p.total_crowns || 0),
        totalMerit: Number(p.total_merit || 0),
        hasRegistryRecord: false,
      });
    });
  }

  const { data: regData, error: regErr } = await supabase
    .from('account_registry')
    .select('*')
    .order('last_login_at_ms', { ascending: false })
    .limit(maxCount);

  if (regErr) {
    if (isSchemaOrPermissionError(regErr)) {
      registryPermissionPending = true;
    } else if (!cloudError) {
      cloudError = regErr.message;
    }
  } else if (Array.isArray(regData)) {
    (regData as AccountRegistryRow[]).forEach((r) => {
      const uid = r.uid;
      const existing = byUid.get(uid);
      const lastLoginMs =
        Number(r.last_login_at_ms || 0) || toMs(r.last_login_at) || existing?.lastLoginAtMs || 0;
      const createdMs = Number(r.created_at_ms || 0) || existing?.createdAtMs || lastLoginMs;
      const resolvedCode =
        existing?.playerCode && existing.playerCode !== '-'
          ? existing.playerCode
          : r.player_code || 'ONBOARDING';
      const cleanBest =
        resolvedCode === DEVELOPER_PLAYER_CODE ? 0 : (postResetBestMap.get(uid) ?? 0);
      byUid.set(uid, {
        uid,
        playerCode: resolvedCode,
        nickname: existing?.nickname || r.nickname || r.display_name || 'Unknown',
        avatarColor: existing?.avatarColor || r.avatar_color || '#4f46e5',
        email: r.email || '',
        displayName: r.display_name || '',
        provider: r.provider || 'google',
        createdAtMs: createdMs,
        lastLoginAtMs: lastLoginMs,
        loginCount: Number(r.login_count || 1),
        platform: r.platform || 'Web',
        appVersion: r.app_version || '-',
        bestScore: cleanBest,
        totalCrowns: existing?.totalCrowns || 0,
        totalMerit: existing?.totalMerit || 0,
        hasRegistryRecord: true,
      });
    });
  }

  const accounts = Array.from(byUid.values()).sort(
    (a, b) => (b.lastLoginAtMs || 0) - (a.lastLoginAtMs || 0)
  );
  return { accounts, registryPermissionPending, cloudError };
}
