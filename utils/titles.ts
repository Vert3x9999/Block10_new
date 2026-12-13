import { SanrioCharacterId, UnlockedCosmetics } from '../types';

export type MilestoneTitleId = 'rookie' | 'crown_30' | 'merit_500' | 'souvenir_3';
export type PlayerTitleId = SanrioCharacterId | MilestoneTitleId;

export interface PlayerTitleMeta {
  id: PlayerTitleId;
  category: 'milestone' | 'sanrio';
  sanrioPool?: SanrioCharacterId;
  labelZh: string;
  labelEn: string;
  unlockHintZh: string;
  unlockHintEn: string;
  accentHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  icon: string;
}

export const ALL_PLAYER_TITLES: readonly PlayerTitleMeta[] = [
  // Free & Milestone Progression Titles
  {
    id: 'rookie',
    category: 'milestone',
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

  // 8 Sanrio Star-Wheel Collector Titles
  {
    id: 'cinnamoroll',
    category: 'sanrio',
    sanrioPool: 'cinnamoroll',
    labelZh: '雲端飛耳應援長',
    labelEn: 'Cloud Pup Captain',
    unlockHintZh: '大耳狗星願輪盤解鎖',
    unlockHintEn: 'Cinnamoroll Star Wheel',
    accentHex: '#38BDF8',
    bgClass: 'bg-sky-400/20 dark:bg-sky-400/25',
    textClass: 'text-sky-700 dark:text-sky-200',
    borderClass: 'border-sky-400/55',
    icon: '☁',
  },
  {
    id: 'mymelody',
    category: 'sanrio',
    sanrioPool: 'mymelody',
    labelZh: '草莓森林甜心使',
    labelEn: 'Berry Ribbon Star',
    unlockHintZh: '美樂蒂星願輪盤解鎖',
    unlockHintEn: 'My Melody Star Wheel',
    accentHex: '#F472B6',
    bgClass: 'bg-pink-400/20 dark:bg-pink-400/25',
    textClass: 'text-pink-700 dark:text-pink-200',
    borderClass: 'border-pink-400/55',
    icon: '♡',
  },
  {
    id: 'kuromi',
    category: 'sanrio',
    sanrioPool: 'kuromi',
    labelZh: '闇夜骷髏首席粉',
    labelEn: 'Midnight Jester VIP',
    unlockHintZh: '酷洛米星願輪盤解鎖',
    unlockHintEn: 'Kuromi Star Wheel',
    accentHex: '#EC4899',
    bgClass: 'bg-fuchsia-500/20 dark:bg-fuchsia-500/25',
    textClass: 'text-fuchsia-700 dark:text-fuchsia-200',
    borderClass: 'border-fuchsia-400/55',
    icon: '♠',
  },
  {
    id: 'pompompurin',
    category: 'sanrio',
    sanrioPool: 'pompompurin',
    labelZh: '焦糖布丁鑑賞官',
    labelEn: 'Caramel Critic',
    unlockHintZh: '布丁狗星願輪盤解鎖',
    unlockHintEn: 'Pompompurin Star Wheel',
    accentHex: '#F59E0B',
    bgClass: 'bg-amber-400/20 dark:bg-amber-400/25',
    textClass: 'text-amber-800 dark:text-amber-200',
    borderClass: 'border-amber-400/60',
    icon: '★',
  },
  {
    id: 'pochacco',
    category: 'sanrio',
    sanrioPool: 'pochacco',
    labelZh: '元氣全速應援王',
    labelEn: 'Varsity Dash Ace',
    unlockHintZh: '帕恰狗星願輪盤解鎖',
    unlockHintEn: 'Pochacco Star Wheel',
    accentHex: '#EF4444',
    bgClass: 'bg-red-500/15 dark:bg-red-500/25',
    textClass: 'text-red-700 dark:text-red-200',
    borderClass: 'border-red-400/55',
    icon: '⚡',
  },
  {
    id: 'hangyodon',
    category: 'sanrio',
    sanrioPool: 'hangyodon',
    labelZh: '深海喜劇浪漫家',
    labelEn: 'Lagoon Comedy Star',
    unlockHintZh: '人魚漢頓星願輪盤解鎖',
    unlockHintEn: 'Hangyodon Star Wheel',
    accentHex: '#06B6D4',
    bgClass: 'bg-cyan-500/18 dark:bg-cyan-400/25',
    textClass: 'text-cyan-800 dark:text-cyan-200',
    borderClass: 'border-cyan-400/55',
    icon: '🫧',
  },
  {
    id: 'hellokitty',
    category: 'sanrio',
    sanrioPool: 'hellokitty',
    labelZh: '紅蝶結經典傳奇',
    labelEn: 'Red Bow Legend',
    unlockHintZh: '凱蒂貓星願輪盤解鎖',
    unlockHintEn: 'Hello Kitty Star Wheel',
    accentHex: '#E11D48',
    bgClass: 'bg-rose-500/18 dark:bg-rose-500/25',
    textClass: 'text-rose-700 dark:text-rose-200',
    borderClass: 'border-rose-400/55',
    icon: '🎀',
  },
  {
    id: 'badtzmaru',
    category: 'sanrio',
    sanrioPool: 'badtzmaru',
    labelZh: 'XO 街頭酷帥老大',
    labelEn: 'XO Street Boss',
    unlockHintZh: '酷企鵝星願輪盤解鎖',
    unlockHintEn: 'Badtz-Maru Star Wheel',
    accentHex: '#EAB308',
    bgClass: 'bg-yellow-500/20 dark:bg-yellow-400/25',
    textClass: 'text-yellow-800 dark:text-yellow-200',
    borderClass: 'border-yellow-400/60',
    icon: '✦',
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
  }
): boolean {
  if (ctx.isDeveloper) return true;
  if (id === 'rookie') return true;
  if (id === 'crown_30') return ctx.totalCrowns >= 30;
  if (id === 'merit_500') return ctx.merit >= 500;
  if (id === 'souvenir_3') return ctx.souvenirCount >= 3;
  return ctx.unlockedCosmetics.titles.includes(id as SanrioCharacterId);
}
