import React from 'react';
import { LevelConfig, SpecialCellType } from '../types';
import GridCell from './GridCell';
import { Crown, Sparkles, ArrowRight, X, ArrowDown } from 'lucide-react';
import { t } from '../utils/translations';

interface ChapterBriefingModalProps {
  level: LevelConfig | null;
  isOpen: boolean;
  lang: 'zh' | 'en';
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
  onStart,
}) => {
  if (!isOpen || !level) return null;

  const samples = getBriefingSamples(level.gimmick);
  const noop = () => {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onStart}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {t('mechanicGuideTitle', lang)} · {t('level', lang)} {level.label}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {t(level.chapterId, lang)}
            </h2>
          </div>
          <button
            onClick={onStart}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label={t('close', lang)}
          >
            <X size={18} />
          </button>
        </div>

        {/* Uniform Visual Mechanic Preview Stage (consistent height & alignment across all chapters) */}
        {samples.length > 0 ? (
          <div
            className={`w-full min-h-[112px] px-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/5 ${
              samples.length >= 4
                ? 'grid grid-cols-4 gap-2 items-center'
                : 'flex items-center justify-center gap-6'
            }`}
          >
            {samples.map((s, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 min-w-0">
                <div className="w-11 h-11 shrink-0">
                  <GridCell
                    color={s.color}
                    special={s.special}
                    hp={s.hp}
                    onClick={noop}
                    onMouseEnter={noop}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight line-clamp-2">
                  {t(s.labelKey, lang)}
                </span>
              </div>
            ))}
          </div>
        ) : level.gimmick === 'gravity' ? (
          <div className="w-full min-h-[112px] px-4 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/5 flex flex-col items-center justify-center gap-2">
            <div className="w-11 h-11 rounded-[6px] bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ArrowDown size={22} />
            </div>
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight">
              {t('sample_gravity', lang)}
            </span>
          </div>
        ) : null}

        {/* Rules & Practical Tip */}
        <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <p className="font-semibold text-slate-900 dark:text-white">
            {t(`${level.chapterId}_guide_main`, lang)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <span>{t(`${level.chapterId}_guide_tip`, lang)}</span>
          </p>
        </div>

        {/* Level Goals Summary */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 dark:border-white/10 text-center font-mono tabular-nums">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('moves', lang)}
            </div>
            <div className="text-base font-bold text-indigo-600 dark:text-indigo-400">
              {level.maxMoves}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
              <Crown size={11} className="text-amber-500" /> 1
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {level.targetScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
              <Crown size={11} className="text-amber-500 fill-amber-500" /> 3
            </div>
            <div className="text-base font-bold text-amber-600 dark:text-amber-400">
              {(level.targetScore * 2).toLocaleString()}
            </div>
          </div>
        </div>

        <button
          onClick={onStart}
          className="w-full min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          {t('startChallenge', lang)}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default ChapterBriefingModal;
