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
      accent: 'text-sky-500',
      bg: 'bg-sky-500/15 border-sky-400/30',
      title:
        lang === 'zh'
          ? '六大 Blender 3D 典藏實景主題 × 雲朵大耳狗登場'
          : '6 Studio 3D Scenic Themes Featuring Cinnamon Cloud',
      desc:
        lang === 'zh'
          ? '全面升級實景光影場景與立體 3D 徽章：雲朵大耳狗、星河秘境、高科技機甲、中世紀聖殿騎士、紫禁黑金、玩具盒街機，衣櫃更支援一鍵背景即時預覽！'
          : 'Upgraded with bespoke 3D-rendered backdrops, custom sculpted block shaders & live Wardrobe preview: Cinnamon Cloud, Astral Nebula, Aegis Mecha, Royal Knight, Imperial Palace & Toybox!',
    },
    {
      icon: Smartphone,
      accent: 'text-emerald-500',
      bg: 'bg-emerald-500/15 border-emerald-400/30',
      title:
        lang === 'zh'
          ? '零確認極速直覺手感 × 智慧磁吸防誤放演算法'
          : 'Instant Zero-Confirm Placement & Precision Magnetic Physics',
      desc:
        lang === 'zh'
          ? '徹底移除繁瑣確認步驟！拖曳真正 1:1 跟隨指尖並於盤面精準磁吸定位，搭配置入音階微震、55ms 離指防滑與消行優先吸附。'
          : 'Removed clunky confirmation popups! Smooth 1:1 pointer tracking with board magnetic snapping, tactile snap-tick clicks, lift-drift guard, and line-clear tie-breakers.',
    },
    {
      icon: Crown,
      accent: 'text-amber-500',
      bg: 'bg-amber-500/15 border-amber-400/35',
      title:
        lang === 'zh'
          ? '2.5D 立體視角・Hold 暫存・Fever ×1.5・全清獎池'
          : '2.5D Tabletop Depth · Hold Vault · Fever ×1.5 · Perfect Clear',
      desc:
        lang === 'zh'
          ? '盤面內建一鍵 2.5D / 2D 切換、Hold 戰術交換槽（桌面支援 1/2/3・H・R・Z 熱鍵）、5 步 1.5 倍超載狀態與清盤 +5,000 分獎池！'
          : '1-tap 2.5D toggle, Hold Vault swap slot, 5-turn ×1.5 Fever overdrive, +5,000-pt Perfect Clear jackpot & desktop hotkeys (1/2/3, H, R, Z).',
    },
    {
      icon: Compass,
      accent: 'text-violet-500',
      bg: 'bg-violet-500/15 border-violet-400/30',
      title:
        lang === 'zh'
          ? '每日全球同盤 25 步挑戰 · 銅銀金三階獎勵'
          : 'Daily Global Seeded 25-Move Challenge & Medals',
      desc:
        lang === 'zh'
          ? '每日同步全球種子開局與發牌序列，挑戰銅/銀/金獎牌、連勝天數與豐富金幣獎勵！'
          : 'Play the worldwide daily seeded board & deal sequence within 25 moves for Bronze/Silver/Gold medals and streaks.',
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
                ? '2.5D 立體盤面、Hold 暫存、Fever ×1.5 超載爆發、全清獎池與每日全球同盤挑戰。'
                : '2.5D tabletop depth, Hold vault, Fever ×1.5 overdrive, Perfect Clear & Daily Challenge.'}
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
