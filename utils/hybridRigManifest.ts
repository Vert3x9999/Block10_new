import { PetSkinMode, SanrioCharacterId } from '../types';

export type Live2DIdleMode = 'blink' | 'wink_and_blink' | 'glance_only';

export interface EyesOnlyPetRig {
  baseSrc: string;
  eyesSrc: string;
  halfBlinkSrc?: string;
  blinkSrc?: string;
  winkSrc?: string;
  glanceSrc?: string;
  happySrc?: string;
  idleMode?: Live2DIdleMode;
  eyeBoxes: [number, number, number, number][];
  enclosedEyes?: boolean;
  badtzEyes?: boolean;
  outline: string;
  lidFill: string;
  blush: [number, number][];
}

/**
 * 100% Untouched Official Artwork + Eyes-Only Facial Expression Manifest.
 * Every character's body, ears, limbs, bows, berets, fins, wings, and original proportions
 * remain 100% intact inside `base.png`; ONLY exact official eye/pupil pixels live in `eyes.png`.
 */
export const HYBRID_LIVE2D_RIGS: Record<SanrioCharacterId, EyesOnlyPetRig> = {
  cinnamoroll: {
    baseSrc: '/pets/rig/cinnamoroll/base.png',
    eyesSrc: '/pets/rig/cinnamoroll/eyes.png',
    blinkSrc: '/pets/rig/cinnamoroll/blink.png',
    happySrc: '/pets/rig/cinnamoroll/happy.png',
    eyeBoxes: [
      [141, 154, 155, 175],
      [231, 165, 244, 185],
    ],
    outline: '#B98F64',
    lidFill: '#FFFFFF',
    blush: [],
  },
  mymelody: {
    baseSrc: '/pets/rig/mymelody/base.png',
    eyesSrc: '/pets/rig/mymelody/eyes.png',
    blinkSrc: '/pets/rig/mymelody/blink.png',
    happySrc: '/pets/rig/mymelody/happy.png',
    eyeBoxes: [
      [182, 217, 201, 245],
      [277, 201, 297, 228],
    ],
    outline: '#BC8A55',
    lidFill: '#FFFFFF',
    blush: [],
  },
  kuromi: {
    baseSrc: '/pets/rig/kuromi/base.png',
    eyesSrc: '/pets/rig/kuromi/eyes.png',
    blinkSrc: '/pets/rig/kuromi/blink.png',
    happySrc: '/pets/rig/kuromi/happy.png',
    eyeBoxes: [
      [148, 202, 172, 236],
      [228, 202, 252, 236],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [],
  },
  pompompurin: {
    baseSrc: '/pets/rig/pompompurin/base.png',
    eyesSrc: '/pets/rig/pompompurin/eyes.png',
    blinkSrc: '/pets/rig/pompompurin/blink.png',
    happySrc: '/pets/rig/pompompurin/happy.png',
    eyeBoxes: [
      [152, 126, 163, 135],
      [254, 128, 264, 138],
    ],
    outline: '#552E31',
    lidFill: '#FFF9B0',
    blush: [],
  },
  pochacco: {
    baseSrc: '/pets/rig/pochacco/base.png',
    eyesSrc: '/pets/rig/pochacco/eyes.png',
    blinkSrc: '/pets/rig/pochacco/blink.png',
    happySrc: '/pets/rig/pochacco/happy.png',
    eyeBoxes: [
      [194, 166, 207, 184],
      [270, 192, 283, 209],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [],
  },
  hangyodon: {
    baseSrc: '/pets/rig/hangyodon/base.png',
    eyesSrc: '/pets/rig/hangyodon/eyes.png',
    blinkSrc: '/pets/rig/hangyodon/blink.png',
    happySrc: '/pets/rig/hangyodon/happy.png',
    eyeBoxes: [
      [119, 144, 183, 208],
      [201, 122, 266, 185],
    ],
    enclosedEyes: true,
    outline: '#6E5740',
    lidFill: '#63C2C7',
    blush: [],
  },
  hellokitty: {
    baseSrc: '/pets/rig/hellokitty/base.png',
    eyesSrc: '/pets/rig/hellokitty/eyes.png',
    blinkSrc: '/pets/rig/hellokitty/blink.png',
    happySrc: '/pets/rig/hellokitty/happy.png',
    eyeBoxes: [
      [121, 173, 141, 201],
      [259, 173, 279, 201],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [],
  },
  badtzmaru: {
    baseSrc: '/pets/rig/badtzmaru/base.png',
    eyesSrc: '/pets/rig/badtzmaru/eyes.png',
    blinkSrc: '/pets/rig/badtzmaru/blink.png',
    happySrc: '/pets/rig/badtzmaru/happy.png',
    eyeBoxes: [
      [119, 137, 187, 184],
      [205, 143, 272, 192],
    ],
    enclosedEyes: true,
    badtzEyes: true,
    outline: '#CBD5E1',
    lidFill: '#231815',
    blush: [],
  },
};

/**
 * 2026 Sanrio Character Ranking / Official Collector Costume Rigs (`public/pets/rig_collector/<char>/`).
 * Purely visual skin variant — companion passive skills remain completely identical to classic pets!
 */
export const COLLECTOR_LIVE2D_RIGS: Record<SanrioCharacterId, EyesOnlyPetRig> = {
  cinnamoroll: {
    baseSrc: '/pets/rig_collector/cinnamoroll/base.png',
    eyesSrc: '/pets/rig_collector/cinnamoroll/eyes.png',
    blinkSrc: '/pets/rig_collector/cinnamoroll/blink.png',
    winkSrc: '/pets/rig_collector/cinnamoroll/wink.png',
    happySrc: '/pets/rig_collector/cinnamoroll/happy.png',
    idleMode: 'wink_and_blink',
    eyeBoxes: [
      [144, 189, 167, 214],
      [218, 208, 245, 231],
    ],
    outline: '#54B6E8',
    lidFill: '#FFFFFF',
    blush: [],
  },
  mymelody: {
    baseSrc: '/pets/rig_collector/mymelody/base.png',
    eyesSrc: '/pets/rig_collector/mymelody/eyes.png',
    blinkSrc: '/pets/rig_collector/mymelody/blink.png',
    happySrc: '/pets/rig_collector/mymelody/happy.png',
    idleMode: 'blink',
    eyeBoxes: [
      [136, 172, 168, 196],
      [230, 172, 262, 196],
    ],
    outline: '#4D3028',
    lidFill: '#FFFFFF',
    blush: [],
  },
  kuromi: {
    baseSrc: '/pets/rig_collector/kuromi/base.png',
    eyesSrc: '/pets/rig_collector/kuromi/eyes.png',
    blinkSrc: '/pets/rig_collector/kuromi/blink.png',
    winkSrc: '/pets/rig_collector/kuromi/wink.png',
    happySrc: '/pets/rig_collector/kuromi/happy.png',
    idleMode: 'wink_and_blink',
    eyeBoxes: [
      [154, 187, 184, 226],
      [239, 187, 273, 226],
    ],
    outline: '#2C222A',
    lidFill: '#FFFFFF',
    blush: [],
  },
  pompompurin: {
    baseSrc: '/pets/rig_collector/pompompurin/base.png',
    eyesSrc: '/pets/rig_collector/pompompurin/eyes.png',
    blinkSrc: '/pets/rig_collector/pompompurin/blink.png',
    winkSrc: '/pets/rig_collector/pompompurin/wink.png',
    happySrc: '/pets/rig_collector/pompompurin/happy.png',
    idleMode: 'wink_and_blink',
    eyeBoxes: [
      [176, 162, 197, 184],
      [248, 159, 272, 181],
    ],
    outline: '#5C3422',
    lidFill: '#FCE373',
    blush: [],
  },
  pochacco: {
    baseSrc: '/pets/rig_collector/pochacco/base.png',
    eyesSrc: '/pets/rig_collector/pochacco/eyes.png',
    blinkSrc: '/pets/rig_collector/pochacco/blink.png',
    winkSrc: '/pets/rig_collector/pochacco/wink.png',
    happySrc: '/pets/rig_collector/pochacco/happy.png',
    idleMode: 'wink_and_blink',
    eyeBoxes: [
      [170, 186, 195, 208],
      [234, 195, 257, 221],
    ],
    outline: '#2D2A2E',
    lidFill: '#FFFFFF',
    blush: [],
  },
  hangyodon: {
    baseSrc: '/pets/rig_collector/hangyodon/base.png',
    eyesSrc: '/pets/rig_collector/hangyodon/eyes.png',
    blinkSrc: '/pets/rig_collector/hangyodon/blink.png',
    happySrc: '/pets/rig_collector/hangyodon/happy.png',
    idleMode: 'blink',
    eyeBoxes: [
      [129, 137, 192, 199],
      [206, 134, 273, 202],
    ],
    enclosedEyes: false,
    outline: '#403C3A',
    lidFill: '#FFFFFF',
    blush: [],
  },
  hellokitty: {
    baseSrc: '/pets/rig_collector/hellokitty/base.png',
    eyesSrc: '/pets/rig_collector/hellokitty/eyes.png',
    blinkSrc: '/pets/rig_collector/hellokitty/blink.png',
    winkSrc: '/pets/rig_collector/hellokitty/wink.png',
    happySrc: '/pets/rig_collector/hellokitty/happy.png',
    idleMode: 'wink_and_blink',
    eyeBoxes: [
      [126, 153, 150, 182],
      [234, 156, 264, 182],
    ],
    outline: '#403438',
    lidFill: '#FFFFFF',
    blush: [],
  },
  badtzmaru: {
    baseSrc: '/pets/rig_collector/badtzmaru/base.png',
    eyesSrc: '/pets/rig_collector/badtzmaru/eyes.png',
    blinkSrc: '/pets/rig_collector/badtzmaru/blink.png',
    glanceSrc: '/pets/rig_collector/badtzmaru/glance.png',
    happySrc: '/pets/rig_collector/badtzmaru/happy.png',
    idleMode: 'glance_only',
    eyeBoxes: [
      [120, 151, 190, 200],
      [202, 151, 269, 199],
    ],
    enclosedEyes: true,
    badtzEyes: true,
    outline: '#CBD5E1',
    lidFill: '#2C2B2F',
    blush: [],
  },
};

export function getLive2DRig(
  charId: SanrioCharacterId,
  skin: PetSkinMode = 'classic'
): EyesOnlyPetRig {
  return skin === 'collector' ? COLLECTOR_LIVE2D_RIGS[charId] : HYBRID_LIVE2D_RIGS[charId];
}
