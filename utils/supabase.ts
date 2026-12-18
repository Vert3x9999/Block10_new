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

// ============================================================================
// Zero-Dependency Native Supabase Engine (Web Standard fetch + WebCrypto PKCE)
// - 0 KB external backend SDK (no @supabase/supabase-js, no Firebase)
// - Talks directly to official Supabase GoTrue Auth REST & PostgREST HTTP APIs
// - Preserves standard `sb-<ref>-auth-token` storage for seamless sessions
// - Battery-friendly visibility-aware sync + instant local pub/sub
// ============================================================================

const rawEnv: Record<string, string | undefined> =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env: Record<string, string | undefined> }).env
    : {};

const SUPABASE_URL = (rawEnv.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (rawEnv.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured: boolean = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
);

function extractProjectRef(url: string): string {
  try {
    const host = new URL(url).hostname;
    return host.split('.')[0] || 'block10';
  } catch {
    return 'block10';
  }
}

const PROJECT_REF = extractProjectRef(SUPABASE_URL);
const AUTH_STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;
const PKCE_VERIFIER_KEY = `sb-${PROJECT_REF}-pkce-verifier`;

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

interface RawSupabaseUser {
  id?: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
  created_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

interface StoredAuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number; // Unix seconds
  token_type?: string;
  user?: RawSupabaseUser | null;
}

interface ApiErrorShape extends Error {
  code?: string;
  status?: number;
}

let currentSession: StoredAuthSession | null = null;
let currentAuthUser: AppAuthUser | null = null;
let authInitPromise: Promise<AppAuthUser | null> | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let refreshTimerId: ReturnType<typeof setTimeout> | null = null;
let storageBridgeAttached = false;
let lastLocalCloudSaveAtMs = 0;

const authListeners = new Set<(user: AppAuthUser | null) => void>();

// --- Local Topic Pub/Sub for Instant 0ms Same-Tab Updates ---
type SyncTopic = 'scores' | 'user_saves' | 'user_sync' | 'friend_requests' | 'friendships';
const topicListeners = new Map<SyncTopic, Set<() => void>>();

function subscribeTopic(topic: SyncTopic, cb: () => void): () => void {
  let set = topicListeners.get(topic);
  if (!set) {
    set = new Set();
    topicListeners.set(topic, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
    if (set && set.size === 0) {
      topicListeners.delete(topic);
    }
  };
}

function emitTopic(topic: SyncTopic): void {
  const set = topicListeners.get(topic);
  if (!set) return;
  set.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

// --- Base64URL, JWT Decode & WebCrypto PKCE Helpers ---
function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function generatePkceVerifier(): string {
  const bytes = new Uint8Array(48);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToBase64Url(bytes);
}

async function computePkceChallenge(
  verifier: string
): Promise<{ challenge: string; method: 's256' | 'plain' }> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(verifier);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return {
        challenge: bytesToBase64Url(new Uint8Array(digest)),
        method: 's256',
      };
    }
  } catch {
    // Fall back to plain method on non-HTTPS LAN environments without WebCrypto subtle
  }
  return { challenge: verifier, method: 'plain' };
}

function decodeJwtExp(token: string): number {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return 0;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const json = atob(b64 + pad);
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp : 0;
  } catch {
    return 0;
  }
}

function toAppAuthUser(user: RawSupabaseUser | null | undefined): AppAuthUser | null {
  if (!user || !user.id) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const appMeta = (user.app_metadata || {}) as Record<string, unknown>;
  const emailVerified = Boolean(
    user.email_confirmed_at || user.confirmed_at || meta.email_verified === true
  );
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    null;
  const parsedCreated = user.created_at ? Date.parse(user.created_at) : NaN;
  const provider =
    typeof appMeta.provider === 'string' && appMeta.provider ? appMeta.provider : 'google';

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

function readStoredSession(): StoredAuthSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession> | null;
    if (!parsed || typeof parsed.access_token !== 'string' || !parsed.access_token) {
      return null;
    }
    const expiresAt =
      typeof parsed.expires_at === 'number' && Number.isFinite(parsed.expires_at)
        ? parsed.expires_at
        : decodeJwtExp(parsed.access_token);
    return {
      access_token: parsed.access_token,
      refresh_token: typeof parsed.refresh_token === 'string' ? parsed.refresh_token : '',
      expires_at: expiresAt,
      token_type: parsed.token_type || 'bearer',
      user: parsed.user ?? null,
    };
  } catch {
    return null;
  }
}

function scheduleProactiveRefresh(session: StoredAuthSession | null): void {
  if (refreshTimerId) {
    clearTimeout(refreshTimerId);
    refreshTimerId = null;
  }
  if (!session || !session.refresh_token || !session.expires_at) return;
  const nowSec = Math.floor(Date.now() / 1000);
  const delaySec = Math.max(15, session.expires_at - nowSec - 60);
  const delayMs = Math.min(delaySec * 1000, 3_600_000);
  refreshTimerId = setTimeout(() => {
    void ensureFreshAccessToken(true);
  }, delayMs);
}

