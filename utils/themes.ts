import {
  BasicThemeId,
  CollectorThemeId,
  LegacyStyleThemeId,
  SanrioCharacterId,
  StyleThemeConfig,
  StyleThemeId,
} from '../types';
import { SANRIO_CHARACTER_IDS } from '../constants';

export const BASIC_THEME_IDS: readonly BasicThemeId[] = [
  'toybox',
  'nordic',
  'matcha',
  'sunset',
  'nebula',
] as const;

export const COLLECTOR_THEME_IDS: readonly CollectorThemeId[] = [
  'sanrio_allstars',
] as const;

export const ALL_ACTIVE_THEME_IDS: readonly StyleThemeId[] = [
  ...BASIC_THEME_IDS,
  ...SANRIO_CHARACTER_IDS,
  ...COLLECTOR_THEME_IDS,
] as const;

const LEGACY_TO_ACTIVE_MAP: Record<string, StyleThemeId> = {
  toybox: 'toybox',
  nordic: 'nordic',
  matcha: 'matcha',
  sunset: 'sunset',
  nebula: 'nebula',
  cinnamoroll: 'cinnamoroll',
  mymelody: 'mymelody',
  kuromi: 'kuromi',
  pompompurin: 'pompompurin',
  pochacco: 'pochacco',
  hangyodon: 'hangyodon',
  hellokitty: 'hellokitty',
  badtzmaru: 'badtzmaru',
  sanrio_allstars: 'sanrio_allstars',
  // Legacy theme migrations
  cinnacloud: 'cinnamoroll',
  mecha: 'toybox',
  knight: 'toybox',
  imperial: 'toybox',
  sakura: 'mymelody',
  cyber: 'nebula',
  matte: 'nordic',
  prism: 'nebula',
  pixel: 'toybox',
};

const ALL_FIRESTORE_ALLOWED_THEMES: readonly LegacyStyleThemeId[] = [
  'toybox',
  'nordic',
  'matcha',
  'sunset',
  'nebula',
  'sanrio_allstars',
  'cinnamoroll',
  'mymelody',
  'kuromi',
  'pompompurin',
  'pochacco',
  'hangyodon',
  'hellokitty',
  'badtzmaru',
  'cinnacloud',
  'mecha',
  'knight',
  'imperial',
  'sakura',
  'cyber',
  'matte',
  'prism',
  'pixel',
] as const;

export function isValidStyleTheme(val: unknown): val is StyleThemeId {
  return (
    typeof val === 'string' &&
    (ALL_ACTIVE_THEME_IDS as readonly string[]).includes(val)
  );
}

export function isValidFirestoreTheme(val: unknown): val is LegacyStyleThemeId {
  return (
    typeof val === 'string' &&
    (ALL_FIRESTORE_ALLOWED_THEMES as readonly string[]).includes(val)
  );
}

export function normalizeStyleTheme(val: unknown): StyleThemeId {
  if (typeof val !== 'string') return 'toybox';
  return LEGACY_TO_ACTIVE_MAP[val] ?? 'toybox';
}

export function isSanrioThemeId(val: unknown): val is SanrioCharacterId {
  return (
    typeof val === 'string' &&
    (SANRIO_CHARACTER_IDS as readonly string[]).includes(val)
  );
}

export function isCollectorThemeId(val: unknown): val is CollectorThemeId {
  return val === 'sanrio_allstars';
}

export const BASIC_THEMES: StyleThemeConfig[] = [
  {
    id: 'toybox',
    category: 'basic',
    cost: 0,
    isDark: false,
    name: { en: 'Toybox Arcade', zh: '玩具盒街機' },
    subtitle: {
      en: 'Signature Glossy Maple & Enamel',
      zh: '經典暖白積木 × 溫潤楓木框',
    },
    description: {
      en: 'Crisp studio ivory stage paired with glossy maple woodwork and vivid collectible enamel tiles.',
      zh: '奶油原木棋盤搭配飽和釉面積木，清爽百看不厭的 Block10 基準高階質感。',
    },
    previewColors: ['#FF4D4D', '#2563EB', '#F59E0B', '#10B981'],
    artBg: '/themes/toybox-bg.webp',
    badgeImg: '/themes/toybox-badge.webp',
  },
  {
    id: 'nordic',
    category: 'basic',
    cost: 800,
    isDark: false,
    name: { en: 'Nordic Fog', zh: '北歐極簡霧灰' },
    subtitle: {
      en: 'Architectural Linen & Fjord Stone',
      zh: '低飽和峽灣灰藍 × 北歐亞麻白',
    },
    description: {
      en: 'Calm gallery paper backdrop with mineral stone recesses and muted Scandinavian pigment tiles.',
      zh: '極簡畫廊霧白紙感配合峽灣岩灰棋槽，耐看低疲勞的斯堪地那維亞配色。',
    },
    previewColors: ['#3A86C8', '#2B9EB3', '#3D9970', '#E06C5A'],
    artBg: '/themes/nordic-bg.webp',
  },
  {
    id: 'matcha',
    category: 'basic',
    cost: 1200,
    isDark: false,
    name: { en: 'Kyoto Matcha', zh: '京都抹茶和菓' },
    subtitle: {
      en: 'Uji Tea Silk & Bamboo Tray',
      zh: '宇治濃茶釉彩 × 和紙竹編框',
    },
    description: {
      en: 'Warm wagashi rice-paper canvas framed by brushed bamboo rails with matcha, yuzu, and azuki glazes.',
      zh: '和紙宣白與茶席雅綠流轉，襯托抹茶、柚子蜜與紅豆和菓色磚的溫雅韻味。',
    },
    previewColors: ['#4C8C4A', '#2E8B7A', '#C99B1D', '#E07A2E'],
    artBg: '/themes/matcha-bg.webp',
  },
  {
    id: 'sunset',
    category: 'basic',
    cost: 1600,
    isDark: false,
    name: { en: 'Coastal Sunset', zh: '海岸落日珊瑚' },
    subtitle: {
      en: 'Golden Hour Peach & Amber Surf',
      zh: '夕陽流金海波 × 珊瑚暖砂盤',
    },
    description: {
      en: 'Animated golden horizon ripples behind sunlit sandstone slots and tropical coral-berry tiles.',
      zh: '動態夕陽海波映照暖砂棋盤，珊瑚橘與暮霞莓粉交織出明亮爽快的海風手感。',
    },
    previewColors: ['#F97316', '#EC4899', '#8B5CF6', '#06B6D4'],
    artBg: '/themes/sunset-bg.webp',
  },
  {
    id: 'nebula',
    category: 'basic',
    cost: 2200,
    isDark: true,
    name: { en: 'Cosmic Nebula V2', zh: '極境星雲深空 V2' },
    subtitle: {
      en: 'Unified Star Gems · Sun/Moon Light-Dark Easter Egg',
      zh: '統一星辰方塊 × 亮色太陽／暗色月亮彩蛋',
    },
    description: {
      en: 'Unified glowing faceted star blocks across cosmic hues—plus a secret celestial Easter egg: Sun in Light UI, Crescent Moon in Dark UI!',
      zh: '深邃星海統一採用立體光輝星辰方塊，更藏有日夜彩蛋：切換「亮色介面」展現璀璨太陽、切換「暗色介面」展現銀月星河！',
    },
    previewColors: ['#38BDF8', '#A855F7', '#F43F5E', '#34D399'],
    artBg: '/themes/nebula-bg.webp',
    badgeImg: '/themes/nebula-badge.webp',
  },
];

