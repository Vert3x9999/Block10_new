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
      icon: Compass,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/35',
      title:
        lang === 'zh'
          ? '電腦端 × 手機端即時跨裝置進度統一（含進行中對局與穿搭！）'
          : 'Unified PC & Mobile Real-Time Cloud Sync (Matches, Themes & More)',
      desc:
        lang === 'zh'
          ? '新增跨裝置雲端即時同步系統：同一帳號在電腦與手機登入後，關卡皇冠、金幣道具、抽獎進度、已解鎖外觀、配戴稱號、每日挑戰與進行中棋盤都會自動無損合併同步，帳號面板亦支援「立即同步」！'
          : 'Added live cross-device cloud sync: campaign crowns, coins, gacha pools, unlocked cosmetics, equipped title, daily streaks, and active 10×10 board sessions seamlessly stay unified across PC & Mobile!',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '全新「專屬稱號」裝備系統上線'
          : 'Brand-New Equipable Player Titles System',
      desc:
        lang === 'zh'
          ? '衣櫃新增「專屬稱號」分頁（亦可從帳號卡片一鍵前往），收錄 8 款三麗鷗輪盤典藏稱號與 4 款免費／里程碑稱號，裝備後即於大廳頂欄與個人檔案酷炫展示！'
          : 'Equip any of 8 Sanrio Star-Wheel collector titles + 4 milestone titles in the new Wardrobe Titles tab or Account modal, proudly displayed beside your name in the lobby and profile.',
    },
    {
      icon: Sparkles,
      accent: 'text-pink-500',
      bg: 'bg-pink-500/15 border-pink-400/35',
      title:
        lang === 'zh'
          ? '三麗鷗已擁有套裝「一鍵換裝」（大廳外面＆衣櫃首頁皆可！）'
          : '1-Click Full-Set Equip for Owned Sanrio Themes (Lobby & Wardrobe)',
      desc:
        lang === 'zh'
          ? '大廳新增「已擁有套裝・一鍵換裝」快速切換列，且衣櫃首頁「套裝主題」同步整併 8 位三麗鷗聯名套裝卡片，免再切四個分頁，點一下即把背景、棋盤、方塊、寵物與稱號一次換上！'
          : 'Added a sleek Home Lobby Quick-Switch bar plus Sanrio Full-Set cards right on Wardrobe tab 1—apply all owned Backdrop, Board, Blocks, Pet & Title parts in a single tap!',
    },
    {
      icon: Palette,
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/35',
      title:
        lang === 'zh'
          ? '極境星雲統一星辰方塊 × 亮色太陽／暗色月亮隱藏彩蛋'
          : 'Unified Nebula Star Blocks × Light-Mode Sun / Dark-Mode Moon Easter Egg',
      desc:
        lang === 'zh'
          ? '星雲主題方塊全面統一為多色立體光輝星辰寶石；更同步修復設定內的亮／暗色介面切換並植入日夜彩蛋——在「亮色介面」下星雲將化為燦爛太陽與金陽天穹，切換「暗色介面」則綻放銀月星海！'
          : 'Unified Nebula tiles into crisp faceted star gems and unlocked a Light/Dark Easter Egg: Light UI reveals a radiant Golden Sun sky & Sun tile, while Dark UI reveals a luminous Crescent Moon sky & Moon tile!',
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