function notifyAuthListeners(): void {
  authListeners.forEach((cb) => {
    try {
      cb(currentAuthUser);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

function applySession(session: StoredAuthSession | null, persist = true): AppAuthUser | null {
  const prevKey = currentAuthUser ? `${currentAuthUser.uid}|${currentAuthUser.emailVerified}` : '';
  currentSession = session;
  currentAuthUser = toAppAuthUser(session?.user ?? null);
  scheduleProactiveRefresh(session);

  if (persist && typeof localStorage !== 'undefined') {
    try {
      if (session) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota error
    }
  }

  const nextKey = currentAuthUser ? `${currentAuthUser.uid}|${currentAuthUser.emailVerified}` : '';
  if (nextKey !== prevKey) {
    notifyAuthListeners();
  }
  return currentAuthUser;
}

function attachCrossTabStorageBridge(): void {
  if (storageBridgeAttached || typeof window === 'undefined') return;
  storageBridgeAttached = true;
  window.addEventListener('storage', (ev) => {
    if (ev.key !== AUTH_STORAGE_KEY) return;
    const next = readStoredSession();
    applySession(next, false);
  });
}

async function fetchAuthUserProfile(accessToken: string): Promise<RawSupabaseUser | null> {
  if (!isSupabaseConfigured || !accessToken) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as RawSupabaseUser;
}

function parseAuthTokenResponse(payload: Record<string, unknown>): StoredAuthSession | null {
  const accessToken = typeof payload.access_token === 'string' ? payload.access_token : '';
  if (!accessToken) return null;
  const refreshToken = typeof payload.refresh_token === 'string' ? payload.refresh_token : '';
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt =
    typeof payload.expires_at === 'number' && Number.isFinite(payload.expires_at)
      ? payload.expires_at
      : typeof payload.expires_in === 'number' && Number.isFinite(payload.expires_in)
      ? nowSec + Math.floor(payload.expires_in)
      : decodeJwtExp(accessToken) || nowSec + 3600;
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: expiresAt,
    token_type: typeof payload.token_type === 'string' ? payload.token_type : 'bearer',
    user: (payload.user as RawSupabaseUser | null | undefined) ?? null,
  };
}

async function ensureFreshAccessToken(forceRefresh = false): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  if (!currentSession) {
    currentSession = readStoredSession();
    if (currentSession?.user) {
      currentAuthUser = toAppAuthUser(currentSession.user);
    }
  }
  if (!currentSession) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!forceRefresh && currentSession.expires_at > nowSec + 60) {
    return currentSession.access_token;
  }

  if (!currentSession.refresh_token) {
    if (currentSession.expires_at <= nowSec) {
      applySession(null, true);
      return null;
    }
    return currentSession.access_token;
  }

  if (refreshInFlight) {
    return refreshInFlight;
  }

  const refreshTokenToUse = currentSession.refresh_token;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshTokenToUse }),
      });

      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        const nextSession = parseAuthTokenResponse(json);
        if (nextSession) {
          if (!nextSession.user) {
            nextSession.user =
              (await fetchAuthUserProfile(nextSession.access_token)) ?? currentSession?.user ?? null;
          }
          applySession(nextSession, true);
          return nextSession.access_token;
        }
      }

      if (res.status === 400 || res.status === 401) {
        applySession(null, true);
        return null;
      }

      // Transient 5xx/rate-limit: preserve current token if still valid
      return currentSession && currentSession.expires_at > Math.floor(Date.now() / 1000)
        ? currentSession.access_token
        : null;
    } catch {
      return currentSession && currentSession.expires_at > Math.floor(Date.now() / 1000)
        ? currentSession.access_token
        : null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function cleanOAuthParamsFromUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    url.searchParams.delete('error');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');
    const cleanHash =
      url.hash &&
      (url.hash.includes('access_token=') ||
        url.hash.includes('refresh_token=') ||
        url.hash.includes('error='))
        ? ''
        : url.hash;
    const clean = `${url.pathname}${url.search}${cleanHash}`;
    window.history.replaceState({}, document.title, clean || '/');
  } catch {
    // Ignore history API errors
  }
}

async function initAuthOnce(): Promise<AppAuthUser | null> {
  if (!isSupabaseConfigured) {
    currentSession = null;
    currentAuthUser = null;
    return null;
  }
  if (authInitPromise) return authInitPromise;

  attachCrossTabStorageBridge();

  authInitPromise = (async () => {
    if (typeof window !== 'undefined') {
      // 1. Handle PKCE OAuth callback (?code=...)
      const searchParams = new URLSearchParams(window.location.search);
      const authCode = searchParams.get('code');
      if (authCode) {
        let verifier = '';
        try {
          verifier = localStorage.getItem(PKCE_VERIFIER_KEY) || '';
          localStorage.removeItem(PKCE_VERIFIER_KEY);
        } catch {
          verifier = '';
        }
        cleanOAuthParamsFromUrl();
        if (verifier) {
          try {
            const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
              method: 'POST',
              headers: {
                apikey: SUPABASE_ANON_KEY,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                auth_code: authCode,
                code_verifier: verifier,
              }),
            });
            if (res.ok) {
              const json = (await res.json()) as Record<string, unknown>;
              const sess = parseAuthTokenResponse(json);
              if (sess) {
                if (!sess.user) {
                  sess.user = await fetchAuthUserProfile(sess.access_token);
                }
                return applySession(sess, true);
              }
            }
          } catch {
            // Fall through to stored session check
          }
        }
      }

      // 2. Handle Implicit OAuth callback (#access_token=...)
      if (window.location.hash && window.location.hash.includes('access_token=')) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const accessToken = hashParams.get('access_token') || '';
        const refreshToken = hashParams.get('refresh_token') || '';
        const expiresIn = Number(hashParams.get('expires_in') || 3600);
        const expiresAtRaw = Number(hashParams.get('expires_at') || 0);
        cleanOAuthParamsFromUrl();
        if (accessToken) {
          const user = await fetchAuthUserProfile(accessToken).catch(() => null);
          const nowSec = Math.floor(Date.now() / 1000);
          const sess: StoredAuthSession = {
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_at:
              expiresAtRaw > nowSec
                ? expiresAtRaw
                : decodeJwtExp(accessToken) || nowSec + (Number.isFinite(expiresIn) ? expiresIn : 3600),
            token_type: 'bearer',
            user,
          };
          return applySession(sess, true);
        }
      }
    }

    // 3. Hydrate existing session from localStorage (compatible with existing sb-<ref>-auth-token!)
    const stored = readStoredSession();
    if (!stored) {
      return applySession(null, false);
    }
    currentSession = stored;
    currentAuthUser = toAppAuthUser(stored.user);

    const token = await ensureFreshAccessToken(false);
    if (!token || !currentSession) {
      return currentAuthUser;
    }

    if (!currentSession.user) {
      const fetched = await fetchAuthUserProfile(token).catch(() => null);
      if (fetched) {
        currentSession = { ...currentSession, user: fetched };
        applySession(currentSession, true);
      }
    } else {
      scheduleProactiveRefresh(currentSession);
    }

    return currentAuthUser;
  })();

  return authInitPromise;
}

