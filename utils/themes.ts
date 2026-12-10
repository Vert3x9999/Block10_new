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
    id: 'matte',
    price: 3000,
    nameKey: 'theme_matte_name',
    tagKey: 'theme_matte_tag',
    descKey: 'theme_matte_desc',
    swatches: ['#d4664b', '#d49b35', '#5d9673', '#4e749b'],
  },
  {
    id: 'prism',
    price: 5000,
    nameKey: 'theme_prism_name',
    tagKey: 'theme_prism_tag',
    descKey: 'theme_prism_desc',
    swatches: ['#38bdf8', '#a855f7', '#34d399', '#f472b6'],
  },
];

export const DEFAULT_OWNED_THEMES: StyleThemeId[] = ['toybox'];
export const ALL_STYLE_THEMES: StyleThemeId[] = ['toybox', 'matte', 'prism'];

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

export function mapThemeBlockColor(rawColor: string | null, styleTheme: StyleThemeId): string | null {
  if (!rawColor) return null;
  const key = rawColor.toLowerCase();
  if (styleTheme === 'matte') return MATTE_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'prism') return PRISM_COLOR_MAP[key] || rawColor;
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
    'bg-[#EFECE4] dark:bg-[#111316] border-[#DFD8CA] dark:border-[#262930] shadow-[inset_0_1.5px_3px_rgba(28,30,33,0.08)] dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]',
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
    'bg-slate-100/85 dark:bg-[#070C19]/90 border-sky-200/60 dark:border-white/[0.07] shadow-[inset_0_1px_4px_rgba(15,23,42,0.12)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]',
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
    'bg-slate-100 dark:bg-[#0A101E] border-slate-200/90 dark:border-white/[0.06] shadow-[inset_0_2px_4px_rgba(15,23,42,0.10)] dark:shadow-[inset_0_2.5px_5px_rgba(0,0,0,0.65)]',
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

/**
 * Returns pre-allocated frozen theme-tailored Tailwind class recipes (zero per-render allocation).
 */
export function getThemeClasses(styleTheme: StyleThemeId): ThemeClassRecipe {
  if (styleTheme === 'matte') return MATTE_THEME_CLASSES;
  if (styleTheme === 'prism') return PRISM_THEME_CLASSES;
  return TOYBOX_THEME_CLASSES;
}
