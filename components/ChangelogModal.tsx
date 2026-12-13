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
          ? '精準修復三麗鷗眼部圖層（美樂蒂・人魚漢頓大頭 × 酷企鵝拉下眼皮寵物）'
          : 'Surgical Eye Fixes — My Melody & Hangyodon Heads × Badtz-Maru Pet',
      desc:
        lang === 'zh'
          ? '完整修復美樂蒂大頭眼底殘影、人魚漢頓眼球黑框裁切，並為酷企鵝招牌「拉左下眼皮」挑釁動作量身打造貼合輪廓的眨眼與笑眼圖層，絕不再遮蓋粉色下眼皮！同時升級全部 8 位角色方塊為 Retina 256px 質感貼紙與 Full HD 1080p 官方原版世界背景。'
          : 'Fixed My Melody head oval eyes, Hangyodon crisp circular eye rings, and custom contour-fitted blink/happy overlays for Badtz-Maru’s iconic pulled-down pink lower eyelid — plus Retina 256px tiles and Full HD 1080p official Sanrio world backdrops!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '棋盤方塊自主靈動張望 × 托盤拖曳眼神追隨分層體驗'
          : 'Autonomous Board Idle Gaze × Live Pointer Gaze on Tray & Pet',
      desc:
        lang === 'zh'
          ? '底部待選區、拖曳中的方塊與角落陪伴寵物保留絲滑追隨手勢眼神，而放到棋盤上的角色大頭方塊改為各自錯開節奏的可愛自主東張西望與自然眨眼，整座棋盤生動療癒不雜亂！'
          : 'Tray/dragged pieces and the corner pet keep responsive pointer gaze, while placed board heads now look around gently on organic staggered idle rhythms and blink naturally.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '紫檀鎏金木魚大升級 × 織錦軟墊・祥雲雕紋・禪心連叩光環'
          : 'Luxury Lacquered Rosewood Wooden Fish × Brocade Cushion & Zen Flow',
      desc:
        lang === 'zh'
          ? '全新精雕紫檀木魚搭配刺繡織錦軟墊、24K 金漆祥雲浮雕、紅金流蘇木魚槌與叩擊雙重金色聲波漣漪，連續叩擊還會觸發「心靜連叩」與「佛光普照」視覺回饋！'
          : 'Rebuilt the Wooden Fish with lacquered rosewood shading, embroidered crimson-gold cushion, auspicious cloud gold relief, tasseled mallet, dual golden soundwaves & Zen combo rhythm.',
    },
    {
      icon: Palette,
      accent: 'text-rose-500',
      bg: 'bg-rose-500/15 border-rose-400/35',
      title:
        lang === 'zh'
          ? '全新 Bug 回報建議箱 × 開發者專屬雲端後台'
          : 'Player Bug Report Box × Developer Cloud Admin Inbox',
      desc:
        lang === 'zh'
          ? '登入頁、首頁與設定頁皆可直接回報畫面異常或建議（自動附帶非個資版本與裝置參數），開發者登入後可於專屬後台即時篩選、備註並追蹤修復狀態！'
          : 'Submit bugs or suggestions from Login, Home, or Settings with auto-attached diagnostics; verified developers can triage, add notes, and manage statuses live in the Dev Admin Inbox.',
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
