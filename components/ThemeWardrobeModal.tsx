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
  Eye,
  EyeOff,
  Ticket,
  Layers,
  Image as ImageIcon,
  Grid,
  Boxes,
  Crown,
  Award,
  type LucideIcon,
} from 'lucide-react';
import {
  CosmeticLoadout,
  CosmeticSlot,
  Inventory,
  SanrioCharacterId,
  StyleThemeConfig,
  StyleThemeId,
  UnlockedCosmetics,
} from '../types';
import { SHOP_PRICES } from '../constants';
import {
  ALL_COSMETIC_THEMES,
  BASIC_THEMES,
  SANRIO_THEMES,
  getThemeClasses,
  isSanrioThemeId,
  mapThemeBlockColor,
  normalizeStyleTheme,
  shadeHex,
} from '../utils/themes';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import {
  getNebulaPreviewTileUrls,
  getNebulaTileImageUrl,
  getSanrioAllTileUrls,
  getSanrioHeadTileLayers,
  getSanrioTileImageUrl,
  isSanrioHeadVariant,
} from '../utils/sanrioBlockIcons';
import { ALL_PLAYER_TITLES, isPlayerTitleUnlocked } from '../utils/titles';
import { retryImageOnError } from '../utils/sanrioPreloader';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';
import SanrioLive2DChar from './SanrioLive2DChar';
import PlayerTitleBadge from './PlayerTitleBadge';

interface ThemeWardrobeModalProps {
  isOpen: boolean;
  initialTab?: 'themes' | 'backgrounds' | 'boards' | 'blocks' | 'pets' | 'titles' | 'items';
  onClose: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  loadout: CosmeticLoadout;
  previewLoadout: Partial<CosmeticLoadout> | null;
  unlockedCosmetics: UnlockedCosmetics;
  coins: number;
  totalCrowns?: number;
  merit?: number;
  souvenirCount?: number;
  isDeveloper: boolean;
  inventory: Inventory;
  onSelectFullBasicTheme: (themeId: StyleThemeId) => void;
  onSelectSanrioSet: (charId: SanrioCharacterId) => void;
  onBuyBasicTheme: (themeId: StyleThemeId, price: number) => void;
  onEquipSlot: (slot: CosmeticSlot, value: StyleThemeId | SanrioCharacterId | string | null) => void;
  onSetPreviewLoadout: (preview: Partial<CosmeticLoadout> | null) => void;
  onOpenSanrioGacha: (pool?: SanrioCharacterId) => void;
  onBuyItem: (item: keyof typeof SHOP_PRICES) => void;
  formatItemDisplay: (val: number) => string;
}

const MINI_BOARD_LAYOUT: (string | null)[][] = [
  ['#ef4444', '#ef4444', null, '#3b82f6'],
  [null, '#eab308', '#eab308', '#3b82f6'],
  ['#22c55e', null, '#eab308', null],
  ['#22c55e', '#22c55e', '#8b5cf6', '#ec4899'],
];

