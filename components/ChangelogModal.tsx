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
          ? '2026 典藏寵物自然動態校準 × 酷洛米雙版本睫毛／酷企鵝右看回正'
          : '2026 Pet Expressions Fixed · Kuromi Eyelashes & Badtz-Maru Eye Glance',
      desc:
        lang === 'zh'
          ? '大耳狗、布丁狗、帕恰狗、酷洛米、Hello Kitty 改為「雙圓眼待機 → 自然切入官網單邊笑眼 → 對稱閉眼眨眼」；酷洛米經典與 2026 閉眼／笑眼皆補齊精緻雙睫毛並徹底消除遮蓋黑點；酷企鵝改為自然往右偷看一眼後回正，造型館同步移除測試按鈕。'
          : 'Single-wink 2026 pets now rest with open eyes before winking naturally; Classic & 2026 Kuromi feature crisp eyelashes cleanly without smudges; Badtz-Maru glances right smoothly; expression test controls removed.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '豪華 6 顆實境大扭蛋球 × 單一旋鈕操控 × 稱號 SR 起跳分級'
          : '6 Big Real Prize Capsules · Single Crank Control · SR-Up Rarity',
      desc:
        lang === 'zh'
          ? '扭蛋艙改採純粹 6 顆大尺寸實體獎球（零填充廢球）、整合為單一鍍鉻轉蛋旋鈕消除重複按鈕，並自「應援典藏稱號」起依序分級為 SR → SSR → UR → 1% LR！'
          : 'Capsule chamber now tumbles only the remaining large real prize spheres, unified into a single rotary crank console with clear N / R / SR (Title) / SSR / UR / 1% LR tiers.',
    },
    {
      icon: Palette,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '14 款全主題專屬動態背景特效實裝 × 電腦／手機雙端活現'
          : 'Bespoke Live Backdrop Effects Upgraded Across All 14 Themes',
      desc:
        lang === 'zh'
          ? '全面檢查並升級所有 14 款主題背景（飄雲、落櫻、小蝙蝠與紫光、海底泡泡與水波光束、北極雪花極光、京都茶霧落葉、霓虹閃電、流星星海等），電腦與手機遊玩皆流暢低耗電！'
          : 'Every single theme now drives lightweight GPU ambient effects visible on both desktop and mobile.',
    },
    {
      icon: Compass,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/35',
      title:
        lang === 'zh'
          ? '永久清除重置前雲端舊分數 × 修正後台「最高 X 分」顯示順序'
          : 'Clean Post-Reset Records Across Accounts & Natural Score Labels',
      desc:
        lang === 'zh'
          ? '開發者 Google 帳號監控、好友榜與編號查詢全面過濾重置前舊紀錄，新增「清除舊紀錄」按鈕並修正中文「最高 X 分」排版語序。'
          : 'Pre-reset cloud scores are cleanly excluded and purgeable across Admin Accounts, Friends, and Search.',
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
