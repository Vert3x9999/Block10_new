import { SANRIO_CHARACTER_IDS } from '../constants';
import { SanrioCharacterId } from '../types';
import { COLLECTOR_LIVE2D_RIGS } from './hybridRigManifest';

const preloadedUrls = new Set<string>();
let globalPreloadStarted = false;

const warmUrl = (url: string) => {
  if (typeof window === 'undefined' || preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = url;
};

/**
 * Eagerly warm-cache a single Sanrio character's pet rig + all animated head/item tile layers.
 */
export function preloadSanrioCharacter(charId: SanrioCharacterId): void {
  warmUrl(`/pets/rig/${charId}/base.png`);
  warmUrl(`/pets/rig/${charId}/eyes.png`);
  warmUrl(`/pets/rig/${charId}/blink.png`);
  warmUrl(`/pets/rig/${charId}/happy.png`);
  warmUrl(`/tiles/${charId}/head.webp`);
  warmUrl(`/tiles/${charId}/head_base.webp`);
  warmUrl(`/tiles/${charId}/head_eyes.webp`);
  warmUrl(`/tiles/${charId}/head_blink.webp`);
  warmUrl(`/tiles/${charId}/head_happy.webp`);
  warmUrl(`/tiles/${charId}/item1.webp`);
  warmUrl(`/tiles/${charId}/item2.webp`);
}

/**
 * Eagerly preload all 8 Sanrio pets & core tile icons once on app boot so Wardrobe,
 * Gacha, Board, and Tray render instantaneously with zero missing/delayed frames.
 */
export function preloadAllSanrioAssets(): void {
  if (typeof window === 'undefined' || globalPreloadStarted) return;
  globalPreloadStarted = true;

  // Priority 1: Immediately warm all 8 pets + Wardrobe 3-charm preview strips + Nebula cosmic tiles
  for (const cid of SANRIO_CHARACTER_IDS) {
    warmUrl(`/pets/rig/${cid}/base.png`);
    warmUrl(`/pets/rig/${cid}/eyes.png`);
    warmUrl(`/pets/rig/${cid}/blink.png`);
    warmUrl(`/pets/rig/${cid}/happy.png`);
    warmUrl(`/tiles/${cid}/head.webp`);
    warmUrl(`/tiles/${cid}/item1.webp`);
    warmUrl(`/tiles/${cid}/item2.webp`);
  }
  warmUrl('/tiles/nebula/star_gold.webp');
  warmUrl('/tiles/nebula/star_cyan.webp');
  warmUrl('/tiles/nebula/star_violet.webp');
  warmUrl('/tiles/nebula/star_rose.webp');
  warmUrl('/tiles/nebula/sun.webp');
  warmUrl('/tiles/nebula/moon.webp');

  // Priority 2: Warm animated eye/blink/happy layers & viewport-matched Sanrio backdrops right after first paint
  const warmAnimLayers = () => {
    const isMobileViewport =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches;
    const bgPath = (name: string) =>
      isMobileViewport ? `/themes/mobile/${name}-bg-mobile.webp` : `/themes/${name}-bg.webp`;

    for (const cid of SANRIO_CHARACTER_IDS) {
      warmUrl(`/tiles/${cid}/head_base.webp`);
      warmUrl(`/tiles/${cid}/head_eyes.webp`);
      warmUrl(`/tiles/${cid}/head_blink.webp`);
      warmUrl(`/tiles/${cid}/head_happy.webp`);
      warmUrl(bgPath(cid));
      const cRig = COLLECTOR_LIVE2D_RIGS[cid];
      if (cRig) {
        warmUrl(cRig.baseSrc);
        warmUrl(cRig.eyesSrc);
        if (cRig.blinkSrc) warmUrl(cRig.blinkSrc);
        if (cRig.winkSrc) warmUrl(cRig.winkSrc);
        if (cRig.glanceSrc) warmUrl(cRig.glanceSrc);
        if (cRig.happySrc) warmUrl(cRig.happySrc);
      }
    }
    warmUrl(bgPath('gacha-machine'));
    warmUrl(bgPath('sanrio_allstars'));
  };

  const win = window as Window & { requestIdleCallback?: (cb: () => void) => void };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(warmAnimLayers);
  } else {
    globalThis.setTimeout(warmAnimLayers, 300);
  }
}

/**
 * Automatic transient-error retry handler for <img> tags (up to 2 cache-busted retries).
 */
export function retryImageOnError(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  const attempts = Number(img.dataset.retryCount || '0');
  if (attempts >= 2) return;
  img.dataset.retryCount = String(attempts + 1);
  const baseSrc = img.dataset.baseSrc || img.src.split('?')[0];
  img.dataset.baseSrc = baseSrc;
  window.setTimeout(() => {
    img.src = `${baseSrc}?r=${attempts + 1}`;
  }, 220 * (attempts + 1));
}
