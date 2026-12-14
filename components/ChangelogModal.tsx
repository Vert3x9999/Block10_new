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
      icon: Crown,
      accent: 'text-pink-500',
      bg: 'bg-pink-500/15 border-pink-400/35',
      title:
        lang === 'zh'
          ? '2026 官方肖像大賞限定！三麗鷗 8 角「典藏陪伴寵物新造型」'
          : '2026 Sanrio Ranking Collector Edition Companion Pet Costumes',
      desc:
        lang === 'zh'
          ? '依據 2026 年三麗鷗肖像大賞與官方網站全新打造全 8 隻陪伴寵物典藏新造型（完整不裁切輪廓 + 眨眼／微笑動畫），技能效果維持不變，可在主題衣櫃自由切換「經典原版 / 2026 典藏造型」！'
          : 'All 8 companion pets receive official 2026 Sanrio Character Ranking costumes with full uncropped art and natural blink/happy animations (skills unchanged, switchable anytime in Theme Wardrobe)!',
    },
    {
      icon: Sparkles,
      accent: 'text-violet-500',
      bg: 'bg-violet-500/15 border-violet-400/35',
      title:
        lang === 'zh'
          ? '三麗鷗全明星「典藏方塊」全 8 角 1/8 均等機率登場'
          : 'Equal 1/8 Character Probability for Sanrio All-Stars Collector Blocks',
      desc:
        lang === 'zh'
          ? '裝備「三麗鷗 8 角典藏方塊」時，改為均等洗牌抽色機制，每位三麗鷗角色皆以精準 1/8 (12.5%) 機率平均出現，手牌不再偏重單一角色！'
          : 'Equipped All-Stars Collector Blocks now draw from a balanced 8-character shuffle bag so every Sanrio character appears with an exact uniform 1/8 (12.5%) rate!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '無限模式每 10 萬分平滑進階 × 零分階標籤的極簡純淨介面'
          : 'Infinite Mode Escalates Every 100,000 Points · Ultra-Clean HUD',
      desc:
        lang === 'zh'
          ? '移除多餘的階級欄位與分階標籤！無限模式在 10 萬分前保持純粹經典節奏讓大家盡情衝高分，自 10 萬分起每突破 10 萬分逐步加入寒冰、稜鏡、虛空、岩柱、破岩彈與重力波（50 萬分封頂保持公平可解）。'
          : 'Clean HUD with zero tier clutter! Play pure classic rhythm up to 99,999 points, then unlock Frost, Prism, Void, Stone, Bomb & Gravity milestones cleanly every +100,000 points.',
    },
    {
      icon: Palette,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '測試期間排行榜全面純淨重置 · 承襲實境扭蛋機與 100 關陣型'
          : 'Clean Leaderboard Reset · Includes Gachapon Cabinet & 100 Unique Stages',
      desc:
        lang === 'zh'
          ? '移除測試期間賽季分頁，全面刷新全服排行榜讓玩家在公平新規則下重新競技；完整保留物理滾動扭蛋機、官方信箱與 100 關獨立幾何陣型！'
          : 'Strips temporary season tabs and resets the leaderboard cleanly for the new Infinite cadence while keeping the 14-capsule Gachapon machine, Mailbox & 100 unique stage formations!',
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
