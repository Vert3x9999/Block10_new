import React from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Sliders,
  Hand,
  Magnet,
  Sparkles,
  Vibrate,
  RotateCcw,
  Sun,
  Moon,
  Languages,
  Check,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { PlacementSettings, PlacementMode, MagneticSnapLevel, StyleThemeId } from '../types';
import { playVolumeTestSound } from '../utils/soundEffects';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'zh' | 'en';
  theme: 'dark' | 'light';
  styleTheme?: StyleThemeId;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  volume: number;
  muted: boolean;
  onChangeVolume: (vol: number) => void;
  onToggleMute: () => void;
  woodenFishBgSound: boolean;
  onToggleWoodenFishBgSound: () => void;
  placementSettings: PlacementSettings;
  onUpdatePlacementSettings: (patch: Partial<PlacementSettings>) => void;
  onResetPlacementSettings: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  theme,
  styleTheme = 'toybox',
  onToggleLang,
  onToggleTheme,
  volume,
  muted,
  onChangeVolume,
  onToggleMute,
  woodenFishBgSound,
  onToggleWoodenFishBgSound,
  placementSettings,
  onUpdatePlacementSettings,
  onResetPlacementSettings,
}) => {
  if (!isOpen) return null;

  const themeCls = getThemeClasses(styleTheme);
  const displayVolumePct = muted ? 0 : Math.round(volume * 100);

  const placementModes: { id: PlacementMode; titleKey: string; descKey: string }[] = [
    {
      id: 'direct',
      titleKey: 'placementModeDirect',
      descKey: 'placementModeDirectDesc',
    },
    {
      id: 'confirm',
      titleKey: 'placementModeConfirm',
      descKey: 'placementModeConfirmDesc',
    },
  ];

  const snapLevels: { id: MagneticSnapLevel; labelKey: string }[] = [
    { id: 'off', labelKey: 'snapOff' },
    { id: 'normal', labelKey: 'snapNormal' },
    { id: 'strong', labelKey: 'snapStrong' },
  ];

  const offsetPresetLabel =
    placementSettings.touchOffsetPx <= 32
      ? t('offsetLow', lang)
      : placementSettings.touchOffsetPx <= 84
      ? t('offsetStandard', lang)
      : t('offsetHigh', lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter w-full max-w-md max-h-[88vh] overflow-y-auto visible-scrollbar rounded-3xl p-5 sm:p-6 flex flex-col gap-5 ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Sliders size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {t('settingsTitle', lang)}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('settingsSubtitle', lang)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all active:scale-95 ${themeCls.iconBtn}`}
            aria-label={t('close', lang)}
          >
            <X size={21} strokeWidth={2.5} />
          </button>
        </div>

        {/* Section 1: Audio & Master Volume */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              {muted || volume <= 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {t('audioSection', lang)}
            </h3>
            <span className="text-xs font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              {displayVolumePct}%
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  onToggleMute();
                  if (muted) {
                    setTimeout(() => playVolumeTestSound(), 30);
                  }
                }}
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors border ${
                  muted || volume <= 0
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400'
                    : 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 text-indigo-600 dark:text-indigo-400'
                }`}
                title={muted ? t('unmuteAudio', lang) : t('muteAudio', lang)}
                aria-label={muted ? t('unmuteAudio', lang) : t('muteAudio', lang)}
              >
                {muted || volume <= 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>

              <div className="flex-1 flex flex-col gap-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={displayVolumePct}
                  onChange={(e) => {
                    const nextPct = Number(e.target.value);
                    onChangeVolume(nextPct / 100);
                  }}
                  onPointerUp={() => {
                    if (!muted && volume > 0) playVolumeTestSound();
                  }}
                  className="w-full h-2 accent-indigo-600 cursor-pointer rounded-lg"
                  aria-label={t('masterVolume', lang)}
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70 dark:border-white/5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {t('woodenFishSoundSetting', lang)}
              </span>
              <button
                onClick={onToggleWoodenFishBgSound}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  woodenFishBgSound
                    ? 'bg-indigo-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
                role="switch"
                aria-checked={woodenFishBgSound}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    woodenFishBgSound ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Section 2: Placement Controls (Greatly Upgraded) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Hand size={14} />
              {t('placementSection', lang)}
            </h3>
            <button
              onClick={onResetPlacementSettings}
              className="text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition-colors"
            >
              <RotateCcw size={11} />
              {t('resetDefaults', lang)}
            </button>
          </div>

          {/* Placement Mode Selector */}
          <div className="grid grid-cols-1 gap-2">
            {placementModes.map((mode) => {
              const active = placementSettings.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => onUpdatePlacementSettings({ mode: mode.id })}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                    active
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/15'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {mode.id === 'confirm' && (
                        <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                      )}
                      {t(mode.titleKey, lang)}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {t(mode.descKey, lang)}
                    </p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {active && <Check size={12} />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Magnetic Snap Assist */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Magnet size={14} className="text-indigo-500" />
                {t('magneticSnapLabel', lang)}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('magneticSnapHint', lang)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {snapLevels.map((lvl) => {
                const active = placementSettings.magneticSnap === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => onUpdatePlacementSettings({ magneticSnap: lvl.id })}
                    className={`h-9 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white dark:bg-[#131722] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t(lvl.labelKey, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Touch Finger Lift Offset Slider */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {t('touchOffsetLabel', lang)}
              </span>
              <span className="text-xs font-mono font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {placementSettings.touchOffsetPx}px · {offsetPresetLabel}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={4}
              value={placementSettings.touchOffsetPx}
              onChange={(e) =>
                onUpdatePlacementSettings({ touchOffsetPx: Number(e.target.value) })
              }
              className="w-full h-2 accent-indigo-600 cursor-pointer rounded-lg"
              aria-label={t('touchOffsetLabel', lang)}
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('touchOffsetHint', lang)}
            </p>
          </div>

          {/* Visual & Tactile Toggles */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles size={15} className="text-amber-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {t('clearPreviewLabel', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t('clearPreviewHint', lang)}
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  onUpdatePlacementSettings({
                    showClearPreview: !placementSettings.showClearPreview,
                  })
                }
                className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
                  placementSettings.showClearPreview
                    ? 'bg-indigo-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
                role="switch"
                aria-checked={placementSettings.showClearPreview}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    placementSettings.showClearPreview ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-200/70 dark:border-white/5">
              <div className="flex items-center gap-2 min-w-0">
                <Vibrate size={15} className="text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {t('hapticsLabel', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t('hapticsHint', lang)}
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  onUpdatePlacementSettings({
                    hapticsEnabled: !placementSettings.hapticsEnabled,
                  })
                }
                className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${
                  placementSettings.hapticsEnabled
                    ? 'bg-indigo-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
                role="switch"
                aria-checked={placementSettings.hapticsEnabled}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    placementSettings.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-200/70 dark:border-white/5">
              <div className="flex items-center gap-2 min-w-0">
                <Layers size={15} className="text-sky-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {t('boardViewLabel', lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {t('boardViewHint', lang)}
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  onUpdatePlacementSettings({
                    boardViewMode: placementSettings.boardViewMode === '2.5d' ? '2d' : '2.5d',
                  })
                }
                className={`h-8 px-3 rounded-xl text-xs font-extrabold shrink-0 transition-all border ${
                  placementSettings.boardViewMode === '2.5d'
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                    : 'bg-white dark:bg-[#131722] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {placementSettings.boardViewMode === '2.5d' ? '2.5D' : '2D'}
              </button>
            </div>
          </div>
        </section>

        {/* Section 3: Language & Light/Dark Appearance */}
        <section className="flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onToggleLang}
              className={`h-11 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${themeCls.iconBtn}`}
            >
              <Languages size={16} />
              {lang === 'zh' ? '切換 English' : '切換繁體中文'}
            </button>
            <button
              onClick={onToggleTheme}
              className={`h-11 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${themeCls.iconBtn}`}
            >
              {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-indigo-500" />}
              {theme === 'dark' ? t('themeLight', lang) : t('themeDark', lang)}
            </button>
          </div>
        </section>

        <button
          onClick={onClose}
          className={`w-full min-h-[48px] py-2.5 rounded-xl font-extrabold text-sm sm:text-base transition-all ${themeCls.primaryBtn}`}
        >
          {t('done', lang)}
        </button>
      </div>
    </div>
  );
};

export default SettingsModal;
