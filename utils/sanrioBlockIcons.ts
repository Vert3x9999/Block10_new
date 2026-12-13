import { SanrioCharacterId } from '../types';

export interface SanrioVectorMotif {
  variant: 0 | 1; // 0 = Character Head Silhouette, 1 = Signature Item Emblem
  markup: string; // Raw inner SVG geometry in a 24x24 viewBox
}

const HEAD_AND_ITEM_SVGS: Record<SanrioCharacterId, [string, string]> = {
  // 1. Cinnamoroll: Long-eared puppy head silhouette & fluffy cinnamon roll / cloud
  cinnamoroll: [
    `<path d="M5 10c-2.8-1-4.3.7-3.8 2.6.5 1.8 2.8 2.4 4.8 1.5.7 2.2 3.1 3.7 6 3.7s5.3-1.5 6-3.7c2 .9 4.3.3 4.8-1.5.5-1.9-1-3.6-3.8-2.6-.7-2.6-3.6-4.4-7-4.4S5.7 7.4 5 10Z" fill="rgba(255,255,255,0.46)" stroke="rgba(255,255,255,0.75)" stroke-width="0.9"/><circle cx="9.6" cy="11.6" r="1.05" fill="rgba(14,116,144,0.65)"/><circle cx="14.4" cy="11.6" r="1.05" fill="rgba(14,116,144,0.65)"/><path d="M10.7 13.5q.6.8 1.3 0q.7.8 1.3 0" fill="none" stroke="rgba(14,116,144,0.65)" stroke-width="1" stroke-linecap="round"/>`,
    `<path d="M7.5 17h9.4a3.1 3.1 0 0 0 .3-6.1A4.4 4.4 0 0 0 8.8 9.7A3.6 3.6 0 0 0 7.5 17Z" fill="rgba(255,255,255,0.46)" stroke="rgba(255,255,255,0.75)" stroke-width="0.9"/><path d="M12 4.2l.8 1.8 1.9.3-1.4 1.3.3 1.9-1.6-.9-1.6.9.3-1.9-1.4-1.3 1.9-.3z" fill="rgba(255,255,255,0.62)"/>`,
  ],

  // 2. My Melody: Lop-eared pink hood head & baby-blue bow ribbon
  mymelody: [
    `<path d="M6.2 8.2C4.5 5 5.6 2.8 7.6 3.4c1.5.4 2.5 2.1 2.9 3.8h3c.4-1.7 1.4-3.4 2.9-3.8 2-.6 3.1 1.6 1.4 4.8 1.4 1.2 2.2 2.9 2.2 4.8 0 3.7-3.6 6.2-8 6.2s-8-2.5-8-6.2c0-1.9.8-3.6 2.2-4.8Z" fill="rgba(255,255,255,0.46)" stroke="rgba(255,255,255,0.75)" stroke-width="0.9"/><ellipse cx="12" cy="13.8" rx="4.4" ry="3.1" fill="rgba(255,255,255,0.52)"/><circle cx="9.8" cy="13.4" r="0.95" fill="rgba(131,24,67,0.65)"/><circle cx="14.2" cy="13.4" r="0.95" fill="rgba(131,24,67,0.65)"/><ellipse cx="12" cy="14.6" rx="0.95" ry="0.6" fill="rgba(250,204,21,0.9)"/>`,
    `<path d="M12 11.2L6.2 7.5C4.5 6.4 3.5 8 4 12s1.5 5.4 2.2 4.5L12 12.8l5.8 3.7c.7.9 1.7-.5 2.2-4.5s-.5-5.6-2.2-4.5Z" fill="rgba(255,255,255,0.48)" stroke="rgba(255,255,255,0.78)" stroke-width="0.9"/><circle cx="12" cy="12" r="2.1" fill="rgba(255,255,255,0.65)"/>`,
  ],

  // 3. Kuromi: Jester pointed hood silhouette & pink skull emblem
  kuromi: [
    `<path d="M7.2 8.2L4.2 3.2l5.2 2.6a7.8 7.8 0 0 1 5.2 0l5.2-2.6-3 5a6.8 6.8 0 0 1 2.2 5c0 3.4-3.1 6-7 6s-7-2.6-7-6a6.8 6.8 0 0 1 2.2-5Z" fill="rgba(255,255,255,0.34)" stroke="rgba(244,114,182,0.85)" stroke-width="1"/><circle cx="4.2" cy="3.2" r="1.4" fill="rgba(244,114,182,0.85)"/><circle cx="19.8" cy="3.2" r="1.4" fill="rgba(244,114,182,0.85)"/><circle cx="12" cy="9.4" r="1.35" fill="rgba(244,114,182,0.88)"/>`,
    `<path d="M12 5.4c3.8 0 6.5 2.4 6.5 5.5 0 2-1.1 3.7-2.7 4.6v2a1 1 0 0 1-1 1H9.2a1 1 0 0 1-1-1v-2c-1.6-.9-2.7-2.6-2.7-4.6C5.5 7.8 8.2 5.4 12 5.4Z" fill="rgba(244,114,182,0.52)" stroke="rgba(255,255,255,0.72)" stroke-width="0.9"/><circle cx="9.7" cy="11.2" r="1.3" fill="rgba(24,14,40,0.8)"/><circle cx="14.3" cy="11.2" r="1.3" fill="rgba(24,14,40,0.8)"/>`,
  ],

  // 4. Pompompurin: Floppy-ear pup head wearing beret & caramel pudding
  pompompurin: [
    `<path d="M6.4 9.8c-2.3.5-3.4 2.5-2.6 4.2.7 1.4 2.2 1.6 3.2.8.9 2.1 2.8 3.4 5 3.4s4.1-1.3 5-3.4c1 .8 2.5.6 3.2-.8.8-1.7-.3-3.7-2.6-4.2C16.8 7.5 14.6 6 12 6s-4.8 1.5-5.6 3.8Z" fill="rgba(255,255,255,0.46)" stroke="rgba(120,53,15,0.45)" stroke-width="0.9"/><ellipse cx="12" cy="6.1" rx="4.2" ry="1.6" fill="rgba(120,53,15,0.68)"/><line x1="12" y1="4.6" x2="12.6" y2="3.2" stroke="rgba(120,53,15,0.75)" stroke-width="1.2" stroke-linecap="round"/><circle cx="10" cy="12" r="0.9" fill="rgba(120,53,15,0.75)"/><circle cx="14" cy="12" r="0.9" fill="rgba(120,53,15,0.75)"/>`,
    `<path d="M6.5 16.8L8 8.5c.3-1.4 1.6-2.3 4-2.3s3.7.9 4 2.3l1.5 8.3a1.5 1.5 0 0 1-1.5 1.7H8a1.5 1.5 0 0 1-1.5-1.7Z" fill="rgba(255,255,255,0.46)" stroke="rgba(120,53,15,0.42)" stroke-width="0.9"/><path d="M7.8 9.2c1.1 1.4 2.5 1.2 4.2 0 1.7 1.2 3.1 1.4 4.2 0-.6-2.1-2-3-4.2-3s-3.6.9-4.2 3Z" fill="rgba(120,53,15,0.68)"/>`,
  ],

  // 5. Pochacco: Perked + floppy ear puppy head & varsity paw print
  pochacco: [
    `<path d="M6.6 8.2C4.5 6.8 3.2 7.5 3.6 9c.4 1.3 1.8 1.6 2.9 1.1.3 4.3 2.7 7.1 5.5 7.1s5.2-2.8 5.5-7.1c.9 0 2-1.8 2.2-4 .2-1.9-1-2.5-1.9-1.1-.6.9-1.1 2-1.4 2.9C15.1 6.7 13.7 6 12 6s-3.1.7-4.4 1.9l-.3-.8c-.3-.8-.5-1.1-.7 1.1Z" fill="rgba(255,255,255,0.52)" stroke="rgba(15,23,42,0.55)" stroke-width="0.95"/><circle cx="9.8" cy="11.6" r="0.95" fill="rgba(15,23,42,0.78)"/><circle cx="14.2" cy="11.6" r="0.95" fill="rgba(15,23,42,0.78)"/><ellipse cx="12" cy="13.2" rx="1.2" ry="0.8" fill="rgba(15,23,42,0.8)"/>`,
    `<ellipse cx="12" cy="14.4" rx="4" ry="3.2" fill="rgba(255,255,255,0.5)" stroke="rgba(15,23,42,0.45)" stroke-width="0.9"/><circle cx="7.4" cy="9.6" r="1.5" fill="rgba(255,255,255,0.55)" stroke="rgba(15,23,42,0.45)" stroke-width="0.8"/><circle cx="10.4" cy="7.5" r="1.55" fill="rgba(255,255,255,0.55)" stroke="rgba(15,23,42,0.45)" stroke-width="0.8"/><circle cx="13.6" cy="7.5" r="1.55" fill="rgba(255,255,255,0.55)" stroke="rgba(15,23,42,0.45)" stroke-width="0.8"/><circle cx="16.6" cy="9.6" r="1.5" fill="rgba(255,255,255,0.55)" stroke="rgba(15,23,42,0.45)" stroke-width="0.8"/>`,
  ],

  // 6. Hangyodon: Finned fish face & Sayuri octopus charm
  hangyodon: [
    `<path d="M12.5 4.2c1.4-.9 3-.2 2.8 1.5.7.2 1.3.7 1.3 1.4 1.5 1.1 2.4 3 2.4 5.1 0 3.7-3.1 6.4-7 6.4s-7-2.7-7-6.4c0-3.2 2.4-6.1 6-6.6.4-.8 1-1.1 1.5-1.4Z" fill="rgba(255,255,255,0.44)" stroke="rgba(255,255,255,0.76)" stroke-width="0.9"/><circle cx="9.6" cy="10.8" r="2.1" fill="rgba(255,255,255,0.82)"/><circle cx="14.4" cy="10.8" r="2.1" fill="rgba(255,255,255,0.82)"/><circle cx="9.8" cy="11" r="0.8" fill="rgba(15,76,92,0.82)"/><circle cx="14.2" cy="11" r="0.8" fill="rgba(15,76,92,0.82)"/><ellipse cx="12" cy="15" rx="4.2" ry="1.25" fill="rgba(249,168,212,0.88)"/>`,
    `<circle cx="12" cy="10.4" r="4.8" fill="rgba(255,255,255,0.48)" stroke="rgba(255,255,255,0.76)" stroke-width="0.9"/><path d="M6.8 14.2c1.2 2.2 2.2 2.4 3.2.8.8 2 2.2 2 4 0 1 1.6 2 1.4 3.2-.8" fill="rgba(255,255,255,0.42)" stroke="rgba(255,255,255,0.74)" stroke-width="0.9"/><circle cx="12" cy="12" r="1.4" fill="rgba(249,168,212,0.9)" stroke="rgba(15,76,92,0.45)" stroke-width="0.6"/>`,
  ],

  // 7. Hello Kitty: Whiskered cat head + signature red bow
  hellokitty: [
    `<path d="M6.2 7.5L5.8 4.4c0-.8.8-1.2 1.5-.7L10 5.6a8 8 0 0 1 4 0l2.7-1.9c.7-.5 1.5-.1 1.5.7l-.4 3.1c1.3 1.2 2 2.8 2 4.6 0 3.7-3.5 6.4-7.8 6.4s-7.8-2.7-7.8-6.4c0-1.8.7-3.4 2-4.6Z" fill="rgba(255,255,255,0.52)" stroke="rgba(15,23,42,0.45)" stroke-width="0.9"/><ellipse cx="15.8" cy="6.6" rx="2.4" ry="1.4" transform="rotate(20 15.8 6.6)" fill="rgba(239,68,68,0.82)"/><circle cx="9.6" cy="12.2" r="0.9" fill="rgba(15,23,42,0.75)"/><circle cx="14.4" cy="12.2" r="0.9" fill="rgba(15,23,42,0.75)"/><ellipse cx="12" cy="13.8" rx="1.15" ry="0.7" fill="rgba(250,204,21,0.92)"/>`,
    `<path d="M12 10.6L6.4 7.2c-1.8-1-2.6.8-2.2 4.6s1.6 5.2 2.4 4.4L12 13l5.4 3.2c.8.8 2-.6 2.4-4.4s-.4-5.6-2.2-4.6Z" fill="rgba(255,255,255,0.48)" stroke="rgba(255,255,255,0.8)" stroke-width="0.9"/><circle cx="12" cy="11.8" r="2.2" fill="rgba(255,255,255,0.68)"/>`,
  ],

  // 8. Badtz-Maru: 4-spike penguin head & XO punk star
  badtzmaru: [
    `<path d="M5.6 10.2l-.7-4.5 2.7 2 1.8-3.6 2 3.1 2-3.1 1.8 3.6 2.7-2-.7 4.5a6.6 6.6 0 0 1 1.6 4.1c0 3.3-3 5.8-6.8 5.8s-6.8-2.5-6.8-5.8a6.6 6.6 0 0 1 1.6-4.1Z" fill="rgba(255,255,255,0.22)" stroke="rgba(250,204,21,0.82)" stroke-width="1"/><path d="M7.6 12h3.4v1.8a1.7 1.7 0 0 1-3.4 0Z" fill="rgba(255,255,255,0.78)"/><path d="M13 12h3.4v1.8a1.7 1.7 0 0 1-3.4 0Z" fill="rgba(255,255,255,0.78)"/><polygon points="12,14.2 13.6,15.6 12,17 10.4,15.6" fill="rgba(250,204,21,0.92)"/>`,
    `<polygon points="12,3.6 14.3,9 20,9.5 15.6,13.4 17,19 12,16 7,19 8.4,13.4 4,9.5 9.7,9" fill="rgba(250,204,21,0.45)" stroke="rgba(255,255,255,0.75)" stroke-width="0.95"/>`,
  ],
};

const overlayUrlCache = new Map<string, string>();

export function getSanrioMotifVariant(colorHex: string): 0 | 1 {
  const clean = colorHex.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2 === 0 ? 0 : 1;
}

export function getSanrioSvgMotifMarkup(
  themeId: SanrioCharacterId,
  colorHex: string
): SanrioVectorMotif {
  const variant = getSanrioMotifVariant(colorHex);
  const pair = HEAD_AND_ITEM_SVGS[themeId] || HEAD_AND_ITEM_SVGS.cinnamoroll;
  return {
    variant,
    markup: pair[variant],
  };
}

export function getSanrioTileOverlayUrl(
  themeId: SanrioCharacterId,
  colorHex: string
): string {
  const variant = getSanrioMotifVariant(colorHex);
  const key = `${themeId}|${variant}`;
  const cached = overlayUrlCache.get(key);
  if (cached) return cached;

  const pair = HEAD_AND_ITEM_SVGS[themeId] || HEAD_AND_ITEM_SVGS.cinnamoroll;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${pair[variant]}</svg>`;
  const encoded = encodeURIComponent(svg);
  const dataUrl = `url("data:image/svg+xml,${encoded}")`;
  overlayUrlCache.set(key, dataUrl);
  return dataUrl;
}
