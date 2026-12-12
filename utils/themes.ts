import { StyleThemeConfig, StyleThemeId } from '../types';

export const STYLE_THEMES: StyleThemeConfig[] = [
  {
    id: 'toybox',
    price: 0,
    nameKey: 'theme_toybox_name',
    tagKey: 'theme_toybox_tag',
    descKey: 'theme_toybox_desc',
    swatches: ['#38bdf8', '#fbbf24', '#f43f5e', '#10b981'],
  },
  {
    id: 'sakura',
    price: 2500,
    nameKey: 'theme_sakura_name',
    tagKey: 'theme_sakura_tag',
    descKey: 'theme_sakura_desc',
    swatches: ['#e86a87', '#f9a8d4', '#e5b94c', '#5ca37d'],
  },
  {
    id: 'matte',
    price: 3000,
    nameKey: 'theme_matte_name',
    tagKey: 'theme_matte_tag',
    descKey: 'theme_matte_desc',
    swatches: ['#d4664b', '#d49b35', '#5d9673', '#4e749b'],
  },
  {
    id: 'pixel',
    price: 3500,
    nameKey: 'theme_pixel_name',
    tagKey: 'theme_pixel_tag',
    descKey: 'theme_pixel_desc',
    swatches: ['#e62e2d', '#ffd000', '#28c744', '#2568ef'],
  },
  {
    id: 'cyber',
    price: 4000,
    nameKey: 'theme_cyber_name',
    tagKey: 'theme_cyber_tag',
    descKey: 'theme_cyber_desc',
    swatches: ['#00e5ff', '#ff2a6d', '#b829ff', '#00f59b'],
  },
  {
    id: 'prism',
    price: 5000,
    nameKey: 'theme_prism_name',
    tagKey: 'theme_prism_tag',
    descKey: 'theme_prism_desc',
    swatches: ['#38bdf8', '#a855f7', '#34d399', '#f472b6'],
  },
  {
    id: 'imperial',
    price: 6000,
    nameKey: 'theme_imperial_name',
    tagKey: 'theme_imperial_tag',
    descKey: 'theme_imperial_desc',
    swatches: ['#eab308', '#c83737', '#1c9a6c', '#2b59a8'],
  },
];

export const DEFAULT_OWNED_THEMES: StyleThemeId[] = ['toybox'];
export const ALL_STYLE_THEMES: StyleThemeId[] = [
  'toybox',
  'sakura',
  'matte',
  'pixel',
  'cyber',
  'prism',
  'imperial',
];

export function isValidStyleTheme(val: unknown): val is StyleThemeId {
  return (
    val === 'toybox' ||
    val === 'matte' ||
    val === 'prism' ||
    val === 'sakura' ||
    val === 'cyber' ||
    val === 'imperial' ||
    val === 'pixel'
  );
}

/**
 * Maps canonical game hex block colors into each visual theme's cohesive palette
 * so switching themes instantaneously transforms existing board blocks, tray pieces,
 * and dragged pieces uniformly.
 */
const MATTE_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#d4664b', // Muted Terracotta
  '#f97316': '#d98348', // Warm Clay Orange
  '#eab308': '#d49b35', // Brushed Ochre
  '#22c55e': '#5d9673', // Architectural Sage
  '#06b6d4': '#4a898e', // Nordic Slate Teal
  '#3b82f6': '#4e749b', // Steel Cobalt
  '#8b5cf6': '#85638b', // Dusty Plum
  '#ec4899': '#c56c7e', // Terracotta Rose
  '#475569': '#57534e', // Warm Granite
  '#0ea5e9': '#558ba5', // Frost Slate
  '#7dd3fc': '#85afc4', // Cracked Slate
  '#7c3aed': '#6e5282', // Muted Void Plum
  '#a855f7': '#8a6298', // Matte Prism
};