// --- Error Handling & Native PostgREST HTTP Engine ---
function getErrorCodeAndMessage(error: unknown): { code: string; message: string } {
  if (typeof error === 'object' && error !== null) {
    const rec = error as { code?: unknown; status?: unknown; message?: unknown; error_description?: unknown };
    const code = rec.code ? String(rec.code) : rec.status ? String(rec.status) : '';
    const message = rec.message
      ? String(rec.message)
      : rec.error_description
      ? String(rec.error_description)
      : String(error);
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
  console.error('Supabase API Error: ', JSON.stringify(errInfo));
  const err = new Error(message || JSON.stringify(errInfo)) as ApiErrorShape;
  if (code) err.code = code;
  throw err;
}

function createApiError(status: number, bodyText: string): ApiErrorShape {
  let code = String(status);
  let message = bodyText || `HTTP ${status}`;
  try {
    const parsed = JSON.parse(bodyText) as {
      code?: string;
      message?: string;
      details?: string;
      hint?: string;
      error_description?: string;
    };
    if (parsed.code) code = String(parsed.code);
    message = parsed.message || parsed.error_description || parsed.details || message;
  } catch {
    // Plain text error body
  }
  const err = new Error(message) as ApiErrorShape;
  err.code = code;
  err.status = status;
  return err;
}

interface PostgrestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  prefer?: string;
}

async function postgrestRequest<T>(path: string, options: PostgrestOptions = {}): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error(`SUPABASE_NOT_CONFIGURED (${path})`);
  }

  const method = options.method || 'GET';

  const execute = async (allowRetry: boolean): Promise<T> => {
    const accessToken = await ensureFreshAccessToken(false);
    const headers: Record<string, string> = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
      Accept: 'application/json',
    };
    if (options.prefer) {
      headers.Prefer = options.prefer;
    }
    let bodyStr: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      bodyStr = JSON.stringify(options.body);
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers,
      body: bodyStr,
    });

    if (res.status === 401 && allowRetry && currentSession?.refresh_token) {
      const refreshed = await ensureFreshAccessToken(true);
      if (refreshed) {
        return execute(false);
      }
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw createApiError(res.status, text);
    }

    if (res.status === 204) {
      return null as T;
    }

    const text = await res.text();
    if (!text) {
      return null as T;
    }
    return JSON.parse(text) as T;
  };

  return execute(true);
}

function encodeInList(ids: string[]): string {
  return `in.(${ids.map((id) => `"${String(id).replace(/"/g, '\\"')}"`).join(',')})`;
}

// --- Battery-Friendly Smart Subscription Helper (Focus + Online + Pub/Sub + Gentle Visible Poll) ---
interface SmartSubscriptionConfig<T> {
  topic: SyncTopic;
  intervalMs: number;
  fetcher: () => Promise<T | null>;
  onData: (data: T) => void;
  onError?: (err: Error) => void;
  skipInitialFetch?: boolean;
  shouldSkipEmission?: () => boolean;
}

function createSmartSubscription<T>(cfg: SmartSubscriptionConfig<T>): Unsubscribe {
  if (!isSupabaseConfigured) {
    return () => {};
  }

  let disposed = false;
  let inFlight = false;
  let lastDigest: string | null = null;

  const runFetch = async (forceEmit = false) => {
    if (disposed || inFlight) return;
    if (cfg.shouldSkipEmission?.()) return;
    inFlight = true;
    try {
      const result = await cfg.fetcher();
      if (disposed || result === null || result === undefined) return;
      if (cfg.shouldSkipEmission?.()) return;
      const digest = JSON.stringify(result);
      if (!forceEmit && digest === lastDigest) return;
      lastDigest = digest;
      cfg.onData(result);
    } catch (err) {
      if (!disposed && cfg.onError) {
        cfg.onError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      inFlight = false;
    }
  };

  if (!cfg.skipInitialFetch) {
    void runFetch(true);
  }

  const unsubTopic = subscribeTopic(cfg.topic, () => {
    void runFetch(false);
  });

  const handleVisibilityOrOnline = () => {
    if (disposed) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    void runFetch(false);
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityOrOnline);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleVisibilityOrOnline);
    window.addEventListener('focus', handleVisibilityOrOnline);
  }

  const timer = setInterval(() => {
    if (disposed) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    void runFetch(false);
  }, cfg.intervalMs);

  return () => {
    disposed = true;
    unsubTopic();
    clearInterval(timer);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleVisibilityOrOnline);
      window.removeEventListener('focus', handleVisibilityOrOnline);
    }
  };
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

