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
  Trophy,
  Smartphone,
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
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '手機滑動與拖曳極致流暢化 × 60–120fps 零延遲跟手體驗'
          : 'Ultra-Smooth 60-120fps Mobile Drag & GPU Frame Optimization',
      desc:
        lang === 'zh'
          ? '移除典藏棋盤全區高耗能陰影重繪與過多離屏濾鏡、拖曳途中自動暫停背景與眨眼動畫將 GPU 全力讓給方塊跟手，並改採零延遲同步更新座標與非阻塞預覽。'
          : 'Removed expensive 60fps box-shadow repaints and drop-shadow filters, auto-pauses ambient animations during drags, and switches floating pieces to zero-lag synchronous transforms.',
    },
    {
      icon: Palette,
      accent: 'text-pink-500',
      bg: 'bg-pink-500/15 border-pink-400/35',
      title:
        lang === 'zh'
          ? '消除典藏與極光橫向分線 × 雙端面板與棋盤升級清透玻璃質感'
          : 'Seamless All-Stars Sky · Translucent Frosted UI on Mobile & PC',
      desc:
        lang === 'zh'
          ? '徹底修正典藏全明星與北歐極光頂部漸層遮罩斷線問題，並將全 14 款主題的棋盤、卡片與托盤框調整為高辨識度的半透明清透質感，完整呈現精美動態背景！'
          : 'Replaced abrupt linear aurora cutoffs with seamless radial washes and calibrated all 14 themes to airy translucent panels and boards so backdrop art shines cleanly underneath.',
    },
    {
      icon: Smartphone,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '手機版棋盤、陪伴寵物（88px）與托盤方塊全面放大重排'
          : 'Bigger Mobile Board, 88px Companion Pet & Plump Tray Pieces',
      desc:
        lang === 'zh'
          ? '放大手機棋盤上限、陪伴寵物（88px 起且微章不再遮臉）與托盤方塊比例（最高 30px 格寬），並保留最後一行順暢擺放與底部獨立「暫存」防誤觸設計。'
          : 'Enlarged mobile board footprint, companion perch (88px+ with clean ★2026 badge positioning), and chunky tray pieces alongside smooth Row-9 placement and isolated mobile Hold.',
    },
    {
      icon: Trophy,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/35',
      title:
        lang === 'zh'
          ? '承襲 v0.7.6：單一 ID 最高分排行、無限提速與 15 款原生直式背景'
          : 'Includes v0.7.6: 1-Record-Per-ID Leaderboard, Brisker Infinite & 15 Mobile 9:16 BGs',
      desc:
        lang === 'zh'
          ? '全服排行每位玩家僅保留單筆最高紀錄、無限模式溫和提速（1.22× → 1.52×）與破岩彈鎖定岩柱 3×3 範圍，搭配全 15 款 1080×1920 直式背景與 3 塊可解發牌。'
          : 'Keeps single-record-per-UID leaderboards, 1.22×–1.52× Infinite pacing, stone-adjacent Bombs, all 15 9:16 mobile backdrops, and 3-piece sequential solvability.',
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