const PRISM_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#fb3b6e', // Ruby Crystal
  '#f97316': '#ff7b3a', // Amber Topaz
  '#eab308': '#facc15', // Citrine Quartz
  '#22c55e': '#10e89b', // Emerald Prism
  '#06b6d4': '#22d3ee', // Cyan Quartz
  '#3b82f6': '#3b9eff', // Sapphire Glass
  '#8b5cf6': '#a855f7', // Amethyst Glow
  '#ec4899': '#f472b6', // Rose Tourmaline
  '#475569': '#334155', // Obsidian Basalt
  '#0ea5e9': '#38bdf8', // Glacial Crystal
  '#7dd3fc': '#7dd3fc', // Shimmer Ice
  '#7c3aed': '#9333ea', // Void Amethyst
  '#a855f7': '#c084fc', // Radiant Prism
};

const TOYBOX_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#f43f5e', // Glossy Toy Coral Red
  '#f97316': '#fb923c', // Tangerine Brick
  '#eab308': '#f5b800', // Sunny Lego Gold
  '#22c55e': '#10b981', // Emerald Toy Brick
  '#06b6d4': '#06b6d4', // Aqua Toy Brick
  '#3b82f6': '#2563eb', // Royal Toy Blue
  '#8b5cf6': '#8b5cf6', // Vivid Berry Violet
  '#ec4899': '#ec4899', // Bubblegum Pink
  '#475569': '#475569', // Carved Slate Stone
  '#0ea5e9': '#0ea5e9', // Glacier Toy Ice
  '#7dd3fc': '#38bdf8', // Cracked Glacier
  '#7c3aed': '#7c3aed', // Arcane Void
  '#a855f7': '#a855f7', // Crystal Prism
};

const SAKURA_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#e86a87', // Cherry Blossom Rose
  '#f97316': '#e8895a', // Kyoto Persimmon
  '#eab308': '#e5b94c', // Yuzu Gold Leaf
  '#22c55e': '#5ca37d', // Uji Matcha Jade
  '#06b6d4': '#4f9aa6', // Kamo River Teal
  '#3b82f6': '#5a74b8', // Aizome Indigo Silk
  '#8b5cf6': '#9a73bd', // Wisteria Lavender
  '#ec4899': '#dc6b97', // Camellia Petal
  '#475569': '#4b4856', // Garden Basalt Stone
  '#0ea5e9': '#7ab8d4', // Winter Mist Ice
  '#7dd3fc': '#a4d1e6', // Cracked Mist
  '#7c3aed': '#7a4d9e', // Twilight Void
  '#a855f7': '#c278d6', // Blossom Prism
};

const CYBER_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#ff2a6d', // Laser Crimson
  '#f97316': '#ff7a00', // Solar Neon Orange
  '#eab308': '#ffe600', // High-Volt Yellow
  '#22c55e': '#00f59b', // Acid Cyber Green
  '#06b6d4': '#00e5ff', // Electric Cyan
  '#3b82f6': '#2979ff', // Hyper Plasma Blue
  '#8b5cf6': '#b829ff', // Ultraviolet Grid
  '#ec4899': '#ff3df0', // Magenta Pulse
  '#475569': '#273043', // Armor Carbon Stone
  '#0ea5e9': '#00c8ff', // Cryo Neon Ice
  '#7dd3fc': '#7ce8ff', // Cracked Cryo
  '#7c3aed': '#9d00ff', // Core Void
  '#a855f7': '#e040fb', // Holo Prism
};

const IMPERIAL_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#c83737', // Cinnabar Palace Lacquer
  '#f97316': '#d47a2a', // Antique Bronze Amber
  '#eab308': '#eab308', // Imperial 24K Gold
  '#22c55e': '#1c9a6c', // Sovereign Hetian Jade
  '#06b6d4': '#1f8a8c', // Song Celadon Teal
  '#3b82f6': '#2b59a8', // Royal Lapis Lazuli
  '#8b5cf6': '#7d46a8', // Regal Amethyst
  '#ec4899': '#be3e74', // Peony Crimson Silk
  '#475569': '#33302c', // Carved Obsidian Seal
  '#0ea5e9': '#3ca0b8', // Jade Frost
  '#7dd3fc': '#7bc4d6', // Cracked Celadon
  '#7c3aed': '#6d329c', // Imperial Void Seal
  '#a855f7': '#d4a234', // Dragon Gold Prism
};

