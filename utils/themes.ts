import { LegacyStyleThemeId, StyleThemeConfig, StyleThemeId } from '../types';

export const STYLE_THEMES: StyleThemeConfig[] = [
  {
    id: 'toybox',
    price: 0,
    nameKey: 'theme_toybox_name',
    tagKey: 'theme_toybox_tag',
    descKey: 'theme_toybox_desc',
    swatches: ['#38bdf8', '#fbbf24', '#f43f5e', '#10b981'],
    artBg: '/themes/toybox-bg.webp',
    badgeImg: '/themes/toybox-badge.webp',
  },
  {
    id: 'nebula',
    price: 3500,
    nameKey: 'theme_nebula_name',
    tagKey: 'theme_nebula_tag',
    descKey: 'theme_nebula_desc',
    swatches: ['#38bdf8', '#a855f7', '#f5c451', '#2dd4bf'],
    artBg: '/themes/nebula-bg.webp',
    badgeImg: '/themes/nebula-badge.webp',
  },
  {
    id: 'mecha',
    price: 4000,
    nameKey: 'theme_mecha_name',
    tagKey: 'theme_mecha_tag',
    descKey: 'theme_mecha_desc',
    swatches: ['#00e5ff', '#ff9100', '#ff2a6d', '#00f59b'],
    artBg: '/themes/mecha-bg.webp',
    badgeImg: '/themes/mecha-badge.webp',
  },
  {
    id: 'knight',
    price: 4500,
    nameKey: 'theme_knight_name',
    tagKey: 'theme_knight_tag',
    descKey: 'theme_knight_desc',
    swatches: ['#2563eb', '#eab308', '#c83737', '#2d9b72'],
    artBg: '/themes/knight-bg.webp',
    badgeImg: '/themes/knight-badge.webp',
  },
  {
    id: 'cinnacloud',
    price: 5000,
    nameKey: 'theme_cinnacloud_name',
    tagKey: 'theme_cinnacloud_tag',
    descKey: 'theme_cinnacloud_desc',
    swatches: ['#6ec6ff', '#ff9ebb', '#ffd166', '#7be0ad'],
    artBg: '/themes/cinnacloud-bg.webp',
    badgeImg: '/themes/cinnacloud-mascot.webp',
    mascotImg: '/themes/cinnacloud-mascot.webp',
  },
  {
    id: 'imperial',
    price: 6000,
    nameKey: 'theme_imperial_name',
    tagKey: 'theme_imperial_tag',
    descKey: 'theme_imperial_desc',
    swatches: ['#eab308', '#c83737', '#1c9a6c', '#2b59a8'],
    artBg: '/themes/imperial-bg.webp',
    badgeImg: '/themes/imperial-badge.webp',
  },
];

export const DEFAULT_OWNED_THEMES: StyleThemeId[] = ['toybox'];
export const ALL_STYLE_THEMES: StyleThemeId[] = [
  'toybox',
  'nebula',
  'mecha',
  'knight',
  'cinnacloud',
  'imperial',
];

const LEGACY_THEME_MIGRATION: Record<string, StyleThemeId> = {
  matte: 'knight',
  prism: 'nebula',
  sakura: 'cinnacloud',
  cyber: 'mecha',
  pixel: 'toybox',
};

export function isValidStyleTheme(val: unknown): val is StyleThemeId {
  return (
    val === 'toybox' ||
    val === 'nebula' ||
    val === 'mecha' ||
    val === 'knight' ||
    val === 'cinnacloud' ||
    val === 'imperial'
  );
}

export function isValidFirestoreTheme(val: unknown): val is LegacyStyleThemeId {
  return (
    isValidStyleTheme(val) ||
    val === 'matte' ||
    val === 'prism' ||
    val === 'sakura' ||
    val === 'cyber' ||
    val === 'pixel'
  );
}

export function normalizeStyleTheme(val: unknown): StyleThemeId {
  if (isValidStyleTheme(val)) return val;
  if (typeof val === 'string' && LEGACY_THEME_MIGRATION[val]) {
    return LEGACY_THEME_MIGRATION[val];
  }
  return 'toybox';
}

export function getThemeConfigById(themeId: StyleThemeId): StyleThemeConfig {
  return STYLE_THEMES.find((t) => t.id === themeId) || STYLE_THEMES[0];
}

