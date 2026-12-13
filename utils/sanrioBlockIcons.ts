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
 * Deterministic balanced mapping across the 8 standard SHAPE_COLORS:
 * - 50% Official Straight-On Character Head with animated moving eyes & blinking!
 * - 25% Signature 2D Sanrio Item #1 (`item1.webp`)
 * - 25% Signature 2D Sanrio Item #2 (`item2.webp`)
 */
const BASE_COLOR_VARIANT_MAP: Record<string, SanrioTileVariant> = {
  '#ef4444': 'head',
  '#3b82f6': 'head',
  '#eab308': 'head',
  '#ec4899': 'head',
  '#f97316': 'item1',
  '#22c55e': 'item1',
  '#06b6d4': 'item2',
  '#8b5cf6': 'item2',
};

const FALLBACK_CYCLE: readonly SanrioTileVariant[] = ['head', 'head', 'item1', 'item2'];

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
