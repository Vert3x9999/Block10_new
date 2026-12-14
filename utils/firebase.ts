import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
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
} from '../types';
import { LEADERBOARD_RESET_MS } from '../constants';
import { isValidAvatarDataUrl } from './avatarUtils';
import { isValidStyleTheme } from './themes';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Developer Identity (Strictly Scoped to Verified Developer Email) ---
export const DEVELOPER_EMAIL = 'henry80717630@gmail.com';
export const DEVELOPER_PLAYER_CODE = 'B10-000000';

export function isDeveloperUser(user: User | null | undefined): boolean {
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === DEVELOPER_EMAIL
  );
}

export function isDeveloperProfileOrUser(
  profile?: Pick<PlayerProfile, 'playerCode' | 'uid'> | null,
  user: User | null | undefined = auth.currentUser
): boolean {
  if (profile?.playerCode === DEVELOPER_PLAYER_CODE) return true;
  if (isDeveloperUser(user) && (!profile || profile.uid === user?.uid)) return true;
  return false;
}

export async function purgeDeveloperScores(uid: string): Promise<number> {
  if (!isDeveloperUser(auth.currentUser) || auth.currentUser?.uid !== uid) {
    return 0;
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'scores'), where('uid', '==', uid), limit(100))
    );
    if (snap.empty) return 0;
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, 'scores', d.id))));
    return snap.docs.length;
  } catch {
    return 0;
  }
}

// --- Blueprint-Synchronized Sanitization Helpers ---
const NICKNAME_MAX = 20;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const PLAYER_CODE_REGEX = /^B10-[A-Z0-9]{6}$/;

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

// --- Authentication ---
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export function formatFirebaseAuthError(error: unknown, lang: 'zh' | 'en'): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message : String(error || '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }

  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    return lang === 'zh'
      ? `此網址（${host || '目前網域'}）尚未加入 Firebase 授權網域。請至 Firebase Console → Authentication → Settings → Authorized domains 新增此網域後再重新登入。`
      : `This domain (${host || 'current host'}) is not yet in Firebase Authorized Domains. Add it under Firebase Console → Authentication → Settings → Authorized domains, then sign in again.`;
  }

  if (code === 'auth/popup-blocked' || msg.includes('auth/popup-blocked')) {
    return lang === 'zh'
      ? '瀏覽器封鎖了 Google 登入彈出視窗，請允許此網站開啟彈出視窗後再試一次。'
      : 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }

  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return lang === 'zh'
      ? '目前瀏覽器環境不支援 Google 登入（例如內建瀏覽器或封鎖 Cookie），請改用 Chrome 或 Safari 開啟網址。'
      : 'Google sign-in is not supported in this browser environment. Please open the link in Chrome or Safari.';
  }

  if (code === 'auth/network-request-failed') {
    return lang === 'zh'
      ? '網路連線不穩，無法連線至 Google 登入服務，請確認網路狀態後再試。'
      : 'Network error while connecting to Google sign-in. Please check your connection and try again.';
  }

  if (code === 'auth/too-many-requests') {
    return lang === 'zh'
      ? '登入嘗試過於頻繁，請稍候一分鐘後再試。'
      : 'Too many sign-in attempts. Please wait a moment and try again.';
  }

  if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
    return lang === 'zh'
      ? '帳號權限驗證失敗，請重新登入後再試一次。'
      : 'Account permission check failed. Please sign in again and retry.';
  }

  return lang === 'zh'
    ? `登入失敗，請稍後再試${code ? `（${code}）` : ''}。`
    : `Sign-in failed. Please try again${code ? ` (${code})` : ''}.`;
}

