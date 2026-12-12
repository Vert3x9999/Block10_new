import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  ShoppingBag,
  Check,
  Sparkles,
  Lightbulb,
  RotateCcw,
  Shuffle,
  RotateCw,
  HeartPulse,
  ArrowRightLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Inventory, StyleThemeConfig, StyleThemeId } from '../types';
import { SHOP_PRICES } from '../constants';
import { STYLE_THEMES, getThemeClasses, mapThemeBlockColor, shadeHex } from '../utils/themes';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';

interface ThemeWardrobeModalProps {
  isOpen: boolean;
  initialTab?: 'themes' | 'items';
  onClose: () => void;
  lang: 'zh' | 'en';
  activeStyleTheme: StyleThemeId;
  previewThemeId?: StyleThemeId | null;
  ownedThemes: StyleThemeId[];
  isDeveloper: boolean;
  inventory: Inventory;
  onSelectTheme: (themeId: StyleThemeId) => void;
  onBuyTheme: (themeId: StyleThemeId, price: number) => void;
  onPreviewTheme?: (themeId: StyleThemeId | null) => void;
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
 * Miniature 4x4 CRISP SQUARE-TILE showcase embedded over each theme's 3D Blender/Octane backdrop & badge!
 */
const ThemeShowcaseBanner: React.FC<{ cfg: StyleThemeConfig; lang: 'zh' | 'en' }> = ({ cfg, lang }) => {
  const themeId = cfg.id;

  const slotBg =
    themeId === 'nebula'
      ? 'bg-[#090F22]/85 border-indigo-300/20'
      : themeId === 'mecha'
      ? 'bg-[#080C16]/90 border-cyan-400/25'
      : themeId === 'knight'
      ? 'bg-[#11141D]/85 border-amber-400/25'
      : themeId === 'cinnacloud'
      ? 'bg-white/85 border-sky-200'
      : themeId === 'imperial'
      ? 'bg-[#0C0906]/85 border-amber-400/25'
      : 'bg-[#0E1629]/85 border-white/15';

  const cellRadius =
    themeId === 'mecha'
      ? 'rounded-[2.5px]'
      : themeId === 'cinnacloud'
      ? 'rounded-[7px]'
      : 'rounded-[5px]';

  const materialBadge =
    themeId === 'nebula'
      ? lang === 'zh'
        ? '星輝水晶切面'
        : 'STARLIGHT CRYSTAL'
      : themeId === 'mecha'
      ? lang === 'zh'
        ? '鈦金機甲裝甲'
        : 'CNC TITANIUM'
      : themeId === 'knight'
      ? lang === 'zh'
        ? '鍛鋼琺瑯徽章'
        : 'FORGED HERALDRY'
      : themeId === 'cinnacloud'
      ? lang === 'zh'
        ? '雲朵奶霜陶瓷'
        : 'PORCELAIN CLOUD'
      : themeId === 'imperial'
      ? lang === 'zh'
        ? '和闐翠玉鎏金'
        : 'JADE & 24K GOLD'
      : lang === 'zh'
      ? '3D 樂高模具磚'
      : 'STUDIO ABS BRICK';

  return (
    <div className="relative w-full h-36 sm:h-40 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/15 bg-slate-900">
      {/* Bespoke 3D Scenic Backdrop Image */}
      <img
        src={cfg.artBg}
        alt={t(cfg.nameKey, lang)}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
      />
      <div
        className={`absolute inset-0 ${
          themeId === 'cinnacloud'
            ? 'bg-gradient-to-t from-[#E8F6FF]/95 via-[#F4FAFF]/35 to-transparent'
            : 'bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent'
        }`}
      />

      {/* Material Spec Tag Top-Left */}
      <span
        className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-extrabold tracking-wide backdrop-blur-sm border ${
          themeId === 'cinnacloud'
            ? 'bg-white/90 border-sky-200 text-sky-700'
            : 'bg-slate-950/70 border-white/15 text-slate-100'
        }`}
      >
        {materialBadge}
      </span>

      {/* Foreground 3D Hero Figurine/Emblem + Matching 4x4 Tile Sample */}
      <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-3">
        {/* 3D Sculpted Emblem / Cloud Puppy Portrait */}
        <div
          className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl overflow-hidden border-2 shadow-lg shrink-0 ${
            themeId === 'cinnacloud'
              ? 'border-white bg-[#DFF3FF]'
              : themeId === 'imperial' || themeId === 'knight' || themeId === 'nebula'
              ? 'border-amber-300/70 bg-slate-950'
              : 'border-cyan-300/65 bg-slate-950'
          }`}
        >
          <img
            src={cfg.badgeImg}
            alt={t(cfg.nameKey, lang)}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>

        {/* 4x4 Live Material Tiles Sample */}
        <div
          className={`grid grid-cols-4 gap-1 p-1.5 rounded-xl border backdrop-blur-sm w-[78px] h-[78px] shrink-0 ${
            themeId === 'cinnacloud'
              ? 'bg-white/85 border-sky-200 shadow-sm'
              : 'bg-slate-950/75 border-white/15'
          }`}
        >
          {MINI_BOARD_LAYOUT.flat().map((rawHex, idx) => {
            const hex = mapThemeBlockColor(rawHex, themeId);
            if (!hex) {
              return <div key={idx} className={`w-full h-full ${cellRadius} border ${slotBg}`} />;
            }
            const tileStyle: React.CSSProperties =
              themeId === 'nebula'
                ? {
                    background: `linear-gradient(135deg, ${shadeHex(hex, 0.22)}eb, ${shadeHex(hex, -0.18)}eb)`,
                    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
                  }
                : themeId === 'mecha'
                ? {
                    background: `linear-gradient(160deg, ${shadeHex(hex, 0.16)}, ${shadeHex(hex, -0.26)})`,
                    boxShadow: `inset 0 0 0 1.2px ${shadeHex(hex, 0.34)}`,
                  }
                : themeId === 'knight'
                ? {
                    background: `linear-gradient(160deg, ${shadeHex(hex, 0.14)}, ${shadeHex(hex, -0.22)})`,
                    boxShadow: 'inset 0 1px 0 rgba(253,224,71,0.5), inset 0 -2px 0 rgba(0,0,0,0.4)',
                  }
                : themeId === 'cinnacloud'
                ? {
                    background: `linear-gradient(165deg, ${shadeHex(hex, 0.16)}, ${hex})`,
                    boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.75), inset 0 -2px 0 rgba(45,80,140,0.14)',
                  }
                : themeId === 'imperial'
                ? {
                    background: `linear-gradient(160deg, ${shadeHex(hex, 0.12)}, ${shadeHex(hex, -0.22)})`,
                    boxShadow: 'inset 0 1.2px 0 rgba(253,224,71,0.6), inset 0 -2.5px 0 rgba(0,0,0,0.45)',
                  }
                : {
                    background: `linear-gradient(165deg, ${shadeHex(hex, 0.16)}, ${hex})`,
                    boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.5), inset 0 -2.5px 0 rgba(0,0,0,0.28)',
                  };

            return <div key={idx} className={`w-full h-full ${cellRadius}`} style={tileStyle} />;
          })}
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
  activeStyleTheme,
  previewThemeId = null,
  ownedThemes,
  isDeveloper,
  inventory,
  onSelectTheme,
  onBuyTheme,
  onPreviewTheme,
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

  const displayTheme = previewThemeId || activeStyleTheme;
  const themeCls = getThemeClasses(displayTheme);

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
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 transition-colors ${
        previewThemeId ? 'bg-slate-950/35' : 'bg-slate-950/75 backdrop-blur-md'
      }`}
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-4xl max-h-[90dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Large Top-Right Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md active:scale-95 transition-all ${themeCls.iconBtn}`}
          aria-label={t('close', lang)}
          title={t('close', lang)}
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-4 sm:px-6 pt-4 pb-4 pr-16 sm:pr-20 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-amber-950 flex items-center justify-center shadow-md shrink-0">
              {tab === 'themes' ? <Palette size={22} /> : <ShoppingBag size={22} />}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {t('themeWardrobe', lang)}
              </h2>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('themeSyncBanner', lang)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="gold-pill h-10 sm:h-11 px-3.5 rounded-xl flex items-center gap-2 font-mono text-sm sm:text-base font-extrabold tabular-nums">
              <GoldCoinIcon size={19} />
              <span>{formatItemDisplay(inventory.coins)}</span>
            </div>
          </div>
        </div>

        {/* Category Tabs + Active Live Preview Pill */}
        <div className="px-4 sm:px-6 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 sm:flex-none">
            <button
              onClick={() => setTab('themes')}
              className={`flex-1 sm:flex-none justify-center px-4 py-3 rounded-xl text-sm font-extrabold flex items-center gap-2 transition-all ${
                tab === 'themes'
                  ? themeCls.primaryBtn
                  : `${themeCls.iconBtn} opacity-80 hover:opacity-100`
              }`}
            >
              <Palette size={18} />
              {t('themesTab', lang)} ({STYLE_THEMES.length})
            </button>
            <button
              onClick={() => {
                if (onPreviewTheme && previewThemeId) onPreviewTheme(null);
                setTab('items');
              }}
              className={`flex-1 sm:flex-none justify-center px-4 py-3 rounded-xl text-sm font-extrabold flex items-center gap-2 transition-all ${
                tab === 'items'
                  ? themeCls.primaryBtn
                  : `${themeCls.iconBtn} opacity-80 hover:opacity-100`
              }`}
            >
              <ShoppingBag size={18} />
              {t('itemsTab', lang)} ({itemCards.length})
            </button>
          </div>

          {previewThemeId && onPreviewTheme && (
            <button
              type="button"
              onClick={() => onPreviewTheme(null)}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs font-extrabold text-amber-700 dark:text-amber-300 flex items-center gap-1.5"
            >
              <EyeOff size={14} />
              <span>{t('themeStopPreviewBtn', lang)}</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto visible-scrollbar px-4 sm:px-6 pb-6 pt-2">
          {tab === 'themes' ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-200">
                <Sparkles size={16} className="text-amber-500 dark:text-amber-400 shrink-0" />
                <span>{t('themeSyncBanner', lang)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {STYLE_THEMES.map((cfg) => {
                  const isOwned = isDeveloper || ownedThemes.includes(cfg.id);
                  const isEquipped = activeStyleTheme === cfg.id;
                  const isPreviewing = previewThemeId === cfg.id;
                  const canAfford = isDeveloper || inventory.coins >= cfg.price;

                  return (
                    <div
                      key={cfg.id}
                      className={`group relative flex flex-col justify-between gap-3.5 p-4 rounded-2xl border transition-all ${
                        isEquipped
                          ? 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border-emerald-400/70 ring-2 ring-emerald-400/25'
                          : isPreviewing
                          ? 'bg-sky-500/[0.08] border-sky-400 ring-2 ring-sky-400/35'
                          : themeCls.card
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <ThemeShowcaseBanner cfg={cfg} lang={lang} />

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className={`text-base sm:text-lg font-black text-slate-900 dark:text-white ${themeCls.displayFont}`}>
                              {t(cfg.nameKey, lang)}
                            </h3>
                            <div className="flex gap-1">
                              {cfg.swatches.map((sw, i) => (
                                <span
                                  key={i}
                                  className="w-3.5 h-3.5 rounded-[4px] border border-black/15"
                                  style={{ backgroundColor: sw }}
                                />
                              ))}
                            </div>
                          </div>
                          <span
                            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold ${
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
                              : t(cfg.tagKey, lang)}
                          </span>
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                            {t(cfg.descKey, lang)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEquipped ? (
                          <button
                            type="button"
                            disabled
                            className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 border-b-[3px] border-emerald-800 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-default"
                          >
                            <Check size={18} strokeWidth={3} />
                            {t('themeEquipped', lang)}
                          </button>
                        ) : isOwned ? (
                          <button
                            type="button"
                            onClick={() => onSelectTheme(cfg.id)}
                            className={`flex-1 min-h-[46px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all ${themeCls.primaryBtn}`}
                          >
                            <ArrowRightLeft size={16} />
                            {t('themeEquipNow', lang)}
                          </button>
                        ) : (
                          <>
                            {onPreviewTheme && (
                              <button
                                type="button"
                                onClick={() => onPreviewTheme(isPreviewing ? null : cfg.id)}
                                className={`h-[46px] px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all ${
                                  isPreviewing
                                    ? 'bg-sky-500 text-white border border-sky-300'
                                    : themeCls.iconBtn
                                }`}
                              >
                                {isPreviewing ? <EyeOff size={15} /> : <Eye size={15} />}
                                <span>{isPreviewing ? t('themeStopPreviewBtn', lang) : t('themePreviewBtn', lang)}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onBuyTheme(cfg.id, cfg.price)}
                              disabled={!canAfford}
                              className="gold-btn flex-1 min-h-[46px] rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-55 disabled:cursor-not-allowed"
                            >
                              <GoldCoinIcon size={18} />
                              <span className="font-mono tabular-nums">{cfg.price.toLocaleString()}</span>
                              <span>{t('themeUnlockBtn', lang)}</span>
                            </button>
                          </>
                        )}
                      </div>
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
                    <span className="absolute top-2.5 right-2.5 text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                      ×{formatItemDisplay(ownedQty)}
                    </span>
                    <div
                      className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-110 ${item.bg}`}
                    >
                      <Icon size={26} className={item.accent} />
                    </div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t(item.labelKey, lang)}
                    </div>
                    <div className="gold-pill w-full py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 text-sm font-mono font-extrabold tabular-nums">
                      <GoldCoinIcon size={16} />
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