const MiniBoardTilePreview: React.FC<{
  boardTheme: StyleThemeId;
  blockTheme: StyleThemeId;
  uiMode?: 'light' | 'dark';
}> = ({ boardTheme, blockTheme, uiMode }) => {
  const bCls = getThemeClasses(normalizeStyleTheme(boardTheme), uiMode);
  const normBlock = normalizeStyleTheme(blockTheme);
  const sanrioBlock = isSanrioThemeId(normBlock) ? normBlock : null;
  const effMode: 'light' | 'dark' = uiMode ?? (bCls.isDark ? 'dark' : 'light');
  return (
    <div className={`p-2 rounded-2xl border-2 ${bCls.boardFrame}`}>
      <div className="grid grid-cols-4 gap-1 w-[84px] h-[84px]">
        {MINI_BOARD_LAYOUT.flatMap((row, r) =>
          row.map((raw, c) => {
            if (!raw) {
              return <div key={`${r}-${c}`} className={`w-full h-full ${bCls.cellRadius} ${bCls.emptyCell}`} />;
            }
            if (sanrioBlock) {
              if (isSanrioHeadVariant(raw)) {
                const layers = getSanrioHeadTileLayers(sanrioBlock);
                const delaySec = ((r * 5 + c * 9) % 11) * 0.41;
                return (
                  <div
                    key={`${r}-${c}`}
                    className="relative w-full h-full sanrio-head-cell"
                    style={
                      {
                        backgroundImage: `url("${layers.eyes}"), url("${layers.base}")`,
                        '--tile-blink-url': `url("${layers.blink}")`,
                        '--tile-blink-delay': `-${delaySec.toFixed(2)}s`,
                      } as React.CSSProperties
                    }
                  />
                );
              }
              return (
                <div
                  key={`${r}-${c}`}
                  className="w-full h-full"
                  style={{
                    backgroundImage: `url("${getSanrioTileImageUrl(sanrioBlock, raw)}")`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              );
            }
            if (normBlock === 'nebula') {
              return (
                <div
                  key={`${r}-${c}`}
                  className="w-full h-full"
                  style={{
                    backgroundImage: `url("${getNebulaTileImageUrl(raw, effMode)}")`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }}
                />
              );
            }
            const col = mapThemeBlockColor(raw, normBlock) || raw;
            return (
              <div
                key={`${r}-${c}`}
                className={`w-full h-full ${bCls.cellRadius} border border-white/45`}
                style={{
                  backgroundImage: `linear-gradient(155deg, ${shadeHex(col, 0.16)} 0%, ${col} 62%, ${shadeHex(col, -0.16)} 100%)`,
                  backgroundSize: '100% 100%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.5), inset 0 -2px 0 rgba(0,0,0,0.2)',
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

const ThemeWardrobeModal: React.FC<ThemeWardrobeModalProps> = ({
  isOpen,
  initialTab = 'themes',
  onClose,
  lang,
  uiMode,
  loadout,
  previewLoadout,
  unlockedCosmetics,
  coins,
  totalCrowns = 0,
  merit = 0,
  souvenirCount = 0,
  isDeveloper,
  inventory,
  onSelectFullBasicTheme,
  onSelectSanrioSet,
  onBuyBasicTheme,
  onEquipSlot,
  onSetPreviewLoadout,
  onOpenSanrioGacha,
  onBuyItem,
  formatItemDisplay,
}) => {
  const [activeTab, setActiveTab] = useState<NonNullable<ThemeWardrobeModalProps['initialTab']>>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    } else {
      onSetPreviewLoadout(null);
    }
  }, [isOpen, initialTab, onSetPreviewLoadout]);

  if (!isOpen) return null;

  const effectiveBoard = previewLoadout?.board ?? loadout.board;
  const effectiveBlocks = previewLoadout?.blocks ?? loadout.blocks;
  const effectiveBg = previewLoadout?.background ?? loadout.background;
  const effectivePet = previewLoadout?.pet !== undefined ? previewLoadout.pet : loadout.pet;
  const effectiveTitle = previewLoadout?.title !== undefined ? previewLoadout.title : (loadout.title ?? null);

  const themeCls = getThemeClasses(effectiveBoard, uiMode);
  const activeUiMode: 'light' | 'dark' = uiMode ?? (themeCls.isDark ? 'dark' : 'light');

  const tabs = [
    { id: 'themes' as const, icon: Palette, label: lang === 'zh' ? '套裝主題' : 'Full Sets' },
    { id: 'backgrounds' as const, icon: ImageIcon, label: lang === 'zh' ? '動態背景' : 'Backdrops' },
    { id: 'boards' as const, icon: Grid, label: lang === 'zh' ? '風格棋盤' : 'Boards' },
    { id: 'blocks' as const, icon: Boxes, label: lang === 'zh' ? '風格方塊' : 'Blocks' },
    { id: 'pets' as const, icon: Sparkles, label: lang === 'zh' ? '動態寵物' : 'Live Pets' },
    { id: 'titles' as const, icon: Award, label: lang === 'zh' ? '專屬稱號' : 'Titles' },
    { id: 'items' as const, icon: ShoppingBag, label: lang === 'zh' ? '道具商店' : 'Power-Ups' },
  ];

  const isSlotUnlocked = (slot: 'background' | 'board' | 'blocks', id: StyleThemeId): boolean => {
    if (isDeveloper) return true;
    const list =
      slot === 'background'
        ? unlockedCosmetics.backgrounds
        : slot === 'board'
        ? unlockedCosmetics.boards
        : unlockedCosmetics.blocks;
    return list.includes(id);
  };

  const renderSlotList = (slot: 'background' | 'board' | 'blocks') => {
    const currentEquipped =
      slot === 'background' ? loadout.background : slot === 'board' ? loadout.board : loadout.blocks;
    const currentPreview =
      slot === 'background'
        ? previewLoadout?.background
        : slot === 'board'
        ? previewLoadout?.board
        : previewLoadout?.blocks;

    return (
      <div className="space-y-3">
        <div className={`p-3 rounded-2xl flex items-center justify-between gap-3 text-xs ${themeCls.subSurface}`}>
          <div className="flex items-center gap-3 min-w-0">
            {(slot === 'board' || slot === 'blocks') && (
              <div className="shrink-0">
                <MiniBoardTilePreview boardTheme={effectiveBoard} blockTheme={effectiveBlocks} uiMode={activeUiMode} />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-black text-xs sm:text-sm">
                {previewLoadout
                  ? lang === 'zh'
                    ? '👀 即時預覽中（非方形精品造型積木直出）'
                    : '👀 Live Preview Active'
                  : lang === 'zh'
                  ? '自由混搭！點擊眼睛圖示即時預覽實機效果'
                  : 'Mix & match! Tap the Eye icon for live preview'}
              </div>
              <div className="text-[11px] opacity-80 mt-0.5 truncate">
                {lang === 'zh'
                  ? `棋盤：${ALL_COSMETIC_THEMES.find((t) => t.id === effectiveBoard)?.name.zh ?? effectiveBoard} · 方塊：${ALL_COSMETIC_THEMES.find((t) => t.id === effectiveBlocks)?.name.zh ?? effectiveBlocks}`
                  : `Board: ${effectiveBoard} · Blocks: ${effectiveBlocks}`}
              </div>
            </div>
          </div>
          {previewLoadout && (
            <button
              type="button"
              onClick={() => onSetPreviewLoadout(null)}
              className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-500 text-white font-black text-[11px]"
            >
              {lang === 'zh' ? '結束預覽' : 'Stop Preview'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ALL_COSMETIC_THEMES.map((cfg) => {
            const owned = isSlotUnlocked(slot, cfg.id);
            const equipped = currentEquipped === cfg.id;
            const previewing = currentPreview === cfg.id;
            const isSanrio = cfg.category === 'sanrio';
            const sanrioId = isSanrio ? (cfg.id as SanrioCharacterId) : null;
            const basicCfg = BASIC_THEMES.find((b) => b.id === cfg.id);

            return (
              <div
                key={`${slot}-${cfg.id}`}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${
                  equipped
                    ? 'border-amber-500 ring-2 ring-amber-400/35 ' + themeCls.card
                    : themeCls.card
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {slot === 'background' && cfg.artBg ? (
                    <img
                      src={cfg.artBg}
                      alt={cfg.name.zh}
                      className="w-12 h-12 rounded-xl object-cover border border-white/60 shadow-sm shrink-0"
                    />
                  ) : slot === 'blocks' && sanrioId ? (
                    <div
                      className="h-12 px-1.5 rounded-2xl border border-white/45 flex items-center gap-0.5 shrink-0 shadow-inner"
                      style={{
                        background:
                          sanrioId === 'kuromi' || sanrioId === 'badtzmaru'
                            ? 'linear-gradient(135deg, rgba(24,26,42,0.88), rgba(39,34,62,0.85))'
                            : `linear-gradient(135deg, ${cfg.previewColors[0]}26, ${cfg.previewColors[1]}22)`,
                      }}
                    >
                      {getSanrioAllTileUrls(sanrioId).map((tileUrl, i) => (
                        <img
                          key={tileUrl}
                          src={tileUrl}
                          alt={`${cfg.name.zh} tile ${i + 1}`}
                          className={i === 0 ? 'w-9 h-9 object-contain' : 'w-7 h-7 object-contain'}
                          loading="eager"
                          decoding="async"
                          draggable={false}
                          onError={retryImageOnError}
                        />
                      ))}
                    </div>
                  ) : slot === 'blocks' && cfg.id === 'nebula' ? (
                    <div
                      className="h-12 px-1.5 rounded-2xl border border-indigo-400/45 flex items-center gap-0.5 shrink-0 shadow-inner"
                      style={{
                        background:
                          activeUiMode === 'light'
                            ? 'linear-gradient(135deg, rgba(254,243,199,0.95), rgba(186,230,253,0.92))'
                            : 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(49,46,129,0.88))',
                      }}
                    >
                      {getNebulaPreviewTileUrls(activeUiMode).map((tileUrl, i) => (
                        <img
                          key={tileUrl}
                          src={tileUrl}
                          alt={`Nebula star tile ${i + 1}`}
                          className="w-7 h-7 object-contain"
                          loading="eager"
                          decoding="async"
                          draggable={false}
                          onError={retryImageOnError}
                        />
                      ))}
                    </div>
                  ) : sanrioId ? (
                    <SanrioLive2DChar charId={sanrioId} animated={false} className="w-12 h-12 shrink-0" />
                  ) : slot !== 'blocks' && cfg.artBg ? (
                    <img
                      src={cfg.artBg}
                      alt={cfg.name.zh}
                      className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-xl border border-black/10 grid grid-cols-2 gap-1 p-1.5 shrink-0"
                      style={{ backgroundColor: `${cfg.previewColors[0]}22` }}
                    >
                      {cfg.previewColors.map((hex, i) => (
                        <div
                          key={i}
                          className="rounded-[4px] shadow-inner"
                          style={{
                            background: `linear-gradient(155deg, ${shadeHex(hex, 0.16)} 0%, ${hex} 62%, ${shadeHex(hex, -0.16)} 100%)`,
                          }}
                        />
                      ))}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black truncate">
                        {lang === 'zh' ? cfg.name.zh : cfg.name.en}
                      </span>
                      {equipped && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-black shrink-0">
                          ✓
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] opacity-75 truncate">
                      {lang === 'zh' ? cfg.subtitle.zh : cfg.subtitle.en}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (previewing) {
                        const next = { ...(previewLoadout ?? {}) };
                        delete next[slot];
                        onSetPreviewLoadout(Object.keys(next).length ? next : null);
                      } else {
                        onSetPreviewLoadout({ ...(previewLoadout ?? {}), [slot]: cfg.id });
                      }
                    }}
                    title={lang === 'zh' ? '即時預覽' : 'Live Preview'}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      previewing ? 'bg-amber-500 text-white' : themeCls.iconBtn
                    }`}
                  >
                    {previewing ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>

                  {owned ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => {
                        onSetPreviewLoadout(null);
                        onEquipSlot(slot, cfg.id);
                      }}
                      className={`px-3 h-9 rounded-xl text-xs font-black transition-all ${
                        equipped ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : themeCls.primaryBtn
                      }`}
                    >
                      {equipped ? (lang === 'zh' ? '使用中' : 'Equipped') : lang === 'zh' ? '裝備' : 'Equip'}
                    </button>
                  ) : sanrioId ? (
                    <button
                      type="button"
                      onClick={() => onOpenSanrioGacha(sanrioId)}
                      className="px-3 h-9 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm hover:brightness-110"
                    >
                      <Ticket size={13} />
                      <span>{lang === 'zh' ? '去抽獎' : 'Gacha'}</span>
                    </button>
                  ) : basicCfg ? (
                    <button
                      type="button"
                      disabled={coins < basicCfg.cost}
                      onClick={() => onBuyBasicTheme(basicCfg.id, basicCfg.cost)}
                      className="px-3 h-9 rounded-xl bg-amber-400 text-amber-950 text-xs font-black inline-flex items-center gap-1 disabled:opacity-45"
                    >
                      <GoldCoinIcon size={13} /> {basicCfg.cost}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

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
        className={`animate-modal-enter relative w-full max-w-4xl max-h-[92dvh] rounded-3xl flex flex-col overflow-hidden ${themeCls.modal}`}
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
                <Layers size={13} />
                <span>{lang === 'zh' ? '主題風格衣櫃 & 混搭工坊' : 'Cosmetic Wardrobe & Mixer'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black">
                {lang === 'zh' ? '專屬主題與自由搭配工坊' : 'Themes & Modular Cosmetics'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <div className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-sm font-black ${themeCls.subSurface}`}>
                <GoldCoinIcon size={16} />
                <span>{coins.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenSanrioGacha()}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm"
              >
                <Ticket size={14} />
                <span>{lang === 'zh' ? '星願輪盤' : 'Gacha'}</span>
              </button>
            </div>
          </div>

          {/* Horizontal Tab Pills */}
          <div className="flex gap-1.5 overflow-x-auto visible-scrollbar mt-3 pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                    active ? themeCls.primaryBtn : themeCls.iconBtn
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto visible-scrollbar p-4 sm:p-6">
          {activeTab === 'themes' && (
            <div className="space-y-4">
              {/* Live Mix-and-Match Status Strip */}
              <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${themeCls.subSurface}`}>
                <div className="flex items-center gap-3">
                  <MiniBoardTilePreview boardTheme={effectiveBoard} blockTheme={effectiveBlocks} uiMode={activeUiMode} />
                  <div>
                    <div className="text-xs font-black opacity-75">
                      {previewLoadout
                        ? lang === 'zh'
                          ? '👀 正在預覽外觀（可即時對比背後畫面）'
                          : '👀 Live Preview Active'
                        : lang === 'zh'
                        ? '✨ 目前穿搭組合'
                        : '✨ Current Active Mix'}
                    </div>
                    <div className="text-xs font-bold mt-1 space-y-0.5">
                      <div>
                        {lang === 'zh' ? '背景' : 'BG'}: {lang === 'zh' ? ALL_COSMETIC_THEMES.find((t) => t.id === effectiveBg)?.name.zh : effectiveBg} ·{' '}
                        {lang === 'zh' ? '棋盤' : 'Board'}: {lang === 'zh' ? ALL_COSMETIC_THEMES.find((t) => t.id === effectiveBoard)?.name.zh : effectiveBoard}
                      </div>
                      <div>
                        {lang === 'zh' ? '方塊' : 'Blocks'}: {lang === 'zh' ? ALL_COSMETIC_THEMES.find((t) => t.id === effectiveBlocks)?.name.zh : effectiveBlocks} ·{' '}
                        {lang === 'zh' ? '寵物' : 'Pet'}:{' '}
                        {effectivePet ? (lang === 'zh' ? SANRIO_CHARACTER_META[effectivePet].nameZh : effectivePet) : lang === 'zh' ? '無' : 'None'}
                      </div>
                    </div>
                  </div>
                </div>
                {previewLoadout && (
                  <button
                    type="button"
                    onClick={() => onSetPreviewLoadout(null)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-black"
                  >
                    {lang === 'zh' ? '取消預覽' : 'Reset Preview'}
                  </button>
                )}
              </div>

              {/* 5 Basic Curated Themes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {BASIC_THEMES.map((cfg: StyleThemeConfig) => {
                  const owned = isDeveloper || unlockedCosmetics.boards.includes(cfg.id);
                  const activeFull =
                    loadout.background === cfg.id &&
                    loadout.board === cfg.id &&
                    loadout.blocks === cfg.id;
                  const previewing =
                    previewLoadout?.board === cfg.id && previewLoadout?.blocks === cfg.id;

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
                                {lang === 'zh' ? '全套使用中' : 'Active'}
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

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onSetPreviewLoadout(
                              previewing
                                ? null
                                : { background: cfg.id, board: cfg.id, blocks: cfg.id }
                            )
                          }
                          className={`px-3 min-h-[42px] rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                            previewing ? 'bg-amber-500 text-white' : themeCls.iconBtn
                          }`}
                        >
                          {previewing ? <EyeOff size={15} /> : <Eye size={15} />}
                          <span>{lang === 'zh' ? '預覽' : 'Preview'}</span>
                        </button>

                        {owned ? (
                          <button
                            type="button"
                            disabled={activeFull}
                            onClick={() => {
                              onSetPreviewLoadout(null);
                              onSelectFullBasicTheme(cfg.id);
                            }}
                            className={`flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                              activeFull
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : themeCls.primaryBtn
                            }`}
                          >
                            {activeFull ? <Check size={16} /> : <Sparkles size={15} />}
                            <span>
                              {activeFull
                                ? lang === 'zh'
                                  ? '目前全套主題'
                                  : 'Equipped'
                                : lang === 'zh'
                                ? '全套切換'
                                : 'Equip Theme'}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={coins < cfg.cost}
                            onClick={() => onBuyBasicTheme(cfg.id, cfg.cost)}
                            className="flex-1 min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <GoldCoinIcon size={15} />
                            <span>{cfg.cost.toLocaleString()}</span>
                            <span>{lang === 'zh' ? '購買全套' : 'Unlock'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 8 Sanrio Collab Full Sets — 1-Click Equip for All Owned Parts! */}
              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-black flex items-center gap-1.5">
                      <Sparkles size={16} className="text-pink-500" />
                      <span>
                        {lang === 'zh'
                          ? '三麗鷗聯名套裝 · 一鍵套用已擁有部件'
                          : 'Sanrio Collab Sets · 1-Click Equip Owned Parts'}
                      </span>
                    </h3>
                    <p className="text-[11px] opacity-75">
                      {lang === 'zh'
                        ? '免去逐一分頁切換，按一下即可把該角色已解鎖的背景、棋盤、方塊、寵物與稱號一次換上！'
                        : 'Apply every unlocked Backdrop, Board, Blocks, Pet & Title for a character in one tap!'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {SANRIO_THEMES.map((cfg) => {
                    const cid = cfg.id as SanrioCharacterId;
                    const meta = SANRIO_CHARACTER_META[cid];
                    const hasBg = isDeveloper || unlockedCosmetics.backgrounds.includes(cid);
                    const hasBoard = isDeveloper || unlockedCosmetics.boards.includes(cid);
                    const hasBlocks = isDeveloper || unlockedCosmetics.blocks.includes(cid);
                    const hasPet = isDeveloper || unlockedCosmetics.pets.includes(cid);
                    const ownedCount = [hasBg, hasBoard, hasBlocks, hasPet].filter(Boolean).length;
                    const allOwnedEquipped =
                      ownedCount > 0 &&
                      (!hasBg || loadout.background === cid) &&
                      (!hasBoard || loadout.board === cid) &&
                      (!hasBlocks || loadout.blocks === cid) &&
                      (!hasPet || loadout.pet === cid);
                    const previewing =
                      previewLoadout?.background === cid &&
                      previewLoadout?.board === cid &&
                      previewLoadout?.blocks === cid;

                    const partBadges = [
                      { label: lang === 'zh' ? '背景' : 'BG', ok: hasBg },
                      { label: lang === 'zh' ? '棋盤' : 'Board', ok: hasBoard },
                      { label: lang === 'zh' ? '方塊' : 'Blocks', ok: hasBlocks },
                      { label: lang === 'zh' ? '寵物' : 'Pet', ok: hasPet },
                    ];

                    return (
                      <div
                        key={`sanrio-set-${cid}`}
                        className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3 transition-all ${
                          allOwnedEquipped
                            ? 'border-pink-500 ring-2 ring-pink-400/35 ' + themeCls.card
                            : themeCls.card
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-base font-black truncate">
                                {lang === 'zh' ? meta.nameZh : meta.nameEn}
                              </h4>
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-black border"
                                style={{
                                  backgroundColor: `${meta.accentHex}1a`,
                                  borderColor: `${meta.accentHex}45`,
                                  color: meta.accentHex,
                                }}
                              >
                                {ownedCount}/4
                              </span>
                              {allOwnedEquipped && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                                  {lang === 'zh' ? '使用中' : 'Active'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] opacity-75 truncate mt-0.5">
                              {lang === 'zh' ? cfg.subtitle.zh : cfg.subtitle.en}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {partBadges.map((b) => (
                                <span
                                  key={b.label}
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                                    b.ok
                                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-slate-500/10 border-slate-400/20 opacity-45'
                                  }`}
                                >
                                  {b.ok ? '✓ ' : ''}
                                  {b.label}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="shrink-0 flex flex-col items-center">
                            <SanrioLive2DChar charId={cid} animated className="w-16 h-16" />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onSetPreviewLoadout(
                                previewing
                                  ? null
                                  : { background: cid, board: cid, blocks: cid, pet: cid }
                              )
                            }
                            className={`px-3 min-h-[40px] rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                              previewing ? 'bg-amber-500 text-white' : themeCls.iconBtn
                            }`}
                          >
                            {previewing ? <EyeOff size={15} /> : <Eye size={15} />}
                            <span>{lang === 'zh' ? '預覽' : 'Preview'}</span>
                          </button>

                          {ownedCount > 0 ? (
                            <button
                              type="button"
                              disabled={allOwnedEquipped}
                              onClick={() => {
                                onSetPreviewLoadout(null);
                                onSelectSanrioSet(cid);
                              }}
                              className={`flex-1 min-h-[40px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                                allOwnedEquipped
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                  : themeCls.primaryBtn
                              }`}
                            >
                              {allOwnedEquipped ? <Check size={15} /> : <Sparkles size={14} />}
                              <span>
                                {allOwnedEquipped
                                  ? lang === 'zh'
                                    ? '套裝使用中'
                                    : 'Equipped'
                                  : ownedCount === 4
                                  ? lang === 'zh'
                                    ? '一鍵全套切換'
                                    : 'Equip Full Set'
                                  : lang === 'zh'
                                  ? `一鍵套用 (${ownedCount}/4)`
                                  : `Equip Owned (${ownedCount}/4)`}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenSanrioGacha(cid)}
                              className="flex-1 min-h-[40px] rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110"
                            >
                              <Ticket size={14} />
                              <span>{lang === 'zh' ? '前往星願輪盤' : 'Open Star Wheel'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'backgrounds' && renderSlotList('background')}
          {activeTab === 'boards' && renderSlotList('board')}
          {activeTab === 'blocks' && renderSlotList('blocks')}

          {activeTab === 'pets' && (
            <div className="space-y-4">
              <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 ${themeCls.subSurface}`}>
                <div>
                  <h3 className="text-sm font-black">
                    {lang === 'zh'
                      ? '原版動態伴玩寵物（獎池全 6 格抽完贈「最終賞」）'
                      : 'Official Live2D Animated Companions (Final Prize per Pool)'}
                  </h3>
                  <p className="text-xs opacity-75">
                    {lang === 'zh'
                      ? '100% 完整保留官方原圖與自然眨眼／開心笑眼動畫，點擊還能觸發愛心互動；每位寵物都附帶專屬「溫和被動技能」，裝備即可生效！'
                      : '100% intact official artwork with natural blinking, happy smiles & heart bursts on tap — each companion grants a gentle passive skill when equipped!'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEquipSlot('pet', null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                    loadout.pet === null ? 'bg-slate-800 text-white' : themeCls.iconBtn
                  }`}
                >
                  {lang === 'zh' ? '隱藏角落寵物' : 'No Pet'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ALL_COSMETIC_THEMES.filter((c) => c.category === 'sanrio').map((cfg) => {
                  const cid = cfg.id as SanrioCharacterId;
                  const meta = SANRIO_CHARACTER_META[cid];
                  const owned = isDeveloper || unlockedCosmetics.pets.includes(cid);
                  const equipped = loadout.pet === cid;

                  return (
                    <div
                      key={cid}
                      className={`p-3 rounded-2xl border-2 flex flex-col items-center text-center gap-2 transition-all ${
                        equipped
                          ? 'border-pink-500 ring-2 ring-pink-400/35 ' + themeCls.card
                          : themeCls.card
                      }`}
                    >
                      <div className={owned ? '' : 'opacity-90'}>
                        <SanrioLive2DChar charId={cid} animated className="w-20 h-20" />
                      </div>
                      <div className="w-full space-y-1">
                        <div className="text-sm font-black truncate">
                          {lang === 'zh' ? meta.nameZh : meta.nameEn}
                        </div>
                        <div className="text-[10px] font-bold opacity-70 truncate">
                          {lang === 'zh' ? meta.titleZh : meta.titleEn}
                        </div>
                        <div
                          className="mt-1 px-2 py-1 rounded-xl text-[10px] leading-tight border"
                          style={{
                            backgroundColor: `${meta.accentHex}14`,
                            borderColor: `${meta.accentHex}45`,
                          }}
                        >
                          <div className="font-black truncate" style={{ color: meta.accentHex }}>
                            ✦ {lang === 'zh' ? meta.skillNameZh : meta.skillNameEn}
                          </div>
                          <div className="text-[9.5px] opacity-85 mt-0.5 line-clamp-2">
                            {lang === 'zh' ? meta.skillDescZh : meta.skillDescEn}
                          </div>
                        </div>
                      </div>
                      {owned ? (
                        <button
                          type="button"
                          disabled={equipped}
                          onClick={() => onEquipSlot('pet', cid)}
                          className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 ${
                            equipped
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : themeCls.primaryBtn
                          }`}
                        >
                          {equipped ? <Check size={13} /> : <Crown size={13} />}
                          <span>{equipped ? (lang === 'zh' ? '伴玩中' : 'Active') : lang === 'zh' ? '派出伴玩' : 'Equip'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenSanrioGacha(cid)}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center justify-center gap-1"
                        >
                          <Ticket size={13} />
                          <span>{lang === 'zh' ? '輪盤最終賞' : 'Gacha Final'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'titles' && (
            <div className="space-y-4">
              <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${themeCls.subSurface}`}>
                <div className="min-w-0">
                  <div className="text-xs font-black opacity-75">
                    {lang === 'zh' ? '目前配戴稱號（顯示於大廳與個人檔案）' : 'Equipped Title (Shown in Lobby & Profile)'}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    {effectiveTitle ? (
                      <PlayerTitleBadge titleId={effectiveTitle} lang={lang} size="md" />
                    ) : (
                      <span className="text-xs font-bold opacity-60">
                        {lang === 'zh' ? '尚未配戴稱號' : 'No title equipped'}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEquipSlot('title', null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                    !loadout.title ? 'bg-slate-800 text-white' : themeCls.iconBtn
                  }`}
                >
                  {lang === 'zh' ? '卸下稱號' : 'Clear Title'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ALL_PLAYER_TITLES.map((item) => {
                  const unlocked = isPlayerTitleUnlocked(item.id, {
                    isDeveloper,
                    unlockedCosmetics,
                    totalCrowns,
                    merit,
                    souvenirCount,
                  });
                  const equipped = loadout.title === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${
                        equipped
                          ? 'border-amber-500 ring-2 ring-amber-400/35 ' + themeCls.card
                          : themeCls.card
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <PlayerTitleBadge titleId={item.id} lang={lang} size="md" />
                        </div>
                        <div className="text-[11px] opacity-75 truncate">
                          {lang === 'zh' ? item.unlockHintZh : item.unlockHintEn}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {unlocked ? (
                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => onEquipSlot('title', item.id)}
                            className={`px-3 h-9 rounded-xl text-xs font-black inline-flex items-center gap-1 transition-all ${
                              equipped
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : themeCls.primaryBtn
                            }`}
                          >
                            {equipped ? <Check size={13} /> : <Award size={13} />}
                            <span>
                              {equipped
                                ? lang === 'zh'
                                  ? '配戴中'
                                  : 'Equipped'
                                : lang === 'zh'
                                ? '裝備'
                                : 'Equip'}
                            </span>
                          </button>
                        ) : item.sanrioPool ? (
                          <button
                            type="button"
                            onClick={() => onOpenSanrioGacha(item.sanrioPool)}
                            className="px-3 h-9 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm hover:brightness-110"
                          >
                            <Ticket size={13} />
                            <span>{lang === 'zh' ? '去抽獎' : 'Gacha'}</span>
                          </button>
                        ) : (
                          <span className="px-2.5 py-1.5 rounded-xl bg-slate-500/10 text-[11px] font-bold opacity-60">
                            {lang === 'zh' ? '未解鎖' : 'Locked'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'items' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {shopItems.map((item) => {
                const Icon = item.icon;
                const price = SHOP_PRICES[item.key];
                const canAfford = isDeveloper || coins >= price;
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
                      <span>{price}</span>
                      <span>· {lang === 'zh' ? '購買 +1' : 'Buy +1'}</span>
                    </button>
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

export default ThemeWardrobeModal;
