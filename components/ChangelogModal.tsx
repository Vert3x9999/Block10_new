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
          ? '美樂蒂・凱蒂貓・酷洛米完美圓潤完整大頭 × 酷企鵝柔順眨眼 × 1:1:1 均勻發牌'
          : 'Unbroken Official Heads × Subtle Badtz Blink × Exact 1:1:1 Tile Balance',
      desc:
        lang === 'zh'
          ? '美樂蒂、凱蒂貓與酷洛米頭像全面替換為無接縫完整輪廓與微笑嘴巴；移除酷企鵝突兀半眨眼條紋改為柔順閉眼；每次三格發牌嚴格 1:1:1 均勻分配「角色大頭・官方搭檔・專屬徽記」，不再滿盤重複！'
          : 'Rebuilt My Melody, Hello Kitty & Kuromi heads with unbroken outlines and smiles, refined Badtz-Maru’s blink smoothly, and balanced every 3-piece deal 1:1:1 across Head, Friend & Emblem!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '托盤與手機端靜止眼神專注遊玩 × 手機放大棋盤與不遮擋陪伴寵物'
          : 'Calm Fixed Tray & Mobile Eyes × Larger Unobstructed Pet & Board',
      desc:
        lang === 'zh'
          ? '托盤內與手機端棋盤的角色眼睛固定居中（僅保留自然眨眼與消行笑眼）；陪伴寵物全面移出棋盤放置區外並升級放大展示，手機棋盤同步放大更順手！'
          : 'Tray & mobile board eyes stay cleanly centered (blink + happy clear only), while companion pets now perch larger completely outside the placement grid and tray.',
    },
    {
      icon: Palette,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/35',
      title:
        lang === 'zh'
          ? '5 款原生主題 1080p 美術背景全面重繪 × 5 種截然不同方塊工藝'
          : '5 Redesigned 1080p Native Theme Worlds × 5 Distinct Block Crafts',
      desc:
        lang === 'zh'
          ? '玩具盒工坊、北歐峽灣、京都抹茶茶庭、阿瑪菲海岸落日、極境深空觀測站 5 大背景全數高質感重繪，方塊材質同步區隔為立體積木圓粒、北歐雕刻霧框、京都釉面和菓圓磚、落日琉璃光帶與深空霓虹黑曜晶塊！'
          : 'All 5 native backdrops redesigned at 1920x1080 alongside 5 unmistakable physical block crafts: Studded Toy Brick, Carved Nordic Slate, Glazed Kyoto Pebble, Sunset Sea-Glass & Obsidian Nebula Crystal.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '經典原味木魚外型回歸 × Bug 回報與開發者雲端後台'
          : 'Authentic Classic Wooden Fish Silhouette × Bug Report & Dev Inbox',
      desc:
        lang === 'zh'
          ? '木魚重繪為經典一眼認出的水滴開口樟木造型並保留金色聲波連叩特效；登入頁、首頁與設定皆內建 Bug 回報箱與開發者後台！'
          : 'Redesigned the Wooden Fish to the unmistakable classic teardrop camphor-wood silhouette with golden soundwaves, alongside the full Bug Report & Developer Admin Inbox.',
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