// --- Authentication API ---
export function subscribeAuthState(callback: (user: AppAuthUser | null) => void): Unsubscribe {
  if (!isSupabaseConfigured) {
    currentAuthUser = null;
    queueMicrotask(() => callback(null));
    return () => {};
  }

  let disposed = false;
  let initialized = false;
  let lastKey: string | null = null;

  const emit = (nextUser: AppAuthUser | null) => {
    if (disposed) return;
    const nextKey = nextUser ? `${nextUser.uid}|${nextUser.emailVerified}` : 'SIGNED_OUT';
    if (initialized && nextKey === lastKey) return;
    initialized = true;
    lastKey = nextKey;
    callback(nextUser);
  };

  authListeners.add(emit);

  void initAuthOnce()
    .then((user) => emit(user))
    .catch(() => emit(null));

  return () => {
    disposed = true;
    authListeners.delete(emit);
  };
}

export async function signInWithGoogle(): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  if (typeof window === 'undefined') return;

  const verifier = generatePkceVerifier();
  const { challenge, method } = await computePkceChallenge(verifier);
  try {
    localStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  } catch {
    // Ignore storage error
  }

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: redirectTo,
    code_challenge: challenge,
    code_challenge_method: method,
    prompt: 'select_account',
  });

  window.location.assign(`${SUPABASE_URL}/auth/v1/authorize?${params.toString()}`);
}

export async function signOutPlayer(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const token = currentSession?.access_token;
  applySession(null, true);
  if (token) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // Ignore network logout error once local session is cleared
    }
  }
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
  if (!isSupabaseConfigured || !isUuid(uid)) return null;
  const path = `players/${uid}`;
  try {
    const rows = await postgrestRequest<PlayerRow[]>(
      `players?select=*&uid=eq.${encodeURIComponent(uid)}&limit=1`
    );
    return Array.isArray(rows) && rows[0] ? mapPlayerRow(rows[0]) : null;
  } catch (error) {
    handleSupabaseError(error, OperationType.GET, path);
  }
}

export async function claimLegacyFirebaseAccount(): Promise<PlayerProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const data = await postgrestRequest<PlayerRow | PlayerRow[] | null>(
      'rpc/claim_legacy_firebase_account',
      { method: 'POST', body: {} }
    );
    if (!data) return null;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || !row.uid) return null;
    emitTopic('scores');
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
  const nickname = sanitizeNickname(rawNickname) || 'BlockPlayer';
  const avatarColor = sanitizeHexColor(rawAvatarColor);
  const isDev = isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid;
  const safeBest = isDev ? 0 : clampInt(initialStats.bestScore, 0, 100000000);
  const safeMerit = isDev ? 0 : clampInt(initialStats.totalMerit, 0, 100000000);
  const safeCrowns = isDev ? 300 : clampInt(initialStats.totalCrowns, 0, 450);

  try {
    const data = await postgrestRequest<PlayerRow | PlayerRow[] | null>(
      'rpc/create_player_profile',
      {
        method: 'POST',
        body: {
          p_nickname: nickname,
          p_avatar_color: avatarColor,
          p_best_score: safeBest,
          p_total_merit: safeMerit,
          p_total_crowns: safeCrowns,
        },
      }
    );
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || !row.uid) {
      throw new Error('Empty RPC response');
    }
    return mapPlayerRow(row);
  } catch (error) {
    handleSupabaseError(error, OperationType.CREATE, `players/${uid}`);
  }
}

export async function purgeDeveloperScores(uid: string): Promise<number> {
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser) || currentAuthUser?.uid !== uid) {
    return 0;
  }
  try {
    const rows = await postgrestRequest<{ id: string }[]>(
      `scores?uid=eq.${encodeURIComponent(uid)}&select=id`,
      { method: 'DELETE', prefer: 'return=representation' }
    );
    if (Array.isArray(rows) && rows.length > 0) emitTopic('scores');
    return Array.isArray(rows) ? rows.length : 0;
  } catch {
    return 0;
  }
}

export async function migrateDeveloperAccountToZero(uid: string): Promise<PlayerProfile | null> {
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser) || currentAuthUser?.uid !== uid) {
    return null;
  }
  try {
    const data = await postgrestRequest<PlayerRow | PlayerRow[] | null>(
      'rpc/ensure_developer_zero_account',
      { method: 'POST', body: {} }
    );
    const row = Array.isArray(data) ? data[0] : data;
    return row && row.uid ? mapPlayerRow(row) : null;
  } catch (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${uid}`);
  }
}

export async function updatePlayerDisplay(
  uid: string,
  rawNickname: string,
  rawAvatarColor: string
): Promise<{ nickname: string; avatarColor: string }> {
  const nickname = sanitizeNickname(rawNickname);
  if (!nickname) throw new Error('Nickname cannot be empty');
  const avatarColor = sanitizeHexColor(rawAvatarColor);

  try {
    await postgrestRequest<null>(`players?uid=eq.${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        nickname,
        avatar_color: avatarColor,
        updated_at: new Date().toISOString(),
      },
    });
    return { nickname, avatarColor };
  } catch (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${uid}`);
  }
}

export async function syncPlayerStats(
  profile: PlayerProfile,
  nextStats: { bestScore: number; totalMerit: number; totalCrowns: number }
): Promise<PlayerProfile> {
  if (!isSupabaseConfigured || isDeveloperProfileOrUser(profile)) {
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

  try {
    await postgrestRequest<null>(`players?uid=eq.${encodeURIComponent(profile.uid)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        best_score: bestScore,
        total_merit: totalMerit,
        total_crowns: totalCrowns,
        updated_at: new Date().toISOString(),
      },
    });
    return { ...profile, bestScore, totalMerit, totalCrowns };
  } catch (error) {
    handleSupabaseError(error, OperationType.UPDATE, `players/${profile.uid}`);
  }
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

