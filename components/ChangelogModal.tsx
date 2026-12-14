import React, { useState } from 'react';
import {
  X,
  Sparkles,
  ScrollText,
  Crown,
  Compass,
  Palette,
  Check,
  History,
} from 'lucide-react';
import { StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import {
  LATEST_CHANGELOG_VERSION,
  CHANGELOG_SKIP_KEY,
  CHANGELOG_SESSION_KEY,
} from '../constants';

export { LATEST_CHANGELOG_VERSION, CHANGELOG_SKIP_KEY, CHANGELOG_SESSION_KEY };

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain?: boolean) => void;
  lang: 'zh' | 'en';
  styleTheme: StyleThemeId;
  showDontShowOption?: boolean;
}

const ChangelogModal: React.FC<ChangelogModalProps> = ({
  isOpen,
  onClose,
  lang,
  styleTheme,
  showDontShowOption = false,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const themeCls = getThemeClasses(styleTheme);

  const highlights = [
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '無限模式 10 萬分+ 難度平緩重調 × 兩消寒冰不再暴衝'
          : 'Rebalanced Infinite Mode 100k+ Curve · Fair Frost Pacing',
      desc:
        lang === 'zh'
          ? '將 10 萬分起算的雙消寒冰產生間隔拉寬為 15 → 13 → 11 → 10 → 9 步、同步下調盤面寒冰上限（10萬僅 1 顆），並保護中央 4×4 區域與擁擠時僅補充破岩彈或稜鏡，不再前期暴死！'
          : 'Widened Frost spawn intervals across 100k-500k stages, lowered max Frost caps (max 1 at 100k), protected the 4×4 core, and switched crowded boards to Prism/Bomb relief.',
    },
    {
      icon: Sparkles,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '3 塊連續可解演算發牌引擎 × 告別前期多大型方塊卡死'
          : 'True 3-Piece Sequential Solvable Dealer · Zero Mega-Block Floods',
      desc:
        lang === 'zh'
          ? '每次發放 3 顆方塊皆會實際模擬盤面消行後是否能依序全數放下，搭配每組格數總和上限與大型方塊數量控管，再也不會莫名塞滿無法消解的手牌！'
          : 'Every 3-piece deal now verifies a full sequential placement solution (accounting for line clears) alongside strict cell-count budgets so runs never end from unfair RNG.',
    },
    {
      icon: Palette,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/35',
      title:
        lang === 'zh'
          ? '手機版大廳與遊玩排版徹底重整 × 寬敞順手不擁擠'
          : 'Airy Mobile Home & Game Layout Redesign',
      desc:
        lang === 'zh'
          ? '大廳頂欄改採清晰雙層結構並完整露出星願券，每日挑戰與轉蛋卡片於窄螢幕整齊折行；遊玩時方塊托盤緊貼棋盤下方更順手，寵物、棋盤與道具留白更舒適。'
          : 'Two-row mobile home bar prevents icon crowding, responsive banner stacking cleans up cards, and the piece tray sits directly under the calibrated board.',
    },
    {
      icon: Crown,
      accent: 'text-pink-500',
      bg: 'bg-pink-500/15 border-pink-400/35',
      title:
        lang === 'zh'
          ? '承襲 v0.7.4：2026 寵物自然動態、酷洛米睫毛與 6 大獎球扭蛋機'
          : 'Includes v0.7.4: Natural 2026 Pets, Kuromi Lashes & 6-Sphere Gachapon',
      desc:
        lang === 'zh'
          ? '保留 2026 典藏雙圓眼待機切單邊笑眼、酷洛米精緻雙睫毛、酷企鵝自然右望回正、6 顆純獎品大扭蛋球單旋鈕與全部 14 款主題專屬動態背景特效！'
          : 'Keeps open-eye-to-wink 2026 pets, crisp Kuromi lashes, Badtz-Maru eye glance, 6 large prize-only capsules, SR+ tiers, and all 14 live themed backdrops.',
    },
  ];

  const handleConfirmClose = () => {
    onClose(dontShowAgain);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3.5 sm:p-5"
      onClick={handleConfirmClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-lg max-h-[88dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Large Top-Right Close Button */}
        <button
          onClick={handleConfirmClose}
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition-all ${themeCls.iconBtn}`}
          aria-label={t('close', lang)}
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 pr-16 sm:pr-20 border-b border-slate-200/80 dark:border-white/10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-300 text-xs font-mono font-extrabold mb-2">
            <Sparkles size={13} />
            <span>{LATEST_CHANGELOG_VERSION}</span>
            <span>·</span>
            <span>{t('changelogBadge', lang)}</span>
          </div>
          <h2 className={`text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 ${themeCls.displayFont}`}>
            <ScrollText size={22} className="text-sky-500 shrink-0" />
            <span>{t('changelogTitle', lang)}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('changelogSubtitle', lang)}
          </p>
        </div>

        {/* Scrollable Update Notes */}
        <div className="flex-1 overflow-y-auto visible-scrollbar px-5 sm:px-6 py-4 space-y-3">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className={`p-3.5 sm:p-4 rounded-2xl flex items-start gap-3.5 ${themeCls.subSurface}`}
              >
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.bg}`}
                >
                  <Icon size={21} className={item.accent} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300/90 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Previous Version Compact Summary */}
          <div className="pt-2 px-1 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
            <History size={14} className="shrink-0 mt-0.5 opacity-70" />
            <span>
              <strong className="font-mono text-slate-700 dark:text-slate-300">v3.0.0</strong> ·{' '}
              {lang === 'zh'
                ? '極速無確認拖放、Hold 暫存、Fever ×1.5 超載爆發、全清獎池與每日全球同盤挑戰。'
                : 'Instant zero-confirm drag-and-drop, Hold vault, Fever ×1.5 overdrive, Perfect Clear & Daily Challenge.'}
            </span>
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col gap-3">
          {showDontShowOption && (
            <button
              type="button"
              onClick={() => setDontShowAgain((v) => !v)}
              className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              <span
                className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                  dontShowAgain
                    ? 'bg-sky-500 border-sky-500 text-white'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {dontShowAgain && <Check size={11} strokeWidth={3} />}
              </span>
              <span>{t('changelogDontShowAgain', lang)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirmClose}
            className={`w-full min-h-[50px] rounded-2xl font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${themeCls.primaryBtn}`}
          >
            <span>{t('changelogEnterBtn', lang)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangelogModal;
