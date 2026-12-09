import React, { useState } from 'react';
import {
  X,
  Sparkles,
  ScrollText,
  Crown,
  Compass,
  Palette,
  Smartphone,
  Check,
  History,
} from 'lucide-react';
import { StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';

export const LATEST_CHANGELOG_VERSION = 'v2.2.0';
export const CHANGELOG_SKIP_KEY = `blockfit-changelog-skip-${LATEST_CHANGELOG_VERSION}`;
export const CHANGELOG_SESSION_KEY = `blockfit-changelog-seen-${LATEST_CHANGELOG_VERSION}`;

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
      icon: Smartphone,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '全新儀式感登入頁與手機簡潔排版'
          : 'Ceremonial Login Screen & Airy Mobile Layout',
      desc:
        lang === 'zh'
          ? '獨立啟動登入大廳搭配更新日誌入口；手機主畫面精簡收斂為一屏直覺操作，告別擁擠感。'
          : 'Dedicated entry hall with quick changelog access and a spacious one-screen mobile home hub.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '主線 100 關無道具三星循序漸進重構'
          : '100-Level Fair Itemless 3-Crown Rebalance',
      desc:
        lang === 'zh'
          ? '新增放置得分（每格 +30）、2 步連擊寬限節奏、炸彈／虛空重生與第 9 章重力連鎖，全關卡無道具皆可三星。'
          : 'Added placement points (+30/cell), 2-move rhythm combo grace, dynamic tile respawns, and gravity cascades.',
    },
    {
      icon: Compass,
      accent: 'text-violet-500',
      bg: 'bg-violet-500/15 border-violet-400/30',
      title:
        lang === 'zh'
          ? '10 件互動式博物館紀念品'
          : '10 Interactive Kinetic Museum Souvenirs',
      desc:
        lang === 'zh'
          ? '輕觸展台文物觸發專屬動畫與音效——黃金羅盤磁針慣性旋轉、時光沙漏 180° 翻轉、大師皇冠金芒綻放！'
          : 'Tap unlocked relics for custom physics & audio—magnetic compass needle spin, 180° hourglass flip, and more!',
    },
    {
      icon: Palette,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/30',
      title:
        lang === 'zh'
          ? '玩具盒街機風與三大全域換裝主題'
          : 'Toybox Arcade Style & 3 Unified Themes',
      desc:
        lang === 'zh'
          ? '每次進入隨機炫彩 Block10 Logo、24K 純金金幣，購買切換主題將同步更換所有方形積木與介面材質。'
          : 'Random prism Block10 logo on every visit, 24K gold coins, and unified square-tile material themes.',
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
              <strong className="font-mono text-slate-700 dark:text-slate-300">v2.1.0</strong> ·{' '}
              {lang === 'zh'
                ? '全服跨裝置排行榜、專屬 ID 好友系統、禪意敲木魚與在線 120 分鐘道具獎勵。'
                : 'Global cross-device leaderboard, Player ID friends system, Zen Wooden Fish & 120-min online rewards.'}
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
