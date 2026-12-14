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
          ? '全新獨立「陪伴角色造型館」× 支援未來更多角色＆各別換裝'
          : 'Dedicated Companion Costume Studio · Built for Future Drops',
      desc:
        lang === 'zh'
          ? '將陪伴寵物從衣櫃獨立升級為專屬造型館：支援每位角色分開配對造型、現場測試「自然動態 / 單邊眨眼 / 開心慶祝」表情，並預留系列分類與未來角色擴充欄位（造型不影響技能）。'
          : 'Brand-new dedicated Companion Studio featuring per-character skin selection, a live expression tester, and extensible series roster built for upcoming companion drops!',
    },
    {
      icon: Sparkles,
      accent: 'text-violet-500',
      bg: 'bg-violet-500/15 border-violet-400/35',
      title:
        lang === 'zh'
          ? '2026 典藏表情 100% 官網還原「單邊眨眼」× 人魚漢頓／酷企鵝徹底重製'
          : '100% Website-Faithful Single-Eye Winks · Rebuilt Hangyodon & Badtz-Maru',
      desc:
        lang === 'zh'
          ? '大耳狗、布丁狗、帕恰狗、酷洛米、Hello Kitty 完整採用官網一睜一眨原畫並以單邊眨眼取代假笑眼；人魚漢頓徹底重製保留白眼球原版微笑弧線；酷企鵝修正白邊並新增酷帥單邊眨眼！'
          : 'Cinnamoroll, Purin, Pochacco, Kuromi & Hello Kitty keep official website winking poses with natural single-eye blinks; Hangyodon keeps glossy white eyeballs with authentic smile arcs; Badtz-Maru gains a sleek single-eye wink!',
    },
    {
      icon: Compass,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '承襲 v0.7.2：全明星方塊 1/8 均等機率 × 無限每 10 萬分進階'
          : 'Includes v0.7.2: Equal 1/8 Collector Blocks & 100k Infinite Scaling',
      desc:
        lang === 'zh'
          ? '裝備全明星典藏方塊即享 8 位角色精準 1/8 均等出塊機率；無限模式移除賽季與 Tier 分階標籤，在 10 萬分前純粹衝高分，自 10 萬分起每 10 萬分逐步加入特殊元素。'
          : 'All-Stars Collector Blocks deal every character at an exact uniform 1/8 rate, while Infinite Mode escalates every 100,000 points with a clean Tier-free HUD.',
    },
    {
      icon: Palette,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '精簡優化細節：修正桌機／手機「★2026」標籤裁切＆實境扭蛋機'
          : 'UI Polish: Unclipped ★2026 Badge · Luxury Gachapon Cabinet',
      desc:
        lang === 'zh'
          ? '微調遊戲角落與大廳寵物的「★2026」典藏徽章定位避免邊緣裁切，完整保留 14 顆實體物理滾動扭蛋機、官方信箱與主線 100 關獨立幾何陣型。'
          : 'Fixes ★2026 badge framing across mobile/desktop perches while keeping the 14-capsule Gachapon machine, Mailbox & 100 unique stages.',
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
