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
          ? '8 位陪伴寵物像素對齊重繪 × 氣泡零壓字 × 專屬溫和被動技能登場'
          : 'Pixel-Aligned 8 Pet Eyes × Zero-Overlap Bubbles × 8 Gentle Passive Skills',
      desc:
        lang === 'zh'
          ? '人魚漢頓、帕恰狗、大耳狗等全 8 位寵物眨眼／笑眼依頭部傾斜角度逐像素重製（徹底消除白邊與偏移），取消過快的跟隨滑鼠眼神；大耳狗放大並強化線條清晰度；首頁與遊玩區對話框皆改為不遮擋、不裁切設計，並新增 8 種不破壞平衡的可愛被動技能與點擊愛心互動！'
          : 'Rebuilt all 8 pets’ blink & happy eyes pixel-aligned to each head tilt, enlarged & sharpened Cinnamoroll, removed overly fast mouse eye-tracking, fixed all speech bubble clipping/overlap, and added 8 balanced passive companion skills + heart-burst petting!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '電腦版滑鼠拖曳與點放吸附精準度全面修復'
          : 'Precision Desktop Mouse Drag & Click Placement Fix',
      desc:
        lang === 'zh'
          ? '徹底修正電腦版右側托盤高度誤觸取消判定、點擊方塊留白處導致吸附位移 2~3 格、以及懸停預覽與點擊落子基準不一致的問題，現在滑鼠指哪就精準吸哪！'
          : 'Fixed desktop right-sidebar cancel-zone false positives, centered mouse grab anchor across scale ratios, and unified hover preview + click-to-place snapping with crisp precision hysteresis.',
    },
    {
      icon: Palette,
      accent: 'text-indigo-500',
      bg: 'bg-indigo-500/15 border-indigo-400/35',
      title:
        lang === 'zh'
          ? '極境星雲方塊全面進化：立體光暈土星・黃金星辰・紫晶彎月・流星彗星'
          : 'Cosmic Nebula Blocks: Glowing Planets, Golden Stars, Moons & Comets',
      desc:
        lang === 'zh'
          ? '星雲主題方塊從幾何晶塊升級為 2× 超採樣 Retina 宇宙星體造型——土星環星球、八芒光輝金星、紫晶新月與玫瑰藍彗星，搭配星光消行掃光帶特效超夢幻！'
          : 'Upgraded Nebula blocks to Retina 256×256 die-cut Saturn planets, golden faceted stars, amethyst crescent moons & blazing comets paired with luminous line-clear starlight sweep ribbons.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '消行星光掃光帶 × 摸寵物愛心互動'
          : 'Line-Clear Starlight Sweep Ribbons & Petting Heart Bursts',
      desc:
        lang === 'zh'
          ? '每當整行／整列消除時，盤面將瞬間劃過純 GPU 加速星光流光帶；點擊陪伴寵物會冒出角色專屬配色愛心並觸發可愛應援語錄！'
          : 'Clearing rows or columns now fires GPU-only luminous starlight sweep ribbons across the board, while tapping your companion launches colored affection hearts!',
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
