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
      icon: Sparkles,
      accent: 'text-pink-500',
      bg: 'bg-pink-500/15 border-pink-400/35',
      title:
        lang === 'zh'
          ? '日系精品實境扭蛋機全面重製 × 14 顆實體物理滾動特效'
          : 'Luxury Japanese Gachapon Cabinet · 60fps 14-Capsule Tumbling Physics',
      desc:
        lang === 'zh'
          ? '全新四層式實境扭蛋機造型：跑馬燈光點頂冠、鋁合金展示窗與攪拌輪葉、自動滑入投券槽、金屬雙翼旋鈕、Push 彈開落球口與開殼聚光特效；抽獎時 14 顆雙色晶透轉蛋會在機身內真實撞擊滾動！'
          : '4-tier Tokyo-boutique Gachapon cabinet with chase LED marquee, sliding ticket slot, 3D rotary crank, swinging PUSH flap & 14 physics-simulated tumbling capsules inside!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '無限模式「6 階主線元素動態演進」× 越玩越刺激但始終可解'
          : 'Infinite Mode 6-Tier Dynamic Escalation (Challenging & Fair)',
      desc:
        lang === 'zh'
          ? '無盡模式隨步數與分數從 Tier 1 循序演進至 Tier 6：依序加入寒冰、稜鏡、虛空、岩柱、破岩炸彈（3×3 爆破可擊碎岩柱！）與週期性重力墜落波；達到最難上限後依然保持可持續突破的公平平衡！'
          : 'Infinite Mode escalates across 6 tiers adding Frost, Prism, Void, Stone Pillars, Stone-Shattering Bombs & periodic Gravity Waves while preserving a solvable human skill ceiling!',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '全服排行榜公平刷新「S2 星界演進季」（S1 舊版保留封存查閱）'
          : 'Season 2 Fair Leaderboard Refresh · S1 Archive Preserved',
      desc:
        lang === 'zh'
          ? '配合全新高鑑別度無限模式玩法，全服榜單與個人最佳正式刷新進入「S2 星界演進季」，讓所有玩家在同一公平起跑線衝榜競技！右上角仍可切換回看 S1 封存榜單。'
          : 'Global top scores & personal bests cleanly reset into Season 2 for fair competition under the new Infinite rules, with S1 preserved in a read-only archive toggle.',
    },
    {
      icon: Palette,
      accent: 'text-indigo-500',
      bg: 'bg-indigo-500/15 border-indigo-400/35',
      title:
        lang === 'zh'
          ? '完整承襲 v0.7.0：全明星 8 角典藏賞 × 官方信箱 × 100 關獨立陣型'
          : 'Includes v0.7.0: All-8 Collector Set · Official Mailbox · 100 Unique Stages',
      desc:
        lang === 'zh'
          ? '包含三麗鷗 8 套集齊送虹彩全明星稱號與 8 角 Blink 方塊、Top-10 先驅＆世界 1–3 通關獎勵信箱、每日簽到月領 5 張星願券，以及主線 100 關各自獨立的幾何盤面！'
          : 'Includes the All-8 Stars prismatic reward set, Top-10 Pioneer & World 1–3 Mailbox jackpots, 5 monthly Check-In tickets, and 100 unique stage layouts.',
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
