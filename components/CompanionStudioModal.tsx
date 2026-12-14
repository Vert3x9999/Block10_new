import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Check,
  Sparkles,
  Crown,
  Lock,
  Ticket,
  Smile,
  Eye,
  Volume2,
  EyeOff,
  Layers,
} from 'lucide-react';
import {
  CosmeticLoadout,
  PetSkinMode,
  SanrioCharacterId,
  UnlockedCosmetics,
} from '../types';
import { getThemeClasses } from '../utils/themes';
import { SANRIO_CHARACTER_META } from '../utils/sanrioGacha';
import {
  COMPANION_ROSTER,
  COMPANION_SERIES_TABS,
  CompanionSeriesId,
  getCompanionDefinition,
  getCompanionSkinMeta,
  resolveEquippedPetSkin,
} from '../utils/companionRegistry';
import { getLive2DRig } from '../utils/hybridRigManifest';
import { playLevelWinSound, playPetChimeSound } from '../utils/soundEffects';
import SanrioLive2DChar, { Live2DForceExpression } from './SanrioLive2DChar';

interface CompanionStudioModalProps {
  isOpen: boolean;
  initialCharId?: SanrioCharacterId;
  initialSkin?: PetSkinMode;
  onClose: () => void;
  lang: 'zh' | 'en';
  uiMode?: 'light' | 'dark';
  loadout: CosmeticLoadout;
  unlockedCosmetics: UnlockedCosmetics;
  isDeveloper: boolean;
  completedSanrioCount: number;
  onEquipPet: (petId: SanrioCharacterId | null) => void;
  onEquipCharSkin: (charId: SanrioCharacterId, skin: PetSkinMode) => void;
  onApplySkinToAll: (skin: PetSkinMode) => void;
  onOpenSanrioGacha: (pool?: SanrioCharacterId, tab?: 'machine' | 'missions' | 'collector') => void;
}

