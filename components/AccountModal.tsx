import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  LogOut,
  UserCheck,
  ShieldCheck,
  Camera,
  Trash2,
  Loader2,
  Award,
  RefreshCw,
  Cloud,
  UserCircle2,
  Crown,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { PlayerProfile, SanrioCharacterId, UnlockedCosmetics } from '../types';
import { AVATAR_COLORS } from '../constants';
import { sanitizeNickname } from '../utils/supabase';
import { processAvatarUpload } from '../utils/avatarUtils';
import { ALL_PLAYER_TITLES, isPlayerTitleUnlocked } from '../utils/titles';
import { t } from '../utils/translations';
import PlayerAvatar from './PlayerAvatar';
import PlayerTitleBadge from './PlayerTitleBadge';

interface AccountModalProps {
  isOpen: boolean;
  isOnboarding: boolean;
  isSignedIn: boolean;
  isDeveloper?: boolean;
  profile: PlayerProfile | null;
  currentAvatarUrl: string | null;
  equippedTitle?: string | null;
  unlockedCosmetics: UnlockedCosmetics;
  totalCrowns: number;
  merit: number;
  activeBestScore?: number;
  souvenirCount: number;
  allSanrioComplete: boolean;
  initialTab?: 'profile' | 'titles';
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'rules-pending';
  lastSyncedAt?: number | null;
  lang: 'zh' | 'en';
  authBusy: boolean;
  authError: string | null;
  onClose: () => void;
  onEquipTitle: (titleId: string | null) => void;
  onOpenSanrioGacha?: (pool?: SanrioCharacterId) => void;
  onForceCloudSync?: () => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onCreateProfile: (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => Promise<void>;
  onUpdateProfile: (
    nickname: string,
    avatarColor: string,
    avatarChange: string | null | undefined
  ) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  isOnboarding,
  isSignedIn,
  isDeveloper = false,
  profile,
  currentAvatarUrl,
  equippedTitle = null,
  unlockedCosmetics,
  totalCrowns,
  merit,
  activeBestScore,
  souvenirCount,
  allSanrioComplete,
  initialTab = 'profile',
  cloudSyncStatus = 'idle',
  lastSyncedAt = null,
  lang,
  authBusy,
  authError,
  onClose,
  onEquipTitle,
  onOpenSanrioGacha,
  onForceCloudSync,
  onGoogleSignIn,
  onCreateProfile,
  onUpdateProfile,
  onSignOut,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'titles'>(initialTab);
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || AVATAR_COLORS[0]);
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>(undefined);
  const [processingAvatar, setProcessingAvatar] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setNickname(profile.nickname);
      setAvatarColor(profile.avatarColor);
    } else {
      setNickname('');
      setAvatarColor(AVATAR_COLORS[0]);
    }
    setAvatarDraft(undefined);
    setProcessingAvatar(false);
    setLocalError(null);
    if (isOpen) {
      setActiveTab(isOnboarding ? 'profile' : initialTab);
    }
  }, [profile, isOpen, isOnboarding, initialTab]);

  if (!isOpen) return null;

  const displayedAvatarUrl = avatarDraft !== undefined ? avatarDraft : currentAvatarUrl;

  const titleCheckCtx = {
    isDeveloper,
    unlockedCosmetics,
    totalCrowns,
    merit,
    souvenirCount,
    allSanrioComplete,
  };
  const unlockedTitleCount = ALL_PLAYER_TITLES.filter((item) =>
    isPlayerTitleUnlocked(item.id, titleCheckCtx)
  ).length;

  const collectorTitles = ALL_PLAYER_TITLES.filter((x) => x.category === 'collector');
  const sanrioTitles = ALL_PLAYER_TITLES.filter((x) => x.category === 'sanrio');
  const milestoneTitles = ALL_PLAYER_TITLES.filter((x) => x.category === 'milestone');

  const handleCopyId = async () => {
    if (!profile?.playerCode) return;
    try {
      await navigator.clipboard.writeText(profile.playerCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSelectAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLocalError(null);
    setProcessingAvatar(true);
    try {
      const encoded = await processAvatarUpload(file);
      setAvatarDraft(encoded);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'UNSUPPORTED_TYPE') {
        setLocalError(t('avatarErrorType', lang));
      } else if (code === 'FILE_TOO_LARGE') {
        setLocalError(t('avatarErrorSize', lang));
      } else {
        setLocalError(t('avatarErrorProcess', lang));
      }
    } finally {
      setProcessingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarDraft(null);
    setLocalError(null);
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeNickname(nickname);
    if (!cleaned) {
      setLocalError(lang === 'zh' ? '請輸入 1 至 20 字的暱稱' : 'Please enter a 1–20 char nickname');
      return;
    }
    setLocalError(null);
    if (profile) {
      await onUpdateProfile(cleaned, avatarColor, avatarDraft);
    } else {
      await onCreateProfile(cleaned, avatarColor, avatarDraft);
    }
  };

  const renderTitleGroup = (
    heading: string,
    icon: React.ReactNode,
    items: readonly (typeof ALL_PLAYER_TITLES)[number][]
  ) => (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300">
        {icon}
        <span>{heading}</span>
      </div>
      <div className="space-y-2">
        {items.map((item) => {
          const unlocked = isPlayerTitleUnlocked(item.id, titleCheckCtx);
          const equipped = equippedTitle === item.id;
          return (
            <div
              key={item.id}
              className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 transition-all ${
                equipped
                  ? 'border-amber-500 bg-amber-500/[0.08] ring-1 ring-amber-400/40'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/60'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <PlayerTitleBadge titleId={item.id} lang={lang} size="sm" />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {lang === 'zh' ? item.unlockHintZh : item.unlockHintEn}
                </div>
              </div>

              <div className="shrink-0">
                {unlocked ? (
                  <button
                    type="button"
                    disabled={equipped}
                    onClick={() => onEquipTitle(item.id)}
                    className={`px-3 h-8 rounded-xl text-xs font-black inline-flex items-center gap-1 transition-all ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {equipped ? <Check size={12} /> : <Award size={12} />}
                    <span>
                      {equipped
                        ? lang === 'zh'
                          ? '配戴中'
                          : 'Equipped'
                        : lang === 'zh'
                        ? '裝備'
                        : 'Equip'}
                    </span>
                  </button>
                ) : item.sanrioPool && onOpenSanrioGacha ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSanrioGacha(item.sanrioPool);
                    }}
                    className="px-2.5 h-8 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[11px] font-black inline-flex items-center gap-1"
                  >
                    <Ticket size={12} />
                    <span>{lang === 'zh' ? '轉蛋機' : 'Gacha'}</span>
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-xl bg-slate-200/70 dark:bg-white/10 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {lang === 'zh' ? '未解鎖' : 'Locked'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={() => {
        if (!isOnboarding) onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto visible-scrollbar bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>{isOnboarding ? t('createProfileTitle', lang) : t('account', lang)}</span>
              {isDeveloper && (
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  DEV
                </span>
              )}
            </h2>
            {profile && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('syncSuccess', lang)} · {profile.playerCode}
              </p>
            )}
          </div>
          {!isOnboarding && (
            <button
              onClick={onClose}
              className="w-11 h-11 flex items-center justify-center rounded-2xl text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 transition-colors"
              aria-label={t('close', lang)}
            >
              <X size={21} />
            </button>
          )}
        </div>

        {/* Profile vs Titles Sub-Tabs (Strictly separated from Wardrobe!) */}
        {isSignedIn && !isOnboarding && (
          <div className="flex gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'profile'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <UserCircle2 size={14} />
              <span>{lang === 'zh' ? '個人檔案' : 'Profile'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('titles')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'titles'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Award size={14} className="text-amber-500" />
              <span>
                {lang === 'zh'
                  ? `專屬稱號 (${unlockedTitleCount}/${ALL_PLAYER_TITLES.length})`
                  : `Titles (${unlockedTitleCount}/${ALL_PLAYER_TITLES.length})`}
              </span>
            </button>
          </div>
        )}

        {isDeveloper && (
          <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-700/50 rounded-xl px-3.5 py-2.5 leading-relaxed">
            <span className="font-bold">{t('devBadge', lang)}</span>：{t('devActiveNote', lang)}
          </div>
        )}

        {(authError || localError) && (
          <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl px-3.5 py-2.5">
            {localError || authError}
          </div>
        )}

        {!isSignedIn ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('guestHint', lang)}
            </p>
            <button
              onClick={onGoogleSignIn}
              disabled={authBusy}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ShieldCheck size={18} />
              {authBusy ? t('saving', lang) : t('signInWithGoogle', lang)}
            </button>
          </div>
        ) : activeTab === 'titles' && !isOnboarding ? (
          /* Integrated Personal Profile Title Closet (Zero Interference from Outfit Switching!) */
          <div className="flex flex-col gap-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {lang === 'zh' ? '目前展示稱號（獨立保存於個人檔案）' : 'Currently Equipped Title'}
                </div>
                <div className="mt-1">
                  {equippedTitle ? (
                    <PlayerTitleBadge titleId={equippedTitle} lang={lang} size="md" />
                  ) : (
                    <span className="text-xs font-bold text-slate-400">
                      {lang === 'zh' ? '尚未配戴稱號' : 'No title equipped'}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={!equippedTitle}
                onClick={() => onEquipTitle(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-40"
              >
                {lang === 'zh' ? '卸下稱號' : 'Clear'}
              </button>
            </div>

            {renderTitleGroup(
              lang === 'zh' ? '限定與典藏稱號（特色流光框）' : 'Limited & Collector Framed Titles',
              <Crown size={14} className="text-amber-500" />,
              collectorTitles
            )}
            {renderTitleGroup(
              lang === 'zh' ? '三麗鷗專屬外框稱號（共 8 款）' : 'Sanrio Ornate Framed Titles',
              <Sparkles size={14} className="text-pink-500" />,
              sanrioTitles
            )}
            {renderTitleGroup(
              lang === 'zh' ? '遊歷成就稱號' : 'Milestone Titles',
              <Award size={14} className="text-sky-500" />,
              milestoneTitles
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitProfile} className="flex flex-col gap-4">
            {isOnboarding && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t('createProfileDesc', lang)}
              </p>
            )}

            <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/5">
              <div className="relative shrink-0">
                <PlayerAvatar
                  nickname={nickname}
                  avatarColor={avatarColor}
                  srcOverride={displayedAvatarUrl}
                  sizeClass="w-16 h-16"
                  textClass="text-xl"
                  roundedClass="rounded-2xl"
                  className="shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={processingAvatar || authBusy}
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900 transition-colors disabled:opacity-50"
                  title={t('uploadAvatar', lang)}
                  aria-label={t('uploadAvatar', lang)}
                >
                  {processingAvatar ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Camera size={13} />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleSelectAvatarFile}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {nickname.trim() || t('nickname', lang)}
                  </div>
                  {equippedTitle && (
                    <PlayerTitleBadge titleId={equippedTitle} lang={lang} size="xs" />
                  )}
                </div>
                {profile ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {profile.playerCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 whitespace-nowrap"
                    >
                      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      {copied ? t('copied', lang) : t('copyId', lang)}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                    {t('playerId', lang)}: B10-000000...
                  </div>
                )}

                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={processingAvatar || authBusy}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors whitespace-nowrap"
                  >
                    {displayedAvatarUrl ? t('changeAvatar', lang) : t('uploadAvatar', lang)}
                  </button>
                  {displayedAvatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={processingAvatar || authBusy}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Trash2 size={11} />
                      {t('removeAvatar', lang)}
                    </button>
                  )}
                  {!isOnboarding && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('titles')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Award size={11} />
                      {lang === 'zh' ? '切換稱號 →' : 'Switch Title →'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 -mt-2">
              {t('avatarHint', lang)}
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('nickname', lang)}
              </label>
              <input
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t('nicknamePlaceholder', lang)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('avatarColor', lang)}
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    className={`w-9 h-9 rounded-xl transition-transform ${
                      avatarColor === color
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#131722] scale-105'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                  />
                ))}
              </div>
            </div>

            {profile && !isOnboarding && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Cloud
                      size={15}
                      className={
                        cloudSyncStatus === 'rules-pending'
                          ? 'text-amber-500 shrink-0'
                          : 'text-emerald-500 shrink-0'
                      }
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {lang === 'zh' ? '電腦／手機跨裝置雲端同步' : 'PC & Mobile Cloud Sync'}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {cloudSyncStatus === 'syncing'
                          ? lang === 'zh'
                            ? '正在同步進度、外觀與進行中對局…'
                            : 'Syncing progress, cosmetics & match...'
                          : cloudSyncStatus === 'rules-pending'
                          ? lang === 'zh'
                            ? '基本紀錄已同步；跨裝置外觀／對局需先執行最新 supabase/schema.sql'
                            : 'Base save synced; run latest supabase/schema.sql in Supabase SQL Editor for cross-device sync'
                          : lastSyncedAt
                          ? lang === 'zh'
                            ? `已與雲端統一（${new Date(lastSyncedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}）`
                            : `Synced (${new Date(lastSyncedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })})`
                          : lang === 'zh'
                          ? '自動即時同步關卡、外觀、稱號、抽獎與對局'
                          : 'Auto-syncs stages, themes, titles, gacha & active match'}
                      </div>
                    </div>
                  </div>
                  {onForceCloudSync && (
                    <button
                      type="button"
                      disabled={cloudSyncStatus === 'syncing'}
                      onClick={() => {
                        onForceCloudSync().catch(() => {});
                      }}
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-400/35 text-indigo-700 dark:text-indigo-300 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <RefreshCw
                        size={12}
                        className={cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}
                      />
                      <span>{lang === 'zh' ? '立即同步' : 'Sync Now'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {profile && (
              <div className="grid grid-cols-3 gap-2 text-center py-2 border-y border-slate-200 dark:border-white/10">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('best', lang)}</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {(activeBestScore ?? profile.bestScore).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('crowns', lang)}</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {profile.totalCrowns}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('merit', lang)}</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {profile.totalMerit.toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={authBusy || processingAvatar}
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <UserCheck size={16} />
                {authBusy ? t('saving', lang) : t('saveProfile', lang)}
              </button>

              {!isOnboarding && (
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={authBusy}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <LogOut size={15} />
                  {t('signOut', lang)}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AccountModal;
