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
} from 'lucide-react';
import {
  GlobalScoreEntry,
  LocalScoreRecord,
  PlayerProfile,
  FriendRequest,
  Friendship,
} from '../types';
import {
  subscribeGlobalTopScores,
  fetchRecentGlobalScores,
  fetchMyCloudScores,
  lookupPlayerByCode,
  isValidPlayerCodeFormat,
  sendFriendRequest,
  acceptFriendRequest,
  DEVELOPER_PLAYER_CODE,
} from '../utils/firebase';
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
  const [topScores, setTopScores] = useState<GlobalScoreEntry[]>([]);
  const [recentScores, setRecentScores] = useState<GlobalScoreEntry[]>([]);
  const [myCloudScores, setMyCloudScores] = useState<GlobalScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Live subscription to Global Top 100 scores across all devices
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
      100
    );
    return () => unsubscribe();
  }, []);

  // Load Recent Global or My Cloud Scores when tab switches
  const refreshTabData = async (activeTab: LeaderboardTab) => {
    try {
      if (activeTab === 'recent') {
        const list = await fetchRecentGlobalScores(50);
        setRecentScores(list);
      } else if (activeTab === 'mine' && profile?.uid) {
        if (isDeveloper || profile.playerCode === DEVELOPER_PLAYER_CODE) {
          setMyCloudScores([]);
          return;
        }
        const list = await fetchMyCloudScores(profile.uid);
        setMyCloudScores(list);
      }
    } catch {
      // Handled by firebase helper logging
    }
  };

  useEffect(() => {
    if (tab === 'recent' || tab === 'mine') {
      refreshTabData(tab);
    }
  }, [tab, profile?.uid, isDeveloper]);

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
          onClick={() => handleQuickAddFriend(target)}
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
        onClick={() => handleQuickAddFriend(target)}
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

  const myBestRankIdx =
    profile && !isDevAccount ? topScores.findIndex((s) => s.uid === profile.uid) : -1;

  const queryLower = searchInput.trim().toLowerCase();

  const activeCloudList =
    tab === 'top'
      ? topScores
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

  return (
    <div className="flex flex-col min-h-screen w-full max-w-3xl mx-auto px-4 py-5 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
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

      {/* Player Rank Summary Strip */}
      <div className="mb-5 p-4 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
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
                    : `${profile.playerCode} · ${t('best', lang)} ${profile.bestScore.toLocaleString()}`}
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

      {/* Segmented Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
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
              onClick={() => setTab(item.id)}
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
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {tab === 'top'
              ? t('globalTop', lang)
              : tab === 'recent'
              ? t('globalRecent', lang)
              : t('myRecords', lang)}
          </span>
          <div className="flex items-center gap-3">
            {tab !== 'top' && (
              <button
                onClick={() => refreshTabData(tab)}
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
              visibleLocalScores.map((rec, idx) => (
                <div
                  key={`${rec.timestamp}-${idx}`}
                  className="flex items-center justify-between px-4 py-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 text-center font-mono text-xs font-bold text-slate-400 tabular-nums">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-mono font-bold text-base tabular-nums text-slate-900 dark:text-white">
                        {rec.score.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {formatTime(rec.timestamp)}
                      </div>
                    </div>
                  </div>
                  {idx === 0 && <Crown size={16} className="text-amber-500" />}
                </div>
              ))
            )
          ) : loading && tab === 'top' ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('loadingRecords', lang)}
            </div>
          ) : filteredList.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 text-sm">
              <History size={36} className="mb-2 opacity-30" />
              {queryLower ? t('noSearchMatches', lang) : t('noGamesYet', lang)}
            </div>
          ) : (
            filteredList.map((entry, idx) => {
              const isMe = profile?.uid === entry.uid;
              return (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between px-4 py-3.5 gap-3 transition-colors ${
                    isMe ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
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
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {entry.nickname}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                        {entry.playerCode} · {entry.linesCleared} {t('linesCleared', lang)} ·{' '}
                        {formatTime(entry.timestampMs)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono font-bold text-base tabular-nums text-slate-900 dark:text-white">
                      {entry.score.toLocaleString()}
                    </span>
                    {tab === 'top' && idx === 0 && (
                      <Crown size={15} className="text-amber-500 fill-amber-500" />
                    )}
                    {tab !== 'mine' && renderFriendStatusButton(entry, true)}
                  </div>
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