export const SANRIO_THEMES: StyleThemeConfig[] = [
  {
    id: 'cinnamoroll',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'Cinnamoroll Sky', zh: '大耳狗喜拿．雲朵舒芙蕾' },
    subtitle: {
      en: 'Fluffy Cloud Blue & Cinnamon Cream',
      zh: '蓬鬆天藍雲海 × 肉桂奶油瓷磚',
    },
    description: {
      en: 'Floating whipped clouds, sky-blue ceramic tiles, soft blush accents, and Live2D Cinnamoroll corner companion.',
      zh: '飄浮鬆軟白雲背景配上藍天陶瓷棋盤與肉桂奶油釉磚，還有純粹 2D 原版動態大耳狗在盤角伴玩！',
    },
    previewColors: ['#38BDF8', '#93C5FD', '#F472B6', '#C084FC'],
    artBg: '/themes/cinnamoroll-bg.webp',
    petImg: '/pets/cinnamoroll.webp',
  },
  {
    id: 'mymelody',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'My Melody Ribbon', zh: '美樂蒂．草莓蝴蝶結' },
    subtitle: {
      en: 'Strawberry Hood Pink & Sky Bow',
      zh: '甜美粉櫻兜帽 × 寶寶藍緞帶',
    },
    description: {
      en: 'Floating floral petals, strawberry milkshake quilt frame, pastel bow blue, and buttercream blocks.',
      zh: '柔粉草莓牛奶棋盤點綴淡藍蝴蝶結光影，奶油甜心配色搭配原版動態美樂蒂伴玩！',
    },
    previewColors: ['#F472B6', '#FB7185', '#7DD3FC', '#FBBF24'],
    artBg: '/themes/mymelody-bg.webp',
    petImg: '/pets/mymelody.webp',
  },
  {
    id: 'kuromi',
    category: 'sanrio',
    cost: 0,
    isDark: true,
    name: { en: 'Kuromi Punk Jester', zh: '酷洛米．闇夜粉骷髏' },
    subtitle: {
      en: 'Midnight Jester & Flamingo Skull',
      zh: '叛逆炭黑小惡魔 × 螢光粉紫',
    },
    description: {
      en: 'Dark boutique stage with drifting amethyst sparks, jester velvet board, skull pink & violet jewel tiles.',
      zh: '酷甜闇夜絲絨棋盤配合骷髏粉與電光紫寶石磚，點擊原版動態酷洛米還會傲嬌吐槽！',
    },
    previewColors: ['#EC4899', '#A855F7', '#F43F5E', '#38BDF8'],
    artBg: '/themes/kuromi-bg.webp',
    petImg: '/pets/kuromi.webp',
  },
  {
    id: 'pompompurin',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'Pompompurin Custard', zh: '布丁狗．焦糖奶酪盤' },
    subtitle: {
      en: 'Caramel Beret & Vanilla Pudding',
      zh: '黃金卡士達 × 濃郁焦糖貝雷帽',
    },
    description: {
      en: 'Warm oven-baked caramel glow, custard cream slots, chestnut brown borders, and jelly pudding blocks.',
      zh: '滿滿焦糖布丁香甜氛圍！奶黃棋槽嵌上可可烤焦糖光澤磚與Ｑ彈動態布丁狗！',
    },
    previewColors: ['#EAB308', '#D97706', '#92400E', '#EC4899'],
    artBg: '/themes/pompompurin-bg.webp',
    petImg: '/pets/pompompurin.webp',
  },
  {
    id: 'pochacco',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'Pochacco Varsity', zh: '帕恰狗．元氣運動會' },
    subtitle: {
      en: 'Crisp Court Mint & Varsity Red',
      zh: '白黑萌犬 × 運動紅T清爽球場',
    },
    description: {
      en: 'High-contrast athletic court lines, crisp white-and-ink frame, varsity scarlet & mint soda tiles.',
      zh: '元氣滿點紅白運動風格！清晰黑白網格線配上鮮紅球衣與薄荷汽水配色方塊。',
    },
    previewColors: ['#EF4444', '#10B981', '#0284C7', '#F59E0B'],
    artBg: '/themes/pochacco-bg.webp',
    petImg: '/pets/pochacco.webp',
  },
  {
    id: 'hangyodon',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'Hangyodon Lagoon', zh: '人魚漢頓．深海舒活泡泡' },
    subtitle: {
      en: 'Lagoon Aqua, Coral & Sayuri Red',
      zh: '碧藍人魚泡泡 × 小章魚百合香',
    },
    description: {
      en: 'Floating underwater bubbles over lagoon turquoise slots with coral-pink lips & Sayuri-red accent blocks.',
      zh: '水波泡泡飄浮的清涼海底秘境，孔雀藍青瓷磚配上珊瑚粉與小章魚紅點綴！',
    },
    previewColors: ['#06B6D4', '#0EA5E9', '#F43F5E', '#FB7185'],
    artBg: '/themes/hangyodon-bg.webp',
    petImg: '/pets/hangyodon.webp',
  },
  {
    id: 'hellokitty',
    category: 'sanrio',
    cost: 0,
    isDark: false,
    name: { en: 'Hello Kitty Ribbon', zh: '凱蒂貓．蘋果緞帶莊園' },
    subtitle: {
      en: 'Signature Scarlet Bow & Denim Blue',
      zh: '經典蘋果紅蝴蝶結 × 丹寧吊帶藍',
    },
    description: {
      en: 'Iconic apple-red bow sheen over porcelain ivory squares with denim cobalt, lemon drop & strawberry tiles.',
      zh: '經典紅藍黃原創三色神還原！瓷白底盤配蘋果紅蝴蝶結亮面釉磚與凱蒂貓伴玩！',
    },
    previewColors: ['#EF4444', '#2563EB', '#EAB308', '#F472B6'],
    artBg: '/themes/hellokitty-bg.webp',
    petImg: '/pets/hellokitty.webp',
  },
  {
    id: 'badtzmaru',
    category: 'sanrio',
    cost: 0,
    isDark: true,
    name: { en: 'Badtz-Maru Midnight', zh: '酷企鵝．叛逆尖刺舞台' },
    subtitle: {
      en: 'Obsidian Penguin & Neon Beak Gold',
      zh: '酷黑龐克墨盤 × 黃金鳥喙霓虹',
    },
    description: {
      en: 'Sleek dark obsidian stage with neon lemon gold, punk coral-red, and icy steel blue geometric blocks.',
      zh: '全黑龐克高反差舞台！深墨底座襯托閃耀鳥喙金與螢光桃紅方塊，酷企鵝隨時翻白眼応援！',
    },
    previewColors: ['#FACC15', '#FB7185', '#38BDF8', '#A78BFA'],
    artBg: '/themes/badtzmaru-bg.webp',
    petImg: '/pets/badtzmaru.webp',
  },
];

export const COLLECTOR_THEMES: StyleThemeConfig[] = [
  {
    id: 'sanrio_allstars',
    category: 'collector',
    cost: 0,
    isDark: false,
    name: { en: 'Sanrio Starlight All-Stars', zh: '三麗鷗．星耀全明星典藏' },
    subtitle: {
      en: 'All 8 Official Characters · Prismatic Collector Set',
      zh: '8 大官方角色集結 × 珍珠金耀典藏光暈',
    },
    description: {
      en: 'Supreme grand reward for completing all 8 Sanrio Gacha pools! Unites all 8 blinking official character head tiles, champagne-gold prismatic board, and celebration backdrop.',
      zh: '集齊三麗鷗 8 大轉蛋池之終極全系列典藏賞！將 8 位官方大耳狗～酷企鵝眨眼造型方塊、珍珠金耀棋盤與全明星天際舞台合而為一。',
    },
    previewColors: ['#38BDF8', '#F472B6', '#FACC15', '#A855F7'],
    artBg: '/themes/sanrio_allstars-bg.webp',
  },
];

export const ALL_COSMETIC_THEMES: StyleThemeConfig[] = [
  ...COLLECTOR_THEMES,
  ...BASIC_THEMES,
  ...SANRIO_THEMES,
];

export const STYLE_THEMES: StyleThemeConfig[] = BASIC_THEMES;

export function getThemeConfigById(themeId: StyleThemeId): StyleThemeConfig {
  return (
    ALL_COSMETIC_THEMES.find((t) => t.id === normalizeStyleTheme(themeId)) ||
    BASIC_THEMES[0]
  );
}

