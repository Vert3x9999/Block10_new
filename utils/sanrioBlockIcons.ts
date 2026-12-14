import { SanrioCharacterId } from '../types';

export type SanrioTileVariant = 'head' | 'item1' | 'item2';

export interface SanrioHeadTileLayers {
  head: string;
  base: string;
  eyes: string;
  blink: string;
  happy: string;
}

/**
 * Balanced 3-bucket mapping across all 8 SHAPE_COLORS so every dealt 3-piece tray
 * contains an exact 1 : 1 : 1 distribution of:
 * - Official Character Head (`head.webp`)
 * - Official Friend Companion (`item1.webp`)
 * - Official Signature Emblem (`item2.webp`)
 */
export const SANRIO_BALANCED_COLOR_BUCKETS: readonly [
  readonly string[],
  readonly string[],
  readonly string[],
] = [
  ['#ef4444', '#3b82f6', '#eab308'], // head
  ['#f97316', '#22c55e', '#ec4899'], // item1
  ['#06b6d4', '#8b5cf6'],            // item2
] as const;

const BASE_COLOR_VARIANT_MAP: Record<string, SanrioTileVariant> = {
  '#ef4444': 'head',
  '#3b82f6': 'head',
  '#eab308': 'head',
  '#f97316': 'item1',
  '#22c55e': 'item1',
  '#ec4899': 'item1',
  '#06b6d4': 'item2',
  '#8b5cf6': 'item2',
};

const FALLBACK_CYCLE: readonly SanrioTileVariant[] = ['head', 'item1', 'item2'];

export function getSanrioTileVariant(colorHex: string): SanrioTileVariant {
  const clean = colorHex.trim().toLowerCase();
  const direct = BASE_COLOR_VARIANT_MAP[clean];
  if (direct) return direct;

  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return FALLBACK_CYCLE[Math.abs(hash) % FALLBACK_CYCLE.length];
}

export function isSanrioHeadVariant(colorHex: string): boolean {
  return getSanrioTileVariant(colorHex) === 'head';
}

export function getSanrioHeadTileLayers(themeId: SanrioCharacterId): SanrioHeadTileLayers {
  return {
    head: `/tiles/${themeId}/head.webp`,
    base: `/tiles/${themeId}/head_base.webp`,
    eyes: `/tiles/${themeId}/head_eyes.webp`,
    blink: `/tiles/${themeId}/head_blink.webp`,
    happy: `/tiles/${themeId}/head_happy.webp`,
  };
}

export function getSanrioTileImageUrl(
  themeId: SanrioCharacterId,
  colorHex: string
): string {
  const variant = getSanrioTileVariant(colorHex);
  return `/tiles/${themeId}/${variant}.webp`;
}

export function getSanrioAllTileUrls(
  themeId: SanrioCharacterId
): [string, string, string] {
  return [
    `/tiles/${themeId}/head.webp`,
    `/tiles/${themeId}/item1.webp`,
    `/tiles/${themeId}/item2.webp`,
  ];
}

// --- All-8 Grand Collector Blocks (Maps all 8 SHAPE_COLORS 1-to-1 to all 8 Official Sanrio Character Heads!) ---
export const ALLSTARS_COLOR_TO_CHARACTER: Record<string, SanrioCharacterId> = {
  '#ef4444': 'hellokitty',
  '#f97316': 'badtzmaru',
  '#eab308': 'pompompurin',
  '#22c55e': 'pochacco',
  '#06b6d4': 'hangyodon',
  '#3b82f6': 'cinnamoroll',
  '#8b5cf6': 'kuromi',
  '#ec4899': 'mymelody',
};

export const ALLSTARS_8_COLORS: readonly string[] = Object.keys(ALLSTARS_COLOR_TO_CHARACTER);

let allStarsColorBag: string[] = [];

function shuffleAllStarsPool(): string[] {
  const fresh = [...ALLSTARS_8_COLORS];
  for (let i = fresh.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
  }
  return fresh;
}

export function resetAllStarsColorBag(): void {
  allStarsColorBag = [];
}

/**
 * Draws a color from a Fisher-Yates 8-character shuffle bag so every Sanrio
 * character in the All-Stars set appears with exact 1/8 (12.5%) probability,
 * while avoiding duplicate character blocks within the same 3-piece tray.
 */