/**
 * Maps canonical game hex block colors into each visual theme's cohesive palette
 * so switching themes instantaneously transforms existing board blocks, tray pieces,
 * and dragged pieces uniformly.
 */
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

const NEBULA_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#f43f8e', // Supernova Rose
  '#f97316': '#ff9e44', // Solar Flare Amber
  '#eab308': '#f5c451', // Astrolabe Champagne Gold
  '#22c55e': '#2dd4bf', // Aurora Teal Jade
  '#06b6d4': '#22d3ee', // Starlight Cyan
  '#3b82f6': '#3b82f6', // Celestial Sapphire
  '#8b5cf6': '#a855f7', // Amethyst Nebula
  '#ec4899': '#f472b6', // Stardust Quartz
  '#475569': '#313a58', // Meteorite Meteorite Slate
  '#0ea5e9': '#60a5fa', // Cryo Comet
  '#7dd3fc': '#93c5fd', // Cracked Star Ice
  '#7c3aed': '#8b5cf6', // Pulsar Void
  '#a855f7': '#c084fc', // Prism Constellation
};

const MECHA_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#ff2a6d', // Thermal Hazard Crimson
  '#f97316': '#ff9100', // Caution Forge Amber
  '#eab308': '#ffd600', // High-Volt Beacon Gold
  '#22c55e': '#00f59b', // Ion Coolant Mint
  '#06b6d4': '#00e5ff', // Tactical Plasma Cyan
  '#3b82f6': '#2979ff', // Core Servo Cobalt
  '#8b5cf6': '#7c4dff', // Thruster Violet
  '#ec4899': '#ff4081', // Overdrive Magenta
  '#475569': '#334155', // Anodized Titanium Plate
  '#0ea5e9': '#38bdf8', // Cryo Vent Plate
  '#7dd3fc': '#7dd3fc', // Cracked Vent
  '#7c3aed': '#651fff', // Singularity Core
  '#a855f7': '#d500f9', // Holo Optic Prism
};

const KNIGHT_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#c83737', // Royal Crimson Banner
  '#f97316': '#d4792a', // Forge Ember Bronze
  '#eab308': '#eab308', // Antique Heraldic Gold
  '#22c55e': '#2d9b72', // Sherwood Emerald
  '#06b6d4': '#388e9c', // Steel Verdigris
  '#3b82f6': '#2563eb', // Knight Cobalt Enamel
  '#8b5cf6': '#7c4dff', // Crown Amethyst
  '#ec4899': '#b84b7a', // Rose Crest Enamel
  '#475569': '#4e596e', // Castled Ashlar Stone
  '#0ea5e9': '#6096ba', // Winter Moat Ice
  '#7dd3fc': '#93c5fd', // Cracked Frost Stone
  '#7c3aed': '#683aa8', // Arcane Ward
  '#a855f7': '#a46ce0', // Chiseled Amethyst
};

const CINNACLOUD_COLOR_MAP: Record<string, string> = {
  '#ef4444': '#ff8fab', // Berry Cream Macaron
  '#f97316': '#ffb07c', // Warm Cinnamon Sugar Peach
  '#eab308': '#ffd166', // Butter Star Cookie Gold
  '#22c55e': '#6ee7b7', // Mint Marshmallow Cream
  '#06b6d4': '#5ce1e6', // Soda Pop Frosting
  '#3b82f6': '#6ec6ff', // Sky Puppy Satin Blue
  '#8b5cf6': '#b8a9ff', // Dreamy Cloud Lavender
  '#ec4899': '#ff9ebb', // Cotton Candy Blush
  '#475569': '#8d99ae', // Frosted Sugar Stone
  '#0ea5e9': '#7dd3fc', // Soft Ice Glaze
  '#7dd3fc': '#bae6fd', // Whipped Ice Puff
  '#7c3aed': '#a78bfa', // Twilight Marshmallow
  '#a855f7': '#c4b5fd', // Sugar Star Prism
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

export function mapThemeBlockColor(rawColor: string | null, styleTheme: StyleThemeId): string | null {
  if (!rawColor) return null;
  const key = rawColor.toLowerCase();
  if (styleTheme === 'nebula') return NEBULA_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'mecha') return MECHA_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'knight') return KNIGHT_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'cinnacloud') return CINNACLOUD_COLOR_MAP[key] || rawColor;
  if (styleTheme === 'imperial') return IMPERIAL_COLOR_MAP[key] || rawColor;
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

