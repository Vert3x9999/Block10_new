import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Crown,
  Search,
  Trash2,
  UserPlus,
  RefreshCw,
  History,
  Check,
  Clock,
  Flame,
  Zap,
  Layers,
  Footprints,
  Box,
  Timer,
  ChevronDown,
  ChevronUp,
  Trophy,
  Sparkles,
  Palette,
} from 'lucide-react';
import {
  GlobalScoreEntry,
  LocalScoreRecord,
  PlayerProfile,
  FriendRequest,
  Friendship,
  StyleThemeId,
} from '../types';
import {
  subscribeGlobalTopScores,
  fetchRecentGlobalScores,
  fetchMyCloudScores,
  lookupPlayerByCode,
  isValidPlayerCodeFormat,
  sendFriendRequest,
  acceptFriendRequest,
  purgeLegacySeasonScores,
  LeaderboardSeasonScope,
  DEVELOPER_PLAYER_CODE,
} from '../utils/firebase';
import { LEADERBOARD_SEASON_NAME } from '../constants';
import { t } from '../utils/translations';
import PlayerAvatar from './PlayerAvatar';

interface LeaderboardViewProps {
  lang: 'zh' | 'en';
  profile: PlayerProfile | null;
  isDeveloper?: boolean;
  localScores: LocalScoreRecord[];
  friendships: Friendship[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
  onBack: () => void;
  onOpenAccount: () => void;
  onClearLocalScores: () => void;
}

type LeaderboardTab = 'top' | 'recent' | 'mine';
type TopSortKey = 'score' | 'maxCombo' | 'linesCleared';

const formatDuration = (sec?: number): string => {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return '--:--';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

const getThemeDisplayLabel = (themeId: StyleThemeId | undefined, lang: 'zh' | 'en'): string => {
  if (!themeId) return '--';
  const key = `theme_${themeId}_name`;
  const label = t(key, lang);
  return label === key ? '--' : label;
};

const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  lang,
  profile,
  isDeveloper = false,
  localScores,
  friendships,
  incomingRequests,
  outgoingRequests,
  onBack,
  onOpenAccount,
  onClearLocalScores,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>('top');
  const [seasonScope, setSeasonScope] = useState<LeaderboardSeasonScope>('current');
  const [topSort, setTopSort] = useState<TopSortKey>('score');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [topScores, setTopScores] = useState<GlobalScoreEntry[]>([]);
  const [recentScores, setRecentScores] = useState<GlobalScoreEntry[]>([]);
  const [myCloudScores, setMyCloudScores] = useState<GlobalScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [purgingLegacy, setPurgingLegacy] = useState(false);
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [exactMatch, setExactMatch] = useState<{
    profile: PlayerProfile;
    scores: GlobalScoreEntry[];
  } | null>(null);
  const [searchingExact, setSearchingExact] = useState(false);
  const [addingUid, setAddingUid] = useState<string | null>(null);

  const friendUidSet = useMemo(() => {
    if (!profile) return new Set<string>();
    const set = new Set<string>();
    friendships.forEach((f) => {
      set.add(f.uidA === profile.uid ? f.uidB : f.uidA);
    });
    return set;
  }, [friendships, profile]);

  const outgoingUidSet = useMemo(() => {
    return new Set(outgoingRequests.map((r) => r.toUid));
  }, [outgoingRequests]);

  const incomingByUid = useMemo(() => {
    const map = new Map<string, FriendRequest>();
    incomingRequests.forEach((r) => map.set(r.fromUid, r));
    return map;
  }, [incomingRequests]);

  // Live subscription to Global Top 100 scores for selected season scope
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeGlobalTopScores(
      (entries) => {
        setTopScores(entries);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
      100,
      seasonScope
    );
    return () => unsubscribe();
  }, [seasonScope]);

