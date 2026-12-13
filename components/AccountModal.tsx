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
} from 'lucide-react';
import { PlayerProfile } from '../types';
import { AVATAR_COLORS } from '../constants';
import { sanitizeNickname } from '../utils/firebase';
import { processAvatarUpload } from '../utils/avatarUtils';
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
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'rules-pending';
  lastSyncedAt?: number | null;
  lang: 'zh' | 'en';
  authBusy: boolean;
  authError: string | null;
  onClose: () => void;
  onOpenTitleSelector?: () => void;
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
  cloudSyncStatus = 'idle',
  lastSyncedAt = null,
  lang,
  authBusy,
  authError,
  onClose,
  onOpenTitleSelector,
  onForceCloudSync,
  onGoogleSignIn,
  onCreateProfile,
  onUpdateProfile,
  onSignOut,
}) => {
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || AVATAR_COLORS[0]);
  // undefined = unchanged, string = new dataUrl to save, null = explicitly removed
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
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const displayedAvatarUrl = avatarDraft !== undefined ? avatarDraft : currentAvatarUrl;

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
    // Reset input so choosing the same file again still triggers onChange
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={() => {
        if (!isOnboarding) onClose();
      }}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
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
              className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t('close', lang)}
            >
              <X size={20} />
            </button>
          )}
        </div>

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

        {/* Not Signed In State */}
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
        ) : (
          /* Signed In: Onboarding or Edit Profile */
          <form onSubmit={handleSubmitProfile} className="flex flex-col gap-4">
            {isOnboarding && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t('createProfileDesc', lang)}
              </p>
            )}

            {/* Avatar preview + Upload controls + Unique ID display */}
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
                  {onOpenTitleSelector && !isOnboarding && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTitleSelector();
                      }}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Award size={11} />
                      {equippedTitle
                        ? lang === 'zh'
                          ? '更換稱號'
                          : 'Change Title'
                        : lang === 'zh'
                        ? '裝備稱號'
                        : 'Equip Title'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 -mt-2">
              {t('avatarHint', lang)}
            </p>

            {/* Nickname input */}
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

            {/* Badge color selector */}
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
                            ? '基本紀錄已同步；跨裝置外觀／對局需發布最新 firestore.rules'
                            : 'Base save synced; deploy latest firestore.rules for cosmetics/match sync'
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
                    {profile.bestScore.toLocaleString()}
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
