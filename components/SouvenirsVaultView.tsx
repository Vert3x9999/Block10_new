import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Palette, Sparkles, Star, X, Hand } from 'lucide-react';
import { CHAPTERS, SOUVENIRS } from '../constants';
import { Souvenir, StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import { playSouvenirSound, playLockedRelicSound } from '../utils/soundEffects';
import SouvenirArt from './SouvenirArt';
import GoldCoinIcon from './GoldCoinIcon';

interface SouvenirsVaultViewProps {
  lang: 'zh' | 'en';
  styleTheme: StyleThemeId;
  unlockedSouvenirs: string[];
  coinsDisplay: string;
  onBack: () => void;
  onOpenThemes: () => void;
}

const getRelicWhisper = (
  souvenirId: string,
  lang: 'zh' | 'en',
  compassBearing: number
): string => {
  switch (souvenirId) {
    case 's_genesis_cube':
      return lang === 'zh' ? '創世核心共鳴！' : 'Genesis Core Resonates!';
    case 's_golden_compass':
      return lang === 'zh'
        ? `磁針校正 · ${compassBearing}°`
        : `Magnetic Bearing · ${compassBearing}°`;
    case 's_crystal_prism':
      return lang === 'zh' ? '七彩稜鏡折射！' : 'Rainbow Spectrum Refracted!';
    case 's_placeholder_4':
      return lang === 'zh' ? '遠古符文甦醒！' : 'Ancient Runes Awakened!';
    case 's_placeholder_5':
      return lang === 'zh' ? '星辰冰晶旋光！' : 'Starlight Crystal Shimmer!';
    case 's_placeholder_6':
      return lang === 'zh' ? '開啟虛空裂隙！' : 'Void Rift Unlocked!';
    case 's_placeholder_7':
      return lang === 'zh' ? '時光沙漏翻轉！' : 'Hourglass Flipped!';
    case 's_placeholder_8':
      return lang === 'zh' ? '榮耀烈焰高燃！' : 'Victory Flame Ignited!';
    case 's_placeholder_9':
      return lang === 'zh' ? '無限能量流轉！' : 'Infinity Energy Surge!';
    case 's_placeholder_10':
    default:
      return lang === 'zh' ? '大師皇冠閃耀！' : 'Master Crown Radiance!';
  }
};

const SouvenirsVaultView: React.FC<SouvenirsVaultViewProps> = ({
  lang,
  styleTheme,
  unlockedSouvenirs,
  coinsDisplay,
  onBack,
  onOpenThemes,
}) => {
  const totalSouvenirs = SOUVENIRS.length;
  const unlockedCount = unlockedSouvenirs.length;
  const progress = Math.round((unlockedCount / totalSouvenirs) * 100);
  const themeCls = getThemeClasses(styleTheme);

  const defaultSelected =
    SOUVENIRS.find((s) => unlockedSouvenirs.includes(s.id)) || SOUVENIRS[0];
  const [selectedSouvenir, setSelectedSouvenir] = useState<Souvenir>(defaultSelected);
  const [mobileInspectOpen, setMobileInspectOpen] = useState(false);

  // Interactive per-relic kinetic animation states
  const [interactKey, setInteractKey] = useState(0);
  const [lockedRattleKey, setLockedRattleKey] = useState(0);
  const [compassAngle, setCompassAngle] = useState(0);
  const [hourglassAngle, setHourglassAngle] = useState(0);
  const [starSpinAngle, setStarSpinAngle] = useState(0);
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const whisperTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    };
  }, []);

  const selectedIndex = SOUVENIRS.findIndex((s) => s.id === selectedSouvenir.id);
  const selectedChapter = CHAPTERS.find((c) => c.souvenirId === selectedSouvenir.id);
  const isSelectedUnlocked = unlockedSouvenirs.includes(selectedSouvenir.id);

  const handleSelect = (souvenir: Souvenir) => {
    setSelectedSouvenir(souvenir);
    setInteractKey(0);
    setLockedRattleKey(0);
    setWhisperText(null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileInspectOpen(true);
    }
  };

  const handleInteractRelic = (souvenir: Souvenir, isUnlocked: boolean) => {
    if (!isUnlocked) {
      setLockedRattleKey((k) => k + 1);
      playLockedRelicSound();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore unsupported vibrate
        }
      }
      setWhisperText(t('lockedRelicHint', lang));
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
      whisperTimerRef.current = window.setTimeout(() => setWhisperText(null), 1300);
      return;
    }

    let nextBearing = 0;
    if (souvenir.id === 's_golden_compass') {
      const delta = 360 + Math.floor(85 + Math.random() * 215);
      const nextAngle = compassAngle + delta;
      setCompassAngle(nextAngle);
      nextBearing = ((nextAngle % 360) + 360) % 360;
    } else if (souvenir.id === 's_placeholder_7') {
      setHourglassAngle((a) => a + 180);
    } else if (souvenir.id === 's_placeholder_5') {
      setStarSpinAngle((a) => a + 180);
    }

    setInteractKey((k) => k + 1);
    playSouvenirSound(souvenir.id);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // Ignore unsupported vibrate
      }
    }

    setWhisperText(getRelicWhisper(souvenir.id, lang, nextBearing));
    if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    whisperTimerRef.current = window.setTimeout(() => setWhisperText(null), 1500);
  };

  const renderPedestalContent = (souvenir: Souvenir, isUnlocked: boolean, chapterId?: string, idx = 0) => (
    <div className="relative flex flex-col items-center text-center h-full justify-between gap-4">
      {/* Overhead Volumetric Museum Spotlight Cone (pure radial-gradient, zero GPU blur cost) */}
      <div
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full opacity-40 transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle, ${isUnlocked ? souvenir.color : '#64748b'} 0%, transparent 68%)`,
        }}
      />

      {/* Chapter Source Engraved Gold Ribbon */}
      <div className="relative z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide bg-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-200">
        <Sparkles size={13} className="text-amber-500 dark:text-amber-300" />
        <span>
          NO.{String(idx + 1).padStart(2, '0')}
          {chapterId ? ` · ${t(chapterId, lang)}` : ''}
        </span>
      </div>

      {/* Interactive Sculptural 3D Relic on Luxury Plinth */}
      <div className="relative z-10 flex flex-col items-center justify-center py-2">
        {/* Live Floating Interactive Feedback Pill */}
        <div className="h-7 flex items-center justify-center mb-1">
          {whisperText ? (
            <span
              key={`${interactKey}-${lockedRattleKey}`}
              className="animate-modal-enter inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shadow-md bg-slate-900/90 dark:bg-white text-amber-300 dark:text-slate-900 whitespace-nowrap"
            >
              <Sparkles size={12} className="text-amber-400 dark:text-amber-500" />
              {whisperText}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-900/5 dark:bg-white/[0.05]">
              <Hand size={12} className="text-amber-500" />
              {isUnlocked ? t('tapRelicHint', lang) : t('lockedRelicHint', lang)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleInteractRelic(souvenir, isUnlocked)}
          aria-label={isUnlocked ? t('tapRelicHint', lang) : t('lockedRelicHint', lang)}
          className={`group relative flex items-center justify-center w-44 h-44 rounded-3xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 active:scale-95 transition-transform ${
            isUnlocked ? 'animate-relic-float hover:scale-105' : ''
          }`}
        >
          {/* Radiant Shockwave Ring on Tap */}
          {isUnlocked && interactKey > 0 && (
            <span
              key={`wave-${interactKey}`}
              className="pointer-events-none absolute inset-4 rounded-full border-2 animate-relic-shockwave"
              style={{ borderColor: souvenir.color }}
            />
          )}
          <SouvenirArt
            souvenirId={souvenir.id}
            unlocked={isUnlocked}
            size={148}
            interactKey={interactKey}
            compassAngle={compassAngle}
            hourglassAngle={hourglassAngle}
            starSpinAngle={starSpinAngle}
            lockedRattleKey={lockedRattleKey}
          />
        </button>

        {/* Sculpted Brushed-Gold Marble Plinth */}
        <div className="relative w-44 h-4 rounded-full bg-gradient-to-b from-slate-700 to-slate-950 dark:from-[#263046] dark:to-[#070B14] border border-amber-400/40 shadow-[0_12px_28px_rgba(0,0,0,0.45)] mt-1">
          <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
        </div>
      </div>

      {/* Museum Title & Lore */}
      <div className="relative z-10 space-y-2 px-2">
        <h2 className={`text-2xl font-black text-slate-900 dark:text-white ${themeCls.displayFont}`}>
          {isUnlocked ? t(souvenir.id, lang) : t('unknownArtifact', lang)}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
          {isUnlocked ? t(souvenir.id + '_desc', lang) : t('lockedDesc', lang)}
        </p>
      </div>

      {/* Authenticity Seal */}
      <div className="relative z-10 w-full pt-4 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-xs">
        {isUnlocked ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 font-bold">
            <CheckCircle2 size={14} /> {t('acquired', lang)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-500/15 border border-slate-400/25 text-slate-600 dark:text-slate-400 font-bold">
            <Lock size={14} /> {t('locked', lang)}
          </span>
        )}
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {t('selectArtifactHint', lang)}
        </span>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-24 flex flex-col">
      {/* Top Luxury Museum Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            onClick={onBack}
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all ${themeCls.iconBtn}`}
            aria-label={t('backToMenu', lang)}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <h1 className={`text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate ${themeCls.displayFont}`}>
              {t('collection', lang)}
            </h1>
            <p className="text-[11px] font-mono font-semibold tracking-wider text-amber-600 dark:text-amber-300/85 truncate">
              {t('artifactVaultSubtitle', lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Collection Progress Pill */}
          <div className={`px-3.5 py-2 rounded-2xl flex items-center gap-3 ${themeCls.card}`}>
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-3 text-[11px] font-mono font-bold tabular-nums">
                <span className="text-slate-600 dark:text-slate-300">
                  {t('totalProgress', lang)} {unlockedCount}/{totalSouvenirs}
                </span>
                <span className="text-amber-600 dark:text-amber-400">{progress}%</span>
              </div>
              <div className="w-32 sm:w-40 h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="gold-pill h-10 px-3 rounded-xl hidden sm:flex items-center gap-1.5 font-mono text-xs font-extrabold">
            <GoldCoinIcon size={16} />
            <span>{coinsDisplay}</span>
          </div>

          <button
            onClick={onOpenThemes}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${themeCls.iconBtn}`}
            title={t('switchThemeBtn', lang)}
          >
            <Palette size={20} className="text-sky-500 dark:text-sky-400" />
          </button>
        </div>
      </header>

      {/* Main 2-Column Museum Vault */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 5x2 Illuminated Display Vitrines */}
        <section className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {SOUVENIRS.map((souvenir, idx) => {
            const isUnlocked = unlockedSouvenirs.includes(souvenir.id);
            const isSelected = selectedSouvenir.id === souvenir.id;

            return (
              <button
                key={souvenir.id}
                onClick={() => handleSelect(souvenir)}
                className={`group relative flex flex-col items-center justify-between p-3.5 rounded-2xl border transition-all duration-200 aspect-[4/5] overflow-hidden ${
                  isSelected
                    ? 'bg-gradient-to-b from-amber-500/[0.12] to-transparent dark:from-amber-500/[0.14] dark:to-[#0C1222]/90 border-amber-400 ring-2 ring-amber-400/35 shadow-[0_12px_30px_rgba(245,158,11,0.22)] -translate-y-0.5'
                    : isUnlocked
                    ? `${themeCls.card} hover:border-amber-400/60 hover:-translate-y-0.5`
                    : `${themeCls.subSurface} opacity-75 hover:opacity-95`
                }`}
              >
                {/* Top overhead vitrine spotlight (pure radial-gradient, zero GPU blur cost across 10 cards) */}
                {isUnlocked && (
                  <div
                    className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-32 h-28 rounded-full opacity-35 group-hover:opacity-55 transition-opacity"
                    style={{
                      background: `radial-gradient(circle, ${souvenir.color} 0%, transparent 70%)`,
                    }}
                  />
                )}

                {/* Champagne-Gold Engraved Plaque & Star */}
                <div className="relative z-10 w-full flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] sm:text-xs font-mono font-bold border ${
                      isUnlocked
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-700 dark:text-amber-300'
                        : 'bg-slate-500/10 border-slate-400/20 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    NO.{String(idx + 1).padStart(2, '0')}
                  </span>
                  {isUnlocked ? (
                    <Star size={14} className="text-amber-400 fill-amber-400 drop-shadow" />
                  ) : (
                    <Lock size={13} className="text-slate-400 dark:text-slate-500" />
                  )}
                </div>

                {/* Bespoke 3D Relic Art */}
                <div className="relative z-10 flex items-center justify-center my-1 transition-transform duration-300 group-hover:scale-110">
                  <SouvenirArt souvenirId={souvenir.id} unlocked={isUnlocked} size={70} />
                </div>

                {/* Name Plate */}
                <div className="relative z-10 w-full text-center">
                  <div
                    className={`text-sm font-extrabold line-clamp-1 ${
                      isUnlocked
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-500'
                    }`}
                  >
                    {isUnlocked ? t(souvenir.id, lang) : '???'}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Right Grand Spotlight Inspection Pedestal (Desktop) */}
        <aside
          className={`hidden lg:flex lg:col-span-5 flex-col rounded-3xl p-7 border overflow-hidden relative min-h-[460px] ${
            isSelectedUnlocked
              ? `${themeCls.card} border-amber-400/40 dark:border-amber-400/30`
              : themeCls.card
          }`}
        >
          {renderPedestalContent(
            selectedSouvenir,
            isSelectedUnlocked,
            selectedChapter?.id,
            selectedIndex
          )}
        </aside>
      </div>

      {/* Mobile / Tablet Modal Pedestal */}
      {mobileInspectOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
          onClick={() => setMobileInspectOpen(false)}
        >
          <div
            className={`animate-modal-enter relative w-full max-w-sm rounded-3xl p-6 overflow-hidden ${themeCls.modal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setMobileInspectOpen(false)}
              className={`absolute top-3.5 right-3.5 z-20 w-11 h-11 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition-all ${themeCls.iconBtn}`}
              aria-label={t('close', lang)}
            >
              <X size={22} strokeWidth={2.5} />
            </button>
            {renderPedestalContent(
              selectedSouvenir,
              isSelectedUnlocked,
              selectedChapter?.id,
              selectedIndex
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SouvenirsVaultView;
