import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  ShoppingBag,
  Check,
  Sparkles,
  Sun,
  Moon,
  Lightbulb,
  RotateCcw,
  Shuffle,
  RotateCw,
  HeartPulse,
  ArrowRightLeft,
} from 'lucide-react';
import { Inventory, StyleThemeId } from '../types';
import { SHOP_PRICES } from '../constants';
import { STYLE_THEMES, getThemeClasses, mapThemeBlockColor, shadeHex } from '../utils/themes';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';

interface ThemeWardrobeModalProps {
  isOpen: boolean;
  initialTab?: 'themes' | 'items';
  onClose: () => void;
  lang: 'zh' | 'en';
  colorMode: 'dark' | 'light';
  onToggleColorMode: () => void;
  activeStyleTheme: StyleThemeId;
  ownedThemes: StyleThemeId[];
  isDeveloper: boolean;
  inventory: Inventory;
  onSelectTheme: (themeId: StyleThemeId) => void;
  onBuyTheme: (themeId: StyleThemeId, price: number) => void;
  onBuyItem: (item: keyof typeof SHOP_PRICES) => void;
  formatItemDisplay: (val: number) => string;
}

const MINI_BOARD_LAYOUT: (string | null)[][] = [
  ['#ef4444', '#ef4444', null, '#3b82f6'],
  [null, '#eab308', '#eab308', '#3b82f6'],
  ['#22c55e', null, '#eab308', null],
  ['#22c55e', '#22c55e', '#8b5cf6', '#ec4899'],
];

/**
 * Miniature 4x4 CRISP SQUARE-TILE live board + button material preview for each theme.
 */
