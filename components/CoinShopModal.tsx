import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  Palette,
  Lightbulb,
  RotateCcw,
  Shuffle,
  RotateCw,
  HeartPulse,
  Check,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import {
  CosmeticLoadout,
  Inventory,
  StyleThemeConfig,
  StyleThemeId,
  UnlockedCosmetics,
} from '../types';
import { SHOP_PRICES } from '../constants';
import { BASIC_THEMES, getThemeClasses } from '../utils/themes';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';
import MiniBoardTilePreview from './MiniBoardTilePreview';

interface CoinShopModalProps {
  isOpen: boolean;
  initialTab?: 'items' | 'themes';
  onClose: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  loadout: CosmeticLoadout;
  unlockedCosmetics: UnlockedCosmetics;
  inventory: Inventory;
  isDeveloper: boolean;
  onBuyItem: (item: keyof typeof SHOP_PRICES) => void;
  onBuyBasicTheme: (themeId: StyleThemeId, price: number) => void;
  onSelectFullBasicTheme: (themeId: StyleThemeId) => void;
  formatItemDisplay: (val: number) => string;
}

/**
 * Dedicated Gold-Coin Shop: displays strictly items & themes purchasable with Gold Coins,
 * completely separated from Star Wish Tickets and the Sanrio Gacha Capsule Pavilion.
 */
