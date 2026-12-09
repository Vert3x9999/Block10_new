import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Users,
  UserPlus,
  UserMinus,
  Search,
  Check,
  X,
  Copy,
  Crown,
  Clock,
  Inbox,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  PlayerProfile,
  FriendRequest,
  Friendship,
  FriendProfileEntry,
} from '../types';
import {
  lookupPlayerByCode,
  isValidPlayerCodeFormat,
  sendFriendRequest,
  acceptFriendRequest,
  declineOrCancelFriendRequest,
  removeFriend,
  fetchFriendProfiles,
} from '../utils/firebase';
import { t } from '../utils/translations';
import PlayerAvatar from './PlayerAvatar';

interface FriendsViewProps {
  lang: 'zh' | 'en';
  profile: PlayerProfile | null;
  friendships: Friendship[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
  onBack: () => void;
  onOpenAccount: () => void;
}

type FriendsTab = 'list' | 'requests';

const FriendsView: React.FC<FriendsViewProps> = ({
  lang,
  profile,
  friendships,
  incomingRequests,
  outgoingRequests,
  onBack,
  onOpenAccount,
}) => {
  const [tab, setTab] = useState<FriendsTab>(() =>
    incomingRequests.length > 0 ? 'requests' : 'list'
  );
  const [friendEntries, setFriendEntries] = useState<FriendProfileEntry[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  const [codeInput, setCodeInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundPlayer, setFoundPlayer] = useState<PlayerProfile | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const friendUidSet = useMemo(() => {
    if (!profile) return new Set<string>();
    const set = new Set<string>();
    friendships.forEach((f) => {
      set.add(f.uidA === profile.uid ? f.uidB : f.uidA);
    });
    return set;
  }, [friendships, profile]);

  const outgoingByUid = useMemo(() => {
    const map = new Map<string, FriendRequest>();
    outgoingRequests.forEach((r) => map.set(r.toUid, r));
    return map;
  }, [outgoingRequests]);

  const incomingByUid = useMemo(() => {
    const map = new Map<string, FriendRequest>();
    incomingRequests.forEach((r) => map.set(r.fromUid, r));
    return map;
  }, [incomingRequests]);

  useEffect(() => {
    if (!profile) {
      setFriendEntries([]);
      return;
    }
    let active = true;
    setLoadingFriends(true);
    fetchFriendProfiles(profile.uid, friendships)
      .then((list) => {
        if (active) setFriendEntries(list);
      })
      .finally(() => {
        if (active) setLoadingFriends(false);
      });
    return () => {
      active = false;
    };
  }, [profile?.uid, friendships]);

  const handleCopyMyId = async () => {
    if (!profile?.playerCode) return;
    try {
      await navigator.clipboard.writeText(profile.playerCode);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      setCopiedId(false);
    }
  };

  const handleSearchCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const formatted = codeInput.trim().toUpperCase();
    if (!formatted) {
      setFoundPlayer(null);
      return;
    }
    if (!isValidPlayerCodeFormat(formatted)) {
      setFoundPlayer(null);
      setFeedback({ type: 'error', text: t('friendInvalidCode', lang) });
      return;
    }
    setSearching(true);
    try {
      const res = await lookupPlayerByCode(formatted);
      if (!res) {
        setFoundPlayer(null);
        setFeedback({ type: 'error', text: t('friendNotFound', lang) });
      } else {
        setFoundPlayer(res.profile);
      }
    } catch {
      setFoundPlayer(null);
      setFeedback({ type: 'error', text: t('friendActionFailed', lang) });
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (target: PlayerProfile) => {
    if (!profile) return;
    if (target.uid === profile.uid) {
      setFeedback({ type: 'error', text: t('friendCannotAddSelf', lang) });
      return;
    }
    setBusyId(target.uid);
    setFeedback(null);
    try {
      const outcome = await sendFriendRequest(profile, target);
      if (outcome === 'sent') {
        setFeedback({ type: 'success', text: t('friendRequestSent', lang) });
      } else if (outcome === 'accepted') {
        setFeedback({ type: 'success', text: t('friendRequestAccepted', lang) });
      } else if (outcome === 'already_friends') {
        setFeedback({ type: 'error', text: t('friendAlreadyFriends', lang) });
      } else if (outcome === 'already_sent') {
        setFeedback({ type: 'error', text: t('friendAlreadySent', lang) });
      }
    } catch {
      setFeedback({ type: 'error', text: t('friendActionFailed', lang) });
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = async (req: FriendRequest) => {
    setBusyId(req.id);
    setFeedback(null);
    try {
      await acceptFriendRequest(req);
      setFeedback({ type: 'success', text: t('friendRequestAccepted', lang) });
    } catch {
      setFeedback({ type: 'error', text: t('friendActionFailed', lang) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineOrCancel = async (reqId: string) => {
    setBusyId(reqId);
    setFeedback(null);
    try {
      await declineOrCancelFriendRequest(reqId);
    } catch {
      setFeedback({ type: 'error', text: t('friendActionFailed', lang) });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFriend = async (friendUid: string) => {
    if (!profile) return;
    setBusyId(friendUid);
    setFeedback(null);
    try {
      await removeFriend(profile.uid, friendUid);
      setConfirmRemoveUid(null);
    } catch {
      setFeedback({ type: 'error', text: t('friendActionFailed', lang) });
    } finally {
      setBusyId(null);
    }
  };

  const renderTargetAction = (target: PlayerProfile) => {
    if (!profile) return null;
    if (target.uid === profile.uid) {
      return (
        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 whitespace-nowrap">
          {t('friendThisIsYou', lang)}
        </span>
      );
    }
    if (friendUidSet.has(target.uid)) {
      return (
        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1 whitespace-nowrap">
          <Check size={13} />
          {t('friendAlreadyFriends', lang)}
        </span>
      );
    }
    const incomingReq = incomingByUid.get(target.uid);
    if (incomingReq) {
      return (
        <button
          type="button"
          disabled={busyId === incomingReq.id}
          onClick={() => handleAccept(incomingReq)}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Check size={14} />
          {t('acceptRequest', lang)}
        </button>
      );
    }
    if (outgoingByUid.has(target.uid)) {
      return (
        <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap">
          <Clock size={13} />
          {t('friendPendingBadge', lang)}
        </span>
      );
    }
    return (
      <button
        type="button"
        disabled={busyId === target.uid}
        onClick={() => handleSendRequest(target)}
        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
      >
        <UserPlus size={14} />
        {t('addFriendBtn', lang)}
      </button>
    );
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
            {t('friends', lang)}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
            {profile ? `${profile.nickname} · ${profile.playerCode}` : t('guestPlayer', lang)}
          </p>
        </div>
        {profile ? (
          <button
            onClick={handleCopyMyId}
            className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedId ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            {copiedId ? t('copied', lang) : t('copyId', lang)}
          </button>
        ) : (
          <button
            onClick={onOpenAccount}
            className="h-11 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck size={15} />
            {t('signIn', lang)}
          </button>
        )}
      </div>

      {/* Guest Gate */}
      {!profile ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Users size={28} />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t('friendsGuestTitle', lang)}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t('friendsGuestDesc', lang)}
            </p>
          </div>
          <button
            onClick={onOpenAccount}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <ShieldCheck size={17} />
            {t('signIn', lang)}
          </button>
        </div>
      ) : (
        <>
          {/* Add Friend by Player ID Card */}
          <div className="mb-5 p-4 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <UserPlus size={15} className="text-indigo-500" />
                {t('addFriendByCode', lang)}
              </div>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {t('myIdLabel', lang)} {profile.playerCode}
              </span>
            </div>

            <form onSubmit={handleSearchCode} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    if (!e.target.value.trim()) {
                      setFoundPlayer(null);
                      setFeedback(null);
                    }
                  }}
                  placeholder={t('friendCodePlaceholder', lang)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="h-11 px-4 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:opacity-90 text-white text-xs font-semibold transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {searching ? '...' : t('searchBtn', lang)}
              </button>
            </form>

            {feedback && (
              <div
                className={`text-xs px-3.5 py-2 rounded-xl border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {foundPlayer && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar
                    uid={foundPlayer.uid}
                    nickname={foundPlayer.nickname}
                    avatarColor={foundPlayer.avatarColor}
                    sizeClass="w-11 h-11"
                    textClass="text-sm"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {foundPlayer.nickname}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 truncate">
                      {foundPlayer.playerCode} · {t('best', lang)}{' '}
                      {foundPlayer.bestScore.toLocaleString()} · {t('crowns', lang)}{' '}
                      {foundPlayer.totalCrowns}
                    </div>
                  </div>
                </div>
                {renderTargetAction(foundPlayer)}
              </div>
            )}
          </div>

          {/* Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl mb-4">
            <button
              onClick={() => setTab('list')}
              className={`flex-1 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                tab === 'list'
                  ? 'bg-white dark:bg-[#1E2433] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users size={14} />
              <span>
                {t('friendsListTab', lang)} ({friendships.length})
              </span>
            </button>
            <button
              onClick={() => setTab('requests')}
              className={`flex-1 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                tab === 'requests'
                  ? 'bg-white dark:bg-[#1E2433] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Inbox size={14} />
              <span>{t('friendRequestsTab', lang)}</span>
              {incomingRequests.length > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {incomingRequests.length}
                </span>
              )}
            </button>
          </div>

          {/* Tab Body */}
          {tab === 'list' ? (
            <div className="flex-1 bg-white dark:bg-[#131722] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
              {loadingFriends && friendEntries.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t('loadingFriends', lang)}
                </div>
              ) : friendEntries.length === 0 ? (
                <div className="py-16 px-4 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 gap-2">
                  <Users size={36} className="opacity-30" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {t('noFriendsYet', lang)}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs">
                    {t('noFriendsHint', lang)}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {friendEntries.map((entry, idx) => {
                    const p = entry.profile;
                    const isConfirming = confirmRemoveUid === p.uid;
                    return (
                      <div
                        key={entry.friendshipId}
                        className="flex items-center justify-between px-4 py-3.5 gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 text-center font-mono text-xs font-bold tabular-nums text-slate-400 shrink-0">
                            {idx + 1}
                          </span>
                          <PlayerAvatar
                            uid={p.uid}
                            nickname={p.nickname}
                            avatarColor={p.avatarColor}
                            sizeClass="w-11 h-11"
                            textClass="text-sm"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                              <span className="truncate">{p.nickname}</span>
                              {idx === 0 && (
                                <Crown
                                  size={13}
                                  className="text-amber-500 fill-amber-500 shrink-0"
                                />
                              )}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                              {p.playerCode} · {t('crowns', lang)} {p.totalCrowns} ·{' '}
                              {t('merit', lang)} {p.totalMerit.toLocaleString()}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className="text-[10px] text-slate-400 dark:text-slate-500">
                              {t('best', lang)}
                            </div>
                            <div className="font-mono font-bold text-sm tabular-nums text-slate-900 dark:text-white">
                              {p.bestScore.toLocaleString()}
                            </div>
                          </div>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyId === p.uid}
                                onClick={() => handleRemoveFriend(p.uid)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
                              >
                                {t('confirmRemove', lang)}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveUid(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold"
                              >
                                {t('cancel', lang)}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveUid(p.uid)}
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title={t('removeFriend', lang)}
                              aria-label={t('removeFriend', lang)}
                            >
                              <UserMinus size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Incoming Friend Requests */}
              <div className="bg-white dark:bg-[#131722] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Inbox size={14} className="text-indigo-500" />
                    {t('incomingRequestsTitle', lang)} ({incomingRequests.length})
                  </span>
                </div>
                {incomingRequests.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
                    {t('noIncomingRequests', lang)}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {incomingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between px-4 py-3.5 gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            uid={req.fromUid}
                            nickname={req.fromNickname}
                            avatarColor={req.fromAvatarColor}
                            sizeClass="w-10 h-10"
                            textClass="text-sm"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {req.fromNickname}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {req.fromCode}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleAccept(req)}
                            className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            <Check size={14} />
                            {t('acceptRequest', lang)}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleDeclineOrCancel(req.id)}
                            className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center transition-colors disabled:opacity-50"
                            title={t('declineRequest', lang)}
                            aria-label={t('declineRequest', lang)}
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Outgoing Sent Requests */}
              <div className="bg-white dark:bg-[#131722] rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Send size={14} className="text-slate-400" />
                    {t('outgoingRequestsTitle', lang)} ({outgoingRequests.length})
                  </span>
                </div>
                {outgoingRequests.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                    {t('noOutgoingRequests', lang)}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {outgoingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center justify-between px-4 py-3 gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatar
                            uid={req.toUid}
                            nickname={req.toNickname}
                            avatarColor={req.toAvatarColor}
                            sizeClass="w-10 h-10"
                            textClass="text-sm"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {req.toNickname}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {req.toCode}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleDeclineOrCancel(req.id)}
                          className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {t('cancelRequest', lang)}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FriendsView;