const PIXEL_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#e62e2d', // 8-Bit Hero Red
  '#f97316': '#ff771c', // Cartridge Orange
  '#eab308': '#ffd000', // Arcade Coin Yellow
  '#22c55e': '#28c744', // 1-Up Pixel Green
  '#06b6d4': '#00b8e6', // Sky Level Cyan
  '#3b82f6': '#2568ef', // Console Classic Blue
  '#8b5cf6': '#9b42f5', // Magic Potion Purple
  '#ec4899': '#ff5ca8', // Star Candy Pink
  '#475569': '#5a6378', // Dungeon Brick Grey
  '#0ea5e9': '#38bdf8', // Pixel Ice Stage
  '#7dd3fc': '#7dd3fc', // Cracked Pixel Ice
  '#7c3aed': '#7c3aed', // Glitch Void Block
  '#a855f7': '#c084fc', // Power-Star Prism
};

export function mapThemeBlockColor(rawColor: string | null, styleTheme: StyleThemeId): string | null {
  if (!rawColor) return null;
  const key = rawColor.toLowerCase();
  if (styleTheme === 'matte') return MATTE_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'prism') return PRISM_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'sakura') return SAKURA_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'cyber') return CYBER_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'imperial') return IMPERIAL_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'pixel') return PIXEL_COLOR_MAP[key] || rawColor;
  return TOYBOX_COLOR_MAP[key] || rawColor;
}

/**
 * Darkens or lightens a #rrggbb hex color by a delta (-1..1) for crisp 3D bevel lips & highlights.
 * Memoized in a bounded cache to avoid repeated hex parsing across 100 board cells.
 */
const shadeHexCache = new Map<string, string>();
const MAX_SHADE_CACHE = 128;

export function shadeHex(hex: string, percent: number): string {
  const cacheKey = `${hex}|${percent}`;
  const cached = shadeHexCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(255 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(255 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(255 * percent)));
  const result = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;

  if (shadeHexCache.size >= MAX_SHADE_CACHE) {
    const firstKey = shadeHexCache.keys().next().value;
    if (firstKey !== undefined) shadeHexCache.delete(firstKey);
  }
  shadeHexCache.set(cacheKey, result);
  return result;
}

export interface ThemeClassRecipe {
  readonly card: string;
  readonly cardHover: string;
  readonly subSurface: string;
  readonly boardFrame: string;
  readonly cellRadius: string;
  readonly emptyCell: string;
  readonly iconBtn: string;
  readonly primaryBtn: string;
  readonly adventureCard: string;
  readonly infiniteCard: string;
  readonly traySlot: string;
  readonly traySlotSelected: string;
  readonly modal: string;
  readonly headerBar: string;
  readonly dockBar: string;
  readonly displayFont: string;
}