const CoinShopModal: React.FC<CoinShopModalProps> = ({
  isOpen,
  initialTab = 'items',
  onClose,
  lang,
  uiMode,
  loadout,
  unlockedCosmetics,
  inventory,
  isDeveloper,
  onBuyItem,
  onBuyBasicTheme,
  onSelectFullBasicTheme,
  formatItemDisplay,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'themes'>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const themeCls = getThemeClasses(loadout.board, uiMode);
  const activeUiMode: 'light' | 'dark' = uiMode ?? (themeCls.isDark ? 'dark' : 'light');

  const shopItems: Array<{
    key: keyof typeof SHOP_PRICES;
    icon: LucideIcon;
    accent: string;
    name: string;
    desc: string;
    owned: number;
  }> = [
    {
      key: 'hints',
      icon: Lightbulb,
      accent: 'text-amber-500',
      name: t('hint', lang),
      desc: lang === 'zh' ? '分析盤面並自動高亮最佳落子點' : 'Highlights the optimal placement on board',
      owned: inventory.hints,
    },
    {
      key: 'undos',
      icon: RotateCcw,
      accent: 'text-sky-500',
      name: t('undo', lang),
      desc: lang === 'zh' ? '撤銷上一步操作並還原發牌狀態' : 'Reverts last placement cleanly',
      owned: inventory.undos,
    },
    {
      key: 'refreshes',
      icon: Shuffle,
      accent: 'text-emerald-500',
      name: t('shuffle', lang),
      desc: lang === 'zh' ? '重新發放一組全新的 3 枚候選方塊' : 'Deals 3 fresh candidate pieces',
      owned: inventory.refreshes,
    },
    {
      key: 'rotators',
      icon: RotateCw,
      accent: 'text-indigo-500',
      name: t('rotate', lang),
      desc: lang === 'zh' ? '將目前選取的方塊順時針旋轉 90°' : 'Rotates selected piece clockwise 90°',
      owned: inventory.rotators,
    },
    {
      key: 'revives',
      icon: HeartPulse,
      accent: 'text-rose-500',
      name: t('revive', lang),
      desc: lang === 'zh' ? '卡關時清出盤面空間繼續衝擊高分' : 'Clears center zone when no moves remain',
      owned: inventory.revives,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 md:backdrop-blur-md p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-3xl max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prominent Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close', lang)}
          className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-all ${themeCls.iconBtn}`}
        >
          <X size={24} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 pr-20 sm:pr-24 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-500">
                <ShoppingBag size={13} />
                <span>{lang === 'zh' ? '純金幣專屬商店 · Coin Shop' : 'Gold Coin Shop'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black">
                {lang === 'zh' ? '金幣道具與主題商店' : 'Coins Supply & Themes'}
              </h2>
            </div>

            <div className="gold-pill px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-sm font-mono font-black tabular-nums">
              <GoldCoinIcon size={18} />
              <span>{formatItemDisplay(inventory.coins)}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => setActiveTab('items')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'items' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <ShoppingBag size={15} />
              <span>{lang === 'zh' ? '戰術道具補給' : 'Power-Ups'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('themes')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                activeTab === 'themes' ? themeCls.primaryBtn : themeCls.iconBtn
              }`}
            >
              <Palette size={15} />
              <span>{lang === 'zh' ? '金幣基礎主題 (5 款)' : 'Coin Themes'}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto visible-scrollbar p-4 sm:p-6">
          {activeTab === 'items' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {shopItems.map((item) => {
                const Icon = item.icon;
                const price = SHOP_PRICES[item.key];
                const canAfford = isDeveloper || inventory.coins >= price;
                return (
                  <div
                    key={item.key}
                    className={`p-4 rounded-2xl flex flex-col justify-between gap-3 ${themeCls.card}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${themeCls.subSurface}`}>
                        <Icon size={21} className={item.accent} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black">{item.name}</h3>
                          <span className="px-1.5 py-0.5 rounded bg-slate-500/15 text-[10px] font-mono font-bold">
                            ×{formatItemDisplay(item.owned)}
                          </span>
                        </div>
                        <p className="text-xs opacity-75 mt-1 leading-snug">{item.desc}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(item.key)}
                      className={`w-full min-h-[42px] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-45 ${themeCls.primaryBtn}`}
                    >
                      <GoldCoinIcon size={14} />
                      <span>{price.toLocaleString()}</span>
                      <span>· {lang === 'zh' ? '購買 +1' : 'Buy +1'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BASIC_THEMES.map((cfg: StyleThemeConfig) => {
                const owned = isDeveloper || unlockedCosmetics.boards.includes(cfg.id);
                const activeFull =
                  loadout.background === cfg.id &&
                  loadout.board === cfg.id &&
                  loadout.blocks === cfg.id;

                return (
                  <div
                    key={cfg.id}
                    className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3 transition-all ${
                      activeFull
                        ? 'border-amber-500 ring-2 ring-amber-400/35 ' + themeCls.card
                        : themeCls.card
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base sm:text-lg font-black truncate">
                            {lang === 'zh' ? cfg.name.zh : cfg.name.en}
                          </h3>
                          {activeFull && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                              {lang === 'zh' ? '使用中' : 'Active'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold opacity-70 mt-0.5">
                          {lang === 'zh' ? cfg.subtitle.zh : cfg.subtitle.en}
                        </div>
                        <p className="text-xs opacity-85 leading-relaxed mt-1.5">
                          {lang === 'zh' ? cfg.description.zh : cfg.description.en}
                        </p>
                      </div>

                      <MiniBoardTilePreview boardTheme={cfg.id} blockTheme={cfg.id} uiMode={activeUiMode} />
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        disabled={activeFull}
                        onClick={() => onSelectFullBasicTheme(cfg.id)}
                        className={`w-full min-h-[42px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                          activeFull
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : themeCls.primaryBtn
                        }`}
                      >
                        {activeFull ? <Check size={16} /> : <Sparkles size={15} />}
                        <span>
                          {activeFull
                            ? lang === 'zh'
                              ? '已擁有・套用中'
                              : 'Owned & Active'
                            : lang === 'zh'
                            ? '已擁有・立即套用'
                            : 'Owned · Equip Now'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={inventory.coins < cfg.cost}
                        onClick={() => onBuyBasicTheme(cfg.id, cfg.cost)}
                        className="w-full min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-45"
                      >
                        <GoldCoinIcon size={15} />
                        <span>{cfg.cost.toLocaleString()}</span>
                        <span>{lang === 'zh' ? '金幣解鎖並套用' : 'Buy & Equip'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoinShopModal;
