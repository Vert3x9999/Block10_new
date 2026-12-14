import { CHAPTERS, WORLDS } from '../constants';
import { LevelProgress, MailItem, MailReward, SanrioGachaStore } from '../types';
import { isAllSanrioPoolsComplete } from './sanrioGacha';

/**
 * Evenly distributed across a 30-day calendar month: 5 bonus Star Wish Tickets total per month.
 */
export const MONTHLY_TICKET_CHECKIN_DAYS = [6, 12, 18, 24, 30] as const;

export const WORLD_CLEAR_REWARDS: Record<'world1' | 'world2' | 'world3', MailReward> = {
  world1: {
    tickets: 3,
    coins: 3000,
    hints: 3,
    undos: 3,
    refreshes: 3,
    rotators: 3,
    revives: 3,
  },
  world2: {
    tickets: 4,
    coins: 4000,
    hints: 4,
    undos: 4,
    refreshes: 4,
    rotators: 4,
    revives: 4,
  },
  world3: {
    tickets: 5,
    coins: 5000,
    hints: 5,
    undos: 5,
    refreshes: 5,
    rotators: 5,
    revives: 5,
  },
};

export function isPioneerTop10Code(
  playerCode: string | null | undefined,
  isDeveloper = false
): boolean {
  if (isDeveloper) return true;
  if (!playerCode) return false;
  const m = /^B10-(\d{6})$/.exec(playerCode.trim());
  if (!m) return false;
  const num = Number.parseInt(m[1], 10);
  return num >= 1 && num <= 10;
}

export function isWorldFullyCleared(worldId: string, levelProgress: LevelProgress): boolean {
  const world = WORLDS.find((w) => w.id === worldId);
  if (!world) return false;
  const chapters = CHAPTERS.filter((ch) => world.chapterIds.includes(ch.id));
  if (chapters.length === 0) return false;
  return chapters.every((ch) =>
    ch.levels.every((lv) => (levelProgress[lv.id] || 0) >= 1)
  );
}

