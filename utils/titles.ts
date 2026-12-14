import { SanrioCharacterId, UnlockedCosmetics } from '../types';

export type MilestoneTitleId = 'rookie' | 'crown_30' | 'merit_500' | 'souvenir_3';
export type SpecialTitleId = 'pioneer_top10' | 'sanrio_allstars';
export type PlayerTitleId = SanrioCharacterId | MilestoneTitleId | SpecialTitleId;
export type TitleFrameStyle = 'standard' | 'sanrio-ornate' | 'pioneer-gold' | 'allstars-prismatic';

export interface PlayerTitleMeta {
  id: PlayerTitleId;
  category: 'collector' | 'sanrio' | 'milestone';
  frameStyle: TitleFrameStyle;
  sanrioPool?: SanrioCharacterId;
  labelZh: string;
  labelEn: string;
  unlockHintZh: string;
  unlockHintEn: string;
  accentHex: string;
  secondaryHex?: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  icon: string;
}

export const ALL_PLAYER_TITLES: readonly PlayerTitleMeta[] = [
  // Flagship Collector & Founding Limited Titles (Ornate Animated Frames)
  {
    id: 'sanrio_allstars',
    category: 'collector',
    frameStyle: 'allstars-prismatic',
    labelZh: '三麗鷗星耀全明星',
    labelEn: 'Sanrio Starlight All-Stars',
    unlockHintZh: '集齊三麗鷗 8 位角色轉蛋池全系列典藏賞解鎖',
    unlockHintEn: 'Unlock by completing all 8 Sanrio Gacha pools',
    accentHex: '#EC4899',
    secondaryHex: '#38BDF8',
    bgClass: 'bg-gradient-to-r from-sky-50 via-pink-50 to-amber-50 dark:from-[#26183b] dark:via-[#2c1933] dark:to-[#172844]',
    textClass: 'text-rose-700 dark:text-pink-100',
    borderClass: 'border-pink-400/75',
    icon: '✧',
  },
  {
    id: 'pioneer_top10',
    category: 'collector',
    frameStyle: 'pioneer-gold',
    labelZh: '星海開拓先驅',
    labelEn: 'Founding Star Pioneer',
    unlockHintZh: '創世前 10 位註冊帳號限定榮耀（官方信箱派發）',
    unlockHintEn: 'Exclusive to first 10 founding accounts (Mailbox)',
    accentHex: '#F59E0B',
    secondaryHex: '#FEF08A',
    bgClass: 'bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100 dark:from-[#2a2009] dark:via-[#36280a] dark:to-[#241a08]',
    textClass: 'text-amber-900 dark:text-amber-200',
    borderClass: 'border-amber-400/80',
    icon: '👑',
  },

  // 8 Sanrio Gacha Collector Titles (Bespoke Character Ornate Frames!)
  {
    id: 'cinnamoroll',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'cinnamoroll',
    labelZh: '雲端飛耳應援長',
    labelEn: 'Cloud Pup Captain',
    unlockHintZh: '大耳狗喜拿星願轉蛋機解鎖',
    unlockHintEn: 'Cinnamoroll Gacha Machine',
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    bgClass: 'bg-sky-50/95 dark:bg-sky-950/75',
    textClass: 'text-sky-800 dark:text-sky-100',
    borderClass: 'border-sky-400/75',
    icon: '☁',
  },
  {
    id: 'mymelody',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'mymelody',
    labelZh: '草莓森林甜心使',
    labelEn: 'Berry Ribbon Star',
    unlockHintZh: '美樂蒂星願轉蛋機解鎖',
    unlockHintEn: 'My Melody Gacha Machine',
    accentHex: '#F472B6',
    secondaryHex: '#93C5FD',
    bgClass: 'bg-pink-50/95 dark:bg-pink-950/75',
    textClass: 'text-pink-800 dark:text-pink-100',
    borderClass: 'border-pink-400/75',
    icon: '♡',
  },
  {
    id: 'kuromi',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'kuromi',
    labelZh: '闇夜骷髏首席粉',
    labelEn: 'Midnight Jester VIP',
    unlockHintZh: '酷洛米星願轉蛋機解鎖',
    unlockHintEn: 'Kuromi Gacha Machine',
    accentHex: '#EC4899',
    secondaryHex: '#A855F7',
    bgClass: 'bg-fuchsia-50/95 dark:bg-[#231438]',
    textClass: 'text-fuchsia-800 dark:text-fuchsia-100',
    borderClass: 'border-fuchsia-400/75',
    icon: '♠',
  },
  {
    id: 'pompompurin',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'pompompurin',
    labelZh: '焦糖布丁鑑賞官',
    labelEn: 'Caramel Critic',
    unlockHintZh: '布丁狗星願轉蛋機解鎖',
    unlockHintEn: 'Pompompurin Gacha Machine',
    accentHex: '#F59E0B',
    secondaryHex: '#92400E',
    bgClass: 'bg-amber-50/95 dark:bg-amber-950/75',
    textClass: 'text-amber-900 dark:text-amber-100',
    borderClass: 'border-amber-500/75',
    icon: '★',
  },
  {
    id: 'pochacco',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'pochacco',
    labelZh: '元氣全速應援王',
    labelEn: 'Varsity Dash Ace',
    unlockHintZh: '帕恰狗星願轉蛋機解鎖',
    unlockHintEn: 'Pochacco Gacha Machine',
    accentHex: '#EF4444',
    secondaryHex: '#334155',
    bgClass: 'bg-red-50/95 dark:bg-red-950/70',
    textClass: 'text-red-800 dark:text-red-100',
    borderClass: 'border-red-400/75',
    icon: '⚡',
  },
  {
    id: 'hangyodon',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'hangyodon',
    labelZh: '深海喜劇浪漫家',
    labelEn: 'Lagoon Comedy Star',
    unlockHintZh: '人魚漢頓星願轉蛋機解鎖',
    unlockHintEn: 'Hangyodon Gacha Machine',
    accentHex: '#06B6D4',
    secondaryHex: '#FB7185',
    bgClass: 'bg-cyan-50/95 dark:bg-cyan-950/75',
    textClass: 'text-cyan-900 dark:text-cyan-100',
    borderClass: 'border-cyan-400/75',
    icon: '🫧',
  },
  {
    id: 'hellokitty',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'hellokitty',
    labelZh: '紅蝶結經典傳奇',
    labelEn: 'Red Bow Legend',
    unlockHintZh: '凱蒂貓星願轉蛋機解鎖',
    unlockHintEn: 'Hello Kitty Gacha Machine',
    accentHex: '#E11D48',
    secondaryHex: '#2563EB',
    bgClass: 'bg-rose-50/95 dark:bg-rose-950/75',
    textClass: 'text-rose-800 dark:text-rose-100',
    borderClass: 'border-rose-400/75',
    icon: '🎀',
  },
  {
    id: 'badtzmaru',
    category: 'sanrio',
    frameStyle: 'sanrio-ornate',
    sanrioPool: 'badtzmaru',
    labelZh: 'XO 街頭酷帥老大',
    labelEn: 'XO Street Boss',
    unlockHintZh: '酷企鵝星願轉蛋機解鎖',
    unlockHintEn: 'Badtz-Maru Gacha Machine',
    accentHex: '#EAB308',
    secondaryHex: '#334155',
    bgClass: 'bg-zinc-900/90 dark:bg-zinc-900',
    textClass: 'text-yellow-300 dark:text-yellow-200',
    borderClass: 'border-yellow-400/80',
    icon: '✦',
  },

  // Free & Milestone Progression Titles
  {
    id: 'rookie',
    category: 'milestone',
    frameStyle: 'standard',
    labelZh: '方塊初心者',
    labelEn: 'Block Rookie',
    unlockHintZh: '免費贈送・隨時可裝備',
    unlockHintEn: 'Free starter title',
    accentHex: '#38BDF8',
    bgClass: 'bg-sky-500/15 dark:bg-sky-400/20',
    textClass: 'text-sky-700 dark:text-sky-200',
    borderClass: 'border-sky-400/45',
    icon: '✦',
  },
  {
    id: 'crown_30',
    category: 'milestone',
    frameStyle: 'standard',
    labelZh: '皇冠探險家',
    labelEn: 'Crown Explorer',
    unlockHintZh: '主線累計達 30 皇冠解鎖',
    unlockHintEn: 'Unlock at 30 Campaign Crowns',
    accentHex: '#F59E0B',
    bgClass: 'bg-amber-500/15 dark:bg-amber-400/20',
    textClass: 'text-amber-700 dark:text-amber-200',
    borderClass: 'border-amber-400/50',
    icon: '♛',
  },
  {
    id: 'merit_500',
    category: 'milestone',
    frameStyle: 'standard',
    labelZh: '功德圓滿者',
    labelEn: 'Zen Master',
    unlockHintZh: '木魚累計達 500 功德解鎖',
    unlockHintEn: 'Unlock at 500 Wooden Fish Merit',
    accentHex: '#D97706',
    bgClass: 'bg-orange-500/15 dark:bg-orange-400/20',
    textClass: 'text-orange-700 dark:text-orange-200',
    borderClass: 'border-orange-400/50',
    icon: '🪷',
  },
  {
    id: 'souvenir_3',
    category: 'milestone',
    frameStyle: 'standard',
    labelZh: '時空收藏家',
    labelEn: 'Vault Curator',
    unlockHintZh: '收集 3 件以上紀念品解鎖',
    unlockHintEn: 'Unlock with 3+ Souvenirs',
    accentHex: '#8B5CF6',
    bgClass: 'bg-violet-500/15 dark:bg-violet-400/20',
    textClass: 'text-violet-700 dark:text-violet-200',
    borderClass: 'border-violet-400/50',
    icon: '❖',
  },
] as const;