async function fetchUnclaimedLegacyScores(): Promise<GlobalScoreEntry[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const data = await postgrestRequest<ScoreRow[] | null>('rpc/get_unclaimed_legacy_scores', {
      method: 'POST',
      body: {},
    });
    if (!Array.isArray(data)) return [];
    return data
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

export async function submitGlobalScore(
  profile: PlayerProfile,
  score: number,
  mode: 'infinite' | 'level',
  telemetry: number | RunTelemetry
): Promise<GlobalScoreEntry | null> {
  if (!isSupabaseConfigured || isDeveloperProfileOrUser(profile)) {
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
    const rows = await postgrestRequest<ScoreRow[]>(
      `scores?select=*&uid=eq.${encodeURIComponent(profile.uid)}&mode=eq.${encodeURIComponent(mode)}&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&order=score.desc&limit=50`
    );
    if (Array.isArray(rows)) {
      existingPostReset = rows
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
      await postgrestRequest<null>(`scores?id=${encodeInList(redundantIds)}`, {
        method: 'DELETE',
        prefer: 'return=minimal',
      }).catch(() => {});
    }
    return existingBest;
  }

  const timestampMs = Date.now();
  const scoreId = `${profile.uid.slice(0, 12)}_${timestampMs}_${Math.random().toString(36).slice(2, 6)}`;
  const nickname = sanitizeNickname(profile.nickname) || 'BlockPlayer';
  const avatarColor = sanitizeHexColor(profile.avatarColor);

  try {
    await postgrestRequest<null>('scores', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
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
      },
    });
  } catch (error) {
    handleSupabaseError(error, OperationType.CREATE, `scores/${scoreId}`);
  }

  if (existingPostReset.length > 0) {
    const oldIds = existingPostReset.map((d) => d.id);
    await postgrestRequest<null>(`scores?id=${encodeInList(oldIds)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    }).catch(() => {});
  }

  emitTopic('scores');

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

export function subscribeGlobalTopScores(
  onData: (entries: GlobalScoreEntry[]) => void,
  onError?: (err: Error) => void,
  maxCount = 50
): Unsubscribe {
  if (!isSupabaseConfigured) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  const fetchLimit = Math.max(maxCount * 4, 300);

  return createSmartSubscription<GlobalScoreEntry[]>({
    topic: 'scores',
    intervalMs: 30_000,
    fetcher: async () => {
      const [rows, legacyEntries] = await Promise.all([
        postgrestRequest<ScoreRow[]>(
          `scores?select=*&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&player_code=neq.${encodeURIComponent(DEVELOPER_PLAYER_CODE)}&order=score.desc&limit=${fetchLimit}`
        ),
        fetchUnclaimedLegacyScores(),
      ]);
      const entries = [...(Array.isArray(rows) ? rows.map(mapScoreRow) : []), ...legacyEntries];
      return deduplicateBestScoresByUid(entries, 'score').slice(0, maxCount);
    },
    onData,
    onError,
  });
}

export async function fetchRecentGlobalScores(maxCount = 50): Promise<GlobalScoreEntry[]> {
  if (!isSupabaseConfigured) return [];
  const fetchLimit = Math.max(maxCount * 3, 150);
  try {
    const [rows, legacyEntries] = await Promise.all([
      postgrestRequest<ScoreRow[]>(
        `scores?select=*&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&player_code=neq.${encodeURIComponent(DEVELOPER_PLAYER_CODE)}&order=timestamp_ms.desc&limit=${fetchLimit}`
      ),
      fetchUnclaimedLegacyScores(),
    ]);
    const entries = [...(Array.isArray(rows) ? rows.map(mapScoreRow) : []), ...legacyEntries];
    return deduplicateBestScoresByUid(entries, 'score')
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, maxCount);
  } catch (error) {
    handleSupabaseError(error, OperationType.LIST, 'scores');
  }
}

export async function fetchMyCloudScores(uid: string): Promise<GlobalScoreEntry[]> {
  if (!isSupabaseConfigured || !isUuid(uid) || (isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid)) {
    return [];
  }
  try {
    const rows = await postgrestRequest<ScoreRow[]>(
      `scores?select=*&uid=eq.${encodeURIComponent(uid)}&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&player_code=neq.${encodeURIComponent(DEVELOPER_PLAYER_CODE)}&order=score.desc&limit=100`
    );
    return deduplicateBestScoresByUid(Array.isArray(rows) ? rows.map(mapScoreRow) : [], 'score');
  } catch (error) {
    handleSupabaseError(error, OperationType.LIST, 'scores');
  }
}

export async function deleteMyCloudScore(scoreId: string): Promise<void> {
  try {
    await postgrestRequest<null>(`scores?id=eq.${encodeURIComponent(scoreId)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    emitTopic('scores');
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, `scores/${scoreId}`);
  }
}

export async function purgePreResetScores(): Promise<number> {
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser)) {
    return 0;
  }
  try {
    const rows = await postgrestRequest<{ id: string }[]>(
      `scores?timestamp_ms=lt.${LEADERBOARD_RESET_MS}&select=id`,
      { method: 'DELETE', prefer: 'return=representation' }
    );
    if (Array.isArray(rows) && rows.length > 0) emitTopic('scores');
    return Array.isArray(rows) ? rows.length : 0;
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, 'scores');
  }
}

