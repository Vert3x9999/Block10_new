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

// --- Nebula Cosmic Celestial Tile Mapper (Saturn Planet / Golden Star / Crescent Moon / Shooting Comet) ---
export type NebulaTileVariant = 'planet' | 'star' | 'moon' | 'comet';

const NEBULA_COLOR_VARIANT_MAP: Record<string, NebulaTileVariant> = {
  '#ef4444': 'comet',
  '#ec4899': 'comet',
  '#3b82f6': 'planet',
  '#06b6d4': 'planet',
  '#eab308': 'star',
  '#f97316': 'star',
  '#8b5cf6': 'moon',
  '#22c55e': 'moon',
};

const NEBULA_CYCLE: readonly NebulaTileVariant[] = ['planet', 'star', 'moon', 'comet'];

export const NEBULA_ALL_TILE_URLS: readonly [string, string, string, string] = [
  '/tiles/nebula/planet.webp',
  '/tiles/nebula/star.webp',
  '/tiles/nebula/moon.webp',
  '/tiles/nebula/comet.webp',
] as const;

export function getNebulaTileImageUrl(colorHex: string): string {
  const clean = colorHex.trim().toLowerCase();
  const direct = NEBULA_COLOR_VARIANT_MAP[clean];
  if (direct) return `/tiles/nebula/${direct}.webp`;
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return `/tiles/nebula/${NEBULA_CYCLE[Math.abs(hash) % NEBULA_CYCLE.length]}.webp`;
}