const MATTE_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#FFFFFF]/95 dark:bg-[#1C1E22]/95 border border-[#E4DFD5] dark:border-[#2C2F36] shadow-[0_6px_24px_rgba(28,30,33,0.06)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.35)]',
  cardHover: 'hover:border-[#C59B38]/60 dark:hover:border-[#D4A742]/50 hover:-translate-y-0.5',
  subSurface: 'bg-[#F3EFE8] dark:bg-[#141619] border border-[#E4DFD5] dark:border-[#2A2D34]',
  boardFrame:
    'bg-[#FAF8F4] dark:bg-[#191B1F] border-2 border-[#DDD6C9] dark:border-[#2E323A] shadow-[0_18px_45px_rgba(28,30,33,0.10)] dark:shadow-[0_22px_50px_rgba(0,0,0,0.55)]',
  cellRadius: 'rounded-[5px]',
  emptyCell:
    'bg-[#EFECE4] dark:bg-[#111316] border-[#DFD8CA] dark:border-[#262930]',
  iconBtn:
    'bg-[#FFFFFF] dark:bg-[#1F2227] border border-[#DDD6C9] dark:border-[#30343D] text-[#2A2D32] dark:text-[#E8E4DC] hover:bg-[#F5F1E9] dark:hover:bg-[#272B31] active:translate-y-[1px] shadow-[0_2px_0_rgba(28,30,33,0.08)] dark:shadow-[0_2px_0_rgba(0,0,0,0.45)]',
  primaryBtn:
    'bg-[#1F2329] hover:bg-[#2C313A] dark:bg-[#E8E3D9] dark:hover:bg-[#F5F1E8] text-[#FAF8F4] dark:text-[#16181C] border-b-[3px] border-black/30 dark:border-[#B8AFA0] active:border-b-0 active:translate-y-[2px]',
  adventureCard:
    'bg-gradient-to-br from-[#A64833] via-[#B8563E] to-[#8C3826] text-[#FAF7F2] border border-[#D47A63]/35 border-b-[4px] border-b-[#612316] shadow-[0_12px_28px_rgba(166,72,51,0.28)] hover:brightness-105 active:translate-y-[2px]',
  infiniteCard:
    'bg-gradient-to-br from-[#355A7A] via-[#3F6B8F] to-[#294863] text-[#FAF7F2] border border-[#6E9BBF]/35 border-b-[4px] border-b-[#1B3247] shadow-[0_12px_28px_rgba(53,90,122,0.28)] hover:brightness-105 active:translate-y-[2px]',
  traySlot:
    'bg-[#F3EFE8] dark:bg-[#131518] border-[#DFD8CA] dark:border-[#2A2D34] hover:bg-[#FAF8F4] dark:hover:bg-[#1B1E23]',
  traySlotSelected:
    'bg-[#FFFBF2] dark:bg-[#23211C] border-[#C59B38] ring-2 ring-[#C59B38]/40 shadow-md scale-[1.04]',
  modal:
    'bg-[#FAF8F4] dark:bg-[#191B1F] border border-[#DDD6C9] dark:border-[#30343D] shadow-2xl',
  headerBar:
    'bg-[#FAF8F4]/95 dark:bg-[#16181C]/95 border-b border-[#E4DFD5] dark:border-[#2A2D34] md:backdrop-blur-lg',
  dockBar:
    'bg-[#FAF8F4]/95 dark:bg-[#16181C]/95 border-t border-[#E4DFD5] dark:border-[#2A2D34] md:backdrop-blur-lg',
  displayFont: "font-['Outfit','Noto_Sans_TC',sans-serif]",
});

const PRISM_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-white/90 dark:bg-[#10182C]/90 md:backdrop-blur-lg border border-sky-200/80 dark:border-white/[0.12] shadow-[0_10px_32px_rgba(14,165,233,0.08)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.08)]',
  cardHover:
    'hover:border-sky-400/70 dark:hover:border-sky-400/50 hover:shadow-[0_0_24px_rgba(56,189,248,0.18)] hover:-translate-y-0.5',
  subSurface:
    'bg-sky-50/85 dark:bg-[#080E1E]/85 border border-sky-200/60 dark:border-white/[0.08]',
  boardFrame:
    'bg-white/95 dark:bg-[#0B1224]/95 md:backdrop-blur-xl border border-sky-200/90 dark:border-sky-300/20 shadow-[0_18px_50px_rgba(56,189,248,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65),0_0_40px_rgba(56,189,248,0.12),inset_0_1px_0_rgba(255,255,255,0.14)]',
  cellRadius: 'rounded-[6px]',
  emptyCell:
    'bg-slate-100/85 dark:bg-[#070C19]/90 border-sky-200/60 dark:border-white/[0.07]',
  iconBtn:
    'bg-white/90 dark:bg-white/[0.08] border border-sky-200/80 dark:border-white/[0.14] text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-white/[0.12] hover:border-sky-400/60 active:scale-95',
  primaryBtn:
    'bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 hover:brightness-110 text-white border border-white/25 shadow-[0_8px_24px_rgba(56,189,248,0.32)] active:scale-[0.98]',
  adventureCard:
    'bg-gradient-to-br from-[#3730A3] via-[#4F46E5] to-[#7C3AED] text-white border border-violet-300/35 shadow-[0_14px_34px_rgba(99,102,241,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_16px_40px_rgba(124,58,237,0.45)] hover:-translate-y-0.5 active:scale-[0.99]',
  infiniteCard:
    'bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#06B6D4] text-white border border-cyan-300/35 shadow-[0_14px_34px_rgba(6,182,212,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_16px_40px_rgba(56,189,248,0.45)] hover:-translate-y-0.5 active:scale-[0.99]',
  traySlot:
    'bg-slate-100/80 dark:bg-[#080E1F]/85 border-sky-200/70 dark:border-white/[0.10] hover:border-sky-400/50',
  traySlotSelected:
    'bg-sky-50/95 dark:bg-sky-950/65 border-sky-400 ring-2 ring-sky-400/45 shadow-[0_0_20px_rgba(56,189,248,0.3)] scale-[1.05]',
  modal:
    'bg-white/95 dark:bg-[#0D1426]/95 md:backdrop-blur-xl border border-sky-200/80 dark:border-white/[0.14] shadow-[0_24px_64px_rgba(0,0,0,0.65)]',
  headerBar:
    'bg-white/90 dark:bg-[#090F20]/90 border-b border-sky-200/60 dark:border-white/[0.09] md:backdrop-blur-lg',
  dockBar:
    'bg-white/95 dark:bg-[#090F20]/95 border-t border-sky-200/70 dark:border-white/[0.10] md:backdrop-blur-lg',
  displayFont: "font-['Space_Grotesk','Noto_Sans_TC',sans-serif]",
});

