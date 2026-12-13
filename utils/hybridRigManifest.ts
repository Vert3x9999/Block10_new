import { SanrioCharacterId } from '../types';

export interface HybridRigPart {
  name: string;
  src: string;
  z: number;
  group: 'body' | 'head' | 'eyes';
  origin: [number, number];
  anim: string;
}

export interface HybridRigConfig {
  rootAnim: string;
  bodyAnim: string;
  bodyOrigin: [number, number];
  splitHeadTorso?: boolean;
  headPivot: [number, number];
  headAnim: string;
  eyeBoxes: [number, number, number, number][];
  enclosedEyes?: boolean;
  badtzEyes?: boolean;
  outline: string;
  lidFill: string;
  blush: [number, number][];
  parts: HybridRigPart[];
}

export const HYBRID_LIVE2D_RIGS: Record<SanrioCharacterId, HybridRigConfig> = {
  cinnamoroll: {
    rootAnim: 'l2d-cloud-float',
    bodyAnim: 'l2d-head-tilt-soft',
    bodyOrigin: [200, 210],
    headPivot: [200, 210],
    headAnim: '',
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
    parts: [
      { name: 'tail', src: '/pets/rig/cinnamoroll/tail.png', z: 1, group: 'body', origin: [154, 238], anim: 'l2d-tail-wag' },
      { name: 'ear_l', src: '/pets/rig/cinnamoroll/ear_l.png', z: 2, group: 'head', origin: [146, 152], anim: 'l2d-ear-flap-l' },
      { name: 'ear_r', src: '/pets/rig/cinnamoroll/ear_r.png', z: 2, group: 'head', origin: [244, 158], anim: 'l2d-ear-flap-r' },
      { name: 'body', src: '/pets/rig/cinnamoroll/body.png', z: 5, group: 'body', origin: [200, 205], anim: '' },
      { name: 'eyes', src: '/pets/rig/cinnamoroll/eyes.png', z: 6, group: 'eyes', origin: [200, 178], anim: '' },
    ],
  },
  mymelody: {
    rootAnim: '',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [224, 344],
    headPivot: [224, 244],
    headAnim: '',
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
    parts: [
      { name: 'tail', src: '/pets/rig/mymelody/tail.png', z: 1, group: 'body', origin: [278, 314], anim: 'l2d-tail-wag' },
      { name: 'ear_l', src: '/pets/rig/mymelody/ear_l.png', z: 2, group: 'head', origin: [156, 124], anim: 'l2d-ear-sway-l' },
      { name: 'body', src: '/pets/rig/mymelody/body.png', z: 5, group: 'body', origin: [224, 344], anim: '' },
      { name: 'eyes', src: '/pets/rig/mymelody/eyes.png', z: 6, group: 'eyes', origin: [232, 214], anim: '' },
      { name: 'bow', src: '/pets/rig/mymelody/bow.png', z: 8, group: 'head', origin: [164, 144], anim: 'l2d-bow-perk' },
    ],
  },
  kuromi: {
    rootAnim: '',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [200, 344],
    headPivot: [200, 240],
    headAnim: '',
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
    parts: [
      { name: 'tail', src: '/pets/rig/kuromi/tail.png', z: 1, group: 'body', origin: [248, 318], anim: 'l2d-tail-whip' },
      { name: 'ear_l', src: '/pets/rig/kuromi/ear_l.png', z: 2, group: 'head', origin: [146, 146], anim: 'l2d-ear-perk-l' },
      { name: 'ear_r', src: '/pets/rig/kuromi/ear_r.png', z: 2, group: 'head', origin: [254, 146], anim: 'l2d-ear-perk-r' },
      { name: 'body', src: '/pets/rig/kuromi/body.png', z: 5, group: 'body', origin: [200, 344], anim: '' },
      { name: 'eyes', src: '/pets/rig/kuromi/eyes.png', z: 6, group: 'eyes', origin: [200, 208], anim: '' },
    ],
  },
  pompompurin: {
    rootAnim: '',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [204, 346],
    headPivot: [204, 180],
    headAnim: '',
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
    parts: [
      { name: 'ear_l', src: '/pets/rig/pompompurin/ear_l.png', z: 2, group: 'head', origin: [120, 134], anim: 'l2d-ear-flop-l' },
      { name: 'ear_r', src: '/pets/rig/pompompurin/ear_r.png', z: 2, group: 'head', origin: [282, 134], anim: 'l2d-ear-flop-r' },
      { name: 'body', src: '/pets/rig/pompompurin/body.png', z: 5, group: 'body', origin: [204, 346], anim: '' },
      { name: 'eyes', src: '/pets/rig/pompompurin/eyes.png', z: 6, group: 'eyes', origin: [206, 132], anim: '' },
      { name: 'beret', src: '/pets/rig/pompompurin/beret.png', z: 8, group: 'head', origin: [204, 78], anim: 'l2d-beret-bob' },
    ],
  },
  pochacco: {
    rootAnim: 'l2d-cloud-float',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [200, 300],
    headPivot: [224, 212],
    headAnim: '',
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
    parts: [
      { name: 'ear_l', src: '/pets/rig/pochacco/ear_l.png', z: 2, group: 'head', origin: [166, 98], anim: 'l2d-ear-perk-l' },
      { name: 'ear_r', src: '/pets/rig/pochacco/ear_r.png', z: 2, group: 'head', origin: [284, 114], anim: 'l2d-ear-perk-r' },
      { name: 'body', src: '/pets/rig/pochacco/body.png', z: 5, group: 'body', origin: [200, 300], anim: '' },
      { name: 'tufts', src: '/pets/rig/pochacco/tufts.png', z: 6, group: 'head', origin: [246, 86], anim: 'l2d-tuft-bob' },
      { name: 'eyes', src: '/pets/rig/pochacco/eyes.png', z: 6, group: 'eyes', origin: [234, 184], anim: '' },
      { name: 'paw', src: '/pets/rig/pochacco/paw.png', z: 8, group: 'body', origin: [146, 250], anim: 'l2d-paw-kick' },
    ],
  },
  hangyodon: {
    rootAnim: 'l2d-swim-drift',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [200, 340],
    headPivot: [200, 210],
    headAnim: '',
    eyeBoxes: [
      [124, 144, 184, 203],
      [201, 123, 261, 182],
    ],
    enclosedEyes: true,
    outline: '#6E5740',
    lidFill: '#63C2C7',
    blush: [],
    parts: [
      { name: 'fin_top', src: '/pets/rig/hangyodon/fin_top.png', z: 1, group: 'head', origin: [216, 104], anim: 'l2d-fin-top' },
      { name: 'fin_l', src: '/pets/rig/hangyodon/fin_l.png', z: 1, group: 'head', origin: [114, 198], anim: 'l2d-fin-l' },
      { name: 'fin_r', src: '/pets/rig/hangyodon/fin_r.png', z: 1, group: 'head', origin: [278, 148], anim: 'l2d-fin-r' },
      { name: 'body', src: '/pets/rig/hangyodon/body.png', z: 5, group: 'body', origin: [200, 340], anim: '' },
      { name: 'eyes', src: '/pets/rig/hangyodon/eyes.png', z: 6, group: 'eyes', origin: [194, 162], anim: '' },
      { name: 'sayuri', src: '/pets/rig/hangyodon/sayuri.png', z: 8, group: 'body', origin: [254, 270], anim: 'l2d-sayuri-bob' },
    ],
  },
  hellokitty: {
    rootAnim: '',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [204, 348],
    splitHeadTorso: true,
    headPivot: [200, 234],
    headAnim: 'l2d-head-nod-kitty',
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
    parts: [
      { name: 'torso', src: '/pets/rig/hellokitty/torso.png', z: 2, group: 'body', origin: [204, 348], anim: '' },
      { name: 'whisk_l', src: '/pets/rig/hellokitty/whisk_l.png', z: 4, group: 'head', origin: [104, 192], anim: 'l2d-whisker-l' },
      { name: 'whisk_r', src: '/pets/rig/hellokitty/whisk_r.png', z: 4, group: 'head', origin: [296, 192], anim: 'l2d-whisker-r' },
      { name: 'head', src: '/pets/rig/hellokitty/head.png', z: 5, group: 'head', origin: [200, 234], anim: '' },
      { name: 'eyes', src: '/pets/rig/hellokitty/eyes.png', z: 6, group: 'eyes', origin: [200, 183], anim: '' },
      { name: 'bow', src: '/pets/rig/hellokitty/bow.png', z: 8, group: 'head', origin: [264, 102], anim: 'l2d-bow-perk' },
    ],
  },
  badtzmaru: {
    rootAnim: '',
    bodyAnim: 'l2d-body-breath',
    bodyOrigin: [204, 336],
    headPivot: [200, 212],
    headAnim: '',
    eyeBoxes: [
      [119, 136, 187, 184],
      [205, 143, 272, 192],
    ],
    enclosedEyes: true,
    badtzEyes: true,
    outline: '#F8FAFC',
    lidFill: '#231815',
    blush: [],
    parts: [
      { name: 'wing_r', src: '/pets/rig/badtzmaru/wing_r.png', z: 2, group: 'body', origin: [254, 224], anim: 'l2d-wing-flap-r' },
      { name: 'body', src: '/pets/rig/badtzmaru/body.png', z: 5, group: 'body', origin: [204, 336], anim: '' },
      { name: 'eyes', src: '/pets/rig/badtzmaru/eyes.png', z: 6, group: 'eyes', origin: [196, 152], anim: '' },
      { name: 'fan', src: '/pets/rig/badtzmaru/fan.png', z: 8, group: 'body', origin: [144, 224], anim: 'l2d-wing-fan-l' },
    ],
  },
};