export function drawEqualAllStarsColor(excludeInTray?: Set<string>): string {
  if (allStarsColorBag.length === 0) {
    allStarsColorBag = shuffleAllStarsPool();
  }
  if (excludeInTray && excludeInTray.size > 0) {
    const idx = allStarsColorBag.findIndex((c) => !excludeInTray.has(c));
    if (idx !== -1) {
      return allStarsColorBag.splice(idx, 1)[0];
    }
    const leftovers = allStarsColorBag;
    const nextBatch = shuffleAllStarsPool();
    allStarsColorBag = [...nextBatch, ...leftovers];
    const freshIdx = allStarsColorBag.findIndex((c) => !excludeInTray.has(c));
    if (freshIdx !== -1) {
      return allStarsColorBag.splice(freshIdx, 1)[0];
    }
  }
  return allStarsColorBag.pop()!;
}

const ALLSTARS_CYCLE: readonly SanrioCharacterId[] = [
  'cinnamoroll',
  'mymelody',
  'kuromi',
  'pompompurin',
  'pochacco',
  'hangyodon',
  'hellokitty',
  'badtzmaru',
] as const;

export const ALLSTARS_PREVIEW_HEAD_URLS: readonly string[] = ALLSTARS_CYCLE.map(
  (cid) => `/tiles/${cid}/head.webp`
);

export function getAllStarsCharacterForColor(colorHex: string): SanrioCharacterId {
  const clean = colorHex.trim().toLowerCase();
  const direct = ALLSTARS_COLOR_TO_CHARACTER[clean];
  if (direct) return direct;
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return ALLSTARS_CYCLE[Math.abs(hash) % ALLSTARS_CYCLE.length];
}

// --- Nebula Unified Cosmic Star Tiles + Light-Mode Sun / Dark-Mode Moon Easter Egg ---
export type NebulaStarVariant = 'star_gold' | 'star_cyan' | 'star_violet' | 'star_rose' | 'celestial';

const NEBULA_COLOR_VARIANT_MAP: Record<string, NebulaStarVariant> = {
  '#eab308': 'celestial', // Light UI Easter Egg -> Radiant Sun (太陽) · Dark UI -> Crescent Moon (月亮)
  '#f97316': 'star_gold',
  '#3b82f6': 'star_cyan',
  '#06b6d4': 'star_cyan',
  '#8b5cf6': 'star_violet',
  '#22c55e': 'star_violet',
  '#ef4444': 'star_rose',
  '#ec4899': 'star_rose',
};

const NEBULA_STAR_CYCLE: readonly Exclude<NebulaStarVariant, 'celestial'>[] = [
  'star_gold',
  'star_cyan',
  'star_violet',
  'star_rose',
];

export function getNebulaPreviewTileUrls(uiMode: 'light' | 'dark' = 'dark'): [string, string, string, string] {
  return [
    uiMode === 'light' ? '/tiles/nebula/sun.webp' : '/tiles/nebula/moon.webp',
    '/tiles/nebula/star_gold.webp',
    '/tiles/nebula/star_cyan.webp',
    '/tiles/nebula/star_violet.webp',
  ];
}

export const NEBULA_ALL_TILE_URLS: readonly [string, string, string, string] = [
  '/tiles/nebula/star_gold.webp',
  '/tiles/nebula/star_cyan.webp',
  '/tiles/nebula/star_violet.webp',
  '/tiles/nebula/star_rose.webp',
] as const;

export function getNebulaTileImageUrl(
  colorHex: string,
  uiMode: 'light' | 'dark' = 'dark'
): string {
  const clean = colorHex.trim().toLowerCase();
  const direct = NEBULA_COLOR_VARIANT_MAP[clean];
  if (direct === 'celestial') {
    return uiMode === 'light' ? '/tiles/nebula/sun.webp' : '/tiles/nebula/moon.webp';
  }
  if (direct) return `/tiles/nebula/${direct}.webp`;
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return `/tiles/nebula/${NEBULA_STAR_CYCLE[Math.abs(hash) % NEBULA_STAR_CYCLE.length]}.webp`;
}