const TOYBOX_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-white/95 dark:bg-[#151E32]/95 border border-slate-200/90 dark:border-white/[0.11] shadow-[0_8px_28px_rgba(15,23,42,0.08),0_2px_0_rgba(148,163,184,0.25)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.09)]',
  cardHover:
    'hover:border-sky-400/60 dark:hover:border-sky-400/45 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(37,99,235,0.16)]',
  subSurface:
    'bg-slate-100/85 dark:bg-[#0D1424]/90 border border-slate-200/85 dark:border-white/[0.08]',
  boardFrame:
    'bg-white dark:bg-[#11192C] border-2 border-slate-200 dark:border-white/[0.12] shadow-[0_18px_46px_rgba(15,23,42,0.14),0_6px_0_rgba(148,163,184,0.35)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65),0_6px_0_#070B14,inset_0_1px_0_rgba(255,255,255,0.12)]',
  cellRadius: 'rounded-[7px]',
  emptyCell:
    'bg-slate-100 dark:bg-[#0A101E] border-slate-200/90 dark:border-white/[0.06]',
  iconBtn:
    'bg-white dark:bg-[#1B253B] border border-slate-200 dark:border-white/[0.12] border-b-[3px] border-b-slate-300 dark:border-b-[#0A101E] text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#23304C] active:border-b active:translate-y-[2px] shadow-sm',
  primaryBtn:
    'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white border-b-[4px] border-b-blue-800 active:border-b-0 active:translate-y-[3px] shadow-[0_8px_20px_rgba(37,99,235,0.35)]',
  adventureCard:
    'bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] text-white border border-blue-300/35 border-b-[5px] border-b-[#1E3A8A] shadow-[0_14px_32px_rgba(37,99,235,0.36),inset_0_1px_0_rgba(255,255,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#0891B2] via-[#06B6D4] to-[#0E7490] text-white border border-cyan-200/40 border-b-[5px] border-b-[#155E75] shadow-[0_14px_32px_rgba(6,182,212,0.34),inset_0_1px_0_rgba(255,255,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-slate-100/90 dark:bg-[#0B1222]/90 border-slate-200/90 dark:border-white/[0.08] hover:bg-white dark:hover:bg-[#18233B] shadow-[inset_0_2px_4px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]',
  traySlotSelected:
    'bg-sky-50 dark:bg-[#162849] border-sky-400 ring-2 ring-sky-400/50 shadow-[0_8px_22px_rgba(56,189,248,0.32)] scale-[1.06]',
  modal:
    'bg-white dark:bg-[#131C30] border border-slate-200 dark:border-white/[0.12] shadow-[0_28px_70px_rgba(0,0,0,0.65)]',
  headerBar:
    'bg-white/95 dark:bg-[#0D1425]/95 border-b border-slate-200/80 dark:border-white/[0.08] md:backdrop-blur-lg',
  dockBar:
    'bg-white/95 dark:bg-[#0E1629]/95 border-t border-slate-200/90 dark:border-white/[0.10] md:backdrop-blur-lg',
  displayFont: "font-['Fredoka','Plus_Jakarta_Sans','Noto_Sans_TC',sans-serif]",
});

