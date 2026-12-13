import React from 'react';
import {
  Play,
  ScrollText,
  Sparkles,
  Crown,
  LogOut,
  Loader2,
  UserCircle2,
  ShieldCheck,
  ArrowRight,
  Layers,
  Gem,
  Palette,
  Bug,
} from 'lucide-react';
import { PlayerProfile, StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import Block10Logo from './Block10Logo';
import PlayerAvatar from './PlayerAvatar';
import { LATEST_CHANGELOG_VERSION } from '../constants';

interface LandingViewProps {
  lang: 'zh' | 'en';
  styleTheme: StyleThemeId;
  logoPaletteIndex: number;
  onCycleLogoPalette: () => void;
  isSignedIn: boolean;
  isDeveloper: boolean;
  profile: PlayerProfile | null;
  myAvatarUrl: string | null;
  totalCrowns: number;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onEnterAsGuest: () => void;
  onEnterLobby: () => void;
  onOpenOnboarding: () => void;
  onSignOut: () => Promise<void>;
  onOpenChangelog: () => void;
  onOpenBugReport: (tab?: 'submit' | 'admin' | 'accounts') => void;
}

const GoogleMarkSVG: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.29 14.3a7.21 7.21 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.29 6.6l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
    />
  </svg>
);

const LandingView: React.FC<LandingViewProps> = ({
  lang,
  styleTheme,
  logoPaletteIndex,
  onCycleLogoPalette,
  isSignedIn,
  isDeveloper,
  profile,
  myAvatarUrl,
  totalCrowns,
  authBusy,
  authError,
  onGoogleSignIn,
  onEnterAsGuest,
  onEnterLobby,
  onOpenOnboarding,
  onSignOut,
  onOpenChangelog,
  onOpenBugReport,
}) => {
  const themeCls = getThemeClasses(styleTheme);

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-hidden px-5 sm:px-8 pt-4 sm:pt-6 pb-6 sm:pb-8">
      {/* Ambient Ceremonial Spotlight & Subtle Floating Geometric Toy Blocks */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute top-[8%] left-1/2 -translate-x-1/2 w-[440px] sm:w-[660px] h-[440px] sm:h-[660px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(99,102,241,0.10) 40%, rgba(251,191,36,0.06) 58%, transparent 72%)',
          }}
        />

        {/* Decorative drifting 3D square toy blocks in corners (pure atmosphere, zero clutter) */}
        <div className="hidden sm:grid grid-cols-2 gap-1.5 opacity-25 dark:opacity-20 absolute top-24 left-[10%] rotate-[-12deg] animate-cube-a">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-300 to-blue-600 shadow-lg" />
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg" />
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-300 to-emerald-600 shadow-lg" />
          <div className="w-7 h-7 rounded-lg opacity-0" />
        </div>
        <div className="hidden sm:grid grid-cols-2 gap-1.5 opacity-25 dark:opacity-20 absolute bottom-28 right-[10%] rotate-[14deg] animate-cube-b">
          <div className="w-7 h-7 rounded-lg opacity-0" />
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-300 to-pink-600 shadow-lg" />
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-300 to-purple-600 shadow-lg" />
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-300 to-sky-600 shadow-lg" />
        </div>
      </div>

      {/* Top Minimal Corner Bar: Edition Tag (Left) + Always-Accessible Changelog Button (Right) */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/75 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 backdrop-blur-md text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          <span>Block10 · {LATEST_CHANGELOG_VERSION}</span>
        </div>

        {/* Top-Right Utility Cluster: Bug Report (+ Developer Admin shortcut) & Always-Reachable Changelog */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenBugReport(isDeveloper ? 'admin' : 'submit')}
            className={`relative h-11 px-3 sm:px-3.5 rounded-2xl flex items-center gap-1.5 text-xs sm:text-sm font-extrabold transition-all active:scale-95 ${themeCls.iconBtn}`}
            title={lang === 'zh' ? '問題回報與建議' : 'Bug Report'}
          >
            <Bug size={16} className="text-rose-500 shrink-0" />
            <span className="hidden xs:inline sm:inline">
              {isDeveloper
                ? lang === 'zh'
                  ? 'Bug 後台'
                  : 'Bug Admin'
                : lang === 'zh'
                ? 'Bug 回報'
                : 'Report'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenChangelog}
            className={`relative h-11 px-3.5 sm:px-4 rounded-2xl flex items-center gap-2 text-xs sm:text-sm font-extrabold transition-all active:scale-95 ${themeCls.iconBtn}`}
          >
            <span className="relative flex items-center justify-center">
              <ScrollText size={17} className="text-amber-500 dark:text-amber-400" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)]" />
            </span>
            <span>{t('changelogBtn', lang)}</span>
          </button>
        </div>
      </header>

      {/* Centerpiece Ceremonial Brand Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-md mx-auto py-6 sm:py-8 gap-6 sm:gap-8">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-700 dark:text-amber-200 text-xs font-extrabold tracking-wide">
            <Sparkles size={13} className="text-amber-500 dark:text-amber-300" />
            <span>{t('landingEditionTag', lang)}</span>
          </div>

          <Block10Logo
            paletteIndex={logoPaletteIndex}
            onCyclePalette={onCycleLogoPalette}
            variant="hero"
            styleTheme={styleTheme}
            hintText={t('logoRandomHint', lang)}
          />

          <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300/90 max-w-xs leading-relaxed">
            {t('landingTagline', lang)}
          </p>

          {/* Minimal 3-Pill Craft Highlights (Tablet/Desktop only — keeps Mobile Landing extra clean & airy!) */}
          <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/75 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200">
              <Layers size={13} className="text-sky-500" />
              {lang === 'zh' ? '100 主線關卡' : '100 Stages'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/75 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200">
              <Palette size={13} className="text-pink-500" />
              {lang === 'zh' ? '三麗鷗盲盒 × 自由混搭' : 'Sanrio Gacha & Mix'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/75 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200">
              <Gem size={13} className="text-violet-500" />
              {lang === 'zh' ? '互動典藏文物' : 'Interactive Relics'}
            </span>
          </div>
        </div>

        {/* Ceremonial Entry Action Card (Ergonomic Thumb-Zone) */}
        <div className={`w-full rounded-3xl p-5 sm:p-6 flex flex-col gap-3.5 ${themeCls.card}`}>
          {authError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-xs text-rose-600 dark:text-rose-300 leading-relaxed text-center font-medium">
              {authError}
            </div>
          )}

          {isSignedIn && profile ? (
            <>
              {/* Returning Player Crest */}
              <div className={`flex items-center gap-3.5 p-3.5 rounded-2xl ${themeCls.subSurface}`}>
                <PlayerAvatar
                  uid={profile.uid}
                  nickname={profile.nickname}
                  avatarColor={profile.avatarColor}
                  srcOverride={myAvatarUrl}
                  sizeClass="w-14 h-14"
                  textClass="text-lg"
                  roundedClass="rounded-2xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    {t('welcomeBack', lang)}
                  </div>
                  <div className="text-base font-black text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                    <span className="truncate">{profile.nickname}</span>
                    {isDeveloper && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-amber-950 text-[10px] font-black shrink-0">
                        DEV
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    <span>{profile.playerCode}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                      <Crown size={12} className="fill-amber-500" /> {totalCrowns}/300
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onEnterLobby}
                className={`w-full min-h-[56px] px-5 rounded-2xl font-black text-base flex items-center justify-center gap-2.5 transition-all ${themeCls.primaryBtn}`}
              >
                <Play size={20} fill="currentColor" />
                <span>{t('enterLobbyBtn', lang)}</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="w-full py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut size={14} />
                <span>{t('switchOrSignOut', lang)}</span>
              </button>
            </>
          ) : isSignedIn && !profile ? (
            <>
              <div className="text-center space-y-1 py-1">
                <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                  <ShieldCheck size={18} className="text-emerald-500" />
                  <span>{t('createProfileTitle', lang)}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('landingFinishProfileHint', lang)}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenOnboarding}
                className={`w-full min-h-[54px] px-5 rounded-2xl font-black text-base flex items-center justify-center gap-2 transition-all ${themeCls.primaryBtn}`}
              >
                <span>{t('landingFinishProfileBtn', lang)}</span>
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={onEnterAsGuest}
                className="w-full py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                {t('continueAsGuest', lang)}
              </button>
            </>
          ) : (
            <>
              {/* Primary Hero: Google Sign-In */}
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full min-h-[56px] px-5 rounded-2xl bg-white dark:bg-white text-slate-900 border border-slate-200/90 border-b-[4px] border-b-slate-300 shadow-[0_12px_28px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_30px_rgba(0,0,0,0.45)] hover:brightness-[0.98] active:border-b-0 active:translate-y-[3px] font-extrabold text-sm sm:text-base flex items-center justify-center gap-3 transition-all disabled:opacity-60"
              >
                {authBusy ? (
                  <Loader2 size={20} className="animate-spin text-sky-600" />
                ) : (
                  <GoogleMarkSVG size={21} />
                )}
                <span>{t('signInWithGoogle', lang)}</span>
              </button>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 -mt-1">
                {t('landingGoogleBenefit', lang)}
              </p>

              <div className="flex items-center gap-3 my-0.5">
                <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {lang === 'zh' ? '或' : 'OR'}
                </span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
              </div>

              {/* Secondary Hero: Guest Instant Start */}
              <button
                type="button"
                onClick={onEnterAsGuest}
                className={`w-full min-h-[52px] px-5 rounded-2xl font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${themeCls.iconBtn}`}
              >
                <UserCircle2 size={19} className="text-sky-500" />
                <span>{t('continueAsGuest', lang)}</span>
              </button>
            </>
          )}
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-center text-xs text-slate-400 dark:text-slate-500 font-medium">
        <span>Block10 · XiaoMin Studio</span>
      </footer>
    </div>
  );
};

export default LandingView;