const THEME_PALETTES: Record<StyleThemeId, Record<string, string>> = {
  toybox: {
    '#ef4444': '#FF4D4D',
    '#f97316': '#FF851B',
    '#eab308': '#FACC15',
    '#22c55e': '#10B981',
    '#14b8a6': '#06B6D4',
    '#0ea5e9': '#2563EB',
    '#3b82f6': '#3B82F6',
    '#6366f1': '#6366F1',
    '#8b5cf6': '#8B5CF6',
    '#a855f7': '#A855F7',
    '#d946ef': '#E11D48',
    '#ec4899': '#EC4899',
    '#f43f5e': '#F43F5E',
  },
  nordic: {
    '#ef4444': '#E06C5A',
    '#f97316': '#EA8C55',
    '#eab308': '#D9A74A',
    '#22c55e': '#3D9970',
    '#14b8a6': '#2B9EB3',
    '#0ea5e9': '#3A86C8',
    '#3b82f6': '#4A6FA5',
    '#6366f1': '#646EA8',
    '#8b5cf6': '#7C6FA6',
    '#a855f7': '#936B9E',
    '#d946ef': '#B85D82',
    '#ec4899': '#CE6B83',
    '#f43f5e': '#D65B6B',
  },
  matcha: {
    '#ef4444': '#D9534F',
    '#f97316': '#E07A2E',
    '#eab308': '#C99B1D',
    '#22c55e': '#4C8C4A',
    '#14b8a6': '#2E8B7A',
    '#0ea5e9': '#3E82A0',
    '#3b82f6': '#4B6E94',
    '#6366f1': '#6B6A94',
    '#8b5cf6': '#8A6791',
    '#a855f7': '#A15E82',
    '#d946ef': '#BA5A70',
    '#ec4899': '#D46A7E',
    '#f43f5e': '#C84B55',
  },
  sunset: {
    '#ef4444': '#F43F5E',
    '#f97316': '#F97316',
    '#eab308': '#F59E0B',
    '#22c55e': '#10B981',
    '#14b8a6': '#06B6D4',
    '#0ea5e9': '#0EA5E9',
    '#3b82f6': '#3B82F6',
    '#6366f1': '#6366F1',
    '#8b5cf6': '#8B5CF6',
    '#a855f7': '#A855F7',
    '#d946ef': '#D946EF',
    '#ec4899': '#EC4899',
    '#f43f5e': '#E11D48',
  },
  nebula: {
    '#ef4444': '#FB7185',
    '#f97316': '#FB923C',
    '#eab308': '#FACC15',
    '#22c55e': '#34D399',
    '#14b8a6': '#2DD4BF',
    '#0ea5e9': '#38BDF8',
    '#3b82f6': '#60A5FA',
    '#6366f1': '#818CF8',
    '#8b5cf6': '#A78BFA',
    '#a855f7': '#C084FC',
    '#d946ef': '#E879F9',
    '#ec4899': '#F472B6',
    '#f43f5e': '#FB7185',
  },
  cinnamoroll: {
    '#ef4444': '#F472B6',
    '#f97316': '#FB923C',
    '#eab308': '#FBBF24',
    '#22c55e': '#34D399',
    '#14b8a6': '#2DD4BF',
    '#0ea5e9': '#38BDF8',
    '#3b82f6': '#60A5FA',
    '#6366f1': '#818CF8',
    '#8b5cf6': '#A78BFA',
    '#a855f7': '#C084FC',
    '#d946ef': '#E879F9',
    '#ec4899': '#EC4899',
    '#f43f5e': '#FB7185',
  },
  mymelody: {
    '#ef4444': '#FB7185',
    '#f97316': '#F97316',
    '#eab308': '#F59E0B',
    '#22c55e': '#34D399',
    '#14b8a6': '#38BDF8',
    '#0ea5e9': '#60A5FA',
    '#3b82f6': '#7DD3FC',
    '#6366f1': '#A78BFA',
    '#8b5cf6': '#C084FC',
    '#a855f7': '#E879F9',
    '#d946ef': '#EC4899',
    '#ec4899': '#F472B6',
    '#f43f5e': '#F43F5E',
  },
  kuromi: {
    '#ef4444': '#F43F5E',
    '#f97316': '#FB7185',
    '#eab308': '#E879F9',
    '#22c55e': '#2DD4BF',
    '#14b8a6': '#22D3EE',
    '#0ea5e9': '#38BDF8',
    '#3b82f6': '#818CF8',
    '#6366f1': '#8B5CF6',
    '#8b5cf6': '#A855F7',
    '#a855f7': '#C084FC',
    '#d946ef': '#EC4899',
    '#ec4899': '#F472B6',
    '#f43f5e': '#E11D48',
  },
  pompompurin: {
    '#ef4444': '#B45309',
    '#f97316': '#D97706',
    '#eab308': '#EAB308',
    '#22c55e': '#65A30D',
    '#14b8a6': '#0D9488',
    '#0ea5e9': '#D97706',
    '#3b82f6': '#92400E',
    '#6366f1': '#B45309',
    '#8b5cf6': '#EA580C',
    '#a855f7': '#EC4899',
    '#d946ef': '#F43F5E',
    '#ec4899': '#FB7185',
    '#f43f5e': '#E11D48',
  },
  pochacco: {
    '#ef4444': '#EF4444',
    '#f97316': '#F97316',
    '#eab308': '#EAB308',
    '#22c55e': '#10B981',
    '#14b8a6': '#06B6D4',
    '#0ea5e9': '#0284C7',
    '#3b82f6': '#2563EB',
    '#6366f1': '#4F46E5',
    '#8b5cf6': '#7C3AED',
    '#a855f7': '#334155',
    '#d946ef': '#E11D48',
    '#ec4899': '#EC4899',
    '#f43f5e': '#DC2626',
  },
  hangyodon: {
    '#ef4444': '#F43F5E',
    '#f97316': '#FB7185',
    '#eab308': '#F59E0B',
    '#22c55e': '#10B981',
    '#14b8a6': '#14B8A6',
    '#0ea5e9': '#06B6D4',
    '#3b82f6': '#0284C7',
    '#6366f1': '#3B82F6',
    '#8b5cf6': '#8B5CF6',
    '#a855f7': '#EC4899',
    '#d946ef': '#F472B6',
    '#ec4899': '#FB7185',
    '#f43f5e': '#E11D48',
  },
  hellokitty: {
    '#ef4444': '#EF4444',
    '#f97316': '#F97316',
    '#eab308': '#EAB308',
    '#22c55e': '#16A34A',
    '#14b8a6': '#0EA5E9',
    '#0ea5e9': '#2563EB',
    '#3b82f6': '#1D4ED8',
    '#6366f1': '#6366F1',
    '#8b5cf6': '#EC4899',
    '#a855f7': '#F472B6',
    '#d946ef': '#FB7185',
    '#ec4899': '#F43F5E',
    '#f43f5e': '#DC2626',
  },
  badtzmaru: {
    '#ef4444': '#FB7185',
    '#f97316': '#FACC15',
    '#eab308': '#FDE047',
    '#22c55e': '#34D399',
    '#14b8a6': '#22D3EE',
    '#0ea5e9': '#38BDF8',
    '#3b82f6': '#60A5FA',
    '#6366f1': '#818CF8',
    '#8b5cf6': '#A78BFA',
    '#a855f7': '#C084FC',
    '#d946ef': '#F472B6',
    '#ec4899': '#FB7185',
    '#f43f5e': '#F43F5E',
  },
  sanrio_allstars: {
    '#ef4444': '#EF4444',
    '#f97316': '#FACC15',
    '#eab308': '#F59E0B',
    '#22c55e': '#10B981',
    '#14b8a6': '#06B6D4',
    '#0ea5e9': '#38BDF8',
    '#3b82f6': '#38BDF8',
    '#6366f1': '#818CF8',
    '#8b5cf6': '#A855F7',
    '#a855f7': '#C084FC',
    '#d946ef': '#F472B6',
    '#ec4899': '#F472B6',
    '#f43f5e': '#FB7185',
  },
};

export function mapThemeBlockColor(
  rawColor: string | null,
  styleTheme: StyleThemeId = 'toybox',
): string | null {
  if (!rawColor) return null;
  const normalized = normalizeStyleTheme(styleTheme);
  const palette = THEME_PALETTES[normalized] || THEME_PALETTES.toybox;
  return palette[rawColor.toLowerCase()] || rawColor;
}

/**
 * Natural pigment tint/shade blender accepting fractional ratios (-1..1, e.g. 0.22 / -0.20)
 * as well as percentage numbers (-100..100).
 */
export function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return hex;
  const ratio = Math.abs(amount) > 1 ? amount / 100 : amount;
  const num = parseInt(full, 16);
  const r0 = (num >> 16) & 0xff;
  const g0 = (num >> 8) & 0xff;
  const b0 = num & 0xff;
  const blend = (c: number) =>
    ratio >= 0
      ? Math.min(255, Math.round(c + (255 - c) * ratio))
      : Math.max(0, Math.round(c * (1 + ratio)));
  const r = blend(r0);
  const g = blend(g0);
  const b = blend(b0);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export interface ThemeClassRecipe {
  isDark: boolean;
  accentColor: string;
  card: string;
  gameCard: string;
  cardHover: string;
  modal: string;
  subSurface: string;
  gameSubSurface: string;
  iconBtn: string;
  gameIconBtn: string;
  primaryBtn: string;
  boardFrame: string;
  emptyCell: string;
  cellRadius: string;
  traySlot: string;
  traySlotSelected: string;
  dockBar: string;
  adventureCard: string;
  infiniteCard: string;
  displayFont: string;
}