const SAKURA_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#FFF9FA]/95 dark:bg-[#211520]/95 border border-rose-200/80 dark:border-rose-300/15 shadow-[0_10px_30px_rgba(225,112,145,0.10)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,228,236,0.08)]',
  cardHover:
    'hover:border-rose-400/70 dark:hover:border-rose-300/45 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(244,114,182,0.18)]',
  subSurface:
    'bg-[#FDEFF3] dark:bg-[#160D16] border border-rose-200/70 dark:border-rose-200/10',
  boardFrame:
    'bg-[#FFF6F8] dark:bg-[#191019] border-2 border-rose-200/90 dark:border-rose-300/20 shadow-[0_18px_46px_rgba(190,75,115,0.14),0_5px_0_#F3D5DF] dark:shadow-[0_24px_60px_rgba(0,0,0,0.68),0_5px_0_#0D070E]',
  cellRadius: 'rounded-[6px]',
  emptyCell:
    'bg-[#F8E7EE] dark:bg-[#110912] border-rose-200/70 dark:border-rose-200/10',
  iconBtn:
    'bg-[#FFF9FA] dark:bg-[#291A27] border border-rose-200 dark:border-rose-300/20 border-b-[3px] border-b-rose-300/80 dark:border-b-[#0D070D] text-rose-950 dark:text-rose-100 hover:bg-rose-50 dark:hover:bg-[#332130] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-b from-[#EC6F90] to-[#D64F75] hover:brightness-105 text-white border-b-[4px] border-b-[#9B2D4E] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_22px_rgba(232,106,135,0.34)]',
  adventureCard:
    'bg-gradient-to-br from-[#D94E72] via-[#E86A87] to-[#B83B5E] text-white border border-rose-200/40 border-b-[5px] border-b-[#831F3D] shadow-[0_14px_32px_rgba(217,78,114,0.34)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#3C7C73] via-[#4C9488] to-[#2C625B] text-white border border-emerald-200/35 border-b-[5px] border-b-[#1B423D] shadow-[0_14px_32px_rgba(60,124,115,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-[#F9ECF0] dark:bg-[#130B13] border-rose-200/80 dark:border-rose-200/10 hover:bg-white dark:hover:bg-[#221520]',
  traySlotSelected:
    'bg-rose-50 dark:bg-[#321928] border-rose-400 ring-2 ring-rose-400/45 shadow-[0_8px_20px_rgba(244,114,182,0.28)] scale-[1.05]',
  modal:
    'bg-[#FFF9FA] dark:bg-[#1A1019] border border-rose-200 dark:border-rose-300/20 shadow-[0_28px_70px_rgba(0,0,0,0.62)]',
  headerBar:
    'bg-[#FFF9FA]/95 dark:bg-[#180E17]/95 border-b border-rose-200/80 dark:border-rose-200/10 md:backdrop-blur-lg',
  dockBar:
    'bg-[#FFF9FA]/95 dark:bg-[#180E17]/95 border-t border-rose-200/80 dark:border-rose-200/10 md:backdrop-blur-lg',
  displayFont: "font-['Outfit','Noto_Sans_TC',sans-serif]",
});