export async function deduplicateGlobalScoresAdmin(): Promise<number> {
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser)) {
    return 0;
  }
  try {
    const rows = await postgrestRequest<ScoreRow[]>(
      `scores?select=*&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&order=timestamp_ms.desc&limit=400`
    );
    const byPlayerMode = new Map<string, GlobalScoreEntry[]>();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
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
    await postgrestRequest<null>(`scores?id=${encodeInList(toDelete)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    emitTopic('scores');
    return toDelete.length;
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, 'scores');
  }
}

export async function fetchPostResetBestScoresMap(maxDocs = 300): Promise<Map<string, number>> {
  const bestByUid = new Map<string, number>();
  if (!isSupabaseConfigured) return bestByUid;
  try {
    const [rows, legacyEntries] = await Promise.all([
      postgrestRequest<{ uid?: string; player_code?: string; score?: number }[]>(
        `scores?select=uid,player_code,score&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&player_code=neq.${encodeURIComponent(DEVELOPER_PLAYER_CODE)}&order=score.desc&limit=${maxDocs}`
      ),
      fetchUnclaimedLegacyScores(),
    ]);

    if (Array.isArray(rows)) {
      rows.forEach((s) => {
        if (!s.uid || s.player_code === DEVELOPER_PLAYER_CODE) return;
        const val = clampInt(s.score ?? 0, 0, 100000000);
        const prev = bestByUid.get(s.uid) ?? 0;
        if (val > prev) bestByUid.set(s.uid, val);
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
  if (!isSupabaseConfigured) return null;
  const code = rawCode.trim().toUpperCase();
  if (!isValidPlayerCodeFormat(code)) return null;

  try {
    const players = await postgrestRequest<PlayerRow[]>(
      `players?select=*&player_code=eq.${encodeURIComponent(code)}&limit=1`
    );
    if (!Array.isArray(players) || !players[0]) return null;

    const profile = mapPlayerRow(players[0]);
    if (profile.playerCode === DEVELOPER_PLAYER_CODE) {
      return { profile: { ...profile, bestScore: 0 }, scores: [] };
    }

    const scoreRows = await postgrestRequest<ScoreRow[]>(
      `scores?select=*&uid=eq.${encodeURIComponent(profile.uid)}&timestamp_ms=gte.${LEADERBOARD_RESET_MS}&player_code=neq.${encodeURIComponent(DEVELOPER_PLAYER_CODE)}&order=score.desc&limit=50`
    ).catch(() => [] as ScoreRow[]);

    const scores = Array.isArray(scoreRows) ? scoreRows.map(mapScoreRow) : [];
    const postResetBest = scores.reduce((m, s) => Math.max(m, s.score), 0);
    return { profile: { ...profile, bestScore: postResetBest }, scores };
  } catch (error) {
    handleSupabaseError(error, OperationType.GET, `players?player_code=${code}`);
  }
}

// --- Private Owner-Only Cloud Save ---
export async function loadUserCloudSave(uid: string): Promise<CloudSavePayload | null> {
  if (!isSupabaseConfigured || !isUuid(uid)) return null;
  try {
    const rows = await postgrestRequest<UserSaveRow[]>(
      `user_saves?select=*&uid=eq.${encodeURIComponent(uid)}&limit=1`
    );
    return Array.isArray(rows) && rows[0] ? mapUserSaveRow(rows[0]) : null;
  } catch (error) {
    handleSupabaseError(error, OperationType.GET, `user_saves/${uid}`);
  }
}

export async function saveUserCloudSave(
  uid: string,
  data: Omit<CloudSavePayload, 'uid'>
): Promise<void> {
  if (!isSupabaseConfigured || (isDeveloperUser(currentAuthUser) && currentAuthUser?.uid === uid)) {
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

  try {
    await postgrestRequest<null>('user_saves?on_conflict=uid', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: payload,
    });
  } catch (error) {
    handleSupabaseError(error, OperationType.WRITE, `user_saves/${uid}`);
  }
}

export function subscribeUserCloudSave(
  uid: string,
  onData: (save: CloudSavePayload) => void
): Unsubscribe {
  if (!isSupabaseConfigured || !isUuid(uid)) return () => {};

  return createSmartSubscription<CloudSavePayload>({
    topic: 'user_saves',
    intervalMs: 25_000,
    skipInitialFetch: true,
    shouldSkipEmission: () => Date.now() - lastLocalCloudSaveAtMs < 1500,
    fetcher: async () => {
      const rows = await postgrestRequest<UserSaveRow[]>(
        `user_saves?select=*&uid=eq.${encodeURIComponent(uid)}&limit=1`
      );
      return Array.isArray(rows) && rows[0] ? mapUserSaveRow(rows[0]) : null;
    },
    onData,
  });
}

// --- Private Owner-Only Cross-Device Sync (Cosmetics, Titles, Gacha, Daily, Active Match) ---
export async function loadUserCrossDeviceSync(
  uid: string
): Promise<{ data: UserCrossDeviceSyncPayload | null; permissionPending?: boolean }> {
  if (!isSupabaseConfigured || !isUuid(uid)) return { data: null };
  try {
    const rows = await postgrestRequest<UserSyncRow[]>(
      `user_sync?select=*&uid=eq.${encodeURIComponent(uid)}&limit=1`
    );
    return { data: Array.isArray(rows) && rows[0] ? mapUserSyncRow(rows[0]) : null };
  } catch (error) {
    return { data: null, permissionPending: isSchemaOrPermissionError(error) };
  }
}

export async function saveUserCrossDeviceSync(
  uid: string,
  data: Omit<UserCrossDeviceSyncPayload, 'uid'>
): Promise<{ ok: boolean; permissionPending?: boolean }> {
  if (!isSupabaseConfigured || !isUuid(uid)) return { ok: false };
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

  try {
    await postgrestRequest<null>('user_sync?on_conflict=uid', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: payload,
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, permissionPending: isSchemaOrPermissionError(error) };
  }
}

export function subscribeUserCrossDeviceSync(
  uid: string,
  onData: (payload: UserCrossDeviceSyncPayload) => void,
  onPermissionPending?: () => void
): Unsubscribe {
  if (!isSupabaseConfigured || !isUuid(uid)) return () => {};

  return createSmartSubscription<UserCrossDeviceSyncPayload>({
    topic: 'user_sync',
    intervalMs: 25_000,
    skipInitialFetch: true,
    fetcher: async () => {
      const rows = await postgrestRequest<UserSyncRow[]>(
        `user_sync?select=*&uid=eq.${encodeURIComponent(uid)}&limit=1`
      );
      return Array.isArray(rows) && rows[0] ? mapUserSyncRow(rows[0]) : null;
    },
    onData,
    onError: (err) => {
      if (isSchemaOrPermissionError(err)) {
        onPermissionPending?.();
      }
    },
  });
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
  if (!uid || !isSupabaseConfigured || !isUuid(uid)) return null;
  if (!forceRefresh && avatarCache.has(uid)) {
    return getCachedPlayerAvatar(uid) ?? null;
  }
  const existingPromise = inflightAvatarFetches.get(uid);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    const path = `player_avatars/${uid}`;
    try {
      const rows = await postgrestRequest<{ avatar_data_url?: string }[]>(
        `player_avatars?select=avatar_data_url&uid=eq.${encodeURIComponent(uid)}&limit=1`
      );
      const dataUrl =
        Array.isArray(rows) && rows[0] && typeof rows[0].avatar_data_url === 'string'
          ? rows[0].avatar_data_url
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
  try {
    await postgrestRequest<null>('player_avatars?on_conflict=uid', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        uid,
        avatar_data_url: avatarDataUrl,
        updated_at: new Date().toISOString(),
      },
    });
    setCachedAvatar(uid, avatarDataUrl);
    notifyAvatarListeners(uid, avatarDataUrl);
    return avatarDataUrl;
  } catch (error) {
    handleSupabaseError(error, OperationType.WRITE, `player_avatars/${uid}`);
  }
}

export async function deletePlayerAvatar(uid: string): Promise<void> {
  try {
    await postgrestRequest<null>(`player_avatars?uid=eq.${encodeURIComponent(uid)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    setCachedAvatar(uid, null);
    notifyAvatarListeners(uid, null);
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, `player_avatars/${uid}`);
  }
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

  const friendshipId = buildFriendshipId(myProfile.uid, targetProfile.uid);
  const outgoingId = buildFriendRequestId(myProfile.uid, targetProfile.uid);
  const incomingId = buildFriendRequestId(targetProfile.uid, myProfile.uid);

  const [existingFriendRows, existingOutgoingRows, existingIncomingRows] = await Promise.all([
    postgrestRequest<{ id: string }[]>(
      `friendships?select=id&id=eq.${encodeURIComponent(friendshipId)}&limit=1`
    ),
    postgrestRequest<{ id: string }[]>(
      `friend_requests?select=id&id=eq.${encodeURIComponent(outgoingId)}&limit=1`
    ),
    postgrestRequest<FriendRequestRow[]>(
      `friend_requests?select=*&id=eq.${encodeURIComponent(incomingId)}&limit=1`
    ),
  ]);

  if (Array.isArray(existingFriendRows) && existingFriendRows.length > 0) {
    return 'already_friends';
  }
  if (Array.isArray(existingOutgoingRows) && existingOutgoingRows.length > 0) {
    return 'already_sent';
  }

  if (Array.isArray(existingIncomingRows) && existingIncomingRows[0]) {
    await acceptFriendRequest(mapFriendRequestRow(existingIncomingRows[0]));
    return 'accepted';
  }

  try {
    await postgrestRequest<null>('friend_requests', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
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
      },
    });
    emitTopic('friend_requests');
    return 'sent';
  } catch (error) {
    handleSupabaseError(error, OperationType.CREATE, `friend_requests/${outgoingId}`);
  }
}