export function getThemeClasses(
  styleTheme: StyleThemeId,
  uiMode?: 'light' | 'dark'
): ThemeClassRecipe {
  const id = normalizeStyleTheme(styleTheme);

  // Cosmic Nebula Light-Mode Solar Observatory Easter Egg (亮色介面展現璀璨金陽!)
  if (id === 'nebula' && uiMode === 'light') {
    return {
      isDark: false,
      accentColor: '#F59E0B',
      card: 'bg-amber-50/92 border border-amber-300/65 shadow-[0_12px_32px_rgba(217,119,6,0.14)] text-slate-900',
      gameCard:
        'bg-amber-50/66 border border-amber-300/65 shadow-[0_12px_32px_rgba(217,119,6,0.12)] text-slate-900',
      cardHover:
        'hover:border-amber-400 hover:shadow-[0_16px_36px_rgba(245,158,11,0.22)] active:scale-[0.99]',
      modal:
        'bg-[#FFFDF5]/95 border-2 border-amber-300/75 shadow-[0_24px_64px_rgba(180,83,9,0.22)] text-slate-900',
      subSurface: 'bg-amber-100/90 border border-amber-300/55 text-amber-950',
      gameSubSurface:
        'bg-amber-100/64 border border-amber-300/55 text-amber-950',
      iconBtn:
        'bg-white/95 border border-amber-300/65 text-amber-950 hover:bg-amber-50 shadow-sm active:scale-95',
      gameIconBtn:
        'bg-white/78 border border-amber-300/65 text-amber-950 hover:bg-amber-50/90 shadow-sm active:scale-95',
      primaryBtn:
        'bg-gradient-to-r from-amber-400 via-orange-500 to-sky-500 text-white border-b-4 border-amber-800 shadow-[0_6px_18px_rgba(245,158,11,0.32)] active:border-b-0 active:translate-y-[2px]',
      boardFrame:
        'bg-gradient-to-br from-sky-100/54 via-amber-50/52 to-indigo-100/54 border-[4px] border-amber-400/75 shadow-[0_20px_46px_rgba(217,119,6,0.18),0_0_24px_rgba(251,191,36,0.2),0_6px_0_#D97706] ring-2 ring-white/80 rounded-[24px]',
      emptyCell: 'bg-white/50 border border-amber-200/70 shadow-inner',
      cellRadius: 'rounded-[6px]',
      traySlot:
        'bg-white/56 border border-amber-300/65 shadow-sm rounded-[22px]',
      traySlotSelected:
        'bg-amber-50/80 border-2 border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.35)] rounded-[22px]',
      dockBar:
        'bg-[#FFFDF5]/95 md:backdrop-blur-md border-t border-amber-300/60 shadow-[0_-8px_24px_rgba(217,119,6,0.12)]',
      adventureCard:
        'bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white border border-amber-200/60 border-b-4 border-b-orange-800 shadow-[0_14px_34px_rgba(245,158,11,0.32)]',
      infiniteCard:
        'bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-600 text-white border border-sky-200/50 border-b-4 border-b-indigo-800 shadow-[0_14px_34px_rgba(56,189,248,0.28)]',
      displayFont: 'font-sans tracking-tight',
    };
  }

  const base = getBaseThemeClasses(id);
  if (!uiMode) return base;

  // Seamless polarity adaptation when user explicitly toggles Light/Dark in Settings on any other theme
  if (uiMode === 'dark' && !base.isDark) {
    return {
      ...base,
      isDark: true,
      card: 'bg-slate-900/92 border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.52)] text-slate-100',
      gameCard:
        'bg-slate-900/64 border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.48)] text-slate-100',
      modal: 'bg-[#0F1526]/95 border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.78)] text-slate-100',
      subSurface: 'bg-slate-800/85 border border-white/12 text-slate-200',
      gameSubSurface: 'bg-slate-800/64 border border-white/12 text-slate-200',
      iconBtn: 'bg-slate-800/95 border border-white/15 text-slate-100 hover:bg-slate-700 shadow-sm active:scale-95',
      gameIconBtn: 'bg-slate-800/76 border border-white/15 text-slate-100 hover:bg-slate-700/85 shadow-sm active:scale-95',
      traySlot: 'bg-slate-900/56 border border-white/15 shadow-sm rounded-[22px]',
      traySlotSelected: 'bg-slate-800/78 border-2 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.32)] rounded-[22px]',
      dockBar: 'bg-[#0D1322]/95 md:backdrop-blur-md border-t border-white/15 shadow-[0_-8px_24px_rgba(0,0,0,0.5)]',
    };
  }

  if (uiMode === 'light' && base.isDark) {
    return {
      ...base,
      isDark: false,
      card: 'bg-white/94 border border-slate-200/90 shadow-[0_12px_30px_rgba(15,23,42,0.12)] text-slate-900',
      gameCard:
        'bg-white/66 border border-slate-200/85 shadow-[0_12px_30px_rgba(15,23,42,0.1)] text-slate-900',
      modal: 'bg-white/96 border border-slate-200 shadow-[0_24px_60px_rgba(15,23,42,0.2)] text-slate-900',
      subSurface: 'bg-slate-100/92 border border-slate-200 text-slate-800',
      gameSubSurface: 'bg-slate-100/66 border border-slate-200/80 text-slate-800',
      iconBtn: 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 shadow-sm active:scale-95',
      gameIconBtn: 'bg-white/78 border border-slate-200 text-slate-800 hover:bg-slate-50/90 shadow-sm active:scale-95',
      traySlot: 'bg-white/56 border border-slate-200/85 shadow-sm rounded-[22px]',
      traySlotSelected: 'bg-amber-50/80 border-2 border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.28)] rounded-[22px]',
      dockBar: 'bg-white/95 md:backdrop-blur-md border-t border-slate-200 shadow-[0_-8px_24px_rgba(15,23,42,0.1)]',
    };
  }

  return base;
}

