import React, { useState, useEffect } from 'react';
import {
  X,
  Palette,
  Check,
  Sparkles,
  Eye,
  EyeOff,
  Ticket,
  Layers,
  Image as ImageIcon,
  Grid,
  Boxes,
  Crown,
} from 'lucide-react';
import {
  CosmeticLoadout,
  CosmeticSlot,
  PetSkinMode,
  SanrioCharacterId,
  StyleThemeConfig,
  StyleThemeId,
  UnlockedCosmetics,
} from '../types';
import {
  ALL_COSMETIC_THEMES,
  BASIC_THEMES,
  COLLECTOR_THEMES,
  SANRIO_THEMES,
  getThemeClasses,
  shadeHex,
} from '../utils/themes';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import { resolveEquippedPetSkin } from '../utils/companionRegistry';
import {
  ALLSTARS_PREVIEW_HEAD_URLS,
  getNebulaPreviewTileUrls,
  getSanrioAllTileUrls,
} from '../utils/sanrioBlockIcons';
import { retryImageOnError } from '../utils/sanrioPreloader';
import { t } from '../utils/translations';
import GoldCoinIcon from './GoldCoinIcon';
import SanrioLive2DChar from './SanrioLive2DChar';
import MiniBoardTilePreview from './MiniBoardTilePreview';