export async function acceptFriendRequest(request: FriendRequest): Promise<void> {
  const incomingReqId = request.id || buildFriendRequestId(request.fromUid, request.toUid);
  try {
    await postgrestRequest<boolean>('rpc/accept_friend_request', {
      method: 'POST',
      body: { p_request_id: incomingReqId },
    });
    emitTopic('friend_requests');
    emitTopic('friendships');
  } catch (error) {
    handleSupabaseError(error, OperationType.WRITE, `accept_friend_request(${incomingReqId})`);
  }
}

export async function declineOrCancelFriendRequest(requestId: string): Promise<void> {
  try {
    await postgrestRequest<null>(`friend_requests?id=eq.${encodeURIComponent(requestId)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    emitTopic('friend_requests');
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, `friend_requests/${requestId}`);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const friendshipId = buildFriendshipId(myUid, friendUid);
  try {
    await postgrestRequest<null>(`friendships?id=eq.${encodeURIComponent(friendshipId)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
    emitTopic('friendships');
  } catch (error) {
    handleSupabaseError(error, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}

export function subscribeIncomingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isSupabaseConfigured || !isUuid(myUid)) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  return createSmartSubscription<FriendRequest[]>({
    topic: 'friend_requests',
    intervalMs: 25_000,
    fetcher: async () => {
      const rows = await postgrestRequest<FriendRequestRow[]>(
        `friend_requests?select=*&to_uid=eq.${encodeURIComponent(myUid)}&order=created_at.desc&limit=50`
      );
      return Array.isArray(rows) ? rows.map(mapFriendRequestRow) : [];
    },
    onData,
    onError,
  });
}

export function subscribeOutgoingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isSupabaseConfigured || !isUuid(myUid)) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  return createSmartSubscription<FriendRequest[]>({
    topic: 'friend_requests',
    intervalMs: 25_000,
    fetcher: async () => {
      const rows = await postgrestRequest<FriendRequestRow[]>(
        `friend_requests?select=*&from_uid=eq.${encodeURIComponent(myUid)}&order=created_at.desc&limit=50`
      );
      return Array.isArray(rows) ? rows.map(mapFriendRequestRow) : [];
    },
    onData,
    onError,
  });
}