export function computeAccountMailbox(ctx: {
  isSignedIn: boolean;
  isDeveloper: boolean;
  playerCode: string | null | undefined;
  levelProgress: LevelProgress;
  gachaStore: SanrioGachaStore;
  claimedMails?: string[];
}): MailItem[] {
  if (!ctx.isSignedIn) return [];

  const claimedSet = new Set(ctx.claimedMails ?? []);
  const items: MailItem[] = [];

  // 1. Top-10 Founding Accounts Reward (Retroactive & Live)
  if (isPioneerTop10Code(ctx.playerCode, ctx.isDeveloper)) {
    items.push({
      id: 'pioneer_top10',
      category: 'pioneer',
      titleZh: '創世先驅前 10 位限定賀禮',
      titleEn: 'Top-10 Founding Pioneer Gift',
      bodyZh:
        '感謝您在 Block10 Alpha 創世初期率先加入冒險！特此為全服前 10 位創立帳號的玩家敬贈皇家金框專屬稱號「星海開拓先驅」與 10 張星願券（已自動補發至您的信箱）。',
      bodyEn:
        'Thank you for being among the first 10 players to join Block10! Claim your exclusive Founding Star Pioneer royal framed title and 10 Star Wish Tickets.',
      badgeZh: '創世 TOP 10 限定',
      badgeEn: 'TOP 10 FOUNDER',
      accentHex: '#F59E0B',
      rewards: {
        tickets: 10,
        titleId: 'pioneer_top10',
      },
      claimed: claimedSet.has('pioneer_top10'),
    });
  }

  // 2. World 1 Completion Reward
  if (isWorldFullyCleared('world1', ctx.levelProgress)) {
    items.push({
      id: 'world_clear_world1',
      category: 'world_clear',
      titleZh: '世界一「幾何初醒」全通關凱旋獎賞',
      titleEn: 'World 1 Complete — Geometric Awakening',
      bodyZh:
        '恭喜您征服世界一第 1～3 章全 30 關考驗！官方敬獻星願券 ×3、金幣 3,000 與全道具各 ×3，助您邁向更高挑戰。',
      bodyEn:
        'Congratulations on clearing all 30 stages across Chapters 1–3! Claim 3 Star Tickets, 3,000 Coins, and 3 of every Power-Up.',
      badgeZh: '世界一通關大獎',
      badgeEn: 'WORLD 1 CLEAR',
      accentHex: '#4F46E5',
      rewards: WORLD_CLEAR_REWARDS.world1,
      claimed: claimedSet.has('world_clear_world1'),
    });
  }

  // 3. World 2 Completion Reward
  if (isWorldFullyCleared('world2', ctx.levelProgress)) {
    items.push({
      id: 'world_clear_world2',
      category: 'world_clear',
      titleZh: '世界二「元素試煉」全通關凱旋獎賞',
      titleEn: 'World 2 Complete — Elemental Trials',
      bodyZh:
        '石柱、寒冰、虛空裂隙與沙漏皆無法阻擋您的幾何直覺！特頒世界二全通關豪禮：星願券 ×4、金幣 4,000 與全道具各 ×4。',
      bodyEn:
        'You conquered Pillars, Frost, Void Seals & Hourglasses across Chapters 4–7! Claim 4 Star Tickets, 4,000 Coins, and 4 of every Power-Up.',
      badgeZh: '世界二通關大獎',
      badgeEn: 'WORLD 2 CLEAR',
      accentHex: '#0891B2',
      rewards: WORLD_CLEAR_REWARDS.world2,
      claimed: claimedSet.has('world_clear_world2'),
    });
  }

  // 4. World 3 Completion Reward
  if (isWorldFullyCleared('world3', ctx.levelProgress)) {
    items.push({
      id: 'world_clear_world3',
      category: 'world_clear',
      titleZh: '世界三「星界大師」全通關至高獎賞',
      titleEn: 'World 3 Complete — Astral Mastery',
      bodyZh:
        '恭喜徹底稱霸第 8～10 章爆炸、重力與主宰大熔爐！奉上最高規格大師禮遇：星願券 ×5、金幣 5,000 與全道具各 ×5！',
      bodyEn:
        'Master of Blast Arena, Gravity & Crucible across Chapters 8–10! Claim your grand 5 Star Tickets, 5,000 Coins, and 5 of every Power-Up.',
      badgeZh: '世界三通關大獎',
      badgeEn: 'WORLD 3 CLEAR',
      accentHex: '#D97706',
      rewards: WORLD_CLEAR_REWARDS.world3,
      claimed: claimedSet.has('world_clear_world3'),
    });
  }

  // 5. All-8 Sanrio Collection Celebration Mail
  if (ctx.isDeveloper || isAllSanrioPoolsComplete(ctx.gachaStore)) {
    items.push({
      id: 'sanrio_allstars_grand',
      category: 'collector',
      titleZh: '三麗鷗全系列 8 角色集齊賞！「星耀全明星」解鎖',
      titleEn: 'All-8 Sanrio Collection Complete!',
      bodyZh:
        '您已成功扭出全部 8 位三麗鷗明星的全套轉蛋機！正式解鎖虹彩外框典藏稱號「三麗鷗星耀全明星」、全明星動態背景、珍珠金框棋盤與 8 角色動態眨眼方塊！',
      bodyEn:
        'You completed all 8 Sanrio Capsule Machines! Claim the animated prismatic Sanrio Starlight All-Stars title, celebration backdrop, board & all-8 blinking blocks.',
      badgeZh: '全系列終極典藏',
      badgeEn: '8/8 COLLECTOR',
      accentHex: '#EC4899',
      rewards: {
        titleId: 'sanrio_allstars',
        collectorThemeId: 'sanrio_allstars',
      },
      claimed: claimedSet.has('sanrio_allstars_grand'),
    });
  }

  // Show unclaimed first, then claimed
  return items.sort((a, b) => Number(a.claimed) - Number(b.claimed));
}