interface ThemeWardrobeModalProps {
  isOpen: boolean;
  initialTab?: 'themes' | 'backgrounds' | 'boards' | 'blocks' | 'pets';
  onClose: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  loadout: CosmeticLoadout;
  previewLoadout: Partial<CosmeticLoadout> | null;
  unlockedCosmetics: UnlockedCosmetics;
  coins: number;
  isDeveloper: boolean;
  completedSanrioCount: number;
  onSelectFullBasicTheme: (themeId: StyleThemeId) => void;
  onSelectSanrioSet: (charId: SanrioCharacterId) => void;
  onSelectAllStarsSet: () => void;
  onBuyBasicTheme: (themeId: StyleThemeId, price: number) => void;
  onEquipSlot: (slot: CosmeticSlot, value: StyleThemeId | SanrioCharacterId | PetSkinMode | null) => void;
  onSetPreviewLoadout: (preview: Partial<CosmeticLoadout> | null) => void;
  onOpenSanrioGacha: (pool?: SanrioCharacterId, tab?: 'machine' | 'missions' | 'collector') => void;
  onOpenCompanionStudio?: (charId?: SanrioCharacterId, skin?: PetSkinMode) => void;
}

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
  isDeveloper,
  completedSanrioCount,
  onSelectFullBasicTheme,
  onSelectSanrioSet,
  onSelectAllStarsSet,
  onBuyBasicTheme,
  onEquipSlot,
  onSetPreviewLoadout,
  onOpenSanrioGacha,
  onOpenCompanionStudio,
}) => {
  const [activeTab, setActiveTab] =
    useState<NonNullable<ThemeWardrobeModalProps['initialTab']>>(initialTab);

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
  const effectivePetSkin: PetSkinMode = previewLoadout?.petSkin ?? loadout.petSkin ?? 'classic';
  const hasCollectorPetSkin = isDeveloper || completedSanrioCount >= 8;

  const themeCls = getThemeClasses(effectiveBoard, uiMode);
  const activeUiMode: 'light' | 'dark' = uiMode ?? (themeCls.isDark ? 'dark' : 'light');

  // Strictly Cosmetics ONLY (5 Tabs — Items moved to CoinShopModal, Titles moved to AccountModal!)
  const tabs = [
    { id: 'themes' as const, icon: Palette, label: lang === 'zh' ? '套裝主題' : 'Full Sets' },
    { id: 'backgrounds' as const, icon: ImageIcon, label: lang === 'zh' ? '動態背景' : 'Backdrops' },
    { id: 'boards' as const, icon: Grid, label: lang === 'zh' ? '風格棋盤' : 'Boards' },
    { id: 'blocks' as const, icon: Boxes, label: lang === 'zh' ? '風格方塊' : 'Blocks' },
    { id: 'pets' as const, icon: Sparkles, label: lang === 'zh' ? '動態寵物' : 'Live Pets' },
  ];

  const isSlotUnlocked = (slot: 'background' | 'board' | 'blocks', id: StyleThemeId): boolean => {
    if (isDeveloper) return true;
    if (id === 'sanrio_allstars' && completedSanrioCount >= 8) return true;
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
                <MiniBoardTilePreview
                  boardTheme={effectiveBoard}
                  blockTheme={effectiveBlocks}
                  uiMode={activeUiMode}
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-black text-xs sm:text-sm">
                {previewLoadout
                  ? lang === 'zh'
                    ? '👀 即時預覽中（非方形精品造型直出）'
                    : '👀 Live Preview Active'
                  : lang === 'zh'
                  ? '自由混搭！點擊眼睛圖示即時預覽實機效果'
                  : 'Mix & match! Tap the Eye icon for live preview'}
              </div>
              <div className="text-[11px] opacity-80 mt-0.5 truncate">
                {lang === 'zh'
                  ? `棋盤：${ALL_COSMETIC_THEMES.find((x) => x.id === effectiveBoard)?.name.zh ?? effectiveBoard} · 方塊：${ALL_COSMETIC_THEMES.find((x) => x.id === effectiveBlocks)?.name.zh ?? effectiveBlocks}`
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
            const isCollector = cfg.category === 'collector';
            const isSanrio = cfg.category === 'sanrio';
            const sanrioId = isSanrio ? (cfg.id as SanrioCharacterId) : null;
            const basicCfg = BASIC_THEMES.find((b) => b.id === cfg.id);

            return (
              <div
                key={`${slot}-${cfg.id}`}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${
                  equipped
                    ? 'border-amber-500 ring-2 ring-amber-400/35 ' + themeCls.card
                    : isCollector
                    ? 'border-pink-400/60 bg-gradient-to-br from-sky-500/[0.06] via-pink-500/[0.06] to-amber-500/[0.06] ' +
                      themeCls.card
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
                  ) : slot === 'blocks' && isCollector ? (
                    <div className="h-12 w-[78px] px-1 rounded-2xl border border-amber-300/75 bg-gradient-to-r from-sky-50 via-pink-50 to-amber-50 grid grid-cols-4 gap-0.5 items-center justify-items-center shrink-0">
                      {ALLSTARS_PREVIEW_HEAD_URLS.map((u) => (
                        <img
                          key={u}
                          src={u}
                          alt=""
                          className="w-4 h-4 object-contain"
                          onError={retryImageOnError}
                        />
                      ))}
                    </div>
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
                  ) : cfg.artBg ? (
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
                  ) : isCollector ? (
                    <button
                      type="button"
                      onClick={() => onOpenSanrioGacha(undefined, 'collector')}
                      className="px-3 h-9 rounded-xl bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm hover:brightness-110"
                    >
                      <Crown size={13} />
                      <span>{completedSanrioCount}/8</span>
                    </button>
                  ) : sanrioId ? (
                    <button
                      type="button"
                      onClick={() => onOpenSanrioGacha(sanrioId, 'machine')}
                      className="px-3 h-9 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center gap-1 shadow-sm hover:brightness-110"
                    >
                      <Ticket size={13} />
                      <span>{lang === 'zh' ? '轉蛋機' : 'Gacha'}</span>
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

  const collectorCfg = COLLECTOR_THEMES[0];
  const hasAllStars = isDeveloper || completedSanrioCount >= 8 || unlockedCosmetics.boards.includes('sanrio_allstars');
  const activeAllStarsFull =
    loadout.background === 'sanrio_allstars' &&
    loadout.board === 'sanrio_allstars' &&
    loadout.blocks === 'sanrio_allstars';
  const previewingAllStars =
    previewLoadout?.background === 'sanrio_allstars' &&
    previewLoadout?.board === 'sanrio_allstars' &&
    previewLoadout?.blocks === 'sanrio_allstars';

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
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-pink-500">
                <Layers size={13} />
                <span>{lang === 'zh' ? '純外觀混搭工坊 · Wardrobe' : 'Cosmetic Wardrobe & Mixer'}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black">
                {lang === 'zh' ? '外觀衣櫃與自由搭配' : 'Theme Wardrobe & Mixer'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {onOpenCompanionStudio && (
                <button
                  type="button"
                  onClick={() => onOpenCompanionStudio()}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm hover:brightness-110"
                >
                  <Crown size={14} />
                  <span>{lang === 'zh' ? '陪伴造型館' : 'Companion Studio'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenSanrioGacha(undefined, 'machine')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm hover:brightness-110"
              >
                <Ticket size={14} />
                <span>{lang === 'zh' ? '三麗鷗轉蛋館' : 'Gacha Pavilion'}</span>
              </button>
            </div>
          </div>

          {/* Clean Cosmetic Tabs */}
          <div className="flex gap-1.5 overflow-x-auto visible-scrollbar mt-3 pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'pets' && onOpenCompanionStudio) {
                      onOpenCompanionStudio();
                      return;
                    }
                    setActiveTab(tab.id);
                  }}
                  className={`shrink-0 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all ${
                    active ? themeCls.primaryBtn : themeCls.iconBtn
                  }`}
                >
                  <Icon size={15} />
                  <span>
                    {tab.id === 'pets' && onOpenCompanionStudio
                      ? lang === 'zh'
                        ? '陪伴造型館 ↗'
                        : 'Companions ↗'
                      : tab.label}
                  </span>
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
                  <MiniBoardTilePreview
                    boardTheme={effectiveBoard}
                    blockTheme={effectiveBlocks}
                    uiMode={activeUiMode}
                  />
                  <div>
                    <div className="text-xs font-black opacity-75">
                      {previewLoadout
                        ? lang === 'zh'
                          ? '👀 正在預覽外觀（可即時對比背後畫面）'
                          : '👀 Live Preview Active'
                        : lang === 'zh'
                        ? '✨ 目前穿搭組合（背景・棋盤・方塊・寵物自由配）'
                        : '✨ Current Cosmetic Mix'}
                    </div>
                    <div className="text-xs font-bold mt-1 space-y-0.5">
                      <div>
                        {lang === 'zh' ? '背景' : 'BG'}:{' '}
                        {lang === 'zh'
                          ? ALL_COSMETIC_THEMES.find((x) => x.id === effectiveBg)?.name.zh ?? effectiveBg
                          : effectiveBg}{' '}
                        · {lang === 'zh' ? '棋盤' : 'Board'}:{' '}
                        {lang === 'zh'
                          ? ALL_COSMETIC_THEMES.find((x) => x.id === effectiveBoard)?.name.zh ?? effectiveBoard
                          : effectiveBoard}
                      </div>
                      <div>
                        {lang === 'zh' ? '方塊' : 'Blocks'}:{' '}
                        {lang === 'zh'
                          ? ALL_COSMETIC_THEMES.find((x) => x.id === effectiveBlocks)?.name.zh ?? effectiveBlocks
                          : effectiveBlocks}{' '}
                        · {lang === 'zh' ? '寵物' : 'Pet'}:{' '}
                        {effectivePet
                          ? lang === 'zh'
                            ? SANRIO_CHARACTER_META[effectivePet].nameZh
                            : effectivePet
                          : lang === 'zh'
                          ? '無'
                          : 'None'}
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

              {/* All-8 Grand Collector Showcase Banner */}
              <div
                className={`rounded-3xl p-4 sm:p-5 border-2 transition-all ${
                  activeAllStarsFull
                    ? 'border-pink-500 ring-2 ring-amber-400/45 ' + themeCls.card
                    : 'border-amber-300/75 bg-gradient-to-br from-sky-500/[0.08] via-pink-500/[0.09] to-amber-500/[0.09] ' +
                      themeCls.card
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-sky-400/20 via-pink-400/25 to-amber-400/25 border border-pink-400/50 text-[10.5px] font-black text-rose-600 dark:text-pink-200">
                      <Crown size={12} />
                      <span>
                        {lang === 'zh'
                          ? `全系列 8 角色集齊終極典藏 (${completedSanrioCount}/8)`
                          : `All-8 Collector Reward (${completedSanrioCount}/8)`}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black">
                      {lang === 'zh' ? collectorCfg.name.zh : collectorCfg.name.en}
                    </h3>
                    <p className="text-xs opacity-80 leading-relaxed">
                      {lang === 'zh'
                        ? `${collectorCfg.description.zh}（另加贈 8 位陪伴寵物「2026 肖像大賞典藏新造型」，不影響技能！）`
                        : `${collectorCfg.description.en} Includes 2026 Collector Costumes for all 8 companions!`}
                    </p>
                    <div className="flex items-center gap-1 pt-1 overflow-x-auto pb-0.5">
                      {ALLSTARS_PREVIEW_HEAD_URLS.map((u) => (
                        <img
                          key={u}
                          src={u}
                          alt=""
                          className="w-7 h-7 object-contain shrink-0"
                          onError={retryImageOnError}
                        />
                      ))}
                    </div>
                  </div>
                  <MiniBoardTilePreview
                    boardTheme="sanrio_allstars"
                    blockTheme="sanrio_allstars"
                    uiMode={activeUiMode}
                  />
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSetPreviewLoadout(
                        previewingAllStars
                          ? null
                          : {
                              background: 'sanrio_allstars',
                              board: 'sanrio_allstars',
                              blocks: 'sanrio_allstars',
                              petSkin: 'collector',
                            }
                      )
                    }
                    className={`px-3 min-h-[42px] rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                      previewingAllStars ? 'bg-amber-500 text-white' : themeCls.iconBtn
                    }`}
                  >
                    {previewingAllStars ? <EyeOff size={15} /> : <Eye size={15} />}
                    <span>{lang === 'zh' ? '預覽' : 'Preview'}</span>
                  </button>

                  {hasAllStars ? (
                    <button
                      type="button"
                      disabled={activeAllStarsFull}
                      onClick={() => {
                        onSetPreviewLoadout(null);
                        onSelectAllStarsSet();
                      }}
                      className={`flex-1 min-h-[42px] rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 ${
                        activeAllStarsFull
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white shadow-md hover:brightness-110'
                      }`}
                    >
                      {activeAllStarsFull ? <Check size={16} /> : <Sparkles size={15} />}
                      <span>
                        {activeAllStarsFull
                          ? lang === 'zh'
                            ? '全明星典藏使用中'
                            : 'Active Collector Set'
                          : lang === 'zh'
                          ? '一鍵切換全明星典藏'
                          : 'Equip All-Stars Set'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenSanrioGacha(undefined, 'collector')}
                      className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110"
                    >
                      <Ticket size={14} />
                      <span>
                        {lang === 'zh'
                          ? `前往轉蛋集齊 (${completedSanrioCount}/8)`
                          : `Collect in Gacha (${completedSanrioCount}/8)`}
                      </span>
                    </button>
                  )}
                </div>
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

              {/* 8 Sanrio Collab Full Sets — Outfits ONLY (Title managed inside Profile!) */}
              <div className="pt-2 space-y-3">
                <div>
                  <h3 className="text-sm sm:text-base font-black flex items-center gap-1.5">
                    <Sparkles size={16} className="text-pink-500" />
                    <span>
                      {lang === 'zh'
                        ? '三麗鷗聯名套裝 · 一鍵換裝已擁有外觀'
                        : 'Sanrio Collab Sets · 1-Click Outfit Switch'}
                    </span>
                  </h3>
                  <p className="text-[11px] opacity-75">
                    {lang === 'zh'
                      ? '按一下即可把該角色已解鎖的「背景、棋盤、方塊、寵物」一次換上（專屬稱號請至個人檔案獨立搭配，互不蓋台！）。'
                      : 'Apply unlocked Backdrop, Board, Blocks & Pet in one tap (Titles are managed separately in Profile).'}
                  </p>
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
                            <SanrioLive2DChar
                              charId={cid}
                              skin={resolveEquippedPetSkin(
                                {
                                  petSkin: effectivePetSkin,
                                  petSkinsByChar:
                                    previewLoadout?.petSkinsByChar ?? loadout.petSkinsByChar,
                                },
                                cid
                              )}
                              animated
                              className="w-16 h-16"
                            />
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
                                    ? '一鍵全套換裝'
                                    : 'Equip Full Set'
                                  : lang === 'zh'
                                  ? `一鍵換裝 (${ownedCount}/4)`
                                  : `Equip Owned (${ownedCount}/4)`}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenSanrioGacha(cid, 'machine')}
                              className="flex-1 min-h-[40px] rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110"
                            >
                              <Ticket size={14} />
                              <span>{lang === 'zh' ? '前往轉蛋機' : 'Open Gacha'}</span>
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
              <div className={`p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${themeCls.subSurface}`}>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black">
                    {lang === 'zh'
                      ? '原版動態伴玩寵物（各角色轉蛋機最終賞）'
                      : 'Official Live2D Companions (Final Capsule Prize)'}
                  </h3>
                  <p className="text-xs opacity-75">
                    {lang === 'zh'
                      ? '100% 完整保留官方原圖與自然眨眼／開心笑眼動畫；集齊 8 位還可切換「2026 肖像大賞典藏新造型」（純視覺換裝，不影響技能）！'
                      : 'Intact official art with blinking & gentle skills; collect all 8 to unlock 2026 Collector Costumes (visual only)!'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center p-1 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        onSetPreviewLoadout(null);
                        onEquipSlot('petSkin', 'classic');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ${
                        effectivePetSkin === 'classic'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {lang === 'zh' ? '經典原版' : 'Classic'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (hasCollectorPetSkin) {
                          onSetPreviewLoadout(null);
                          onEquipSlot('petSkin', 'collector');
                        } else {
                          onSetPreviewLoadout({ petSkin: 'collector' });
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition-all ${
                        effectivePetSkin === 'collector'
                          ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white shadow-sm'
                          : 'opacity-80 hover:opacity-100 text-pink-600 dark:text-pink-300'
                      }`}
                    >
                      <Crown size={11} />
                      <span>
                        {hasCollectorPetSkin
                          ? lang === 'zh'
                            ? '2026 典藏造型'
                            : '2026 Collector'
                          : lang === 'zh'
                          ? '預覽 2026 典藏'
                          : 'Preview 2026'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEquipSlot('pet', null)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                      loadout.pet === null ? 'bg-slate-800 text-white' : themeCls.iconBtn
                    }`}
                  >
                    {lang === 'zh' ? '隱藏寵物' : 'No Pet'}
                  </button>
                </div>
              </div>

              {!hasCollectorPetSkin && effectivePetSkin === 'collector' && (
                <div className="p-3 rounded-2xl border border-pink-400/50 bg-gradient-to-r from-pink-500/12 to-amber-500/12 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-pink-700 dark:text-pink-200">
                    {lang === 'zh'
                      ? `👀 目前正在預覽「2026 肖像大賞典藏新造型」！集齊全部 8 池轉蛋（${completedSanrioCount}/8）即可永久切換使用！`
                      : `👀 Previewing 2026 Collector Costumes! Complete all 8 Gacha pools (${completedSanrioCount}/8) to unlock!`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSanrioGacha(undefined, 'collector')}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-[11px] shrink-0"
                  >
                    {lang === 'zh' ? '查看集齊進度' : 'View Progress'}
                  </button>
                </div>
              )}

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
                      <SanrioLive2DChar
                        charId={cid}
                        skin={effectivePetSkin}
                        animated
                        className="w-20 h-20"
                      />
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
                          <span>
                            {equipped ? (lang === 'zh' ? '伴玩中' : 'Active') : lang === 'zh' ? '派出伴玩' : 'Equip'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenSanrioGacha(cid, 'machine')}
                          className="w-full py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black inline-flex items-center justify-center gap-1"
                        >
                          <Ticket size={13} />
                          <span>{lang === 'zh' ? '轉蛋最終賞' : 'Gacha Final'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThemeWardrobeModal;