const TOYBOX_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-white/95 dark:bg-[#131C31]/90 md:backdrop-blur-md border border-slate-200/90 dark:border-white/[0.12] shadow-[0_8px_28px_rgba(15,23,42,0.08),0_2px_0_rgba(148,163,184,0.25)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.09)]',
  cardHover:
    'hover:border-sky-400/60 dark:hover:border-sky-400/45 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(37,99,235,0.18)]',
  subSurface:
    'bg-slate-100/90 dark:bg-[#0D1424]/90 border border-slate-200/85 dark:border-white/[0.08]',
  boardFrame:
    'bg-white/95 dark:bg-[#10182B]/95 border-2 border-slate-200 dark:border-white/[0.14] shadow-[0_18px_46px_rgba(15,23,42,0.14),0_6px_0_rgba(148,163,184,0.35)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.68),0_6px_0_#070B14,inset_0_1px_0_rgba(255,255,255,0.12)]',
  cellRadius: 'rounded-[7px]',
  emptyCell:
    'bg-slate-100 dark:bg-[#09101E] border-slate-200/90 dark:border-white/[0.07]',
  iconBtn:
    'bg-white dark:bg-[#1B253B] border border-slate-200 dark:border-white/[0.12] border-b-[3px] border-b-slate-300 dark:border-b-[#0A101E] text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#23304C] active:border-b active:translate-y-[2px] shadow-sm',
  primaryBtn:
    'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white border-b-[4px] border-b-blue-800 active:border-b-0 active:translate-y-[3px] shadow-[0_8px_20px_rgba(37,99,235,0.35)]',
  adventureCard:
    'bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] text-white border border-blue-300/35 border-b-[5px] border-b-[#1E3A8A] shadow-[0_14px_32px_rgba(37,99,235,0.36),inset_0_1px_0_rgba(255,255,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#0891B2] via-[#06B6D4] to-[#0E7490] text-white border border-cyan-200/40 border-b-[5px] border-b-[#155E75] shadow-[0_14px_32px_rgba(6,182,212,0.34),inset_0_1px_0_rgba(255,255,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-slate-100/90 dark:bg-[#0B1222]/90 border-slate-200/90 dark:border-white/[0.09] hover:bg-white dark:hover:bg-[#18233B] shadow-[inset_0_2px_4px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]',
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

const NEBULA_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-white/90 dark:bg-[#0D1328]/90 md:backdrop-blur-lg border border-indigo-200/80 dark:border-indigo-300/20 shadow-[0_10px_32px_rgba(56,189,248,0.10)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)]',
  cardHover:
    'hover:border-amber-300/75 dark:hover:border-amber-300/55 hover:shadow-[0_0_24px_rgba(168,85,247,0.22)] hover:-translate-y-0.5',
  subSurface:
    'bg-indigo-50/85 dark:bg-[#070B1A]/90 border border-indigo-200/60 dark:border-indigo-300/15',
  boardFrame:
    'bg-white/95 dark:bg-[#090F22]/95 md:backdrop-blur-xl border-2 border-indigo-200/90 dark:border-amber-300/30 shadow-[0_18px_50px_rgba(99,102,241,0.16)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.72),0_0_38px_rgba(129,140,248,0.15),inset_0_1px_0_rgba(253,224,71,0.15)]',
  cellRadius: 'rounded-[6px]',
  emptyCell:
    'bg-indigo-100/70 dark:bg-[#050814]/90 border-indigo-200/60 dark:border-indigo-300/10',
  iconBtn:
    'bg-white/95 dark:bg-[#151E3C]/90 border border-indigo-200/80 dark:border-indigo-300/20 text-slate-800 dark:text-indigo-100 hover:bg-indigo-50 dark:hover:bg-[#1E2A52] active:scale-95',
  primaryBtn:
    'bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-500 hover:brightness-110 text-white border border-white/25 shadow-[0_8px_24px_rgba(129,140,248,0.36)] active:scale-[0.98]',
  adventureCard:
    'bg-gradient-to-br from-[#312E81] via-[#5B21B6] to-[#7C3AED] text-white border border-amber-200/35 shadow-[0_14px_34px_rgba(109,40,217,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110 active:scale-[0.99]',
  infiniteCard:
    'bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#0284C7] text-white border border-sky-300/35 shadow-[0_14px_34px_rgba(14,165,233,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-110 active:scale-[0.99]',
  traySlot:
    'bg-indigo-50/80 dark:bg-[#060A18]/90 border-indigo-200/70 dark:border-indigo-300/15 hover:border-amber-300/60',
  traySlotSelected:
    'bg-indigo-100/95 dark:bg-[#1B1D4A] border-amber-300 ring-2 ring-amber-300/50 shadow-[0_0_20px_rgba(245,196,81,0.3)] scale-[1.05]',
  modal:
    'bg-white/95 dark:bg-[#0B1022]/95 md:backdrop-blur-xl border border-indigo-200/80 dark:border-amber-300/25 shadow-[0_28px_72px_rgba(0,0,0,0.72)]',
  headerBar:
    'bg-white/90 dark:bg-[#080D1F]/95 border-b border-indigo-200/60 dark:border-indigo-300/15 md:backdrop-blur-lg',
  dockBar:
    'bg-white/95 dark:bg-[#080D1F]/95 border-t border-indigo-200/70 dark:border-indigo-300/15 md:backdrop-blur-lg',
  displayFont: "font-['Space_Grotesk','Noto_Sans_TC',sans-serif]",
});

