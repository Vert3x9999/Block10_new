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
    eyeBoxes: [
      [152, 163, 163, 179],
      [225, 172, 236, 187],
    ],
    outline: '#B98F64',
    lidFill: '#FFFFFF',
    blush: [
      [144, 190],
      [240, 198],
    ],
  },
  mymelody: {
    baseSrc: '/pets/rig/mymelody/base.png',
    eyesSrc: '/pets/rig/mymelody/eyes.png',
    eyeBoxes: [
      [183, 212, 201, 238],
      [272, 197, 290, 222],
    ],
    outline: '#BC8A55',
    lidFill: '#FFFFFF',
    blush: [
      [180, 238],
      [282, 224],
    ],
  },
  kuromi: {
    baseSrc: '/pets/rig/kuromi/base.png',
    eyesSrc: '/pets/rig/kuromi/eyes.png',
    eyeBoxes: [
      [151, 191, 172, 223],
      [232, 191, 253, 223],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [
      [154, 226],
      [246, 226],
    ],
  },
  pompompurin: {
    baseSrc: '/pets/rig/pompompurin/base.png',
    eyesSrc: '/pets/rig/pompompurin/eyes.png',
    eyeBoxes: [
      [155, 127, 165, 136],
      [250, 130, 259, 138],
    ],
    outline: '#552E31',
    lidFill: '#FFF9B0',
    blush: [
      [144, 148],
      [268, 150],
    ],
  },
  pochacco: {
    baseSrc: '/pets/rig/pochacco/base.png',
    eyesSrc: '/pets/rig/pochacco/eyes.png',
    eyeBoxes: [
      [194, 164, 206, 181],
      [265, 188, 277, 205],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [
      [184, 186],
      [274, 212],
    ],
  },
  hangyodon: {
    baseSrc: '/pets/rig/hangyodon/base.png',
    eyesSrc: '/pets/rig/hangyodon/eyes.png',
    eyeBoxes: [
      [124, 144, 184, 203],
      [201, 123, 261, 182],
    ],
    enclosedEyes: true,
    outline: '#6E5740',
    lidFill: '#63C2C7',
    blush: [],
  },
  hellokitty: {
    baseSrc: '/pets/rig/hellokitty/base.png',
    eyesSrc: '/pets/rig/hellokitty/eyes.png',
    eyeBoxes: [
      [127, 171, 146, 197],
      [255, 171, 274, 197],
    ],
    outline: '#231815',
    lidFill: '#FFFFFF',
    blush: [
      [122, 202],
      [276, 202],
    ],
  },
  badtzmaru: {
    baseSrc: '/pets/rig/badtzmaru/base.png',
    eyesSrc: '/pets/rig/badtzmaru/eyes.png',
    halfBlinkSrc: '/pets/rig/badtzmaru/half_blink.png',
    blinkSrc: '/pets/rig/badtzmaru/blink.png',
    happySrc: '/pets/rig/badtzmaru/happy.png',
    eyeBoxes: [
      [119, 137, 187, 184],
      [205, 143, 272, 192],
    ],
    enclosedEyes: true,
    badtzEyes: true,
    outline: '#F8FAFC',
    lidFill: '#231815',
    blush: [],
  },
};
