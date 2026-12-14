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
          ? '全新獨立「三麗鷗星願轉蛋機館」× 官方全明星合體典藏賞'
          : 'Dedicated Sanrio Capsule Pavilion · All-8 Stars Collector Set',
      desc:
        lang === 'zh'
          ? '轉蛋升格為獨立頁面與官方 8 角色大合照背景，新增轉動搖桿與扭蛋開殼特效！8 位角色專屬稱號全數鑲框升級；集齊全 8 套即送「三麗鷗星耀全明星」七彩稜鏡稱號、典藏背景、珠光金盤與 8 角 Blink 方塊！'
          : 'Full-page capsule pavilion with official 8-hero backdrop, animated crank & capsule pop! Framed Sanrio titles, plus unlock the All-8 Stars Prism Collector Title, backdrop, board & tiles!',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '官方獎勵信箱登場：前 10 先驅補發 + 世界一／二／三通關豪禮！'
          : 'Official Reward Mailbox · Top-10 Pioneer & World 1–3 Clear Rewards',
      desc:
        lang === 'zh'
          ? '頂部新增信箱紅點與自動領獎提醒！B10-000001～000010 先驅帳號直接補發金色鑲框稱號「星海開拓先驅」+ 10 張星願券；通關世界一／二／三加贈 3/4/5 張星願券、3000/4000/5000 金幣與全道具各 3/4/5 個；每日簽到每月平均贈送 5 張星願券！'
          : 'Top bar mailbox with unread alerts! Top-10 pioneers receive the Gold-Framed Pioneer Title + 10 tickets; World 1/2/3 clears grant 3/4/5 tickets, 3k/4k/5k coins & all power-ups! Daily check-in awards 5 tickets/month!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '主線 100 關專屬獨立棋盤幾何 × 無道具 2–3 星硬派高挑戰平衡'
          : '100 Unique Hand-Crafted Level Layouts · Tool-Free 2★–3★ Rebalance',
      desc:
        lang === 'zh'
          ? '全面消除障礙物擺放雷同！第 1～100 關各自擁有專屬命名陣型與獨特盤面節奏；2 星與 3 星分數門檻依世界階梯倍增，不靠道具多嘗試 5～10 局同樣能熱血達標！'
          : 'Every stage 1–100 now features a distinct named geometric layout! Steeped 2★–3★ thresholds double the challenge cleanly while staying achievable without tools!',
    },
    {
      icon: Palette,
      accent: 'text-indigo-500',
      bg: 'bg-indigo-500/15 border-indigo-400/35',
      title:
        lang === 'zh'
          ? '衣櫃／金幣商店／個人稱號徹底分家 × 人魚漢頓細節修復'
          : 'Clean Wardrobe · Coin Shop · Profile Titles & Hangyodon Polish',
      desc:
        lang === 'zh'
          ? '衣櫃純粹專注造型搭配、金幣商店獨立管理金幣道具與基礎主題、稱號移入個人檔案裝備（一鍵換裝不再覆蓋稱號）；並修正人魚漢頓微笑露白孔瑕疵與全面校準冒險／無限卡片色系！'
          : 'Wardrobe handles pure cosmetics, Coin Shop handles gold-coin purchases, Titles move to Profile (never overwritten by 1-click sets), Hangyodon smile white holes fixed & mode card palettes harmonized!',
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
