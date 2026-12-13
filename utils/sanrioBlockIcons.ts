import { SanrioCharacterId } from '../types';

export type SanrioTileVariant = 'head' | 'item1' | 'item2';

/**
 * Deterministic balanced mapping across the 8 standard SHAPE_COLORS:
 * - 50% Official Die-Cut Character Head (`head.webp`)
 * - 25% Signature Luxury Boutique Charm #1 (`item1.webp`)
 * - 25% Signature Luxury Boutique Charm #2 (`item2.webp`)
 * Uses the raw piece color hex so tray, dragging overlay, ghost slot, board cells,
 * and Wardrobe previews stay 100% synchronized.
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
