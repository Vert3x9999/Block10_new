import React from 'react';
import { LevelConfig, SpecialCellType, StyleThemeId } from '../types';
import GridCell from './GridCell';
import { Crown, Sparkles, ArrowRight, X, ArrowDown } from 'lucide-react';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';

interface ChapterBriefingModalProps {
  level: LevelConfig | null;
  isOpen: boolean;
  lang: 'zh' | 'en';
  styleTheme?: StyleThemeId;
  onStart: () => void;
}

const getBriefingSamples = (
  gimmick: LevelConfig['gimmick']
): { color: string | null; special?: SpecialCellType; hp?: number; labelKey: string }[] => {
  switch (gimmick) {
    case 'preset':
      return [{ color: '#eab308', labelKey: 'sample_preset' }];
    case 'prism':
      return [{ color: null, special: 'prism', labelKey: 'sample_prism' }];
    case 'stone':
      return [{ color: '#475569', special: 'stone', labelKey: 'sample_stone' }];
    case 'frost':
      return [
        { color: '#0ea5e9', special: 'frost', hp: 2, labelKey: 'sample_frost_2' },
        { color: '#7dd3fc', special: 'frost', hp: 1, labelKey: 'sample_frost_1' },
      ];
    case 'void':
      return [{ color: '#7c3aed', special: 'void', labelKey: 'sample_void' }];
    case 'hourglass':
      return [{ color: null, special: 'hourglass', labelKey: 'sample_hourglass' }];
    case 'bomb':
      return [{ color: '#ef4444', special: 'bomb', labelKey: 'sample_bomb' }];
    case 'master':
      return [
        { color: null, special: 'prism', labelKey: 'sample_prism' },
        { color: '#0ea5e9', special: 'frost', hp: 2, labelKey: 'sample_frost_2' },
        { color: null, special: 'hourglass', labelKey: 'sample_hourglass' },
        { color: '#ef4444', special: 'bomb', labelKey: 'sample_bomb' },
      ];
    default:
      return [];
  }
};

const ChapterBriefingModal: React.FC<ChapterBriefingModalProps> = ({
  level,
  isOpen,
  lang,
  styleTheme = 'toybox',
  onStart,
}) => {
  if (!isOpen || !level) return null;

  const samples = getBriefingSamples(level.gimmick);
  const noop = () => {};
  const themeCls = getThemeClasses(styleTheme);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
      onClick={onStart}
    >
      <div
        className={`animate-modal-enter w-full max-w-md rounded-3xl p-6 flex flex-col gap-5 ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-400/30">
              {t('mechanicGuideTitle', lang)} · {t('level', lang)} {level.label}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5">
              {t(level.chapterId, lang)}
            </h2>
          </div>
          <button
            onClick={onStart}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${themeCls.iconBtn}`}
            aria-label={t('close', lang)}
          >
            <X size={18} />
          </button>
        </div>

        {/* Visual Special-Block Preview Stage (100% Square Theme-Unified Tiles + Micro-animations) */}
        {samples.length > 0 ? (
          <div
            className={`w-full min-h-[120px] px-4 py-4 rounded-2xl ${themeCls.subSurface} ${
              samples.length >= 4
                ? 'grid grid-cols-4 gap-2 items-center'
                : 'flex items-center justify-center gap-7'
            }`}
          >
            {samples.map((s, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 min-w-0">
                <div className="w-12 h-12 shrink-0">
                  <GridCell
                    color={s.color}
                    special={s.special}
                    hp={s.hp}
                    styleTheme={styleTheme}
                    onClick={noop}
                    onMouseEnter={noop}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 text-center leading-tight line-clamp-2">
                  {t(s.labelKey, lang)}
                </span>
              </div>
            ))}
          </div>
        ) : level.gimmick === 'gravity' ? (
          <div
            className={`w-full min-h-[120px] px-4 py-4 rounded-2xl flex flex-col items-center justify-center gap-2.5 ${themeCls.subSurface}`}
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center text-emerald-500 dark:text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.22)]">
              <ArrowDown size={24} className="animate-gravity-arrow" />
            </div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 text-center leading-tight">
              {t('sample_gravity', lang)}
            </span>
          </div>
        ) : null}

        {/* Rules & Practical Tip */}
        <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <p className="font-bold text-slate-900 dark:text-white">
            {t(`${level.chapterId}_guide_main`, lang)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <span>{t(`${level.chapterId}_guide_tip`, lang)}</span>
          </p>
        </div>

        {/* Level Goals Summary */}
        <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-slate-200/70 dark:border-white/10 text-center font-mono tabular-nums">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('moves', lang)}
            </div>
            <div className="text-lg font-extrabold text-sky-600 dark:text-sky-400">
              {level.maxMoves}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
              <Crown size={12} className="text-amber-500" /> 1
            </div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              {level.targetScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
              <Crown size={12} className="text-amber-500 fill-amber-500" /> 3
            </div>
            <div className="text-lg font-extrabold text-amber-500 dark:text-amber-400">
              {(level.targetScore * 2).toLocaleString()}
            </div>
          </div>
        </div>

        <button
          onClick={onStart}
          className={`w-full min-h-[48px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all ${themeCls.primaryBtn}`}
        >
          {t('startChallenge', lang)}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default ChapterBriefingModal;