export function subscribeFriendships(
  myUid: string,
  onData: (friendships: Friendship[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isSupabaseConfigured || !isUuid(myUid)) {
    queueMicrotask(() => onData([]));
    return () => {};
  }

  return createSmartSubscription<Friendship[]>({
    topic: 'friendships',
    intervalMs: 25_000,
    fetcher: async () => {
      const rows = await postgrestRequest<FriendshipRow[]>(
        `friendships?select=*&members=cs.${encodeURIComponent(`{${myUid}}`)}&limit=100`
      );
      return Array.isArray(rows) ? rows.map(mapFriendshipRow) : [];
    },
    onData,
    onError,
  });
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

  if (!isSupabaseConfigured) {
    const localEntry: BugReportEntry = { ...entry, localOnly: true };
    saveLocalBugReports([localEntry, ...loadLocalBugReports()]);
    return { entry: localEntry, syncedToCloud: false, permissionPending: true };
  }

  try {
    await postgrestRequest<null>('bug_reports', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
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
      },
    });
    return { entry, syncedToCloud: true };
  } catch (error) {
    const localEntry: BugReportEntry = { ...entry, localOnly: true };
    saveLocalBugReports([localEntry, ...loadLocalBugReports()]);
    return {
      entry: localEntry,
      syncedToCloud: false,
      permissionPending: isSchemaOrPermissionError(error),
    };
  }
}

export async function fetchBugReportsAdmin(maxCount = 120): Promise<{
  entries: BugReportEntry[];
  cloudError?: string;
  permissionPending?: boolean;
}> {
  const localItems = loadLocalBugReports();
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser)) {
    return { entries: [], cloudError: 'Developer authentication required' };
  }

  try {
    const rows = await postgrestRequest<BugReportRow[]>(
      `bug_reports?select=*&order=created_at_ms.desc&limit=${maxCount}`
    );
    const cloudEntries = (Array.isArray(rows) ? rows : []).map(mapBugReportRow);
    const seen = new Set(cloudEntries.map((e) => e.id));
    const merged = [
      ...cloudEntries,
      ...localItems.filter((item) => !seen.has(item.id)),
    ].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return { entries: merged };
  } catch (error) {
    const { message } = getErrorCodeAndMessage(error);
    return {
      entries: localItems.sort((a, b) => b.createdAtMs - a.createdAtMs),
      cloudError: message,
      permissionPending: isSchemaOrPermissionError(error),
    };
  }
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
  try {
    await postgrestRequest<null>(`bug_reports?id=eq.${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        status: patch.status,
        dev_note: cleanNote,
        updated_at_ms: updatedAtMs,
      },
    });
  } catch (error) {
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
  try {
    await postgrestRequest<null>(`bug_reports?id=eq.${encodeURIComponent(reportId)}`, {
      method: 'DELETE',
      prefer: 'return=minimal',
    });
  } catch (error) {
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
  if (!isSupabaseConfigured || !user || !isUuid(user.uid) || !user.emailVerified) return;
  try {
    const existingRows = await postgrestRequest<
      { created_at_ms?: number; login_count?: number }[]
    >(
      `account_registry?select=created_at_ms,login_count&uid=eq.${encodeURIComponent(user.uid)}&limit=1`
    ).catch(() => []);

    const existing = Array.isArray(existingRows) ? existingRows[0] : undefined;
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

    await postgrestRequest<null>('account_registry?on_conflict=uid', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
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
    });
  } catch {
    // Gracefully skip if schema is not initialized yet
  }
}

export async function fetchAllAccountsAdmin(maxCount = 200): Promise<{
  accounts: AdminAccountRecord[];
  registryPermissionPending?: boolean;
  cloudError?: string;
}> {
  if (!isSupabaseConfigured || !isDeveloperUser(currentAuthUser)) {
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

  try {
    const playersData = await postgrestRequest<PlayerRow[]>(`players?select=*&limit=${maxCount}`);
    if (Array.isArray(playersData)) {
      playersData.forEach((p) => {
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
  } catch (err) {
    cloudError = getErrorCodeAndMessage(err).message;
  }

  try {
    const regData = await postgrestRequest<AccountRegistryRow[]>(
      `account_registry?select=*&order=last_login_at_ms.desc&limit=${maxCount}`
    );
    if (Array.isArray(regData)) {
      regData.forEach((r) => {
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
  } catch (err) {
    if (isSchemaOrPermissionError(err)) {
      registryPermissionPending = true;
    } else if (!cloudError) {
      cloudError = getErrorCodeAndMessage(err).message;
    }
  }

  const accounts = Array.from(byUid.values()).sort(
    (a, b) => (b.lastLoginAtMs || 0) - (a.lastLoginAtMs || 0)
  );
  return { accounts, registryPermissionPending, cloudError };
}