function getBaseThemeClasses(id: StyleThemeId): ThemeClassRecipe {
  switch (id) {
    case 'nordic':
      return {
        isDark: false,
        accentColor: '#3A86C8',
        card: 'bg-white/95 border border-[#D4DEE9] shadow-[0_10px_26px_rgba(30,41,59,0.08)] text-slate-900',
        gameCard:
          'bg-white/66 border border-[#D4DEE9]/85 shadow-[0_10px_26px_rgba(30,41,59,0.08)] text-slate-900',
        cardHover:
          'hover:border-sky-300 hover:shadow-[0_14px_30px_rgba(58,134,200,0.14)] active:scale-[0.99]',
        modal:
          'bg-[#F9FBFE]/95 border border-[#CBD5E1] shadow-[0_24px_60px_rgba(15,23,42,0.22)] text-slate-900',
        subSurface: 'bg-[#EBF0F6] border border-[#D5DFE9] text-slate-800',
        gameSubSurface:
          'bg-[#EBF0F6]/66 border border-[#D5DFE9]/80 text-slate-800',
        iconBtn:
          'bg-white border border-[#CBD5E1] text-slate-700 hover:bg-slate-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border border-[#CBD5E1] text-slate-700 hover:bg-slate-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-b-4 border-blue-800 shadow-[0_6px_16px_rgba(37,99,235,0.26)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#DFE7F0]/54 border-[4px] border-[#CBD5E1] shadow-[0_18px_38px_rgba(30,41,59,0.14),0_6px_0_#B8C5D4] ring-1 ring-white/80 rounded-2xl',
        emptyCell:
          'bg-[#ECF1F7]/50 border border-[#C6D2E0]/70 shadow-inner',
        cellRadius: 'rounded-[3px]',
        traySlot:
          'bg-white/56 border border-[#D5DFE9]/85 shadow-sm rounded-2xl',
        traySlotSelected:
          'bg-sky-50/80 border-2 border-sky-500 shadow-[0_0_16px_rgba(56,189,248,0.28)] rounded-2xl',
        dockBar:
          'bg-white/95 md:backdrop-blur-md border-t border-[#CBD5E1] shadow-[0_-8px_24px_rgba(15,23,42,0.08)]',
        adventureCard:
          'bg-gradient-to-br from-[#3B73A8] via-[#2C5B8F] to-[#1E3F6B] text-white border border-[#93C5FD]/35 border-b-4 border-b-[#132947] shadow-[0_14px_30px_rgba(30,63,107,0.26)]',
        infiniteCard:
          'bg-gradient-to-br from-[#2F7D7B] via-[#286673] to-[#1F4A5B] text-white border border-[#99F6E4]/35 border-b-4 border-b-[#14303C] shadow-[0_14px_30px_rgba(31,74,91,0.24)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'matcha':
      return {
        isDark: false,
        accentColor: '#4C8C4A',
        card: 'bg-[#FAFDF6]/95 border border-[#C4D7B2] shadow-[0_12px_28px_rgba(30,53,36,0.09)] text-[#1E3524]',
        gameCard:
          'bg-[#FAFDF6]/68 border border-[#C4D7B2]/85 shadow-[0_12px_28px_rgba(30,53,36,0.09)] text-[#1E3524]',
        cardHover:
          'hover:border-emerald-400 hover:shadow-[0_14px_30px_rgba(34,84,61,0.14)] active:scale-[0.99]',
        modal:
          'bg-[#FAFDF6]/95 border border-[#B7CCA3] shadow-[0_24px_60px_rgba(20,40,24,0.24)] text-[#1E3524]',
        subSurface: 'bg-[#E9F1DF] border border-[#C4D7B2] text-[#1E3524]',
        gameSubSurface:
          'bg-[#E9F1DF]/66 border border-[#C4D7B2]/80 text-[#1E3524]',
        iconBtn:
          'bg-[#FAFDF6] border border-[#B7CCA3] text-[#284730] hover:bg-[#EEF5E5] shadow-sm active:scale-95',
        gameIconBtn:
          'bg-[#FAFDF6]/78 border border-[#B7CCA3] text-[#284730] hover:bg-[#EEF5E5]/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-emerald-600 to-green-700 text-white border-b-4 border-green-900 shadow-[0_6px_16px_rgba(21,128,61,0.28)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#DCE6D0]/54 border-[5px] border-[#84A974] shadow-[0_18px_38px_rgba(34,84,61,0.16),0_7px_0_#6B8F5B] ring-2 ring-[#F4F7EE]/85 rounded-[24px]',
        emptyCell:
          'bg-[#EDF3E4]/50 border border-[#B4CAA0]/70 shadow-inner',
        cellRadius: 'rounded-[11px]',
        traySlot:
          'bg-[#FAFDF6]/56 border border-[#C4D7B2]/85 shadow-sm rounded-[20px]',
        traySlotSelected:
          'bg-emerald-50/80 border-2 border-emerald-600 shadow-[0_0_16px_rgba(16,185,129,0.28)] rounded-[20px]',
        dockBar:
          'bg-[#FAFDF6]/95 md:backdrop-blur-md border-t border-[#B7CCA3] shadow-[0_-8px_24px_rgba(20,40,24,0.08)]',
        adventureCard:
          'bg-gradient-to-br from-[#3E7A45] via-[#2F633B] to-[#1E462C] text-white border border-[#BBF7D0]/35 border-b-4 border-b-[#122D1C] shadow-[0_14px_30px_rgba(30,70,44,0.28)]',
        infiniteCard:
          'bg-gradient-to-br from-[#B8862B] via-[#9C6822] to-[#744818] text-white border border-[#FDE68A]/35 border-b-4 border-b-[#4A2C0E] shadow-[0_14px_30px_rgba(116,72,24,0.25)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'sunset':
      return {
        isDark: false,
        accentColor: '#F97316',
        card: 'bg-white/95 border border-[#FED7AA] shadow-[0_12px_30px_rgba(234,88,12,0.12)] text-[#431407]',
        gameCard:
          'bg-white/66 border border-[#FED7AA]/85 shadow-[0_12px_30px_rgba(234,88,12,0.11)] text-[#431407]',
        cardHover:
          'hover:border-orange-400 hover:shadow-[0_16px_34px_rgba(249,115,22,0.18)] active:scale-[0.99]',
        modal:
          'bg-[#FFFBF7]/95 border border-[#FDBA74] shadow-[0_24px_60px_rgba(124,45,18,0.25)] text-[#431407]',
        subSurface: 'bg-[#FFEBDD] border border-[#FED7AA] text-[#7C2D12]',
        gameSubSurface:
          'bg-[#FFEBDD]/66 border border-[#FED7AA]/80 text-[#7C2D12]',
        iconBtn:
          'bg-white border border-[#FED7AA] text-[#9A3412] hover:bg-orange-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border border-[#FED7AA] text-[#9A3412] hover:bg-orange-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-r from-orange-500 via-rose-500 to-pink-500 text-white border-b-4 border-rose-700 shadow-[0_6px_18px_rgba(244,63,94,0.32)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#FFE0CC]/54 border-[5px] border-[#FB923C] shadow-[0_18px_40px_rgba(234,88,12,0.18),0_7px_0_#EA580C] ring-2 ring-white/80 rounded-[26px]',
        emptyCell:
          'bg-[#FFF7F0]/50 border border-[#FDBA74]/68 shadow-inner',
        cellRadius: 'rounded-[8px]',
        traySlot:
          'bg-white/56 border border-[#FED7AA]/85 shadow-sm rounded-[22px]',
        traySlotSelected:
          'bg-orange-50/80 border-2 border-orange-500 shadow-[0_0_16px_rgba(249,115,22,0.3)] rounded-[22px]',
        dockBar:
          'bg-[#FFFBF7]/95 md:backdrop-blur-md border-t border-[#FED7AA] shadow-[0_-8px_24px_rgba(234,88,12,0.12)]',
        adventureCard:
          'bg-gradient-to-br from-orange-500 via-rose-500 to-pink-600 text-white border border-orange-200/45 border-b-4 border-b-rose-800 shadow-[0_14px_30px_rgba(244,63,94,0.3)]',
        infiniteCard:
          'bg-gradient-to-br from-violet-500 via-fuchsia-500 to-rose-500 text-white border border-pink-200/45 border-b-4 border-b-purple-800 shadow-[0_14px_30px_rgba(168,85,247,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'nebula':
      return {
        isDark: true,
        accentColor: '#38BDF8',
        card: 'bg-[#0F1733]/95 border border-indigo-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.58)] text-slate-50',
        gameCard:
          'bg-[#0F1733]/62 border border-indigo-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.52)] text-slate-50',
        cardHover:
          'hover:border-sky-400/65 hover:shadow-[0_16px_38px_rgba(56,189,248,0.22)] active:scale-[0.99]',
        modal:
          'bg-[#0D132B]/95 border border-indigo-400/45 shadow-[0_24px_70px_rgba(0,0,0,0.8)] text-slate-50',
        subSurface:
          'bg-[#172147]/90 border border-indigo-400/30 text-sky-100',
        gameSubSurface:
          'bg-[#172147]/64 border border-indigo-400/30 text-sky-100',
        iconBtn:
          'bg-[#172247] border border-indigo-400/40 text-sky-100 hover:bg-[#1E2C5C] shadow-md active:scale-95',
        gameIconBtn:
          'bg-[#172247]/76 border border-indigo-400/40 text-sky-100 hover:bg-[#1E2C5C]/88 shadow-md active:scale-95',
        primaryBtn:
          'bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 text-white border-b-4 border-indigo-900 shadow-[0_6px_20px_rgba(56,189,248,0.35)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#0D132B]/58 border-[4px] border-indigo-400/50 shadow-[0_20px_50px_rgba(2,6,23,0.72),0_0_28px_rgba(99,102,241,0.22),0_6px_0_#1E1B4B] ring-1 ring-sky-300/30 rounded-[24px]',
        emptyCell:
          'bg-[#131C3A]/54 border border-indigo-400/28 shadow-inner',
        cellRadius: 'rounded-[4px]',
        traySlot:
          'bg-[#0F1733]/56 border border-indigo-400/35 shadow-md rounded-[22px]',
        traySlotSelected:
          'bg-[#18244D]/78 border-2 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.35)] rounded-[22px]',
        dockBar:
          'bg-[#0D132B]/95 md:backdrop-blur-md border-t border-indigo-400/35 shadow-[0_-8px_28px_rgba(0,0,0,0.55)]',
        adventureCard:
          'bg-gradient-to-br from-sky-500 via-indigo-600 to-violet-700 text-white border border-sky-300/40 border-b-4 border-b-indigo-950 shadow-[0_14px_34px_rgba(56,189,248,0.32)]',
        infiniteCard:
          'bg-gradient-to-br from-fuchsia-600 via-purple-700 to-indigo-800 text-white border border-fuchsia-300/40 border-b-4 border-b-purple-950 shadow-[0_14px_34px_rgba(192,132,252,0.3)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'cinnamoroll':
      return {
        isDark: false,
        accentColor: '#38BDF8',
        card: 'bg-white/95 border border-sky-200 shadow-[0_12px_32px_rgba(56,189,248,0.14)] text-sky-950',
        gameCard:
          'bg-white/66 border border-sky-200/85 shadow-[0_12px_32px_rgba(56,189,248,0.13)] text-sky-950',
        cardHover:
          'hover:border-sky-400 hover:shadow-[0_16px_34px_rgba(56,189,248,0.22)] active:scale-[0.99]',
        modal:
          'bg-[#F8FCFF]/95 border-2 border-sky-200 shadow-[0_24px_60px_rgba(14,165,233,0.24)] text-sky-950',
        subSurface: 'bg-sky-50/95 border border-sky-200 text-sky-900',
        gameSubSurface:
          'bg-sky-50/66 border border-sky-200/80 text-sky-900',
        iconBtn:
          'bg-white border-2 border-sky-200 text-sky-800 hover:bg-sky-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-sky-200 text-sky-800 hover:bg-sky-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-sky-400 to-sky-600 text-white border-b-4 border-sky-800 shadow-[0_6px_16px_rgba(14,165,233,0.32)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#D9F0FF]/54 border-[5px] border-sky-300 shadow-[0_18px_40px_rgba(56,189,248,0.2),0_7px_0_#7DD3FC] ring-4 ring-white/80 rounded-[30px]',
        emptyCell: 'bg-[#F7FCFF]/52 border border-sky-200/75 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-white/56 border-2 border-sky-200/85 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-sky-50/80 border-2 border-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.34)] rounded-[24px]',
        dockBar:
          'bg-[#F8FCFF]/95 md:backdrop-blur-md border-t border-sky-200 shadow-[0_-8px_24px_rgba(56,189,248,0.14)]',
        adventureCard:
          'bg-gradient-to-br from-[#38BDF8] via-[#259EEB] to-[#1D7AD8] text-white border border-white/55 border-b-4 border-b-[#1458A6] shadow-[0_14px_30px_rgba(29,122,216,0.32)]',
        infiniteCard:
          'bg-gradient-to-br from-[#7DA7F8] via-[#8F96F4] to-[#E88DC2] text-white border border-white/55 border-b-4 border-b-[#7A4A9E] shadow-[0_14px_30px_rgba(143,150,244,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'mymelody':
      return {
        isDark: false,
        accentColor: '#F472B6',
        card: 'bg-white/95 border border-pink-200 shadow-[0_12px_32px_rgba(244,114,182,0.15)] text-[#6B1D45]',
        gameCard:
          'bg-white/66 border border-pink-200/85 shadow-[0_12px_32px_rgba(244,114,182,0.14)] text-[#6B1D45]',
        cardHover:
          'hover:border-pink-400 hover:shadow-[0_16px_34px_rgba(244,114,182,0.24)] active:scale-[0.99]',
        modal:
          'bg-[#FFF9FB]/95 border-2 border-pink-200 shadow-[0_24px_60px_rgba(219,39,119,0.24)] text-[#6B1D45]',
        subSurface: 'bg-pink-50/95 border border-pink-200 text-[#831843]',
        gameSubSurface:
          'bg-pink-50/66 border border-pink-200/80 text-[#831843]',
        iconBtn:
          'bg-white border-2 border-pink-200 text-[#9D174D] hover:bg-pink-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-pink-200 text-[#9D174D] hover:bg-pink-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-pink-400 to-rose-500 text-white border-b-4 border-rose-700 shadow-[0_6px_16px_rgba(244,63,94,0.32)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#FFD6E8]/54 border-[5px] border-[#F472B6] shadow-[0_18px_40px_rgba(244,114,182,0.2),0_7px_0_#EC4899] ring-4 ring-white/80 rounded-[30px]',
        emptyCell: 'bg-[#FFF8FB]/52 border border-[#F9A8D4]/75 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-white/56 border-2 border-pink-200/85 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-pink-50/80 border-2 border-pink-400 shadow-[0_0_18px_rgba(244,114,182,0.35)] rounded-[24px]',
        dockBar:
          'bg-[#FFF9FB]/95 md:backdrop-blur-md border-t border-pink-200 shadow-[0_-8px_24px_rgba(244,114,182,0.14)]',
        adventureCard:
          'bg-gradient-to-br from-[#F472B6] via-[#EC4899] to-[#DB2777] text-white border border-white/55 border-b-4 border-b-[#9D174D] shadow-[0_14px_30px_rgba(219,39,119,0.3)]',
        infiniteCard:
          'bg-gradient-to-br from-[#38A3E8] via-[#2584D6] to-[#4F6CE8] text-white border border-white/55 border-b-4 border-b-[#2B3D9E] shadow-[0_14px_30px_rgba(37,132,214,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'kuromi':
      return {
        isDark: true,
        accentColor: '#EC4899',
        card: 'bg-[#1A1329]/95 border border-pink-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.65)] text-pink-50',
        gameCard:
          'bg-[#1A1329]/62 border border-pink-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.58)] text-pink-50',
        cardHover:
          'hover:border-pink-400/70 hover:shadow-[0_16px_38px_rgba(236,72,153,0.25)] active:scale-[0.99]',
        modal:
          'bg-[#171124]/95 border border-pink-400/45 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-pink-50',
        subSurface:
          'bg-[#251C3A]/90 border border-purple-400/30 text-pink-100',
        gameSubSurface:
          'bg-[#251C3A]/64 border border-purple-400/30 text-pink-100',
        iconBtn:
          'bg-[#261D3B] border border-pink-400/40 text-pink-100 hover:bg-[#31254D] shadow-md active:scale-95',
        gameIconBtn:
          'bg-[#261D3B]/76 border border-pink-400/40 text-pink-100 hover:bg-[#31254D]/88 shadow-md active:scale-95',
        primaryBtn:
          'bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white border-b-4 border-purple-900 shadow-[0_6px_20px_rgba(236,72,153,0.4)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#1D162E]/58 border-[4px] border-pink-400/55 shadow-[0_20px_50px_rgba(0,0,0,0.72),0_0_26px_rgba(236,72,153,0.22),0_6px_0_#090611] ring-2 ring-purple-400/35 rounded-[26px]',
        emptyCell:
          'bg-[#251C3B]/54 border border-purple-400/28 shadow-inner',
        cellRadius: 'rounded-[8px]',
        traySlot:
          'bg-[#1A1329]/56 border border-pink-400/35 shadow-md rounded-[22px]',
        traySlotSelected:
          'bg-[#2A1D42]/78 border-2 border-pink-400 shadow-[0_0_20px_rgba(236,72,153,0.38)] rounded-[22px]',
        dockBar:
          'bg-[#171124]/95 md:backdrop-blur-md border-t border-pink-400/35 shadow-[0_-8px_28px_rgba(0,0,0,0.6)]',
        adventureCard:
          'bg-gradient-to-br from-[#DB2777] via-[#A21CAF] to-[#581C87] text-white border border-pink-300/45 border-b-4 border-b-[#3B0764] shadow-[0_14px_34px_rgba(219,39,119,0.34)]',
        infiniteCard:
          'bg-gradient-to-br from-[#6D28D9] via-[#4C1D95] to-[#1E1035] text-white border border-purple-300/45 border-b-4 border-b-[#0D061A] shadow-[0_14px_34px_rgba(109,40,217,0.32)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'pompompurin':
      return {
        isDark: false,
        accentColor: '#D97706',
        card: 'bg-[#FFFEF7]/95 border border-[#D97706]/35 shadow-[0_12px_30px_rgba(146,64,14,0.13)] text-[#5C2D0C]',
        gameCard:
          'bg-[#FFFEF7]/68 border border-[#D97706]/35 shadow-[0_12px_30px_rgba(146,64,14,0.12)] text-[#5C2D0C]',
        cardHover:
          'hover:border-amber-500 hover:shadow-[0_16px_34px_rgba(217,119,6,0.2)] active:scale-[0.99]',
        modal:
          'bg-[#FFFDF5]/95 border-2 border-[#D97706]/45 shadow-[0_24px_60px_rgba(120,53,15,0.25)] text-[#5C2D0C]',
        subSurface:
          'bg-[#FEF3C7]/90 border border-[#F59E0B]/40 text-[#78350F]',
        gameSubSurface:
          'bg-[#FEF3C7]/64 border border-[#F59E0B]/40 text-[#78350F]',
        iconBtn:
          'bg-white border-2 border-[#D97706]/35 text-[#78350F] hover:bg-amber-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-[#D97706]/35 text-[#78350F] hover:bg-amber-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-amber-500 to-amber-700 text-white border-b-4 border-amber-950 shadow-[0_6px_16px_rgba(180,83,9,0.34)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#FEF08A]/54 border-[5px] border-[#92400E] shadow-[0_18px_38px_rgba(146,64,14,0.18),0_7px_0_#78350F] ring-4 ring-[#FFFDF0]/85 rounded-[28px]',
        emptyCell:
          'bg-[#FFFDF2]/52 border border-[#D97706]/38 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-[#FFFEF7]/56 border-2 border-[#D97706]/35 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-amber-50/80 border-2 border-amber-600 shadow-[0_0_18px_rgba(245,158,11,0.34)] rounded-[24px]',
        dockBar:
          'bg-[#FFFDF5]/95 md:backdrop-blur-md border-t border-amber-300 shadow-[0_-8px_24px_rgba(146,64,14,0.12)]',
        adventureCard:
          'bg-gradient-to-br from-[#E5980B] via-[#C9710A] to-[#9A4B0C] text-white border border-amber-200/50 border-b-4 border-b-[#693007] shadow-[0_14px_30px_rgba(201,113,10,0.32)]',
        infiniteCard:
          'bg-gradient-to-br from-[#9A4B0C] via-[#7C340F] to-[#57220B] text-amber-50 border border-amber-300/40 border-b-4 border-b-[#361305] shadow-[0_14px_30px_rgba(124,52,15,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'pochacco':
      return {
        isDark: false,
        accentColor: '#EF4444',
        card: 'bg-white/95 border border-slate-300 shadow-[0_12px_28px_rgba(15,23,42,0.1)] text-slate-900',
        gameCard:
          'bg-white/66 border border-slate-300/85 shadow-[0_12px_28px_rgba(15,23,42,0.09)] text-slate-900',
        cardHover:
          'hover:border-red-400 hover:shadow-[0_16px_32px_rgba(239,68,68,0.16)] active:scale-[0.99]',
        modal:
          'bg-white/95 border-2 border-slate-800 shadow-[0_24px_60px_rgba(15,23,42,0.26)] text-slate-900',
        subSurface: 'bg-slate-100 border border-slate-300 text-slate-800',
        gameSubSurface:
          'bg-slate-100/66 border border-slate-300/80 text-slate-800',
        iconBtn:
          'bg-white border-2 border-slate-800 text-slate-900 hover:bg-slate-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-slate-800/80 text-slate-900 hover:bg-slate-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-red-500 to-red-600 text-white border-b-4 border-red-800 shadow-[0_6px_16px_rgba(239,68,68,0.32)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-white/54 border-[5px] border-slate-800 shadow-[0_18px_38px_rgba(15,23,42,0.16),0_7px_0_#1E293B] ring-4 ring-red-500/20 rounded-[24px]',
        emptyCell:
          'bg-white/50 border-2 border-slate-300/75 shadow-inner',
        cellRadius: 'rounded-[8px]',
        traySlot:
          'bg-white/56 border-2 border-slate-800/70 shadow-sm rounded-[20px]',
        traySlotSelected:
          'bg-red-50/80 border-2 border-red-500 shadow-[0_0_18px_rgba(239,68,68,0.32)] rounded-[20px]',
        dockBar:
          'bg-white/95 md:backdrop-blur-md border-t-2 border-slate-800 shadow-[0_-8px_24px_rgba(15,23,42,0.1)]',
        adventureCard:
          'bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#B91C1C] text-white border border-white/45 border-b-4 border-b-[#7F1D1D] shadow-[0_14px_30px_rgba(220,38,38,0.3)]',
        infiniteCard:
          'bg-gradient-to-br from-[#334155] via-[#1E293B] to-[#0F172A] text-white border border-red-400/35 border-b-4 border-b-[#020617] shadow-[0_14px_30px_rgba(15,23,42,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'hangyodon':
      return {
        isDark: false,
        accentColor: '#06B6D4',
        card: 'bg-white/95 border border-[#5EEAD4] shadow-[0_12px_30px_rgba(13,148,136,0.14)] text-[#0F4C5C]',
        gameCard:
          'bg-white/66 border border-[#5EEAD4]/85 shadow-[0_12px_30px_rgba(13,148,136,0.13)] text-[#0F4C5C]',
        cardHover:
          'hover:border-cyan-500 hover:shadow-[0_16px_34px_rgba(6,182,212,0.22)] active:scale-[0.99]',
        modal:
          'bg-[#F5FFFD]/95 border-2 border-[#2DD4BF] shadow-[0_24px_60px_rgba(8,145,178,0.25)] text-[#0F4C5C]',
        subSurface:
          'bg-[#CCFBF1]/90 border border-[#5EEAD4] text-[#0F4C5C]',
        gameSubSurface:
          'bg-[#CCFBF1]/64 border border-[#5EEAD4]/80 text-[#0F4C5C]',
        iconBtn:
          'bg-white border-2 border-[#5EEAD4] text-[#0F4C5C] hover:bg-teal-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-[#5EEAD4] text-[#0F4C5C] hover:bg-teal-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-cyan-500 to-teal-600 text-white border-b-4 border-teal-800 shadow-[0_6px_16px_rgba(6,182,212,0.34)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#B2F5EA]/54 border-[5px] border-[#0891B2] shadow-[0_18px_40px_rgba(8,145,178,0.2),0_7px_0_#0E7490] ring-4 ring-white/80 rounded-[28px]',
        emptyCell:
          'bg-[#F0FDFA]/52 border border-[#2DD4BF]/58 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-white/56 border-2 border-[#5EEAD4]/85 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-cyan-50/80 border-2 border-cyan-500 shadow-[0_0_18px_rgba(6,182,212,0.34)] rounded-[24px]',
        dockBar:
          'bg-[#F5FFFD]/95 md:backdrop-blur-md border-t border-[#5EEAD4] shadow-[0_-8px_24px_rgba(8,145,178,0.14)]',
        adventureCard:
          'bg-gradient-to-br from-[#0891B2] via-[#0D9488] to-[#0F766E] text-white border border-white/45 border-b-4 border-b-[#115E59] shadow-[0_14px_30px_rgba(13,148,136,0.3)]',
        infiniteCard:
          'bg-gradient-to-br from-[#E14B6A] via-[#D9466E] to-[#0E8A99] text-white border border-white/45 border-b-4 border-b-[#881337] shadow-[0_14px_30px_rgba(225,75,106,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'hellokitty':
      return {
        isDark: false,
        accentColor: '#EF4444',
        card: 'bg-white/95 border border-red-200 shadow-[0_12px_30px_rgba(239,68,68,0.13)] text-slate-900',
        gameCard:
          'bg-white/66 border border-red-200/85 shadow-[0_12px_30px_rgba(239,68,68,0.12)] text-slate-900',
        cardHover:
          'hover:border-red-400 hover:shadow-[0_16px_34px_rgba(239,68,68,0.22)] active:scale-[0.99]',
        modal:
          'bg-[#FFF9FA]/95 border-2 border-red-300 shadow-[0_24px_60px_rgba(220,38,38,0.24)] text-slate-900',
        subSurface: 'bg-red-50/90 border border-red-200 text-red-950',
        gameSubSurface:
          'bg-red-50/64 border border-red-200/80 text-red-950',
        iconBtn:
          'bg-white border-2 border-red-200 text-red-900 hover:bg-red-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-red-200 text-red-900 hover:bg-red-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-red-500 to-rose-600 text-white border-b-4 border-red-800 shadow-[0_6px_16px_rgba(239,68,68,0.35)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#FFE4E6]/54 border-[5px] border-red-400 shadow-[0_18px_40px_rgba(239,68,68,0.18),0_7px_0_#DC2626] ring-4 ring-white/85 rounded-[28px]',
        emptyCell:
          'bg-[#FFFBFB]/52 border border-red-200/75 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-white/56 border-2 border-red-200/85 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-red-50/80 border-2 border-red-500 shadow-[0_0_18px_rgba(239,68,68,0.34)] rounded-[24px]',
        dockBar:
          'bg-[#FFF9FA]/95 md:backdrop-blur-md border-t border-red-200 shadow-[0_-8px_24px_rgba(239,68,68,0.12)]',
        adventureCard:
          'bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#BE123C] text-white border border-white/50 border-b-4 border-b-[#881337] shadow-[0_14px_30px_rgba(220,38,38,0.32)]',
        infiniteCard:
          'bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] text-white border border-white/50 border-b-4 border-b-[#172554] shadow-[0_14px_30px_rgba(37,99,235,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'badtzmaru':
      return {
        isDark: true,
        accentColor: '#FACC15',
        card: 'bg-[#151821]/95 border border-yellow-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.7)] text-zinc-50',
        gameCard:
          'bg-[#151821]/62 border border-yellow-400/35 shadow-[0_14px_34px_rgba(0,0,0,0.62)] text-zinc-50',
        cardHover:
          'hover:border-yellow-400/70 hover:shadow-[0_16px_38px_rgba(250,204,21,0.2)] active:scale-[0.99]',
        modal:
          'bg-[#13161E]/95 border border-yellow-400/45 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-zinc-50',
        subSurface:
          'bg-[#1F2330]/90 border border-zinc-700 text-yellow-100',
        gameSubSurface:
          'bg-[#1F2330]/64 border border-zinc-700/80 text-yellow-100',
        iconBtn:
          'bg-[#222634] border border-zinc-600 text-zinc-100 hover:bg-[#2C3142] shadow-md active:scale-95',
        gameIconBtn:
          'bg-[#222634]/76 border border-zinc-600 text-zinc-100 hover:bg-[#2C3142]/88 shadow-md active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-yellow-400 to-amber-500 text-zinc-950 font-black border-b-4 border-amber-700 shadow-[0_6px_18px_rgba(250,204,21,0.34)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#171A23]/58 border-[4px] border-yellow-400/55 shadow-[0_20px_50px_rgba(0,0,0,0.75),0_0_24px_rgba(250,204,21,0.18),0_6px_0_#050608] ring-2 ring-zinc-700/80 rounded-[22px]',
        emptyCell:
          'bg-[#202431]/54 border border-zinc-600/45 shadow-inner',
        cellRadius: 'rounded-[6px]',
        traySlot:
          'bg-[#151821]/56 border border-yellow-400/35 shadow-md rounded-[20px]',
        traySlotSelected:
          'bg-[#232736]/78 border-2 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.34)] rounded-[20px]',
        dockBar:
          'bg-[#13161E]/95 md:backdrop-blur-md border-t border-yellow-400/35 shadow-[0_-8px_28px_rgba(0,0,0,0.65)]',
        adventureCard:
          'bg-gradient-to-br from-[#1F2430] via-[#141720] to-[#090B10] text-yellow-300 border border-yellow-400/55 border-b-4 border-b-yellow-600 shadow-[0_14px_34px_rgba(250,204,21,0.22)]',
        infiniteCard:
          'bg-gradient-to-br from-[#3B351E] via-[#252630] to-[#101218] text-amber-100 border border-amber-400/45 border-b-4 border-b-zinc-950 shadow-[0_14px_34px_rgba(245,158,11,0.18)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'sanrio_allstars':
      return {
        isDark: false,
        accentColor: '#EC4899',
        card: 'bg-white/95 border border-pink-200/85 shadow-[0_14px_36px_rgba(236,72,153,0.16),0_0_22px_rgba(56,189,248,0.12)] text-slate-900',
        gameCard:
          'bg-white/64 border border-pink-200/80 shadow-[0_14px_34px_rgba(236,72,153,0.13),0_0_20px_rgba(56,189,248,0.1)] text-slate-900',
        cardHover:
          'hover:border-pink-400 hover:shadow-[0_18px_40px_rgba(236,72,153,0.24)] active:scale-[0.99]',
        modal:
          'bg-[#FFFDF9]/96 border-2 border-amber-300/85 shadow-[0_24px_70px_rgba(236,72,153,0.24),0_0_32px_rgba(56,189,248,0.18)] text-slate-900',
        subSurface:
          'bg-gradient-to-r from-sky-50/90 via-pink-50/90 to-amber-50/90 border border-pink-200/75 text-slate-800',
        gameSubSurface:
          'bg-gradient-to-r from-sky-50/64 via-pink-50/64 to-amber-50/64 border border-pink-200/75 text-slate-800',
        iconBtn:
          'bg-white border-2 border-pink-200/85 text-rose-900 hover:bg-pink-50/80 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/76 border-2 border-pink-200/85 text-rose-900 hover:bg-pink-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-r from-sky-400 via-pink-500 to-amber-400 text-white font-black border-b-4 border-rose-700 shadow-[0_6px_18px_rgba(236,72,153,0.34)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'allstars-board-frame bg-gradient-to-br from-[#FFFDF9]/54 via-[#FFF4FB]/50 to-[#F0F9FF]/54 border-[5px] border-[#F5C563] shadow-[0_18px_40px_rgba(236,72,153,0.18),0_0_26px_rgba(56,189,248,0.18),0_7px_0_#D99B38] ring-4 ring-white/80 rounded-[30px]',
        emptyCell:
          'bg-white/48 border border-pink-200/68 shadow-inner',
        cellRadius: 'rounded-[10px]',
        traySlot:
          'bg-white/54 border-2 border-pink-200/80 shadow-sm rounded-[24px]',
        traySlotSelected:
          'bg-gradient-to-br from-sky-50/82 via-pink-50/82 to-amber-50/82 border-2 border-pink-400 shadow-[0_0_20px_rgba(236,72,153,0.34)] rounded-[24px]',
        dockBar:
          'bg-[#FFFDF9]/95 md:backdrop-blur-md border-t border-pink-200/80 shadow-[0_-8px_26px_rgba(236,72,153,0.14)]',
        adventureCard:
          'bg-gradient-to-br from-[#F472B6] via-[#EC4899] to-[#D946EF] text-white border border-amber-200/65 border-b-4 border-b-[#9D174D] shadow-[0_14px_34px_rgba(236,72,153,0.32)]',
        infiniteCard:
          'bg-gradient-to-br from-[#38BDF8] via-[#60A5FA] to-[#A855F7] text-white border border-white/60 border-b-4 border-b-[#5B21B6] shadow-[0_14px_34px_rgba(56,189,248,0.3)]',
        displayFont: 'font-sans tracking-tight',
      };

    case 'toybox':
    default:
      return {
        isDark: false,
        accentColor: '#EF4444',
        card: 'bg-white/95 border border-[#E2D4BC] shadow-[0_12px_30px_rgba(78,52,25,0.1)] text-slate-900',
        gameCard:
          'bg-white/66 border border-[#E2D4BC]/85 shadow-[0_12px_30px_rgba(78,52,25,0.09)] text-slate-900',
        cardHover:
          'hover:border-amber-400 hover:shadow-[0_16px_34px_rgba(245,158,11,0.16)] active:scale-[0.99]',
        modal:
          'bg-[#FFFDF9]/95 border-2 border-[#DFCFAF] shadow-[0_24px_60px_rgba(78,52,25,0.24)] text-slate-900',
        subSurface:
          'bg-[#F5EDE0]/95 border border-[#DFCFAF] text-amber-950',
        gameSubSurface:
          'bg-[#F5EDE0]/66 border border-[#DFCFAF]/80 text-amber-950',
        iconBtn:
          'bg-white border-2 border-[#DFCFAF] text-amber-950 hover:bg-amber-50 shadow-sm active:scale-95',
        gameIconBtn:
          'bg-white/78 border-2 border-[#DFCFAF] text-amber-950 hover:bg-amber-50/90 shadow-sm active:scale-95',
        primaryBtn:
          'bg-gradient-to-b from-amber-400 to-orange-500 text-amber-950 font-black border-b-4 border-orange-700 shadow-[0_6px_16px_rgba(245,158,11,0.32)] active:border-b-0 active:translate-y-[2px]',
        boardFrame:
          'bg-[#E6D6BC]/54 border-[5px] border-[#A67C52] shadow-[0_20px_42px_rgba(78,52,25,0.16),0_7px_0_#8C6239] ring-2 ring-[#FFF8EB]/85 rounded-[26px]',
        emptyCell:
          'bg-[#F9F3E7]/50 border border-[#B8986E]/68 shadow-inner',
        cellRadius: 'rounded-[8px]',
        traySlot:
          'bg-white/56 border-2 border-[#DFCFAF]/85 shadow-sm rounded-[22px]',
        traySlotSelected:
          'bg-amber-50/80 border-2 border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.32)] rounded-[22px]',
        dockBar:
          'bg-[#FFFDF9]/95 md:backdrop-blur-md border-t border-[#DFCFAF] shadow-[0_-8px_24px_rgba(78,52,25,0.1)]',
        adventureCard:
          'bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 text-white border border-white/40 border-b-4 border-b-orange-800 shadow-[0_14px_30px_rgba(249,115,22,0.3)]',
        infiniteCard:
          'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 text-white border border-white/40 border-b-4 border-b-indigo-900 shadow-[0_14px_30px_rgba(37,99,235,0.28)]',
        displayFont: 'font-sans tracking-tight',
      };
  }
}