// --- Player Profile & Unique Player ID ---
export async function fetchPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    return snap.data() as PlayerProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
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
  const isDev = isDeveloperUser(auth.currentUser) && auth.currentUser?.uid === uid;
  const safeBest = isDev ? 0 : clampInt(initialStats.bestScore, 0, 100000000);
  const safeMerit = isDev ? 0 : clampInt(initialStats.totalMerit, 0, 100000000);
  const safeCrowns = isDev ? 300 : clampInt(initialStats.totalCrowns, 0, 450);

  let assignedCode = '';

  try {
    assignedCode = await runTransaction(db, async (tx) => {
      const counterRef = doc(db, 'meta', 'playerCounter');
      const playerRef = doc(db, 'players', uid);

      const [counterSnap, existingPlayerSnap] = await Promise.all([
        tx.get(counterRef),
        tx.get(playerRef),
      ]);

      if (existingPlayerSnap.exists()) {
        const existingData = existingPlayerSnap.data() as PlayerProfile;
        return existingData.playerCode;
      }

      let playerCode: string;

      if (isDev) {
        playerCode = DEVELOPER_PLAYER_CODE;
        if (!counterSnap.exists()) {
          tx.set(counterRef, {
            nextNumber: 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          const curNext = clampInt(
            (counterSnap.data() as { nextNumber?: number }).nextNumber ?? 1,
            1,
            999999
          );
          if (curNext < 1) {
            tx.update(counterRef, {
              nextNumber: 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } else {
        const assignedNumber = counterSnap.exists()
          ? clampInt((counterSnap.data() as { nextNumber?: number }).nextNumber ?? 1, 1, 999998)
          : 1;
        const nextNumber = assignedNumber + 1;
        playerCode = formatSequentialPlayerCode(assignedNumber);

        if (counterSnap.exists()) {
          tx.update(counterRef, {
            nextNumber,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(counterRef, {
            nextNumber: 2,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const codeRef = doc(db, 'playerCodes', playerCode);

      tx.set(playerRef, {
        uid,
        playerCode,
        nickname,
        avatarColor,
        bestScore: safeBest,
        totalMerit: safeMerit,
        totalCrowns: safeCrowns,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(codeRef, {
        uid,
        playerCode,
        createdAt: serverTimestamp(),
      });

      return playerCode;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `players/${uid}`);
  }

  return {
    uid,
    playerCode: assignedCode,
    nickname,
    avatarColor,
    bestScore: safeBest,
    totalMerit: safeMerit,
    totalCrowns: safeCrowns,
  };
}

// Migrate the verified developer's existing first account cleanly to B10-000000 and 300 crowns
export async function migrateDeveloperAccountToZero(uid: string): Promise<PlayerProfile | null> {
  if (!isDeveloperUser(auth.currentUser) || auth.currentUser?.uid !== uid) {
    return null;
  }

  const path = `players/${uid}`;
  let updatedProfile: PlayerProfile | null = null;

  try {
    updatedProfile = await runTransaction(db, async (tx) => {
      const playerRef = doc(db, 'players', uid);
      const counterRef = doc(db, 'meta', 'playerCounter');
      const zeroCodeRef = doc(db, 'playerCodes', DEVELOPER_PLAYER_CODE);

      const [playerSnap, counterSnap, zeroCodeSnap] = await Promise.all([
        tx.get(playerRef),
        tx.get(counterRef),
        tx.get(zeroCodeRef),
      ]);

      if (!playerSnap.exists()) return null;

      const existingProfile = playerSnap.data() as PlayerProfile;
      const oldCode = existingProfile.playerCode;
      const needsCodeMigration = oldCode !== DEVELOPER_PLAYER_CODE;
      const needsCrownsSync = (existingProfile.totalCrowns || 0) < 300;
      const needsZeroIndex =
        !zeroCodeSnap.exists() || (zeroCodeSnap.data() as { uid?: string }).uid !== uid;

      // Read old code reservation BEFORE any writes inside the transaction
      const oldCodeRef =
        needsCodeMigration && oldCode ? doc(db, 'playerCodes', oldCode) : null;
      const oldCodeSnap = oldCodeRef ? await tx.get(oldCodeRef) : null;

      if (!counterSnap.exists()) {
        tx.set(counterRef, {
          nextNumber: 1,
          updatedAt: serverTimestamp(),
        });
      }

      if (needsZeroIndex) {
        tx.set(zeroCodeRef, {
          uid,
          playerCode: DEVELOPER_PLAYER_CODE,
          createdAt: serverTimestamp(),
        });
      }

      if (needsCodeMigration || needsCrownsSync) {
        tx.update(playerRef, {
          playerCode: DEVELOPER_PLAYER_CODE,
          totalCrowns: Math.max(existingProfile.totalCrowns || 0, 300),
          updatedAt: serverTimestamp(),
        });
      }

      if (
        oldCodeRef &&
        oldCodeSnap &&
        oldCodeSnap.exists() &&
        (oldCodeSnap.data() as { uid?: string }).uid === uid
      ) {
        tx.delete(oldCodeRef);
      }

      return {
        ...existingProfile,
        playerCode: DEVELOPER_PLAYER_CODE,
        totalCrowns: Math.max(existingProfile.totalCrowns || 0, 300),
      };
    });

    // Purge any historical score entries owned by the developer so dev plays never appear in records
    await purgeDeveloperScores(uid);

    return updatedProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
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

  const path = `players/${uid}`;
  try {
    await updateDoc(doc(db, 'players', uid), {
      nickname,
      avatarColor,
      updatedAt: serverTimestamp(),
    });
    return { nickname, avatarColor };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncPlayerStats(
  profile: PlayerProfile,
  nextStats: { bestScore: number; totalMerit: number; totalCrowns: number }
): Promise<PlayerProfile> {
  // Developer account gameplay is strictly excluded from all stats & leaderboard records
  if (isDeveloperProfileOrUser(profile)) {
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

  const path = `players/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'players', profile.uid), {
      bestScore,
      totalMerit,
      totalCrowns,
      updatedAt: serverTimestamp(),
    });
    return { ...profile, bestScore, totalMerit, totalCrowns };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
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

export async function submitGlobalScore(
  profile: PlayerProfile,
  score: number,
  mode: 'infinite' | 'level',
  telemetry: number | RunTelemetry
): Promise<GlobalScoreEntry | null> {
  // Developer account plays are never recorded to the global leaderboard
  if (isDeveloperProfileOrUser(profile)) {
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

  // Enforce 1 highest post-reset record per uid + mode: check existing docs before creating
  let existingPostReset: GlobalScoreEntry[] = [];
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'scores'), where('uid', '==', profile.uid), limit(50))
    );
    existingPostReset = existingSnap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GlobalScoreEntry, 'id'>),
      }))
      .filter(
        (entry) =>
          entry.mode === mode && (entry.timestampMs || 0) >= LEADERBOARD_RESET_MS
      )
      .sort((a, b) => compareLeaderboardEntries(a, b, 'score'));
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
    // Clean up any leftover redundant lower docs without creating a new duplicate
    if (existingPostReset.length > 1) {
      await Promise.allSettled(
        existingPostReset.slice(1).map((oldDoc) => deleteDoc(doc(db, 'scores', oldDoc.id)))
      );
    }
    return existingBest;
  }

  const timestampMs = Date.now();
  const scoreId = `${profile.uid.slice(0, 12)}_${timestampMs}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `scores/${scoreId}`;

  const basePayload = {
    uid: profile.uid,
    playerCode: profile.playerCode,
    nickname: sanitizeNickname(profile.nickname) || 'BlockPlayer',
    avatarColor: sanitizeHexColor(profile.avatarColor),
    score: safeScore,
    mode,
    linesCleared: safeLines,
    timestampMs,
    createdAt: serverTimestamp(),
  };

  const richPayload = {
    ...basePayload,
    maxCombo: safeMaxCombo,
    maxSingleClear: safeMaxSingle,
    movesPlayed: safeMoves,
    blocksPlaced: safeBlocks,
    durationSec: safeDuration,
    ...(safeTheme ? { styleTheme: safeTheme } : {}),
  };

  let createdEntry: GlobalScoreEntry | null = null;
  try {
    await setDoc(doc(db, 'scores', scoreId), richPayload);
    createdEntry = {
      id: scoreId,
      uid: basePayload.uid,
      playerCode: basePayload.playerCode,
      nickname: basePayload.nickname,
      avatarColor: basePayload.avatarColor,
      score: basePayload.score,
      mode: basePayload.mode,
      linesCleared: basePayload.linesCleared,
      maxCombo: safeMaxCombo,
      maxSingleClear: safeMaxSingle,
      movesPlayed: safeMoves,
      blocksPlaced: safeBlocks,
      durationSec: safeDuration,
      styleTheme: safeTheme,
      timestampMs: basePayload.timestampMs,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    // Graceful production fallback if live Firebase Console rules haven't been redeployed with the new optional fields yet
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      try {
        await setDoc(doc(db, 'scores', scoreId), basePayload);
        createdEntry = {
          id: scoreId,
          uid: basePayload.uid,
          playerCode: basePayload.playerCode,
          nickname: basePayload.nickname,
          avatarColor: basePayload.avatarColor,
          score: basePayload.score,
          mode: basePayload.mode,
          linesCleared: basePayload.linesCleared,
          timestampMs: basePayload.timestampMs,
        };
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.CREATE, path);
      }
    } else {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  // Delete all superseded lower scores for this uid + mode (permitted by existing().uid == request.auth.uid)
  if (createdEntry && existingPostReset.length > 0) {
    await Promise.allSettled(
      existingPostReset.map((oldDoc) => deleteDoc(doc(db, 'scores', oldDoc.id)))
    );
  }

  return createdEntry;
}

export function subscribeGlobalTopScores(
  onData: (entries: GlobalScoreEntry[]) => void,
  onError?: (err: Error) => void,
  maxCount = 50
): Unsubscribe {
  const path = 'scores';
  const fetchLimit = Math.max(maxCount * 4, 300);
  const q = query(
    collection(db, path),
    where('score', '>=', 0),
    orderBy('score', 'desc'),
    limit(fetchLimit)
  );
  return onSnapshot(
    q,
    (snap) => {
      const filtered: GlobalScoreEntry[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GlobalScoreEntry, 'id'>),
        }))
        .filter((entry) => {
          if (entry.playerCode === DEVELOPER_PLAYER_CODE) return false;
          return (entry.timestampMs || 0) >= LEADERBOARD_RESET_MS;
        });
      onData(deduplicateBestScoresByUid(filtered, 'score').slice(0, maxCount));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function fetchRecentGlobalScores(maxCount = 50): Promise<GlobalScoreEntry[]> {
  const path = 'scores';
  try {
    const fetchLimit = Math.max(maxCount * 3, 150);
    const q = query(
      collection(db, path),
      where('timestampMs', '>=', LEADERBOARD_RESET_MS),
      orderBy('timestampMs', 'desc'),
      limit(fetchLimit)
    );
    const snap = await getDocs(q);
    const filtered = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GlobalScoreEntry, 'id'>),
      }))
      .filter(
        (entry) =>
          entry.playerCode !== DEVELOPER_PLAYER_CODE &&
          (entry.timestampMs || 0) >= LEADERBOARD_RESET_MS
      );
    return deduplicateBestScoresByUid(filtered, 'score')
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, maxCount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyCloudScores(uid: string): Promise<GlobalScoreEntry[]> {
  if (isDeveloperUser(auth.currentUser) && auth.currentUser?.uid === uid) {
    return [];
  }
  const path = 'scores';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    const list: GlobalScoreEntry[] = snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GlobalScoreEntry, 'id'>),
      }))
      .filter(
        (entry) =>
          entry.playerCode !== DEVELOPER_PLAYER_CODE &&
          (entry.timestampMs || 0) >= LEADERBOARD_RESET_MS
      );
    return deduplicateBestScoresByUid(list, 'score');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteMyCloudScore(scoreId: string): Promise<void> {
  const path = `scores/${scoreId}`;
  try {
    await deleteDoc(doc(db, 'scores', scoreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function purgePreResetScores(): Promise<number> {
  if (!isDeveloperUser(auth.currentUser)) {
    return 0;
  }
  const path = 'scores';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('timestampMs', '>=', 0),
        orderBy('timestampMs', 'asc'),
        limit(200)
      )
    );
    const targets = snap.docs.filter((d) => {
      const ts = (d.data() as { timestampMs?: number }).timestampMs ?? 0;
      return ts < LEADERBOARD_RESET_MS;
    });
    if (targets.length === 0) return 0;
    await Promise.all(targets.map((d) => deleteDoc(doc(db, path, d.id))));
    return targets.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deduplicateGlobalScoresAdmin(): Promise<number> {
  if (!isDeveloperUser(auth.currentUser)) {
    return 0;
  }
  const path = 'scores';
  try {
    const snap = await getDocs(
      query(
        collection(db, path),
        where('timestampMs', '>=', LEADERBOARD_RESET_MS),
        orderBy('timestampMs', 'desc'),
        limit(400)
      )
    );
    const byPlayerMode = new Map<string, GlobalScoreEntry[]>();
    snap.docs.forEach((d) => {
      const data = d.data() as Omit<GlobalScoreEntry, 'id'>;
      const entry: GlobalScoreEntry = { id: d.id, ...data };
      const groupKey = `${entry.uid || entry.playerCode || d.id}::${entry.mode || 'infinite'}`;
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
    await Promise.all(toDelete.map((id) => deleteDoc(doc(db, path, id))));
    return toDelete.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPostResetBestScoresMap(maxDocs = 300): Promise<Map<string, number>> {
  const bestByUid = new Map<string, number>();
  try {
    const snap = await getDocs(
      query(
        collection(db, 'scores'),
        where('timestampMs', '>=', LEADERBOARD_RESET_MS),
        orderBy('timestampMs', 'desc'),
        limit(maxDocs)
      )
    );
    snap.docs.forEach((d) => {
      const s = d.data() as Omit<GlobalScoreEntry, 'id'>;
      if (!s.uid || s.playerCode === DEVELOPER_PLAYER_CODE) return;
      const val = clampInt(s.score ?? 0, 0, 100000000);
      const prev = bestByUid.get(s.uid) ?? 0;
      if (val > prev) {
        bestByUid.set(s.uid, val);
      }
    });
  } catch {
    // Non-fatal: gracefully return empty map if scores query fails
  }
  return bestByUid;
}

export async function lookupPlayerByCode(
  rawCode: string
): Promise<{ profile: PlayerProfile; scores: GlobalScoreEntry[] } | null> {
  const code = rawCode.trim().toUpperCase();
  if (!isValidPlayerCodeFormat(code)) return null;

  try {
    const codeSnap = await getDoc(doc(db, 'playerCodes', code));
    if (!codeSnap.exists()) return null;
    const { uid } = codeSnap.data() as { uid: string };
    const profileSnap = await getDoc(doc(db, 'players', uid));
    if (!profileSnap.exists()) return null;
    const profile = profileSnap.data() as PlayerProfile;

    if (profile.playerCode === DEVELOPER_PLAYER_CODE) {
      return { profile: { ...profile, bestScore: 0 }, scores: [] };
    }

    // Fetch top recent global scores since clean reset and filter for this player
    const topSnap = await getDocs(
      query(collection(db, 'scores'), where('score', '>=', 0), orderBy('score', 'desc'), limit(200))
    );
    const scores = topSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GlobalScoreEntry, 'id'>) }))
      .filter(
        (s) =>
          s.uid === uid &&
          s.playerCode !== DEVELOPER_PLAYER_CODE &&
          (s.timestampMs || 0) >= LEADERBOARD_RESET_MS
      );

    const postResetBest = scores.reduce((m, s) => Math.max(m, s.score), 0);
    return { profile: { ...profile, bestScore: postResetBest }, scores };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `playerCodes/${code}`);
  }
}

// --- Private Owner-Only Cloud Save ---
export async function loadUserCloudSave(uid: string): Promise<CloudSavePayload | null> {
  const path = `userSaves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'userSaves', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudSavePayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCloudSave(uid: string, data: Omit<CloudSavePayload, 'uid'>): Promise<void> {
  // Developer account plays are strictly excluded from all persisted records
  if (isDeveloperUser(auth.currentUser) && auth.currentUser?.uid === uid) {
    return;
  }
  const path = `userSaves/${uid}`;
  const cleanLevelProgress: Record<string, number> = {};
  const entries = Object.entries(data.levelProgress).slice(0, 150);
  for (const [k, v] of entries) {
    cleanLevelProgress[k.slice(0, 20)] = clampInt(v, 0, 3);
  }

  const payload = {
    uid,
    coins: clampInt(data.coins, 0, 100000000),
    hints: clampInt(data.hints, 0, 9999),
    undos: clampInt(data.undos, 0, 9999),
    refreshes: clampInt(data.refreshes, 0, 9999),
    rotators: clampInt(data.rotators, 0, 9999),
    revives: clampInt(data.revives, 0, 9999),
    onlineActiveSeconds: clampInt(data.onlineActiveSeconds, 0, 7200),
    onlineClaimedMilestones: (data.onlineClaimedMilestones || [])
      .slice(0, 10)
      .map((m) => clampInt(m, 0, 120)),
    onlineRewardDate: (data.onlineRewardDate || '').slice(0, 40),
    totalMerit: clampInt(data.totalMerit, 0, 100000000),
    levelProgress: cleanLevelProgress,
    unlockedSouvenirs: data.unlockedSouvenirs.slice(0, 20).map((s) => String(s).slice(0, 40)),
    claimedLevelRewards: data.claimedLevelRewards.slice(0, 150).map((s) => String(s).slice(0, 40)),
    checkInHistory: data.checkInHistory.slice(-60).map((s) => String(s).slice(0, 40)),
    lastCheckIn: (data.lastCheckIn || '').slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'userSaves', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserCloudSave(
  uid: string,
  onData: (save: CloudSavePayload) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'userSaves', uid),
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      onData(snap.data() as CloudSavePayload);
    },
    () => {
      // Ignore transient offline listener errors
    }
  );
}

// --- Private Owner-Only Cross-Device Sync (Cosmetics, Titles, Gacha, Daily, Active Match) ---
export async function loadUserCrossDeviceSync(
  uid: string
): Promise<{ data: UserCrossDeviceSyncPayload | null; permissionPending?: boolean }> {
  try {
    const snap = await getDoc(doc(db, 'userSync', uid));
    if (!snap.exists()) return { data: null };
    return { data: snap.data() as UserCrossDeviceSyncPayload };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    const permissionPending =
      msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED');
    return { data: null, permissionPending };
  }
}

export async function saveUserCrossDeviceSync(
  uid: string,
  data: Omit<UserCrossDeviceSyncPayload, 'uid'>
): Promise<{ ok: boolean; permissionPending?: boolean }> {
  const payload = {
    uid,
    deviceId: String(data.deviceId || 'web').slice(0, 64),
    updatedAtMs: clampInt(data.updatedAtMs || Date.now(), 0, 4102444800000),
    uiTheme: data.uiTheme === 'dark' ? 'dark' : 'light',
    equippedTitle: String(data.equippedTitle || '').slice(0, 40),
    cosmeticLoadoutJson: String(data.cosmeticLoadoutJson || '{}').slice(0, 500),
    unlockedCosmeticsJson: String(data.unlockedCosmeticsJson || '{}').slice(0, 2500),
    gachaStoreJson: String(data.gachaStoreJson || '{}').slice(0, 5000),
    dailyStoreJson: String(data.dailyStoreJson || '{}').slice(0, 16000),
    activeSessionJson:
      data.activeSessionJson && data.activeSessionJson.length <= 48000
        ? data.activeSessionJson
        : '',
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'userSync', uid), payload);
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    const permissionPending =
      msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED');
    return { ok: false, permissionPending };
  }
}

export function subscribeUserCrossDeviceSync(
  uid: string,
  onData: (payload: UserCrossDeviceSyncPayload) => void,
  onPermissionPending?: () => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'userSync', uid),
    (snap) => {
      if (!snap.exists() || snap.metadata.hasPendingWrites) return;
      onData(snap.data() as UserCrossDeviceSyncPayload);
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error || '');
      if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
        onPermissionPending?.();
      }
    }
  );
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
  // Refresh LRU recency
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
  if (!uid) return null;
  if (!forceRefresh && avatarCache.has(uid)) {
    return getCachedPlayerAvatar(uid) ?? null;
  }
  const existingPromise = inflightAvatarFetches.get(uid);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    const path = `playerAvatars/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'playerAvatars', uid));
      const dataUrl = snap.exists()
        ? (snap.data() as { avatarDataUrl?: string }).avatarDataUrl ?? null
        : null;
      const safeUrl = isValidAvatarDataUrl(dataUrl) ? dataUrl : null;
      setCachedAvatar(uid, safeUrl);
      notifyAvatarListeners(uid, safeUrl);
      return safeUrl;
    } catch (error) {
      // Treat missing/unreadable avatar gracefully without crashing UI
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
  const path = `playerAvatars/${uid}`;
  try {
    await setDoc(doc(db, 'playerAvatars', uid), {
      uid,
      avatarDataUrl,
      updatedAt: serverTimestamp(),
    });
    setCachedAvatar(uid, avatarDataUrl);
    notifyAvatarListeners(uid, avatarDataUrl);
    return avatarDataUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlayerAvatar(uid: string): Promise<void> {
  const path = `playerAvatars/${uid}`;
  try {
    await deleteDoc(doc(db, 'playerAvatars', uid));
    setCachedAvatar(uid, null);
    notifyAvatarListeners(uid, null);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Friend System (Deterministic IDs + Atomic Request Acceptance) ---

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

  const [existingFriendSnap, existingOutgoingSnap, existingIncomingSnap] = await Promise.all([
    getDoc(doc(db, 'friendships', friendshipId)),
    getDoc(doc(db, 'friendRequests', outgoingId)),
    getDoc(doc(db, 'friendRequests', incomingId)),
  ]);

  if (existingFriendSnap.exists()) {
    return 'already_friends';
  }
  if (existingOutgoingSnap.exists()) {
    return 'already_sent';
  }

  // If the other player already invited us, accept their request atomically!
  if (existingIncomingSnap.exists()) {
    const incomingData = existingIncomingSnap.data() as Omit<FriendRequest, 'id'>;
    await acceptFriendRequest({ id: incomingId, ...incomingData });
    return 'accepted';
  }

  const path = `friendRequests/${outgoingId}`;
  try {
    await setDoc(doc(db, 'friendRequests', outgoingId), {
      fromUid: myProfile.uid,
      toUid: targetProfile.uid,
      fromCode: myProfile.playerCode,
      toCode: targetProfile.playerCode,
      fromNickname: sanitizeNickname(myProfile.nickname) || 'BlockPlayer',
      fromAvatarColor: sanitizeHexColor(myProfile.avatarColor),
      toNickname: sanitizeNickname(targetProfile.nickname) || 'BlockPlayer',
      toAvatarColor: sanitizeHexColor(targetProfile.avatarColor),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(request: FriendRequest): Promise<void> {
  const [uidA, uidB] =
    request.fromUid < request.toUid
      ? [request.fromUid, request.toUid]
      : [request.toUid, request.fromUid];
  const friendshipId = `${uidA}_${uidB}`;
  const incomingReqId = buildFriendRequestId(request.fromUid, request.toUid);
  const reciprocalReqId = buildFriendRequestId(request.toUid, request.fromUid);
  const path = `friendships/${friendshipId}`;

  try {
    await runTransaction(db, async (tx) => {
      const incomingRef = doc(db, 'friendRequests', incomingReqId);
      const reciprocalRef = doc(db, 'friendRequests', reciprocalReqId);
      const friendshipRef = doc(db, 'friendships', friendshipId);

      const [incomingSnap, reciprocalSnap, friendshipSnap] = await Promise.all([
        tx.get(incomingRef),
        tx.get(reciprocalRef),
        tx.get(friendshipRef),
      ]);

      if (!incomingSnap.exists()) {
        return;
      }

      if (!friendshipSnap.exists()) {
        tx.set(friendshipRef, {
          uidA,
          uidB,
          members: [uidA, uidB],
          createdAt: serverTimestamp(),
        });
      }

      tx.delete(incomingRef);
      if (reciprocalSnap.exists()) {
        tx.delete(reciprocalRef);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function declineOrCancelFriendRequest(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const friendshipId = buildFriendshipId(myUid, friendUid);
  const path = `friendships/${friendshipId}`;
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeIncomingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'friendRequests';
  const q = query(collection(db, path), where('toUid', '==', myUid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: FriendRequest[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FriendRequest, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeOutgoingFriendRequests(
  myUid: string,
  onData: (requests: FriendRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'friendRequests';
  const q = query(collection(db, path), where('fromUid', '==', myUid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: FriendRequest[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FriendRequest, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export function subscribeFriendships(
  myUid: string,
  onData: (friendships: Friendship[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'friendships';
  const q = query(
    collection(db, path),
    where('members', 'array-contains', myUid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Friendship[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Friendship, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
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
    auth.currentUser?.uid && input.reporterUid === auth.currentUser.uid
      ? auth.currentUser.uid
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

  const payload: Record<string, unknown> = {
    category: input.category,
    title,
    description,
    status: 'open' as BugReportStatus,
    reporterUid,
    reporterCode,
    reporterNickname,
    diagnostics: cleanDiagnostics,
    createdAtMs,
    createdAt: serverTimestamp(),
  };
  if (contact) {
    payload.contact = contact;
  }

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

  try {
    await setDoc(doc(db, 'bug_reports', reportId), payload);
    return { entry, syncedToCloud: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    const permissionPending =
      msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED');
    const localEntry: BugReportEntry = { ...entry, localOnly: true };
    saveLocalBugReports([localEntry, ...loadLocalBugReports()]);
    return { entry: localEntry, syncedToCloud: false, permissionPending };
  }
}

export async function fetchBugReportsAdmin(maxCount = 120): Promise<{
  entries: BugReportEntry[];
  cloudError?: string;
  permissionPending?: boolean;
}> {
  const localItems = loadLocalBugReports();
  if (!isDeveloperUser(auth.currentUser)) {
    return { entries: [], cloudError: 'Developer authentication required' };
  }

  try {
    const q = query(
      collection(db, 'bug_reports'),
      orderBy('createdAtMs', 'desc'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const cloudEntries: BugReportEntry[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        category: (data.category as BugReportCategory) || 'visual_ui',
        title: String(data.title || ''),
        description: String(data.description || ''),
        status: (data.status as BugReportStatus) || 'open',
        reporterUid: String(data.reporterUid || 'guest'),
        reporterCode: String(data.reporterCode || 'GUEST'),
        reporterNickname: String(data.reporterNickname || 'Guest'),
        contact: typeof data.contact === 'string' ? data.contact : undefined,
        diagnostics: (data.diagnostics as BugReportDiagnostics) || {
          appVersion: 'unknown',
          view: 'unknown',
          styleSummary: 'unknown',
          viewport: 'unknown',
          userAgent: 'unknown',
          lang: 'zh',
        },
        devNote: typeof data.devNote === 'string' ? data.devNote : undefined,
        createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : 0,
        updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : undefined,
      };
    });
    const seen = new Set(cloudEntries.map((e) => e.id));
    const merged = [
      ...cloudEntries,
      ...localItems.filter((item) => !seen.has(item.id)),
    ].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return { entries: merged };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error || '');
    const permissionPending =
      msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED');
    return {
      entries: localItems.sort((a, b) => b.createdAtMs - a.createdAtMs),
      cloudError: msg,
      permissionPending,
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
  if (!isDeveloperUser(auth.currentUser)) {
    throw new Error('Developer authentication required');
  }
  await updateDoc(doc(db, 'bug_reports', reportId), {
    status: patch.status,
    devNote: cleanNote,
    updatedAtMs,
  });
}

export async function deleteBugReportAdmin(
  reportId: string,
  isLocalOnly = false
): Promise<void> {
  if (isLocalOnly) {
    deleteLocalBugReport(reportId);
    return;
  }
  if (!isDeveloperUser(auth.currentUser)) {
    throw new Error('Developer authentication required');
  }
  await deleteDoc(doc(db, 'bug_reports', reportId));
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
  user: User,
  profile: PlayerProfile | null,
  appVersion: string,
  incrementLoginCount = true
): Promise<void> {
  if (!user || !user.uid || !user.emailVerified) return;
  try {
    const ref = doc(db, 'accountRegistry', user.uid);
    const snap = await getDoc(ref);
    const existing = snap.exists()
      ? (snap.data() as { createdAtMs?: number; loginCount?: number })
      : null;
    const nowMs = Date.now();
    const authCreatedMs = user.metadata?.creationTime
      ? Date.parse(user.metadata.creationTime)
      : NaN;
    const createdAtMs =
      typeof existing?.createdAtMs === 'number' && existing.createdAtMs > 0
        ? existing.createdAtMs
        : Number.isFinite(authCreatedMs) && authCreatedMs > 0
        ? authCreatedMs
        : nowMs;
    const prevCount =
      typeof existing?.loginCount === 'number' && existing.loginCount > 0
        ? existing.loginCount
        : 0;
    const loginCount = clampInt(
      incrementLoginCount ? prevCount + 1 : Math.max(1, prevCount),
      1,
      1000000
    );

    const providerId = user.providerData?.[0]?.providerId || 'google.com';
    const rawEmail = (user.email || '').trim().slice(0, 160);
    const rawDisplay = (user.displayName || '').trim().slice(0, 80);
    const nickname = sanitizeNickname(profile?.nickname || rawDisplay || 'BlockPlayer') || 'BlockPlayer';
    const playerCode = (profile?.playerCode || 'ONBOARDING').slice(0, 16);
    const avatarColor = sanitizeHexColor(profile?.avatarColor || '#4f46e5');

    await setDoc(ref, {
      uid: user.uid,
      email: rawEmail,
      displayName: rawDisplay,
      nickname,
      playerCode,
      avatarColor,
      provider: String(providerId).slice(0, 40),
      platform: detectCompactPlatform().slice(0, 60),
      appVersion: String(appVersion || 'unknown').slice(0, 32),
      createdAtMs,
      lastLoginAtMs: nowMs,
      loginCount,
      lastLoginAt: serverTimestamp(),
    });
  } catch {
    // Gracefully skip if accountRegistry rules are not yet published
  }
}

export async function fetchAllAccountsAdmin(maxCount = 200): Promise<{
  accounts: AdminAccountRecord[];
  registryPermissionPending?: boolean;
  cloudError?: string;
}> {
  if (!isDeveloperUser(auth.currentUser)) {
    return { accounts: [], cloudError: 'Developer authentication required' };
  }

  const byUid = new Map<string, AdminAccountRecord>();
  let registryPermissionPending = false;
  let cloudError: string | undefined;

  const toMs = (ts: unknown): number => {
    if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
    if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
      return (ts as { toMillis: () => number }).toMillis();
    }
    return 0;
  };

  // 1. Load post-reset scores + ALL public player profiles (works immediately for legacy & new accounts!)
  const postResetBestMap = await fetchPostResetBestScoresMap(300);

  try {
    const pSnap = await getDocs(
      query(collection(db, 'players'), where('bestScore', '>=', 0), limit(maxCount))
    );
    pSnap.docs.forEach((d) => {
      const p = d.data() as PlayerProfile & { createdAt?: unknown; updatedAt?: unknown };
      const uid = p.uid || d.id;
      const pCode = p.playerCode || '-';
      const createdMs = toMs(p.createdAt);
      const updatedMs = toMs(p.updatedAt);
      const cleanBest =
        pCode === DEVELOPER_PLAYER_CODE ? 0 : (postResetBestMap.get(uid) ?? 0);
      byUid.set(uid, {
        uid,
        playerCode: pCode,
        nickname: p.nickname || 'Unknown',
        avatarColor: p.avatarColor || '#4f46e5',
        email: '',
        displayName: '',
        provider: 'google.com',
        createdAtMs: createdMs,
        lastLoginAtMs: updatedMs || createdMs,
        loginCount: 0,
        platform: '-',
        appVersion: '-',
        bestScore: cleanBest,
        totalCrowns: p.totalCrowns || 0,
        totalMerit: p.totalMerit || 0,
        hasRegistryRecord: false,
      });
    });
  } catch (err) {
    cloudError = err instanceof Error ? err.message : String(err || '');
  }

  // 2. Merge private Google login registry (Google Email, exact last login time, login count, platform)
  try {
    const rSnap = await getDocs(query(collection(db, 'accountRegistry'), limit(maxCount)));
    rSnap.docs.forEach((d) => {
      const r = d.data() as {
        uid?: string;
        email?: string;
        displayName?: string;
        nickname?: string;
        playerCode?: string;
        avatarColor?: string;
        provider?: string;
        platform?: string;
        appVersion?: string;
        createdAtMs?: number;
        lastLoginAtMs?: number;
        loginCount?: number;
        lastLoginAt?: unknown;
      };
      const uid = r.uid || d.id;
      const existing = byUid.get(uid);
      const lastLoginMs = r.lastLoginAtMs || toMs(r.lastLoginAt) || existing?.lastLoginAtMs || 0;
      const createdMs = r.createdAtMs || existing?.createdAtMs || lastLoginMs;
      const resolvedCode =
        existing?.playerCode && existing.playerCode !== '-'
          ? existing.playerCode
          : (r.playerCode || 'ONBOARDING');
      const cleanBest =
        resolvedCode === DEVELOPER_PLAYER_CODE ? 0 : (postResetBestMap.get(uid) ?? 0);
      byUid.set(uid, {
        uid,
        playerCode: resolvedCode,
        nickname: existing?.nickname || r.nickname || r.displayName || 'Unknown',
        avatarColor: existing?.avatarColor || r.avatarColor || '#4f46e5',
        email: r.email || '',
        displayName: r.displayName || '',
        provider: r.provider || 'google.com',
        createdAtMs: createdMs,
        lastLoginAtMs: lastLoginMs,
        loginCount: r.loginCount || 1,
        platform: r.platform || 'Web',
        appVersion: r.appVersion || '-',
        bestScore: cleanBest,
        totalCrowns: existing?.totalCrowns || 0,
        totalMerit: existing?.totalMerit || 0,
        hasRegistryRecord: true,
      });
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || '');
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      registryPermissionPending = true;
    } else if (!cloudError) {
      cloudError = msg;
    }
  }

  const accounts = Array.from(byUid.values()).sort(
    (a, b) => (b.lastLoginAtMs || 0) - (a.lastLoginAtMs || 0)
  );
  return { accounts, registryPermissionPending, cloudError };
}


