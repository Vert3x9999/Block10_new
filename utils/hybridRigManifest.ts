import { SanrioCharacterId } from '../types';

export interface EyesOnlyPetRig {
  baseSrc: string;
  eyesSrc: string;
  halfBlinkSrc?: string;
  blinkSrc?: string;
  happySrc?: string;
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