const MECHA_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-slate-50/95 dark:bg-[#0D131F]/90 border border-cyan-500/40 dark:border-cyan-400/25 shadow-[0_10px_28px_rgba(0,229,255,0.10)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(0,229,255,0.14)]',
  cardHover:
    'hover:border-cyan-400/85 hover:shadow-[0_0_24px_rgba(0,229,255,0.25)] hover:-translate-y-0.5',
  subSurface:
    'bg-slate-100/90 dark:bg-[#070B14]/90 border border-cyan-500/25 dark:border-cyan-400/15',
  boardFrame:
    'bg-slate-50/95 dark:bg-[#090E18]/95 border-2 border-cyan-500/55 dark:border-cyan-400/40 shadow-[0_18px_48px_rgba(0,229,255,0.18),0_5px_0_#0E7490] dark:shadow-[0_24px_60px_rgba(0,0,0,0.80),0_5px_0_#062C3B]',
  cellRadius: 'rounded-[3px]',
  emptyCell:
    'bg-slate-200/85 dark:bg-[#060911] border-cyan-500/20 dark:border-cyan-400/15',
  iconBtn:
    'bg-white dark:bg-[#131C2D] border border-cyan-500/40 dark:border-cyan-400/25 border-b-[3px] border-b-cyan-700/50 dark:border-b-[#04070E] text-slate-900 dark:text-cyan-100 hover:bg-cyan-50 dark:hover:bg-[#19263D] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-r from-[#00B4D8] via-[#2979FF] to-[#00E5FF] hover:brightness-110 text-slate-950 font-black border-b-[4px] border-b-[#0369A1] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_24px_rgba(0,229,255,0.34)]',
  adventureCard:
    'bg-gradient-to-br from-[#FF2A6D] via-[#D9266B] to-[#991B48] text-white border border-pink-300/40 border-b-[5px] border-b-[#590D29] shadow-[0_14px_34px_rgba(255,42,109,0.34)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#0284C7] via-[#00B4D8] to-[#0E7490] text-white border border-cyan-300/45 border-b-[5px] border-b-[#083344] shadow-[0_14px_34px_rgba(0,229,255,0.32)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-slate-100 dark:bg-[#070B14] border-cyan-500/30 dark:border-cyan-400/20 hover:border-cyan-400/65',
  traySlotSelected:
    'bg-cyan-50 dark:bg-[#0F243B] border-cyan-400 ring-2 ring-cyan-400/60 shadow-[0_0_20px_rgba(0,229,255,0.35)] scale-[1.05]',
  modal:
    'bg-slate-50 dark:bg-[#0B101D] border border-cyan-500/45 dark:border-cyan-400/30 shadow-[0_28px_70px_rgba(0,0,0,0.78)]',
  headerBar:
    'bg-white/95 dark:bg-[#080C16]/95 border-b border-cyan-500/25 md:backdrop-blur-lg',
  dockBar:
    'bg-white/95 dark:bg-[#080C16]/95 border-t border-cyan-500/25 md:backdrop-blur-lg',
  displayFont: "font-['Space_Grotesk','Noto_Sans_TC',sans-serif]",
});