const TITLE_MAP = new Map<string, PlayerTitleMeta>(
  ALL_PLAYER_TITLES.map((item) => [item.id, item])
);

export function isValidPlayerTitleId(val: unknown): val is PlayerTitleId {
  return typeof val === 'string' && TITLE_MAP.has(val);
}

export function getPlayerTitleMeta(id: string | null | undefined): PlayerTitleMeta | null {
  if (!id) return null;
  return TITLE_MAP.get(id) ?? null;
}

export function isPlayerTitleUnlocked(
  id: PlayerTitleId,
  ctx: {
    isDeveloper: boolean;
    unlockedCosmetics: UnlockedCosmetics;
    totalCrowns: number;
    merit: number;
    souvenirCount: number;
    allSanrioComplete?: boolean;
  }
): boolean {
  if (ctx.isDeveloper) return true;
  if (id === 'rookie') return true;
  if (id === 'crown_30') return ctx.totalCrowns >= 30;
  if (id === 'merit_500') return ctx.merit >= 500;
  if (id === 'souvenir_3') return ctx.souvenirCount >= 3;
  if (id === 'sanrio_allstars') {
    return Boolean(ctx.allSanrioComplete) || ctx.unlockedCosmetics.titles.includes('sanrio_allstars');
  }
  return ctx.unlockedCosmetics.titles.includes(id);
}
