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
          ? '100% 三麗鷗日本官網正版素材全制霸（正臉可動眼頭像 × 官方搭檔 × 官方徽記）'
          : '100% Official Sanrio Japan Art — Moving-Eye Heads, Friends & Emblems',
      desc:
        lang === 'zh'
          ? '深入對接三麗鷗日本官網正版圖組！全部 8 位頭像重新精修為圓潤端正不歪斜的可動眼造型（支援眼神跟隨、錯開眨眼與消行笑眼），代表方塊全面替換為官方原版好夥伴與專屬徽記（牛奶・肉桂捲・彼安諾・巴庫・愛心骷髏・馬芬・官方布丁狗焦糖布丁・皮奇三兄弟・小百合・魚板・泰尼查姆・原版正立紅蝴蝶結・波奇鱷魚・XO）！'
          : 'Sourced 100% official Sanrio Japan artwork across all 8 characters: studio-rounded moving-eye heads paired with official friends & signature emblems (Milk, Cinnamon Roll, Piano, Baku, Heart Skull, Muffin, Official Pudding, Piichans, Sayuri, Narutomaki, Tiny Chum, Bow, Pochi & XO)!',
    },
    {
      icon: Palette,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '正版三麗鷗日本官方世界主題背景 × 原生防破圖極速預載引擎'
          : 'Official Sanrio Japan World Backdrops × Zero-Broken-Image Engine',
      desc:
        lang === 'zh'
          ? '8 款三麗鷗角色動態背景全面採用日本官網原版無縫底紋標誌、官方白線角色剪影與角落好夥伴精心構築，搭配原生 HTML 圖片預載與自動重試機制，手機與電腦一律正版高質感秒開不破圖！'
          : 'All 8 Sanrio backdrops now use official Sanrio Japan seamless motif patterns, character line-art silhouettes & corner friends, backed by native eager HTML <img> preloading and auto-retry!',
    },
    {
      icon: Smartphone,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/30',
      title:
        lang === 'zh'
          ? '星願輪盤 12 點鐘精準對齊指針 × 純粹 2D 零殘影手感'
          : 'Pinpoint 12-O’Clock Roulette Alignment & Zero-Smudge 2D Board',
      desc:
        lang === 'zh'
          ? '修復轉盤旋轉曲線與角度校準，得獎格正對上方指針高亮顯示且不再提前改字；純粹 2D 棋盤搭零重影拖放，手機與電腦同樣銳利順滑。'
          : 'Fixed roulette CSS curve & angle math so won prizes stop dead-center beneath the top pointer needle, paired with crisp pure-2D zero-smudge dragging.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '自由模組混搭衣櫃 × 親民每日星願券任務'
          : 'Modular Cosmetic Mixer & Daily Star Ticket Missions',
      desc:
        lang === 'zh'
          ? '動態背景・風格棋盤・角色方塊・Live2D 寵物四件自由分開配搭；每天解簡單任務或 800 金幣兌換穩定拿券！'
          : 'Mix & match any Backdrop, Board, Inlaid Blocks & Live2D Pet independently while earning steady tickets via daily tasks.',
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