const ThemeMiniPreview: React.FC<{ themeId: StyleThemeId }> = ({ themeId }) => {
  const frameBg =
    themeId === 'matte'
      ? 'bg-[#F4F1EA] border-[#DDD6C9]'
      : themeId === 'prism'
      ? 'bg-[#090F20] border-sky-400/25 shadow-[inset_0_0_24px_rgba(56,189,248,0.14)]'
      : 'bg-[#0E1629] border-white/15';

  const slotBg =
    themeId === 'matte'
      ? 'bg-[#E6E0D4] border-[#D8D0C2]'
      : themeId === 'prism'
      ? 'bg-[#0F172A]/85 border-white/10'
      : 'bg-[#17223B] border-white/[0.06]';

  const cellRadius =
    themeId === 'matte' ? 'rounded-[4px]' : themeId === 'prism' ? 'rounded-[5px]' : 'rounded-[6px]';

  return (
    <div className={`w-full rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${frameBg}`}>
      {/* 4x4 Crisp Square Board Mini Preview */}
      <div className="grid grid-cols-4 gap-1.5 w-[104px] h-[104px] shrink-0">
        {MINI_BOARD_LAYOUT.flat().map((rawHex, idx) => {
          const hex = mapThemeBlockColor(rawHex, themeId);
          if (!hex) {
            return <div key={idx} className={`w-full h-full ${cellRadius} border ${slotBg}`} />;
          }
          const tileStyle: React.CSSProperties =
            themeId === 'matte'
              ? {
                  background: `linear-gradient(160deg, ${shadeHex(hex, 0.08)}, ${hex})`,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -2px 0 rgba(0,0,0,0.18)',
                }
              : themeId === 'prism'
              ? {
                  background: `linear-gradient(135deg, ${shadeHex(hex, 0.22)}e6, ${hex}cc)`,
                  boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.45), 0 0 8px ${hex}66`,
                }
              : {
                  background: `linear-gradient(165deg, ${shadeHex(hex, 0.16)}, ${hex})`,
                  boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.5), inset 0 -3px 0 rgba(0,0,0,0.28)',
                };

          return (
            <div key={idx} className={`relative w-full h-full ${cellRadius} overflow-hidden`} style={tileStyle}>
              {themeId === 'toybox' && (
                <span className="absolute top-[14%] left-[15%] right-[38%] h-[20%] rounded-full bg-white/40" />
              )}
            </div>
          );
        })}
      </div>

      {/* Matching Button & Material Swatch Preview */}
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        <span
          className={`text-[10px] font-bold tracking-wider uppercase ${
            themeId === 'matte' ? 'text-[#6B665D]' : 'text-slate-400'
          }`}
        >
          {themeId === 'matte' ? 'CERAMIC MATTE' : themeId === 'prism' ? 'CRYSTAL GLASS' : '3D TOY BRICK'}
        </span>
        <div
          className={`h-7 rounded-lg flex items-center justify-center text-[11px] font-bold px-2 truncate ${
            themeId === 'matte'
              ? 'bg-[#1F2329] text-[#FAF8F4] border-b-2 border-black/30'
              : themeId === 'prism'
              ? 'bg-sky-500/20 text-sky-200 border border-sky-400/55 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
              : 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white border-b-[3px] border-emerald-800'
          }`}
        >
          {themeId === 'matte' ? '精密霧面鍵' : themeId === 'prism' ? '流光琉璃鍵' : '3D 彈力鍵'}
        </div>
        <div
          className={`h-7 rounded-lg flex items-center justify-center text-[11px] font-bold px-2 truncate ${
            themeId === 'matte'
              ? 'bg-[#FFFFFF] text-[#1F2329] border border-[#DDD6C9]'
              : themeId === 'prism'
              ? 'bg-violet-500/20 text-violet-200 border border-violet-400/45'
              : 'bg-gradient-to-b from-blue-400 to-blue-600 text-white border-b-[3px] border-blue-800'
          }`}
        >
          {themeId === 'matte' ? '陶瓷凹槽' : themeId === 'prism' ? '寶石切面' : '立體方塊'}
        </div>
      </div>
    </div>
  );
};

const ThemeWardrobeModal: React.FC<ThemeWardrobeModalProps> = ({
  isOpen,
  initialTab = 'themes',
  onClose,
  lang,
  colorMode,
  onToggleColorMode,
  activeStyleTheme,
  ownedThemes,
  isDeveloper,
  inventory,
  onSelectTheme,
  onBuyTheme,
  onBuyItem,
  formatItemDisplay,
}) => {
  const [tab, setTab] = useState<'themes' | 'items'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const themeCls = getThemeClasses(activeStyleTheme);

  const itemCards: {
    key: keyof typeof SHOP_PRICES;
    labelKey: string;
    icon: React.ElementType;
    accent: string;
    bg: string;
    rare?: boolean;
  }[] = [
    { key: 'hints', labelKey: 'hint', icon: Lightbulb, accent: 'text-amber-500', bg: 'bg-amber-500/15 border-amber-400/30' },
    { key: 'undos', labelKey: 'undo', icon: RotateCcw, accent: 'text-blue-500', bg: 'bg-blue-500/15 border-blue-400/30' },
    { key: 'refreshes', labelKey: 'shuffle', icon: Shuffle, accent: 'text-emerald-500', bg: 'bg-emerald-500/15 border-emerald-400/30' },
    { key: 'rotators', labelKey: 'rotate', icon: RotateCw, accent: 'text-violet-500', bg: 'bg-violet-500/15 border-violet-400/30' },
    { key: 'revives', labelKey: 'revive', icon: HeartPulse, accent: 'text-rose-500', bg: 'bg-rose-500/15 border-amber-400/60', rare: true },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-4xl max-h-[90dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-amber-950 flex items-center justify-center shadow-md shrink-0">
              {tab === 'themes' ? <Palette size={20} /> : <ShoppingBag size={20} />}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {t('themeWardrobe', lang)}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {t('themeSyncBanner', lang)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Pure 24K Metallic Gold Coin Balance */}
            <div className="gold-pill h-10 px-3.5 rounded-xl flex items-center gap-2 font-mono text-sm font-extrabold tabular-nums">
              <GoldCoinIcon size={18} />
              <span>{formatItemDisplay(inventory.coins)}</span>
            </div>

            {/* Instant Light/Dark Mode Preview Toggle */}
            <button
              onClick={onToggleColorMode}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${themeCls.iconBtn}`}
              title={colorMode === 'dark' ? t('themeLight', lang) : t('themeDark', lang)}
            >
              {colorMode === 'dark' ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
            </button>

            <button
              onClick={onClose}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${themeCls.iconBtn}`}
              aria-label={t('close', lang)}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-5 sm:px-6 pt-4 pb-2 flex items-center gap-2.5">
          <button
            onClick={() => setTab('themes')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              tab === 'themes'
                ? themeCls.primaryBtn
                : `${themeCls.iconBtn} opacity-80 hover:opacity-100`
            }`}
          >
            <Palette size={16} />
            {t('themesTab', lang)} ({STYLE_THEMES.length})
          </button>
          <button
            onClick={() => setTab('items')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              tab === 'items'
                ? themeCls.primaryBtn
                : `${themeCls.iconBtn} opacity-80 hover:opacity-100`
            }`}
          >
            <ShoppingBag size={16} />
            {t('itemsTab', lang)} ({itemCards.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto visible-scrollbar px-5 sm:px-6 pb-6 pt-2">
          {tab === 'themes' ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-xs font-medium text-sky-700 dark:text-sky-200">
                <Sparkles size={14} className="text-amber-500 dark:text-amber-400 shrink-0" />
                <span>{t('themeSyncBanner', lang)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {STYLE_THEMES.map((cfg) => {
                  const isOwned = isDeveloper || ownedThemes.includes(cfg.id);
                  const isEquipped = activeStyleTheme === cfg.id;
                  const canAfford = isDeveloper || inventory.coins >= cfg.price;

                  return (
                    <div
                      key={cfg.id}
                      className={`relative flex flex-col justify-between gap-3.5 p-4 rounded-2xl border transition-all ${
                        isEquipped
                          ? 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border-emerald-400/70 ring-2 ring-emerald-400/25'
                          : themeCls.card
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <ThemeMiniPreview themeId={cfg.id} />

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                              {t(cfg.nameKey, lang)}
                            </h3>
                            <div className="flex gap-1">
                              {cfg.swatches.map((sw, i) => (
                                <span
                                  key={i}
                                  className="w-2.5 h-2.5 rounded-[3px] border border-black/15"
                                  style={{ backgroundColor: sw }}
                                />
                              ))}
                            </div>
                          </div>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isEquipped
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : isOwned
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {cfg.price === 0
                              ? t('themeDefaultTag', lang)
                              : isOwned
                              ? t('themeOwnedTag', lang)
                              : t('themeLimitedTag', lang)}
                          </span>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                            {t(cfg.descKey, lang)}
                          </p>
                        </div>
                      </div>

                      {isEquipped ? (
                        <button
                          type="button"
                          disabled
                          className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 border-b-[3px] border-emerald-800 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-default"
                        >
                          <Check size={16} strokeWidth={3} />
                          {t('themeEquipped', lang)}
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => onSelectTheme(cfg.id)}
                          className={`w-full min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all ${themeCls.primaryBtn}`}
                        >
                          <ArrowRightLeft size={15} />
                          {t('themeEquipNow', lang)}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBuyTheme(cfg.id, cfg.price)}
                          disabled={!canAfford}
                          className="gold-btn w-full min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-55 disabled:cursor-not-allowed"
                        >
                          <GoldCoinIcon size={17} />
                          <span className="font-mono tabular-nums">{cfg.price.toLocaleString()}</span>
                          <span>{t('themeUnlockBtn', lang)}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 pt-1">
              {itemCards.map((item) => {
                const price = SHOP_PRICES[item.key];
                const canAfford = isDeveloper || inventory.coins >= price;
                const Icon = item.icon;
                const ownedQty = inventory[item.key];

                return (
                  <button
                    key={item.key}
                    onClick={() => onBuyItem(item.key)}
                    disabled={!canAfford}
                    className={`group relative flex flex-col items-center justify-between gap-3 p-4 rounded-2xl border transition-all active:scale-95 disabled:opacity-55 disabled:cursor-not-allowed ${
                      item.rare
                        ? 'bg-amber-500/[0.06] dark:bg-amber-500/[0.08] border-amber-400/60 shadow-[0_8px_24px_rgba(245,158,11,0.16)]'
                        : `${themeCls.card} ${themeCls.cardHover}`
                    }`}
                  >
                    <span className="absolute top-2.5 right-2.5 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                      ×{formatItemDisplay(ownedQty)}
                    </span>
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-110 ${item.bg}`}
                    >
                      <Icon size={24} className={item.accent} />
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {t(item.labelKey, lang)}
                    </div>
                    <div className="gold-pill w-full py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-mono font-extrabold tabular-nums">
                      <GoldCoinIcon size={14} />
                      <span>{price.toLocaleString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThemeWardrobeModal;