const KNIGHT_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#F8F5EE]/95 dark:bg-[#181B24]/95 border border-amber-500/30 dark:border-amber-400/25 shadow-[0_10px_28px_rgba(30,41,59,0.10)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.08)]',
  cardHover:
    'hover:border-amber-400/75 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(234,179,8,0.18)]',
  subSurface:
    'bg-[#EFE9DC] dark:bg-[#11131A]/90 border border-slate-300/80 dark:border-slate-700/80',
  boardFrame:
    'bg-[#FBF9F4]/95 dark:bg-[#151822]/95 border-2 border-amber-500/50 dark:border-amber-400/40 shadow-[0_20px_48px_rgba(15,23,42,0.18),0_6px_0_#94A3B8] dark:shadow-[0_24px_60px_rgba(0,0,0,0.78),0_6px_0_#0A0C12]',
  cellRadius: 'rounded-[5px]',
  emptyCell:
    'bg-[#E6DFD1] dark:bg-[#0E1017] border-slate-300/90 dark:border-slate-700/60',
  iconBtn:
    'bg-[#FBF9F4] dark:bg-[#222634] border border-amber-500/35 dark:border-slate-600 border-b-[3px] border-b-slate-400 dark:border-b-[#080A0F] text-slate-900 dark:text-amber-100 hover:bg-amber-50/70 dark:hover:bg-[#2B3042] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] hover:brightness-110 text-white border border-amber-300/40 border-b-[4px] border-b-[#1E3A8A] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_22px_rgba(37,99,235,0.34)]',
  adventureCard:
    'bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#172554] text-amber-50 border border-amber-300/40 border-b-[5px] border-b-[#0F172A] shadow-[0_14px_34px_rgba(30,58,138,0.38)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] text-amber-50 border border-amber-300/35 border-b-[5px] border-b-[#450A0A] shadow-[0_14px_34px_rgba(185,28,28,0.34)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-[#EBE4D6] dark:bg-[#10131C] border-slate-300 dark:border-slate-700 hover:border-amber-400/60',
  traySlotSelected:
    'bg-amber-50 dark:bg-[#232A3E] border-amber-400 ring-2 ring-amber-400/55 shadow-[0_8px_22px_rgba(234,179,8,0.28)] scale-[1.05]',
  modal:
    'bg-[#FAF7F0] dark:bg-[#161923] border border-amber-500/40 dark:border-amber-400/25 shadow-[0_28px_70px_rgba(0,0,0,0.75)]',
  headerBar:
    'bg-[#FAF7F0]/95 dark:bg-[#141720]/95 border-b border-amber-500/20 md:backdrop-blur-lg',
  dockBar:
    'bg-[#FAF7F0]/95 dark:bg-[#141720]/95 border-t border-amber-500/20 md:backdrop-blur-lg',
  displayFont: "font-['Outfit','Noto_Sans_TC',sans-serif]",
});