const CYBER_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-slate-50/95 dark:bg-[#0B1020]/95 border border-cyan-400/40 dark:border-cyan-400/25 shadow-[0_10px_28px_rgba(0,229,255,0.10)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(0,229,255,0.12)]',
  cardHover:
    'hover:border-cyan-400/80 hover:shadow-[0_0_24px_rgba(0,229,255,0.25)] hover:-translate-y-0.5',
  subSurface:
    'bg-slate-100/90 dark:bg-[#060913] border border-cyan-500/25 dark:border-cyan-400/15',
  boardFrame:
    'bg-slate-50 dark:bg-[#070B16] border-2 border-cyan-400/50 dark:border-cyan-400/35 shadow-[0_18px_48px_rgba(0,229,255,0.18),0_5px_0_#0E7490] dark:shadow-[0_24px_60px_rgba(0,0,0,0.78),0_5px_0_#083344]',
  cellRadius: 'rounded-[4px]',
  emptyCell:
    'bg-slate-200/80 dark:bg-[#050811] border-cyan-500/20 dark:border-cyan-400/10',
  iconBtn:
    'bg-white dark:bg-[#10182E] border border-cyan-400/40 dark:border-cyan-400/25 border-b-[3px] border-b-cyan-600/50 dark:border-b-[#040812] text-slate-900 dark:text-cyan-100 hover:bg-cyan-50 dark:hover:bg-[#152242] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-r from-[#00B4D8] via-[#2979FF] to-[#B829FF] hover:brightness-110 text-white border-b-[4px] border-b-[#1D3557] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_24px_rgba(0,229,255,0.34)]',
  adventureCard:
    'bg-gradient-to-br from-[#FF2A6D] via-[#D9268E] to-[#7B2CBF] text-white border border-pink-300/40 border-b-[5px] border-b-[#590D36] shadow-[0_14px_34px_rgba(255,42,109,0.34)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#0083B0] via-[#00B4DB] to-[#005F99] text-white border border-cyan-300/40 border-b-[5px] border-b-[#003B5C] shadow-[0_14px_34px_rgba(0,229,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-slate-100 dark:bg-[#060913] border-cyan-400/25 dark:border-cyan-400/15 hover:border-cyan-400/60',
  traySlotSelected:
    'bg-cyan-50 dark:bg-[#0F213B] border-cyan-400 ring-2 ring-cyan-400/60 shadow-[0_0_20px_rgba(0,229,255,0.35)] scale-[1.05]',
  modal:
    'bg-slate-50 dark:bg-[#0A0F1F] border border-cyan-400/40 dark:border-cyan-400/25 shadow-[0_28px_70px_rgba(0,0,0,0.75)]',
  headerBar:
    'bg-white/95 dark:bg-[#070B16]/95 border-b border-cyan-400/25 md:backdrop-blur-lg',
  dockBar:
    'bg-white/95 dark:bg-[#070B16]/95 border-t border-cyan-400/25 md:backdrop-blur-lg',
  displayFont: "font-['Space_Grotesk','Noto_Sans_TC',sans-serif]",
});

const IMPERIAL_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#FBF8F1]/95 dark:bg-[#17130E]/95 border border-amber-500/35 dark:border-amber-400/25 shadow-[0_10px_30px_rgba(180,120,20,0.10)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(251,191,36,0.12)]',
  cardHover:
    'hover:border-amber-400/75 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(234,179,8,0.22)]',
  subSurface:
    'bg-[#F3ECE0] dark:bg-[#0F0C08] border border-amber-500/25 dark:border-amber-400/15',
  boardFrame:
    'bg-[#FAF5EB] dark:bg-[#14100B] border-2 border-amber-500/55 dark:border-amber-400/40 shadow-[0_20px_48px_rgba(120,80,10,0.18),0_6px_0_#C29B47] dark:shadow-[0_24px_60px_rgba(0,0,0,0.75),0_6px_0_#452F0C]',
  cellRadius: 'rounded-[6px]',
  emptyCell:
    'bg-[#ECE3D3] dark:bg-[#0C0906] border-amber-500/25 dark:border-amber-400/15',
  iconBtn:
    'bg-[#FBF8F1] dark:bg-[#221C14] border border-amber-500/40 dark:border-amber-400/25 border-b-[3px] border-b-amber-700/45 dark:border-b-[#090704] text-amber-950 dark:text-amber-100 hover:bg-amber-50 dark:hover:bg-[#2D251A] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-b from-[#F59E0B] via-[#D97706] to-[#B45309] hover:brightness-105 text-amber-950 font-black border-b-[4px] border-b-[#78350F] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_22px_rgba(217,119,6,0.35)]',
  adventureCard:
    'bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] text-amber-50 border border-amber-300/40 border-b-[5px] border-b-[#450A0A] shadow-[0_14px_34px_rgba(153,27,27,0.38)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#0F4C3A] text-amber-50 border border-amber-300/35 border-b-[5px] border-b-[#052E16] shadow-[0_14px_34px_rgba(21,128,61,0.35)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-[#EFE6D6] dark:bg-[#0D0A07] border-amber-500/25 dark:border-amber-400/15 hover:bg-amber-50 dark:hover:bg-[#1E1810]',
  traySlotSelected:
    'bg-amber-50 dark:bg-[#2B2111] border-amber-400 ring-2 ring-amber-400/55 shadow-[0_8px_22px_rgba(234,179,8,0.30)] scale-[1.05]',
  modal:
    'bg-[#FAF5EB] dark:bg-[#15110C] border border-amber-500/45 dark:border-amber-400/30 shadow-[0_28px_70px_rgba(0,0,0,0.72)]',
  headerBar:
    'bg-[#FAF5EB]/95 dark:bg-[#14100B]/95 border-b border-amber-500/25 md:backdrop-blur-lg',
  dockBar:
    'bg-[#FAF5EB]/95 dark:bg-[#14100B]/95 border-t border-amber-500/25 md:backdrop-blur-lg',
  displayFont: "font-['Outfit','Noto_Sans_TC',sans-serif]",
});