const CompanionStudioModal: React.FC<CompanionStudioModalProps> = ({
  isOpen,
  initialCharId,
  initialSkin,
  onClose,
  lang,
  uiMode,
  loadout,
  unlockedCosmetics,
  isDeveloper,
  completedSanrioCount,
  onEquipPet,
  onEquipCharSkin,
  onApplySkinToAll,
  onOpenSanrioGacha,
}) => {
  const [seriesFilter, setSeriesFilter] = useState<'all' | CompanionSeriesId>('all');
  const [selectedChar, setSelectedChar] = useState<SanrioCharacterId>(
    initialCharId ?? loadout.pet ?? 'cinnamoroll'
  );
  const [selectedSkin, setSelectedSkin] = useState<PetSkinMode>(
    initialSkin ??
      resolveEquippedPetSkin(loadout, initialCharId ?? loadout.pet ?? 'cinnamoroll')
  );
  const [testExpression, setTestExpression] = useState<Live2DForceExpression>('auto');

  useEffect(() => {
    if (!isOpen) return;
    const targetChar = initialCharId ?? loadout.pet ?? 'cinnamoroll';
    setSelectedChar(targetChar);
    setSelectedSkin(initialSkin ?? resolveEquippedPetSkin(loadout, targetChar));
    setTestExpression('auto');
  }, [isOpen, initialCharId, initialSkin]);

  const filteredRoster = useMemo(() => {
    if (seriesFilter === 'all') return COMPANION_ROSTER;
    return COMPANION_ROSTER.filter((d) => d.seriesId === seriesFilter);
  }, [seriesFilter]);

  if (!isOpen) return null;

  const themeCls = getThemeClasses(loadout.board, uiMode);
  const hasCollectorSkinUnlocked = isDeveloper || completedSanrioCount >= 8;

  const selectedDef = getCompanionDefinition(selectedChar);
  const selectedMeta = SANRIO_CHARACTER_META[selectedChar];
  const selectedSkinMeta = getCompanionSkinMeta(selectedChar, selectedSkin);
  const selectedRig = getLive2DRig(selectedChar, selectedSkin);
  const isCharOwned = isDeveloper || unlockedCosmetics.pets.includes(selectedChar);
  const isSkinOwned =
    selectedSkin === 'classic' || hasCollectorSkinUnlocked;

  const activeSkinForSelected = resolveEquippedPetSkin(loadout, selectedChar);
  const isEquippedCompanionAndSkin =
    loadout.pet === selectedChar && activeSkinForSelected === selectedSkin;

  const handleSelectChar = (cid: SanrioCharacterId) => {
    setSelectedChar(cid);
    setSelectedSkin(resolveEquippedPetSkin(loadout, cid));
    setTestExpression('auto');
  };

  const handleApplyCurrentSelection = () => {
    if (!isCharOwned || !isSkinOwned) return;
    onEquipCharSkin(selectedChar, selectedSkin);
    onEquipPet(selectedChar);
    playPetChimeSound(selectedChar);
  };

  const handlePickSkin = (skin: PetSkinMode) => {
    setSelectedSkin(skin);
    setTestExpression('auto');
    if (skin === 'classic' || hasCollectorSkinUnlocked) {
      onEquipCharSkin(selectedChar, skin);
      playLevelWinSound();
    }
  };

  const exprOptions: { id: Live2DForceExpression; labelZh: string; labelEn: string }[] = [
    { id: 'auto', labelZh: '自然動態', labelEn: 'Natural' },
    ...(selectedRig.winkSrc
      ? ([
          { id: 'wink' as const, labelZh: '單邊眨眼', labelEn: 'Wink' },
          { id: 'blink' as const, labelZh: '雙眼閉眼', labelEn: 'Blink' },
        ])
      : [{ id: 'blink' as const, labelZh: '眨眼測試', labelEn: 'Blink' }]),
    { id: 'happy', labelZh: '開心慶祝', labelEn: 'Happy' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 animate-in fade-in duration-150">
      <div
        className={`relative w-full max-w-5xl max-h-[93vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${themeCls.card}`}
      >
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-11 h-11 rounded-2xl flex items-center justify-center shadow-md transition-all ${themeCls.iconBtn}`}
        >
          <X size={22} strokeWidth={2.5} />
        </button>

        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3 pr-16 sm:pr-20 border-b border-slate-200/70 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-pink-500">
                <Crown size={13} />
                <span>
                  {lang === 'zh' ? '陪伴角色造型館 · Companion Studio' : 'Companion Costume Studio'}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black mt-0.5">
                {lang === 'zh'
                  ? '選擇伴玩夥伴 ＆ 自由切換專屬造型'
                  : 'Companions, Costumes & Expression Studio'}
              </h2>
            </div>

            {loadout.pet && (
              <button
                type="button"
                onClick={() => onEquipPet(null)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 ${themeCls.iconBtn}`}
              >
                <EyeOff size={14} />
                <span>{lang === 'zh' ? '暫時隱藏寵物' : 'Hide Pet'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto visible-scrollbar p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT: Live Interactive Stage & Expression Inspector */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div
                className={`rounded-3xl p-4 sm:p-5 border-2 flex flex-col items-center text-center gap-3 relative overflow-hidden ${themeCls.subSurface}`}
                style={{
                  borderColor: `${selectedMeta.accentHex}55`,
                  backgroundImage: `radial-gradient(circle at 50% 35%, ${selectedMeta.accentHex}22 0%, transparent 72%)`,
                }}
              >
                {/* Top Series & Rank Pills */}
                <div className="w-full flex items-center justify-between gap-2 text-[10px] font-black">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/75 border border-slate-200/70 dark:border-white/10">
                    {lang === 'zh' ? selectedDef.seriesLabelZh : selectedDef.seriesLabelEn}
                  </span>
                  {selectedSkinMeta.badgeText ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white shadow-sm">
                      {selectedSkinMeta.rankBadge
                        ? `${selectedSkinMeta.rankBadge} · ${selectedSkinMeta.badgeText}`
                        : selectedSkinMeta.badgeText}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-500/15 opacity-75">
                      {lang === 'zh' ? '經典原版' : 'Classic'}
                    </span>
                  )}
                </div>

                {/* Live Animated Character Showcase */}
                <button
                  type="button"
                  onClick={() => playPetChimeSound(selectedChar)}
                  title={lang === 'zh' ? '點擊試聽寵物音效' : 'Tap to hear pet chime'}
                  className="relative group my-1 p-2 rounded-3xl hover:scale-[1.03] active:scale-95 transition-transform focus:outline-none"
                >
                  <SanrioLive2DChar
                    charId={selectedChar}
                    skin={selectedSkin}
                    forceExpression={testExpression}
                    animated
                    className="w-36 h-36 sm:w-44 sm:h-44"
                  />
                  <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/15 flex items-center justify-center shadow-sm opacity-75 group-hover:opacity-100">
                    <Volume2 size={13} style={{ color: selectedMeta.accentHex }} />
                  </span>
                </button>

                {/* Title & Costume Label */}
                <div>
                  <h3 className="text-lg sm:text-xl font-black leading-tight">
                    {lang === 'zh' ? selectedMeta.nameZh : selectedMeta.nameEn}
                  </h3>
                  <div className="text-xs font-extrabold mt-0.5" style={{ color: selectedMeta.accentHex }}>
                    {lang === 'zh'
                      ? selectedSkinMeta.costumeNameZh
                      : selectedSkinMeta.costumeNameEn}
                  </div>
                </div>

                {/* Expression Inspector Controls */}
                <div className="w-full space-y-1.5">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-black opacity-70">
                    <Smile size={12} />
                    <span>
                      {lang === 'zh'
                        ? '官方還原表情預覽（點擊切換檢視）'
                        : 'Live Expression Preview'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {exprOptions.map((opt) => {
                      const active = testExpression === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTestExpression(opt.id)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition-all border ${
                            active
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                              : 'bg-white/75 dark:bg-slate-900/60 border-slate-200/80 dark:border-white/10 hover:brightness-95'
                          }`}
                        >
                          {lang === 'zh' ? opt.labelZh : opt.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Passive Companion Skill (Costume Visual Only Note) */}
                <div
                  className="w-full p-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/65 border text-left"
                  style={{
                    borderColor: `${selectedMeta.accentHex}45`,
                    borderLeftWidth: 4,
                    borderLeftColor: selectedMeta.accentHex,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                    <span style={{ color: selectedMeta.accentHex }}>
                      ✦ {lang === 'zh' ? selectedMeta.skillNameZh : selectedMeta.skillNameEn}
                    </span>
                    <span className="text-[9.5px] opacity-65 font-bold">
                      {lang === 'zh' ? '換裝不影響技能' : 'Visual Only'}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-0.5 leading-snug">
                    {lang === 'zh' ? selectedMeta.skillDescZh : selectedMeta.skillDescEn}
                  </p>
                </div>

                {/* Primary CTA */}
                {!isCharOwned ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSanrioGacha(selectedChar, 'machine');
                    }}
                    className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md hover:brightness-110"
                  >
                    <Ticket size={15} />
                    <span>
                      {lang === 'zh' ? '前往專屬轉蛋機（完抽必得寵物）' : 'Unlock via Gacha Final Prize'}
                    </span>
                  </button>
                ) : !isSkinOwned ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSanrioGacha(undefined, 'collector');
                    }}
                    className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-amber-500 via-pink-500 to-rose-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md hover:brightness-110"
                  >
                    <Lock size={15} />
                    <span>
                      {lang === 'zh'
                        ? `試穿中！集齊 8 池轉蛋解鎖典藏 (${completedSanrioCount}/8)`
                        : `Previewing! Complete 8 Pools to Unlock (${completedSanrioCount}/8)`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isEquippedCompanionAndSkin}
                    onClick={handleApplyCurrentSelection}
                    className={`w-full min-h-[44px] rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all ${
                      isEquippedCompanionAndSkin
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40'
                        : `${themeCls.primaryBtn} shadow-md`
                    }`}
                  >
                    {isEquippedCompanionAndSkin ? <Check size={16} /> : <Sparkles size={15} />}
                    <span>
                      {isEquippedCompanionAndSkin
                        ? lang === 'zh'
                          ? `✓ 伴玩中 · ${selectedSkinMeta.seriesNameZh}`
                          : `✓ Active · ${selectedSkinMeta.seriesNameEn}`
                        : lang === 'zh'
                        ? `派出「${selectedMeta.nameZh}」(${selectedSkinMeta.seriesNameZh})`
                        : `Equip ${selectedMeta.nameEn} (${selectedSkinMeta.seriesNameEn})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT: Extensible Roster + Per-Character Costume Switcher */}
            <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
              {/* Series Tabs + Roster Grid */}
              <div className={`rounded-3xl p-4 space-y-3 ${themeCls.subSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black">
                    <Layers size={14} className="text-pink-500" />
                    <span>
                      {lang === 'zh'
                        ? `夥伴圖鑑一覽 (${filteredRoster.length})`
                        : `Companion Roster (${filteredRoster.length})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {COMPANION_SERIES_TABS.map((st) => {
                      const active = seriesFilter === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setSeriesFilter(st.id)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black whitespace-nowrap transition-all ${
                            active
                              ? themeCls.primaryBtn
                              : 'bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 opacity-80 hover:opacity-100'
                          }`}
                        >
                          {lang === 'zh' ? st.labelZh : st.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scrollable Character Roster Grid (scales smoothly for future characters) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[250px] overflow-y-auto visible-scrollbar pr-1">
                  {filteredRoster.map((def) => {
                    const cid = def.id;
                    const meta = SANRIO_CHARACTER_META[cid];
                    const charOwned = isDeveloper || unlockedCosmetics.pets.includes(cid);
                    const equippedSkin = resolveEquippedPetSkin(loadout, cid);
                    const isActivePet = loadout.pet === cid;
                    const isSelectedCard = selectedChar === cid;

                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => handleSelectChar(cid)}
                        className={`relative p-2.5 rounded-2xl border-2 flex flex-col items-center text-center gap-1 transition-all ${
                          isSelectedCard
                            ? 'border-pink-500 ring-2 ring-pink-400/35 bg-white dark:bg-slate-900 shadow-sm'
                            : `${themeCls.card} hover:border-pink-300/70`
                        }`}
                      >
                        {/* Top status */}
                        <div className="w-full flex items-center justify-between gap-1 text-[9px] font-black leading-none min-h-[16px]">
                          {isActivePet ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white">
                              {lang === 'zh' ? '伴玩' : 'ON'}
                            </span>
                          ) : !charOwned ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-500/15 opacity-70">
                              <Lock size={9} />
                            </span>
                          ) : (
                            <span className="opacity-45">{def.skins.length}造型</span>
                          )}

                          {equippedSkin === 'collector' && (
                            <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white">
                              2026
                            </span>
                          )}
                        </div>

                        <SanrioLive2DChar
                          charId={cid}
                          skin={equippedSkin}
                          animated={isSelectedCard || isActivePet}
                          className="w-14 h-14 sm:w-16 sm:h-16"
                        />

                        <div className="text-xs font-black truncate w-full">
                          {lang === 'zh' ? meta.nameZh : meta.nameEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Character Costume Closet (Per-Character Skin Selection + Future Slots) */}
              <div className={`rounded-3xl p-4 space-y-3 ${themeCls.subSurface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black">
                    <Eye size={14} className="text-amber-500" />
                    <span>
                      {lang === 'zh'
                        ? `為「${selectedMeta.nameZh}」搭配服裝造型`
                        : `Costumes for ${selectedMeta.nameEn}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onApplySkinToAll('classic');
                        setSelectedSkin('classic');
                        playLevelWinSound();
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[10.5px] font-black ${themeCls.iconBtn}`}
                    >
                      {lang === 'zh' ? '全體切回原版' : 'All Classic'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (hasCollectorSkinUnlocked) {
                          onApplySkinToAll('collector');
                          setSelectedSkin('collector');
                          playLevelWinSound();
                        } else {
                          setSelectedSkin('collector');
                        }
                      }}
                      className="px-2.5 py-1 rounded-xl text-[10.5px] font-black bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-white shadow-sm hover:brightness-110"
                    >
                      {hasCollectorSkinUnlocked
                        ? lang === 'zh'
                          ? '全體套用 2026 典藏'
                          : 'All 2026 Collector'
                        : lang === 'zh'
                        ? '試穿 2026 典藏'
                        : 'Preview 2026'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedDef.skins.map((sk) => {
                    const skUnlocked =
                      sk.unlockRule === 'default' || hasCollectorSkinUnlocked;
                    const isPreviewSelected = selectedSkin === sk.id;
                    const isCharWearingThis = activeSkinForSelected === sk.id && skUnlocked;

                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => handlePickSkin(sk.id)}
                        className={`p-3 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                          isPreviewSelected
                            ? 'border-pink-500 ring-2 ring-pink-400/35 bg-white dark:bg-slate-900 shadow-sm'
                            : `${themeCls.card} hover:border-pink-300/70`
                        }`}
                      >
                        <SanrioLive2DChar
                          charId={selectedChar}
                          skin={sk.id}
                          animated={isPreviewSelected}
                          className="w-16 h-16 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black">
                              {lang === 'zh' ? sk.seriesNameZh : sk.seriesNameEn}
                            </span>
                            {sk.badgeText && (
                              <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 text-[9px] font-black text-white">
                                {sk.rankBadge || sk.badgeText}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold opacity-80 truncate">
                            {lang === 'zh' ? sk.costumeNameZh : sk.costumeNameEn}
                          </div>
                          <div className="text-[10px] font-black">
                            {isCharWearingThis ? (
                              <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5">
                                <Check size={11} />
                                {lang === 'zh' ? '此角色目前造型' : 'Equipped on Pet'}
                              </span>
                            ) : !skUnlocked ? (
                              <span className="text-pink-600 dark:text-pink-300 inline-flex items-center gap-1">
                                <Lock size={10} />
                                {lang === 'zh'
                                  ? `點擊試穿（8池集齊解鎖）`
                                  : 'Tap to preview (8/8 pools)'}
                              </span>
                            ) : (
                              <span className="text-sky-600 dark:text-sky-400">
                                {lang === 'zh' ? '點擊換上此造型' : 'Tap to switch look'}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Future Expansion Slot */}
                <div className="px-3 py-2 rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 flex items-center justify-between gap-2 text-[11px] opacity-70">
                  <span>
                    {lang === 'zh'
                      ? '✨ 支援每位陪伴角色獨立記錄造型，未來新角色＆限定造型系列可直接由此擴充登場！'
                      : '✨ Per-character skins saved independently — ready for future companion & costume drops!'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanionStudioModal;