const CINNACLOUD_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-white/90 dark:bg-[#1B2B4A]/90 md:backdrop-blur-md border border-sky-200/90 dark:border-sky-300/25 shadow-[0_10px_30px_rgba(110,198,255,0.18)] dark:shadow-[0_14px_36px_rgba(15,28,58,0.52),inset_0_1px_0_rgba(255,255,255,0.14)]',
  cardHover:
    'hover:border-pink-300/80 dark:hover:border-sky-300/55 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(110,198,255,0.28)]',
  subSurface:
    'bg-[#EFF8FF] dark:bg-[#14223D] border border-sky-200/80 dark:border-sky-300/20',
  boardFrame:
    'bg-[#FFFDF9]/95 dark:bg-[#162542]/95 border-2 border-sky-200 dark:border-sky-300/35 shadow-[0_18px_46px_rgba(110,198,255,0.24),0_6px_0_#BAE6FD] dark:shadow-[0_24px_60px_rgba(10,18,38,0.62),0_6px_0_#0E1A30]',
  cellRadius: 'rounded-[8px]',
  emptyCell:
    'bg-[#E6F4FF] dark:bg-[#0F1B33] border-sky-200/90 dark:border-sky-300/15',
  iconBtn:
    'bg-white dark:bg-[#223559] border border-sky-200 dark:border-sky-300/25 border-b-[3px] border-b-sky-300/80 dark:border-b-[#0E1A30] text-sky-900 dark:text-sky-100 hover:bg-sky-50 dark:hover:bg-[#2B436E] active:border-b active:translate-y-[2px]',
  primaryBtn:
    'bg-gradient-to-b from-[#60B8FF] to-[#3B9EFF] hover:brightness-105 text-white border-b-[4px] border-b-[#1D6FD6] active:border-b-0 active:translate-y-[3px] shadow-[0_8px_22px_rgba(96,184,255,0.38)]',
  adventureCard:
    'bg-gradient-to-br from-[#5CB8FF] via-[#7CC8FF] to-[#3898EC] text-white border border-white/45 border-b-[5px] border-b-[#1E6BB8] shadow-[0_14px_32px_rgba(92,184,255,0.36)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  infiniteCard:
    'bg-gradient-to-br from-[#FF8FAB] via-[#FFA4BD] to-[#EC6F94] text-white border border-white/45 border-b-[5px] border-b-[#B83B63] shadow-[0_14px_32px_rgba(255,143,171,0.34)] hover:brightness-105 active:border-b-[2px] active:translate-y-[3px]',
  traySlot:
    'bg-[#F2F9FF] dark:bg-[#13203A] border-sky-200/85 dark:border-sky-300/20 hover:bg-white dark:hover:bg-[#1D3052]',
  traySlotSelected:
    'bg-pink-50 dark:bg-[#273B63] border-pink-400 ring-2 ring-sky-300/75 shadow-[0_8px_20px_rgba(110,198,255,0.35)] scale-[1.06]',
  modal:
    'bg-[#FFFDFB] dark:bg-[#182745] border border-sky-200 dark:border-sky-300/30 shadow-[0_28px_70px_rgba(15,35,75,0.45)]',
  headerBar:
    'bg-[#FFFDFB]/95 dark:bg-[#162440]/95 border-b border-sky-200/80 dark:border-sky-300/20 md:backdrop-blur-lg',
  dockBar:
    'bg-[#FFFDFB]/95 dark:bg-[#162440]/95 border-t border-sky-200/80 dark:border-sky-300/20 md:backdrop-blur-lg',
  displayFont: "font-['Fredoka','Plus_Jakarta_Sans','Noto_Sans_TC',sans-serif]",
});

const IMPERIAL_THEME_CLASSES: ThemeClassRecipe = Object.freeze({
  card: 'bg-[#FBF8F1]/95 dark:bg-[#17130E]/95 border border-amber-500/35 dark:border-amber-400/25 shadow-[0_10px_30px_rgba(180,120,20,0.10)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(251,191,36,0.12)]',
  cardHover:
    'hover:border-amber-400/75 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(234,179,8,0.22)]',
  subSurface:
    'bg-[#F3ECE0] dark:bg-[#0F0C08]/90 border border-amber-500/25 dark:border-amber-400/15',
  boardFrame:
    'bg-[#FAF5EB]/95 dark:bg-[#14100B]/95 border-2 border-amber-500/55 dark:border-amber-400/40 shadow-[0_20px_48px_rgba(120,80,10,0.18),0_6px_0_#C29B47] dark:shadow-[0_24px_60px_rgba(0,0,0,0.75),0_6px_0_#452F0C]',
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

/**
 * Returns pre-allocated frozen theme-tailored Tailwind class recipes (zero per-render allocation).
 */
export function getThemeClasses(styleTheme: StyleThemeId): ThemeClassRecipe {
  if (styleTheme === 'nebula') return NEBULA_THEME_CLASSES;
  if (styleTheme === 'mecha') return MECHA_THEME_CLASSES;
  if (styleTheme === 'knight') return KNIGHT_THEME_CLASSES;
  if (styleTheme === 'cinnacloud') return CINNACLOUD_THEME_CLASSES;
  if (styleTheme === 'imperial') return IMPERIAL_THEME_CLASSES;
  return TOYBOX_THEME_CLASSES;
}