const PIXEL_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#F8FAFC] dark:bg-[#1A2036] border-2 border-slate-400 dark:border-slate-500 shadow-[0_4px_0_rgba(15,23,42,0.22)] dark:shadow-[0_4px_0_#070A12]',
  cardHover: 'hover:border-yellow-400 hover:-translate-y-0.5',
  subSurface:
    'bg-[#E2E8F0] dark:bg-[#111526] border-2 border-slate-300 dark:border-slate-600',
  boardFrame:
    'bg-[#F1F5F9] dark:bg-[#151A2E] border-[3px] border-slate-500 dark:border-slate-400 shadow-[0_6px_0_#475569] dark:shadow-[0_6px_0_#060810]',
  cellRadius: 'rounded-[2px]',
  emptyCell:
    'bg-[#CBD5E1] dark:bg-[#0D101D] border-slate-400/70 dark:border-slate-700',
  iconBtn:
    'bg-white dark:bg-[#232B45] border-2 border-slate-400 dark:border-slate-500 border-b-[4px] border-b-slate-600 dark:border-b-[#070910] text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-[#2C3656] active:border-b-2 active:translate-y-[2px]',
  primaryBtn:
    'bg-[#2568EF] hover:bg-[#3B7BF6] text-white border-2 border-[#1746A8] border-b-[4px] border-b-[#0F2F73] active:border-b-2 active:translate-y-[2px]',
  adventureCard:
    'bg-[#E62E2D] hover:brightness-105 text-white border-2 border-[#B91C1C] border-b-[5px] border-b-[#7F1D1D] active:border-b-2 active:translate-y-[3px]',
  infiniteCard:
    'bg-[#28C744] hover:brightness-105 text-slate-950 font-black border-2 border-[#16A34A] border-b-[5px] border-b-[#14532D] active:border-b-2 active:translate-y-[3px]',
  traySlot:
    'bg-[#E2E8F0] dark:bg-[#0F1322] border-2 border-slate-300 dark:border-slate-600 hover:bg-white dark:hover:bg-[#1B223A]',
  traySlotSelected:
    'bg-yellow-50 dark:bg-[#2B2510] border-2 border-yellow-400 ring-2 ring-yellow-400/60 scale-[1.04]',
  modal:
    'bg-[#F8FAFC] dark:bg-[#171C30] border-2 border-slate-500 dark:border-slate-400 shadow-[0_8px_0_rgba(0,0,0,0.45)]',
  headerBar:
    'bg-[#F8FAFC] dark:bg-[#151A2E] border-b-2 border-slate-300 dark:border-slate-600',
  dockBar:
    'bg-[#F8FAFC] dark:bg-[#151A2E] border-t-2 border-slate-300 dark:border-slate-600',
  displayFont: "font-['JetBrains_Mono','Noto_Sans_TC',monospace]",
});

/**
 * Returns pre-allocated frozen theme-tailored Tailwind class recipes (zero per-render allocation).
 */
export function getThemeClasses(styleTheme: StyleThemeId): ThemeClassRecipe {
  if (styleTheme === 'matte') return MATTE_THEME_CLASSES;
  if (styleTheme === 'prism') return PRISM_THEME_CLASSES;
  if (styleTheme === 'sakura') return SAKURA_THEME_CLASSES;
  if (styleTheme === 'cyber') return CYBER_THEME_CLASSES;
  if (styleTheme === 'imperial') return IMPERIAL_THEME_CLASSES;
  if (styleTheme === 'pixel') return PIXEL_THEME_CLASSES;
  return TOYBOX_THEME_CLASSES;
}