  // Load Recent Global or My Cloud Scores when tab or season changes
  const refreshTabData = async (
    activeTab: LeaderboardTab,
    activeScope: LeaderboardSeasonScope = seasonScope
  ) => {
    try {
      if (activeTab === 'recent') {
        const list = await fetchRecentGlobalScores(50, activeScope);
        setRecentScores(list);
      } else if (activeTab === 'mine' && profile?.uid) {
        if (isDeveloper || profile.playerCode === DEVELOPER_PLAYER_CODE) {
          setMyCloudScores([]);
          return;
        }
        const list = await fetchMyCloudScores(profile.uid, activeScope);
        setMyCloudScores(list);
      }
    } catch {
      // Handled by firebase helper logging
    }
  };

  useEffect(() => {
    if (tab === 'recent' || tab === 'mine') {
      refreshTabData(tab, seasonScope);
    }
  }, [tab, profile?.uid, isDeveloper, seasonScope]);

  // Also hydrate player's own scores for the active season so summary strip best score stays accurate
  useEffect(() => {
    if (!profile?.uid || isDeveloper || profile.playerCode === DEVELOPER_PLAYER_CODE) {
      setMyCloudScores([]);
      return;
    }
    fetchMyCloudScores(profile.uid, seasonScope)
      .then((list) => setMyCloudScores(list))
      .catch(() => {});
  }, [profile?.uid, isDeveloper, profile?.playerCode, seasonScope]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setExactMatch(null);
      return;
    }
    if (isValidPlayerCodeFormat(trimmed)) {
      if (trimmed.toUpperCase() === DEVELOPER_PLAYER_CODE) {
        setExactMatch(null);
        return;
      }
      setSearchingExact(true);
      try {
        const found = await lookupPlayerByCode(trimmed);
        setExactMatch(
          found && found.profile.playerCode !== DEVELOPER_PLAYER_CODE ? found : null
        );
      } catch {
        setExactMatch(null);
      } finally {
        setSearchingExact(false);
      }
    } else {
      setExactMatch(null);
    }
  };

  const handleQuickAddFriend = async (target: {
    uid: string;
    playerCode: string;
    nickname: string;
    avatarColor: string;
  }) => {
    if (!profile || target.uid === profile.uid) return;
    setAddingUid(target.uid);
    try {
      const incoming = incomingByUid.get(target.uid);
      if (incoming) {
        await acceptFriendRequest(incoming);
      } else {
        await sendFriendRequest(profile, {
          uid: target.uid,
          playerCode: target.playerCode,
          nickname: target.nickname,
          avatarColor: target.avatarColor,
          bestScore: 0,
          totalMerit: 0,
          totalCrowns: 0,
        });
      }
    } catch {
      // Logged in firebase helper
    } finally {
      setAddingUid(null);
    }
  };

  const renderFriendStatusButton = (
    target: {
      uid: string;
      playerCode: string;
      nickname: string;
      avatarColor: string;
    },
    compact = false
  ) => {
    if (!profile || target.uid === profile.uid) return null;

    if (friendUidSet.has(target.uid)) {
      return (
        <span
          className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
          title={t('friendAlreadyFriends', lang)}
        >
          <Check size={12} />
          {!compact && t('friendAlreadyFriends', lang)}
        </span>
      );
    }

    if (incomingByUid.has(target.uid)) {
      return (
        <button
          type="button"
          disabled={addingUid === target.uid}
          onClick={(e) => {
            e.stopPropagation();
            handleQuickAddFriend(target);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Check size={12} />
          {t('acceptRequest', lang)}
        </button>
      );
    }

    if (outgoingUidSet.has(target.uid)) {
      return (
        <span
          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
          title={t('friendPendingBadge', lang)}
        >
          <Clock size={12} />
          {!compact && t('friendPendingBadge', lang)}
        </span>
      );
    }

    return (
      <button
        type="button"
        disabled={addingUid === target.uid}
        onClick={(e) => {
          e.stopPropagation();
          handleQuickAddFriend(target);
        }}
        className={`${
          compact ? 'w-8 h-8 justify-center' : 'px-3 py-1.5 gap-1.5'
        } rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-300 hover:text-white text-xs font-semibold flex items-center transition-colors disabled:opacity-50 whitespace-nowrap shrink-0`}
        title={t('addFriendBtn', lang)}
        aria-label={t('addFriendBtn', lang)}
      >
        <UserPlus size={14} />
        {!compact && <span>{t('addFriendBtn', lang)}</span>}
      </button>
    );
  };

  const isDevAccount = isDeveloper || profile?.playerCode === DEVELOPER_PLAYER_CODE;
  const visibleLocalScores = isDevAccount ? [] : localScores;

  // Server Hall of Fame summary stats across Global Top 100
  const serverHallOfFame = useMemo(() => {
    if (topScores.length === 0) return null;
    let bestScoreEntry = topScores[0];
    let bestComboEntry: GlobalScoreEntry | null = null;
    let bestMultiEntry: GlobalScoreEntry | null = null;
    let bestLinesEntry = topScores[0];

    for (const s of topScores) {
      if (s.score > bestScoreEntry.score) bestScoreEntry = s;
      if (s.linesCleared > bestLinesEntry.linesCleared) bestLinesEntry = s;
      if ((s.maxCombo || 0) > (bestComboEntry?.maxCombo || 0)) bestComboEntry = s;
      if ((s.maxSingleClear || 0) > (bestMultiEntry?.maxSingleClear || 0)) bestMultiEntry = s;
    }

    return { bestScoreEntry, bestComboEntry, bestMultiEntry, bestLinesEntry };
  }, [topScores]);

  const sortedTopScores = useMemo(() => {
    const copy = [...topScores];
    if (topSort === 'maxCombo') {
      copy.sort((a, b) => (b.maxCombo || 0) - (a.maxCombo || 0) || b.score - a.score);
    } else if (topSort === 'linesCleared') {
      copy.sort((a, b) => b.linesCleared - a.linesCleared || b.score - a.score);
    }
    return copy;
  }, [topScores, topSort]);

  const myBestRankIdx =
    profile && !isDevAccount ? sortedTopScores.findIndex((s) => s.uid === profile.uid) : -1;

  const seasonBestScore = useMemo(() => {
    if (!profile || isDevAccount) return 0;
    const fromCloud = myCloudScores.reduce((acc, s) => Math.max(acc, s.score), 0);
    const fromTop = topScores
      .filter((s) => s.uid === profile.uid)
      .reduce((acc, s) => Math.max(acc, s.score), 0);
    const fromLocal =
      seasonScope === 'current' && visibleLocalScores.length > 0 ? visibleLocalScores[0].score : 0;
    return Math.max(fromCloud, fromTop, fromLocal);
  }, [profile, isDevAccount, myCloudScores, topScores, seasonScope, visibleLocalScores]);

  const handlePurgeLegacy = async () => {
    if (!isDevAccount || purgingLegacy) return;
    setPurgingLegacy(true);
    setPurgeNotice(null);
    try {
      const deleted = await purgeLegacySeasonScores();
      setPurgeNotice(
        lang === 'zh'
          ? `已永久清除 ${deleted} 筆 S1 舊版雲端紀錄。`
          : `Deleted ${deleted} legacy S1 score record(s).`
      );
      await refreshTabData(tab, seasonScope);
    } catch {
      setPurgeNotice(
        lang === 'zh'
          ? '清除失敗，請先確認 Firebase Console 的 firestore.rules 已更新發布。'
          : 'Purge failed. Please publish updated firestore.rules in Firebase Console first.'
      );
    } finally {
      setPurgingLegacy(false);
    }
  };

  const queryLower = searchInput.trim().toLowerCase();

  const activeCloudList =
    tab === 'top'
      ? sortedTopScores
      : tab === 'recent'
      ? recentScores
      : isDevAccount
      ? []
      : myCloudScores;

  const filteredList = queryLower
    ? activeCloudList.filter(
        (item) =>
          item.nickname.toLowerCase().includes(queryLower) ||
          item.playerCode.toLowerCase().includes(queryLower)
      )
    : activeCloudList;

  const formatTime = (ms: number) => {
    const d = new Date(ms);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(
      d.getDate()
    ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  };

  const renderExpandedTelemetry = (stats: {
    score: number;
    linesCleared?: number;
    maxCombo?: number;
    maxSingleClear?: number;
    movesPlayed?: number;
    blocksPlaced?: number;
    durationSec?: number;
    styleTheme?: StyleThemeId;
  }) => {
    const avgPerMove =
      stats.movesPlayed && stats.movesPlayed > 0
        ? Math.round(stats.score / stats.movesPlayed)
        : null;

    return (
      <div className="px-4 pb-3.5 pt-1 bg-slate-50/90 dark:bg-white/[0.025] border-t border-slate-100 dark:border-white/5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Flame size={15} className="text-amber-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('statMaxCombo', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                {stats.maxCombo && stats.maxCombo > 0 ? `×${stats.maxCombo}` : '--'}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Zap size={15} className="text-sky-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('statMaxSingleClear', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                {stats.maxSingleClear && stats.maxSingleClear > 0
                  ? `${stats.maxSingleClear} ${t('linesShort', lang)}`
                  : '--'}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Layers size={15} className="text-emerald-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('linesCleared', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                {typeof stats.linesCleared === 'number'
                  ? `${stats.linesCleared} ${t('linesShort', lang)}`
                  : '--'}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Footprints size={15} className="text-indigo-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('statMovesPlayed', lang)} / {t('statAvgPerMove', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white truncate">
                {stats.movesPlayed && stats.movesPlayed > 0
                  ? `${stats.movesPlayed} · ${avgPerMove?.toLocaleString()}`
                  : '--'}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Box size={15} className="text-violet-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('statBlocksPlaced', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                {stats.blocksPlaced && stats.blocksPlaced > 0
                  ? stats.blocksPlaced.toLocaleString()
                  : '--'}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 flex items-center gap-2">
            <Timer size={15} className="text-rose-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                {t('statDuration', lang)}
              </div>
              <div className="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white">
                {formatDuration(stats.durationSec)}
              </div>
            </div>
          </div>
        </div>

        {stats.styleTheme && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#131722] border border-slate-200/70 dark:border-white/10 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <Palette size={12} className="text-sky-500" />
            <span>
              {t('statThemeUsed', lang)}: {getThemeDisplayLabel(stats.styleTheme, lang)}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen w-full max-w-3xl mx-auto px-4 py-5 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <button
          onClick={onBack}
          className="w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
          aria-label={t('backToMenu', lang)}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">
            {t('records', lang)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {profile
              ? `${profile.nickname} · ${profile.playerCode}`
              : t('guestPlayer', lang)}
          </p>
        </div>
        <button
          onClick={onOpenAccount}
          className="h-11 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <UserPlus size={15} />
          {profile ? t('account', lang) : t('signIn', lang)}
        </button>
      </div>

      {/* Season 2 Refresh Banner & Archive Toggle */}
      <div className="mb-3.5 p-3.5 rounded-2xl bg-gradient-to-r from-indigo-500/12 via-sky-500/10 to-emerald-500/12 border border-indigo-400/35 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300">
            <Sparkles size={14} className="text-amber-500 shrink-0" />
            <span>
              {seasonScope === 'current'
                ? LEADERBOARD_SEASON_NAME[lang]
                : lang === 'zh'
                ? 'S1 經典版歷史封存（改版前）'
                : 'Season 1 Legacy Archive'}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
            {seasonScope === 'current'
              ? lang === 'zh'
                ? '新版無限模式加入 6 階主線元素演進，排行榜全面公平刷新！'
                : 'Fresh Season 2 standings calibrated for 6-Tier Infinite Mode escalation!'
              : lang === 'zh'
              ? '僅供回顧改版前舊紀錄，S2 新戰績不會混入此處。'
              : 'Read-only archive from before the Infinite escalation overhaul.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/75 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSeasonScope('current');
              setExpandedRowId(null);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all ${
              seasonScope === 'current'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            {lang === 'zh' ? 'S2 現季榜單' : 'Season 2 Live'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSeasonScope('legacy');
              setExpandedRowId(null);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all ${
              seasonScope === 'legacy'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            {lang === 'zh' ? 'S1 封存' : 'S1 Archive'}
          </button>
        </div>
      </div>

      {/* Developer-only Legacy S1 Cleanup Strip */}
      {isDevAccount && seasonScope === 'legacy' && (
        <div className="mb-3.5 p-3 rounded-2xl bg-rose-500/10 border border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-rose-700 dark:text-rose-200">
            {purgeNotice ||
              (lang === 'zh'
                ? '開發者權限：可從資料庫實體清除 S1 舊分數文件。'
                : 'Dev Tool: Permanently delete S1 legacy score documents from Firestore.')}
          </span>
          <button
            type="button"
            disabled={purgingLegacy}
            onClick={handlePurgeLegacy}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs inline-flex items-center gap-1 disabled:opacity-50"
          >
            <Trash2 size={12} />
            <span>
              {purgingLegacy
                ? '...'
                : lang === 'zh'
                ? '清除 S1 舊資料庫分數'
                : 'Purge S1 DB Scores'}
            </span>
          </button>
        </div>
      )}

      {/* Player Rank Summary Strip */}
      <div className="mb-4 p-4 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
        {profile ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <PlayerAvatar
                uid={profile.uid}
                nickname={profile.nickname}
                avatarColor={profile.avatarColor}
                sizeClass="w-11 h-11"
                textClass="text-base"
              />
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                  <span className="truncate">{profile.nickname}</span>
                  {isDevAccount && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-amber-950 text-[10px] font-black shrink-0">
                      DEV
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {isDevAccount
                    ? `${profile.playerCode} · ${t('devExcludedRank', lang)}`
                    : `${profile.playerCode} · ${
                        seasonScope === 'current'
                          ? lang === 'zh'
                            ? 'S2 最佳'
                            : 'S2 Best'
                          : lang === 'zh'
                          ? 'S1 最佳'
                          : 'S1 Best'
                      } ${seasonBestScore.toLocaleString()}`}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('yourRank', lang)}
              </div>
              <div className="text-base sm:text-lg font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {isDevAccount
                  ? t('devExcludedRank', lang)
                  : myBestRankIdx >= 0
                  ? `#${myBestRankIdx + 1}`
                  : t('notRankedYet', lang)}
              </div>
            </div>
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {t('guestHint', lang)}
            </p>
            <button
              onClick={onOpenAccount}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              {t('signIn', lang)}
            </button>
          </div>
        )}
      </div>

      {/* Server Hall of Fame Highlights (Global Top Tab) */}
      {tab === 'top' && serverHallOfFame && (
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-white dark:bg-[#131722] border border-amber-400/35 flex flex-col gap-1">
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <Trophy size={13} /> {t('best', lang)}
            </span>
            <span className="text-sm sm:text-base font-mono font-black tabular-nums text-slate-900 dark:text-white truncate">
              {serverHallOfFame.bestScoreEntry.score.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {serverHallOfFame.bestScoreEntry.nickname}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#131722] border border-orange-400/35 flex flex-col gap-1">
            <span className="text-[11px] font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1">
              <Flame size={13} /> {t('statMaxCombo', lang)}
            </span>
            <span className="text-sm sm:text-base font-mono font-black tabular-nums text-slate-900 dark:text-white truncate">
              {serverHallOfFame.bestComboEntry && (serverHallOfFame.bestComboEntry.maxCombo || 0) > 0
                ? `×${serverHallOfFame.bestComboEntry.maxCombo}`
                : '--'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {serverHallOfFame.bestComboEntry && (serverHallOfFame.bestComboEntry.maxCombo || 0) > 0
                ? serverHallOfFame.bestComboEntry.nickname
                : t('notRankedYet', lang)}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#131722] border border-sky-400/35 flex flex-col gap-1">
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
              <Sparkles size={13} /> {t('linesCleared', lang)}
            </span>
            <span className="text-sm sm:text-base font-mono font-black tabular-nums text-slate-900 dark:text-white truncate">
              {serverHallOfFame.bestLinesEntry.linesCleared} {t('linesShort', lang)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {serverHallOfFame.bestLinesEntry.nickname}
            </span>
          </div>
        </div>
      )}

      {/* Segmented Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl">
          {(
            [
              { id: 'top', label: t('globalTop', lang) },
              { id: 'recent', label: t('globalRecent', lang) },
              { id: 'mine', label: t('myRecords', lang) },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setExpandedRowId(null);
              }}
              className={`flex-1 sm:flex-none px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-[#1E2433] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value.trim()) setExactMatch(null);
              }}
              placeholder={t('searchPlaceholder', lang)}
              className="w-full h-11 pl-10 pr-3 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={searchingExact}
            className="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            {searchingExact ? '...' : t('searchBtn', lang)}
          </button>
        </form>
      </div>

      {/* Quick Sort Pills on Global Top */}
      {tab === 'top' && (
        <div className="flex items-center gap-2 mb-3.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'score', label: t('sortScore', lang), icon: Trophy },
              { id: 'maxCombo', label: t('sortCombo', lang), icon: Flame },
              { id: 'linesCleared', label: t('sortLines', lang), icon: Layers },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = topSort === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTopSort(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all border ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white dark:bg-[#131722] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-indigo-400/50'
                }`}
              >
                <Icon size={13} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Exact Player ID Lookup Card */}
      {exactMatch && (
        <div className="mb-4 p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar
              uid={exactMatch.profile.uid}
              nickname={exactMatch.profile.nickname}
              avatarColor={exactMatch.profile.avatarColor}
              sizeClass="w-11 h-11"
              textClass="text-sm"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {exactMatch.profile.nickname}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums truncate">
                {exactMatch.profile.playerCode} · {t('best', lang)}{' '}
                {exactMatch.profile.bestScore.toLocaleString()} · {t('crowns', lang)}{' '}
                {exactMatch.profile.totalCrowns} · {t('merit', lang)}{' '}
                {exactMatch.profile.totalMerit.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {renderFriendStatusButton(exactMatch.profile)}
            <button
              onClick={() => {
                setSearchInput('');
                setExactMatch(null);
              }}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap px-2 py-1"
            >
              {t('clearSearch', lang)}
            </button>
          </div>
        </div>
      )}

      {/* Records List */}
      <div className="flex-1 bg-white dark:bg-[#131722] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {tab === 'top'
                ? t('globalTop', lang)
                : tab === 'recent'
                ? t('globalRecent', lang)
                : t('myRecords', lang)}
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
              · {t('tapForDetails', lang)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {tab !== 'top' && (
              <button
                onClick={() => refreshTabData(tab, seasonScope)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
              >
                <RefreshCw size={12} />
              </button>
            )}
            {tab === 'mine' && !profile && visibleLocalScores.length > 0 && (
              <button
                onClick={onClearLocalScores}
                className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1 whitespace-nowrap"
              >
                <Trash2 size={12} /> {t('clear', lang)}
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/5 overflow-y-auto max-h-[58vh] visible-scrollbar">
          {tab === 'mine' && isDevAccount ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 text-sm gap-2">
              <History size={36} className="opacity-35 text-amber-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t('devExcludedRank', lang)}
              </span>
              <p className="text-xs max-w-xs leading-relaxed">
                {t('devExcludedBanner', lang)}
              </p>
            </div>
          ) : tab === 'mine' && !profile ? (
            visibleLocalScores.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 text-sm">
                <History size={36} className="mb-2 opacity-30" />
                {t('noGamesYet', lang)}
              </div>
            ) : (
              visibleLocalScores.map((rec, idx) => {
                const rowId = `local-${rec.timestamp}-${idx}`;
                const isExpanded = expandedRowId === rowId;
                return (
                  <div key={rowId}>
                    <div
                      onClick={() => setExpandedRowId(isExpanded ? null : rowId)}
                      className="flex items-center justify-between px-4 py-3.5 gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 text-center font-mono text-xs font-bold text-slate-400 tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-base tabular-nums text-slate-900 dark:text-white flex items-center gap-2">
                            <span>{rec.score.toLocaleString()}</span>
                            {idx === 0 && <Crown size={15} className="text-amber-500 fill-amber-500" />}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {typeof rec.linesCleared === 'number' && (
                              <span>
                                {rec.linesCleared} {t('linesShort', lang)}
                              </span>
                            )}
                            {rec.maxCombo && rec.maxCombo > 0 ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                                <Flame size={10} /> ×{rec.maxCombo}
                              </span>
                            ) : null}
                            {rec.maxSingleClear && rec.maxSingleClear >= 2 ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">
                                <Zap size={10} /> {rec.maxSingleClear}{t('linesShort', lang)}
                              </span>
                            ) : null}
                            <span>{formatTime(rec.timestamp)}</span>
                          </div>
                        </div>
                      </div>
                      <span className="text-slate-400 shrink-0">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </span>
                    </div>
                    {isExpanded && renderExpandedTelemetry(rec)}
                  </div>
                );
              })
            )
          ) : loading && tab === 'top' ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('loadingRecords', lang)}
            </div>
          ) : filteredList.length === 0 ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 text-sm">
              <History size={36} className="mb-2 opacity-30" />
              {queryLower ? (
                <span>{t('noSearchMatches', lang)}</span>
              ) : seasonScope === 'current' ? (
                <div className="space-y-1 max-w-xs">
                  <div className="font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'zh'
                      ? 'S2 星界演進季榜單全新開放！'
                      : 'Season 2 Leaderboard Freshly Reset!'}
                  </div>
                  <div className="text-xs opacity-80">
                    {lang === 'zh'
                      ? '立即前往挑戰「6 階元素演進」新版無盡模式，搶下全服第一名寶座！'
                      : 'Challenge the new 6-Tier Infinite Mode to claim the very first #1 spot!'}
                  </div>
                </div>
              ) : (
                <span>{t('noGamesYet', lang)}</span>
              )}
            </div>
          ) : (
            filteredList.map((entry, idx) => {
              const isMe = profile?.uid === entry.uid;
              const isExpanded = expandedRowId === entry.id;
              return (
                <div key={entry.id}>
                  <div
                    onClick={() => setExpandedRowId(isExpanded ? null : entry.id)}
                    className={`flex items-center justify-between px-4 py-3.5 gap-2.5 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                      isMe ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`w-7 text-center font-mono text-xs font-bold tabular-nums shrink-0 ${
                          tab === 'top' && idx === 0
                            ? 'text-amber-500'
                            : tab === 'top' && idx === 1
                            ? 'text-slate-400'
                            : tab === 'top' && idx === 2
                            ? 'text-orange-500'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <PlayerAvatar
                        uid={entry.uid}
                        nickname={entry.nickname}
                        avatarColor={entry.avatarColor}
                        sizeClass="w-9 h-9"
                        textClass="text-xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {entry.nickname}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>{entry.playerCode}</span>
                          <span>· {entry.linesCleared}{t('linesShort', lang)}</span>
                          {entry.maxCombo && entry.maxCombo > 0 ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                              <Flame size={10} /> ×{entry.maxCombo}
                            </span>
                          ) : null}
                          {entry.maxSingleClear && entry.maxSingleClear >= 2 ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold">
                              <Zap size={10} /> {entry.maxSingleClear}{t('linesShort', lang)}
                            </span>
                          ) : null}
                          {entry.durationSec && entry.durationSec > 0 ? (
                            <span className="hidden sm:inline">· {formatDuration(entry.durationSec)}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-extrabold text-base tabular-nums text-slate-900 dark:text-white">
                        {entry.score.toLocaleString()}
                      </span>
                      {tab === 'top' && idx === 0 && (
                        <Crown size={15} className="text-amber-500 fill-amber-500" />
                      )}
                      {tab !== 'mine' && renderFriendStatusButton(entry, true)}
                      <span className="text-slate-400">
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </span>
                    </div>
                  </div>
                  {isExpanded && renderExpandedTelemetry(entry)}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaderboardView;
