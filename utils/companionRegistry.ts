import { CosmeticLoadout, PetSkinMode, SanrioCharacterId } from '../types';

export type CompanionSeriesId = 'sanrio_wave1' | (string & {});

export interface CompanionSkinMeta {
  id: PetSkinMode;
  seriesNameZh: string;
  seriesNameEn: string;
  costumeNameZh: string;
  costumeNameEn: string;
  rankBadge?: string;
  badgeText?: string;
  badgeGradient?: string;
  unlockRule: 'default' | 'all_sanrio_8';
}

export interface CompanionDefinition {
  id: SanrioCharacterId;
  seriesId: CompanionSeriesId;
  seriesLabelZh: string;
  seriesLabelEn: string;
  skins: readonly CompanionSkinMeta[];
}

export interface CompanionSeriesFilter {
  id: 'all' | CompanionSeriesId;
  labelZh: string;
  labelEn: string;
}

export const COMPANION_SERIES_TABS: readonly CompanionSeriesFilter[] = [
  { id: 'all', labelZh: '全部角色', labelEn: 'All Companions' },
  { id: 'sanrio_wave1', labelZh: '三麗鷗聯名系列', labelEn: 'Sanrio Series' },
] as const;

export const COMPANION_SKIN_SERIES: readonly {
  id: PetSkinMode;
  labelZh: string;
  labelEn: string;
  descZh: string;
  descEn: string;
}[] = [
  {
    id: 'classic',
    labelZh: '經典原版',
    labelEn: 'Classic Original',
    descZh: '純粹還原官方經典插畫與招牌動作',
    descEn: 'Original signature character poses & expressions',
  },
  {
    id: 'collector',
    labelZh: '2026 肖像大賞典藏',
    labelEn: '2026 Ranking Collector',
    descZh: '2026 官方肖像大賞皇冠與應援團限定服裝（集齊全 8 池免費解鎖，外觀不影響技能）',
    descEn: 'Official 2026 Sanrio Ranking Crown & Cheer Squad outfits (unlock all 8 Gacha pools; visual only)',
  },
] as const;

const COLLECTOR_BADGE_GRADIENT = 'from-amber-400 via-pink-500 to-sky-400';

const makeSkins = (
  collectorZh: string,
  collectorEn: string,
  rankBadge: string
): readonly CompanionSkinMeta[] => [
  {
    id: 'classic',
    seriesNameZh: '經典原版',
    seriesNameEn: 'Classic',
    costumeNameZh: '經典日常造型',
    costumeNameEn: 'Classic Signature Look',
    unlockRule: 'default',
  },
  {
    id: 'collector',
    seriesNameZh: '2026 肖像大賞',
    seriesNameEn: '2026 Ranking',
    costumeNameZh: collectorZh,
    costumeNameEn: collectorEn,
    rankBadge,
    badgeText: '★2026',
    badgeGradient: COLLECTOR_BADGE_GRADIENT,
    unlockRule: 'all_sanrio_8',
  },
];

/**
 * Single source of truth for playable companions & costume series.
 * Add new companion waves or extra skins here to automatically appear in Companion Studio.
 */
export const COMPANION_ROSTER: readonly CompanionDefinition[] = [
  {
    id: 'pompompurin',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('No.1 冠軍皇冠禮服', 'No.1 Champion Crown', 'No.1'),
  },
  {
    id: 'cinnamoroll',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('No.2 銀冠旗手禮服', 'No.2 Silver Crown', 'No.2'),
  },
  {
    id: 'pochacco',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('No.3 季軍勳章披風', 'No.3 Medal Cape', 'No.3'),
  },
  {
    id: 'kuromi',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('酷炫紫色應援大聲公', 'Cheer Megaphone', 'No.4'),
  },
  {
    id: 'hellokitty',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('甜心啦啦隊粉紅彩球', 'Pink Cheer Pom-Poms', 'No.5'),
  },
  {
    id: 'mymelody',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('暖心薄荷綠啦啦隊', 'Mint Cheer Pom-Poms', 'No.6'),
  },
  {
    id: 'hangyodon',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('元氣黃頭帶應援團', 'Cheer Headband', 'No.8'),
  },
  {
    id: 'badtzmaru',
    seriesId: 'sanrio_wave1',
    seriesLabelZh: '三麗鷗聯名',
    seriesLabelEn: 'Sanrio Collaboration',
    skins: makeSkins('搖滾紫頭帶應援團', 'Rock Cheer Squad', 'No.11'),
  },
] as const;

export function getCompanionDefinition(charId: SanrioCharacterId): CompanionDefinition {
  return COMPANION_ROSTER.find((c) => c.id === charId) ?? COMPANION_ROSTER[0];
}

export function getCompanionSkinMeta(
  charId: SanrioCharacterId,
  skin: PetSkinMode = 'classic'
): CompanionSkinMeta {
  const def = getCompanionDefinition(charId);
  return def.skins.find((s) => s.id === skin) ?? def.skins[0];
}

export function resolveEquippedPetSkin(
  loadout: Pick<CosmeticLoadout, 'petSkin' | 'petSkinsByChar'>,
  charId: SanrioCharacterId | null | undefined
): PetSkinMode {
  const fallback: PetSkinMode = loadout.petSkin === 'collector' ? 'collector' : 'classic';
  if (!charId) return fallback;
  const override = loadout.petSkinsByChar?.[charId];
  return override === 'collector' || override === 'classic' ? override : fallback;
}

export function setCharPetSkinInLoadout(
  loadout: CosmeticLoadout,
  charId: SanrioCharacterId,
  skin: PetSkinMode
): CosmeticLoadout {
  const defaultSkin: PetSkinMode = loadout.petSkin === 'collector' ? 'collector' : 'classic';
  const nextMap: Partial<Record<SanrioCharacterId, PetSkinMode>> = {
    ...(loadout.petSkinsByChar ?? {}),
  };
  if (skin === defaultSkin) {
    delete nextMap[charId];
  } else {
    nextMap[charId] = skin;
  }
  const hasOverrides = Object.keys(nextMap).length > 0;
  return {
    ...loadout,
    petSkinsByChar: hasOverrides ? nextMap : undefined,
  };
}

export function applyPetSkinToAllChars(
  loadout: CosmeticLoadout,
  skin: PetSkinMode
): CosmeticLoadout {
  const { petSkinsByChar: _dropped, ...rest } = loadout;
  return {
    ...rest,
    petSkin: skin,
  };
}

/**
 * Strips redundant per-character skin overrides matching default `petSkin`
 * so `JSON.stringify(loadout)` stays compact (< 400B) inside Firestore's 500B cap.
 */
export function compactCosmeticLoadoutForSync(loadout: CosmeticLoadout): CosmeticLoadout {
  const baseSkin: PetSkinMode = loadout.petSkin === 'collector' ? 'collector' : 'classic';
  const rawMap = loadout.petSkinsByChar;
  const cleanedMap: Partial<Record<SanrioCharacterId, PetSkinMode>> = {};

  if (rawMap && typeof rawMap === 'object') {
    for (const def of COMPANION_ROSTER) {
      const val = rawMap[def.id];
      if ((val === 'classic' || val === 'collector') && val !== baseSkin) {
        cleanedMap[def.id] = val;
      }
    }
  }

  const { petSkinsByChar: _ignored, ...rest } = loadout;
  const keys = Object.keys(cleanedMap);
  return keys.length > 0
    ? { ...rest, petSkin: baseSkin, petSkinsByChar: cleanedMap }
    : { ...rest, petSkin: baseSkin };
}
