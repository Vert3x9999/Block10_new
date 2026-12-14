import {
  BasicThemeId,
  CosmeticLoadout,
  DailyTicketMissionState,
  GachaSliceId,
  SanrioCharacterId,
  SanrioGachaStore,
  SanrioPoolProgress,
  StyleThemeId,
  UnlockedCosmetics,
} from '../types';
import {
  GACHA_ESCALATING_COSTS,
  SANRIO_CHARACTER_IDS,
  STARTER_GACHA_TICKETS,
} from '../constants';
import { getTodayDateKey } from './dailyChallenge';
import { isValidStyleTheme, normalizeStyleTheme } from './themes';
import { isValidPlayerTitleId } from './titles';

export const COSMETIC_LOADOUT_KEY = 'blockfit-cosmetic-loadout-v1';
export const UNLOCKED_COSMETICS_KEY = 'blockfit-unlocked-cosmetics-v1';
export const SANRIO_GACHA_STORAGE_KEY = 'blockfit-sanrio-gacha-v1';

export type GachaRarity = 'N' | 'R' | 'SR' | 'SSR' | 'UR' | 'LR';

export interface GachaSliceDefinition {
  id: GachaSliceId;
  rarity: GachaRarity;
  baseWeight: number;
  isGrand?: boolean;
  labelZh: string;
  labelEn: string;
  subZh: string;
  subEn: string;
  color: string;
}

/**
 * 6-Slice Non-Repeating Escalating Gachapon Table.
 * Ascending Prestige Tiers (starting at SR from Title upward): N (30%) -> R (26%) -> SR (22%) -> SSR (15%) -> UR (6%) -> LR (1%).
 */
export const GACHA_SLICES: readonly GachaSliceDefinition[] = [
  {
    id: 'background',
    rarity: 'LR',
    baseWeight: 1,
    isGrand: true,
    labelZh: '動態實景背景',
    labelEn: 'Animated Backdrop',
    subZh: '1% 傳說限定頭獎',
    subEn: '1% LR Grand Prize',
    color: '#F59E0B',
  },
  {
    id: 'board',
    rarity: 'UR',
    baseWeight: 6,
    labelZh: '角色專屬棋盤',
    labelEn: 'Styled Board',
    subZh: '二獎工藝盤面',
    subEn: '2nd Prize Frame',
    color: '#EC4899',
  },
  {
    id: 'blocks',
    rarity: 'SSR',
    baseWeight: 15,
    labelZh: '角色限定方塊',
    labelEn: 'Styled Blocks',
    subZh: '三獎質感積木',
    subEn: '3rd Prize Tiles',
    color: '#38BDF8',
  },
  {
    id: 'title',
    rarity: 'SR',
    baseWeight: 22,
    labelZh: '應援典藏稱號',
    labelEn: 'Collector Title',
    subZh: '專屬外框稱號',
    subEn: 'Framed Emblem',
    color: '#A855F7',
  },
  {
    id: 'ticket_refund',
    rarity: 'R',
    baseWeight: 26,
    labelZh: '星願券 +1 · 功德 200',
    labelEn: '+1 Ticket & 200 Merit',
    subZh: '幸運回補包',
    subEn: 'Luck Rebound',
    color: '#10B981',
  },
  {
    id: 'powerup_pack',
    rarity: 'N',
    baseWeight: 30,
    labelZh: '全道具 ×1 · 500 金幣',
    labelEn: 'All Tools ×1 & 500 Coins',
    subZh: '豪華補給包',
    subEn: 'Arcade Supply',
    color: '#6366F1',
  },
] as const;

export interface SanrioCharacterMeta {
  id: SanrioCharacterId;
  nameZh: string;
  nameEn: string;
  titleZh: string;
  titleEn: string;
  skillNameZh: string;
  skillNameEn: string;
  skillDescZh: string;
  skillDescEn: string;
  petImg: string;
  accentHex: string;
  secondaryHex: string;
  motionClass: string;
  speechStyleZh: string[];
  clearLinesZh: string[];
  tapLinesZh: string[];
  speechStyleEn: string[];
  clearLinesEn: string[];
  tapLinesEn: string[];
}

export const SANRIO_CHARACTER_META: Record<SanrioCharacterId, SanrioCharacterMeta> = {
  cinnamoroll: {
    id: 'cinnamoroll',
    nameZh: '大耳狗喜拿',
    nameEn: 'Cinnamoroll',
    titleZh: '軟綿雲朵小飛犬',
    titleEn: 'Cloud Pup Ambassador',
    skillNameZh: '雲朵護航',
    skillNameEn: 'Cloud Grace',
    skillDescZh: '連擊緩衝多 +1 步（3 步內不斷連）',
    skillDescEn: '+1 combo grace turn (3 turns)',
    petImg: '/pets/cinnamoroll.webp',
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    motionClass: 'animate-pet-float',
    speechStyleZh: ['漂在雲上陪你消方塊～', '大耳朵正在幫忙打氣！', '軟綿綿的好運來囉☁️'],
    clearLinesZh: ['好厲害！飛高高啦✨', '整條消掉超療癒～', '耶！雲朵都在歡呼！'],
    tapLinesZh: ['呼呼～耳朵被摸到啦☁️', '喜拿最喜歡看你連擊！', '再摸一下就送你微笑！'],
    speechStyleEn: ['Floating right beside you!', 'Ears up for lucky drops!', 'Soft cloud vibes incoming!'],
    clearLinesEn: ['Soaring clear! Yay!', 'Fluffy & spotless clear!', 'Cloud nine combo!'],
    tapLinesEn: ['Hehe, soft ear tickles!', 'Cheering for your streak!', 'Flapping ears for luck!'],
  },
  mymelody: {
    id: 'mymelody',
    nameZh: '美樂蒂',
    nameEn: 'My Melody',
    titleZh: '森林甜心烘焙師',
    titleEn: 'Sweet Meadow Baker',
    skillNameZh: '草莓甜心',
    skillNameEn: 'Berry Sweet',
    skillDescZh: '每次消行額外獲得 +8% 分數',
    skillDescEn: '+8% bonus score on every clear',
    petImg: '/pets/mymelody.webp',
    accentHex: '#F472B6',
    secondaryHex: '#A5E3FF',
    motionClass: 'animate-pet-sway',
    speechStyleZh: ['今天也在草莓森林幫你應援♡', '慢慢放沒關係，我在喔～', '藍色蝴蝶結帶來好手感♪'],
    clearLinesZh: ['像剛出爐的草莓派一樣棒♡', '哇～好溫柔又漂亮的一消！', '一起享用午茶連擊吧♪'],
    tapLinesZh: ['蝴蝶結是不是很可愛呀♡', '要幫你烤小餅乾加油嗎？', '軟綿綿的節奏最棒了～'],
    speechStyleEn: ['Rooting for you gently!', 'Strawberry ribbon luck!', 'Sweet & steady moves!'],
    clearLinesEn: ['Sweet like warm tart!', 'Oh my, sparkling clear!', 'Tea-time brilliance!'],
    tapLinesEn: ['Do you like my blue bow?', 'Baking lucky moves!', 'Sending gentle hugs!'],
  },
  kuromi: {
    id: 'kuromi',
    nameZh: '酷洛米',
    nameEn: 'Kuromi',
    titleZh: '叛逆小惡魔頭領',
    titleEn: 'Cheeky Jester Queen',
    skillNameZh: '叛逆爆擊',
    skillNameEn: 'Jester Crit',
    skillDescZh: '雙行以上多消額外 +15% 爆發分',
    skillDescEn: '+15% score on 2+ multi-line clears',
    petImg: '/pets/kuromi.webp',
    accentHex: '#EC4899',
    secondaryHex: '#A855F7',
    motionClass: 'animate-pet-sassy',
    speechStyleZh: ['本小姐盯著你，不准失誤！', '哼，看你能不能刷出高連擊！', '小惡魔幫你加持一點帥氣♠'],
    clearLinesZh: ['哼哼～這手消得算你厲害！', '不愧是我看上的人類！', '再多消幾排給本小姐看！'],
    tapLinesZh: ['喂！別隨便戳骷髏頭飾！', '想借點惡魔好運？拿去吧★', '哼～勉為其難幫你鼓掌！'],
    speechStyleEn: ['No slacking under my watch!', 'Show me a fierce combo!', 'Cheeky charm activated!'],
    clearLinesEn: ['Hmph! Pretty impressive!', 'That was total queen energy!', 'Now do a double!'],
    tapLinesEn: ['Hands off my pink skull!', 'Fine, take some luck!', 'Don’t get cocky now!'],
  },
  pompompurin: {
    id: 'pompompurin',
    nameZh: '布丁狗',
    nameEn: 'Pompompurin',
    titleZh: '焦糖布丁鑑賞家',
    titleEn: 'Caramel Nap Champion',
    skillNameZh: '焦糖聚寶',
    skillNameEn: 'Caramel Mint',
    skillDescZh: '過關金幣 +15% · 每消 5 行額外 +2 金幣',
    skillDescEn: '+15% stage coins & +2 coins / 5 lines',
    petImg: '/pets/pompompurin.webp',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE68A',
    motionClass: 'animate-pet-squish',
    speechStyleZh: ['圓滾滾的擺法最舒服囉🍮', '貝雷帽歪了嗎？沒有就好～', '放完這塊再去吃焦糖布丁！'],
    clearLinesZh: ['Ｑ彈滿分！像布丁一樣滑順～', '哇！甜滋滋的大消行！', '好棒～獎勵自己一個午睡♪'],
    tapLinesZh: ['軟Ｑ軟Ｑ～好舒服呀🍮', '貝雷帽底下可是秘密！', '肚子圓滾滾充滿好運！'],
    speechStyleEn: ['Squishy-smooth placements!', 'Caramel luck unlocked!', 'One clear closer to pudding!'],
    clearLinesEn: ['Smooth as warm custard!', 'Golden caramel clear!', 'Wiggle dance of joy!'],
    tapLinesEn: ['So squishy & cozy!', 'Mind my brown beret!', 'Nap-powered intuition!'],
  },
  pochacco: {
    id: 'pochacco',
    nameZh: '帕恰狗',
    nameEn: 'Pochacco',
    titleZh: '元氣運動冠軍犬',
    titleEn: 'Varsity Dash Pup',
    skillNameZh: '活力充能',
    skillNameEn: 'Dash Charge',
    skillDescZh: 'Fever 超載蓄力速度 +25%',
    skillDescEn: '+25% faster Fever overdrive charge',
    petImg: '/pets/pochacco.webp',
    accentHex: '#EF4444',
    secondaryHex: '#F1F5F9',
    motionClass: 'animate-pet-hop',
    speechStyleZh: ['全速衝刺吧！節奏超順！', '看準缺口，一腳踢進去！', '運動神經全開中⚡'],
    clearLinesZh: ['NICE SHOT！漂亮得分！！', '連貫進球！節奏超俐落！', '這就是王牌選手的速度！'],
    tapLinesZh: ['哈囉！今天也要全場奔跑！', '三根翹毛充飽電力啦！', '紅白球衣最顯精神對吧！'],
    speechStyleEn: ['Full sprint mode on!', 'Spot that gap & score!', 'Athlete reflexes ready!'],
    clearLinesEn: ['GOAL!! Clean strike!', 'Ace combo rhythm!', 'Lightning fast clear!'],
    tapLinesEn: ['Ready for another lap!', 'Ears perked up for victory!', 'High-five paws!'],
  },
  hangyodon: {
    id: 'hangyodon',
    nameZh: '人魚漢頓',
    nameEn: 'Hangyodon',
    titleZh: '深海喜劇浪漫派',
    titleEn: 'Lagoon Comedian',
    skillNameZh: '幸運小百合',
    skillNameEn: 'Sayuri Charm',
    skillDescZh: '每放 6 塊自動 +2 功德（默默生金幣）',
    skillDescEn: '+2 automatic Merit every 6 placements',
    petImg: '/pets/hangyodon.webp',
    accentHex: '#06B6D4',
    secondaryHex: '#F472B6',
    motionClass: 'animate-pet-sway',
    speechStyleZh: ['小百合章魚包也在看你玩喔！', '吐個幸運泡泡，呼嚕嚕～', '當不成英雄就當消塊大師吧！'],
    clearLinesZh: ['哇塞！海浪都要鼓掌啦！', '小百合都看得目瞪口呆～', '這手簡直像海底寶藏一樣閃！'],
    tapLinesZh: ['咕嚕嚕～想聽我講冷笑話嗎？', '嘴唇很有彈性對吧！', '小百合包包裡面裝滿好運喔！'],
    speechStyleEn: ['Sayuri pouch approves!', 'Bubbling up good luck!', 'Hero of the 10x10 reef!'],
    clearLinesEn: ['Making huge waves!', 'Sayuri is cheering too!', 'Splashy crystal clear!'],
    tapLinesEn: ['Blub blub~ comedy time!', 'Plump pink lips power!', 'Ocean breeze luck!'],
  },
  hellokitty: {
    id: 'hellokitty',
    nameZh: '凱蒂貓',
    nameEn: 'Hello Kitty',
    titleZh: '經典蘋果派甜心',
    titleEn: 'Apple Pie Icon',
    skillNameZh: '蝴蝶結祝福',
    skillNameEn: 'Ribbon Hint',
    skillDescZh: '每局第 1 次使用提示免費不扣道具',
    skillDescEn: '1st Hint every match is completely free',
    petImg: '/pets/hellokitty.webp',
    accentHex: '#EF4444',
    secondaryHex: '#3B82F6',
    motionClass: 'animate-pet-float',
    speechStyleZh: ['紅蝴蝶結每天都要元氣滿滿🎀', '五顆蘋果重的小幸運陪著你！', '經典牛仔吊帶褲應援中♡'],
    clearLinesZh: ['好閃亮！簡直滿分五顆蘋果🍎', '太優雅又乾淨俐落的消除！', '好想邀你喝杯紅茶慶祝♪'],
    tapLinesZh: ['Hello～今天心情好嗎？🎀', '每個角落都可以變可愛喔！', '給你一個滿滿元氣的微笑♡'],
    speechStyleEn: ['Red bow sparkle ready!', 'Five apples worth of luck!', 'Classic charm every turn!'],
    clearLinesEn: ['Five apples brilliant!', 'Timeless clean sweep!', 'Sweet apple-pie combo!'],
    tapLinesEn: ['You can never have too many wins!', 'Sending sunny smiles!', 'Ribbon luck for you!'],
  },
  badtzmaru: {
    id: 'badtzmaru',
    nameZh: '酷企鵝',
    nameEn: 'Badtz-Maru',
    titleZh: 'XO 街頭酷帥老大',
    titleEn: 'XO Street Boss',
    skillNameZh: '酷炫連擊',
    skillNameEn: 'XO Streak',
    skillDescZh: '每次連擊額外 +120 酷炫紅利分',
    skillDescEn: '+120 bonus points on every Combo clear',
    petImg: '/pets/badtzmaru.webp',
    accentHex: '#FACC15',
    secondaryHex: '#334155',
    motionClass: 'animate-pet-sassy',
    speechStyleZh: ['別跟弱者一樣隨便亂放啊！', '看緊全場，老大正在計分⚡', '想拿大獎就拿出真本事！'],
    clearLinesZh: ['算你有兩下子嘛，XO！', '這記爆消夠囂張，我喜歡！', '全服榜單遲早刻上你的名字！'],
    tapLinesZh: ['切～別碰我帥氣的四根刺毛！', '老大會心一笑就是最大獎了。', '再不拿個三消就看你笑話！'],
    speechStyleEn: ['Play bold or go home!', 'Boss mode watching moves!', 'Only high scores matter!'],
    clearLinesEn: ['Now THAT has attitude!', 'XO-approved smash clear!', 'Smooth boss play!'],
    tapLinesEn: ['Watch the spiky hair crest!', 'Heh... keep grinding!', 'Street king energy!'],
  },
};

export interface LiveSliceProb {
  slice: GachaSliceDefinition;
  claimed: boolean;
  livePct: number;
}

export function getLiveSliceProbabilities(claimedSlices: GachaSliceId[]): LiveSliceProb[] {
  const claimedSet = new Set(claimedSlices);
  const remainingWeight = GACHA_SLICES.reduce(
    (sum, s) => (claimedSet.has(s.id) ? sum : sum + s.baseWeight),
    0
  );

  return GACHA_SLICES.map((slice) => {
    const claimed = claimedSet.has(slice.id);
    const livePct =
      claimed || remainingWeight <= 0
        ? 0
        : Math.round(((slice.baseWeight / remainingWeight) * 100) * 10) / 10;
    return { slice, claimed, livePct };
  });
}

export function getNextSpinCost(claimedCount: number): number | null {
  if (claimedCount >= GACHA_ESCALATING_COSTS.length) return null;
  return GACHA_ESCALATING_COSTS[claimedCount];
}

export function rollSanrioWheel(claimedSlices: GachaSliceId[]): GachaSliceId | null {
  const claimedSet = new Set(claimedSlices);
  const unclaimed = GACHA_SLICES.filter((s) => !claimedSet.has(s.id));
  if (unclaimed.length === 0) return null;

  const total = unclaimed.reduce((acc, s) => acc + s.baseWeight, 0);
  let r = Math.random() * total;
  for (const s of unclaimed) {
    r -= s.baseWeight;
    if (r <= 0) return s.id;
  }
  return unclaimed[unclaimed.length - 1].id;
}

export function createEmptyDailyMissions(dateKey = getTodayDateKey()): DailyTicketMissionState {
  return {
    dateKey,
    loginClaimed: false,
    linesClearedToday: 0,
    linesMissionClaimed: false,
    comboOrDailyDone: false,
    comboMissionClaimed: false,
    blocksPlacedToday: 0,
    blocksMissionClaimed: false,
    coinExchangeBought: false,
  };
}

export function createDefaultSanrioStore(): SanrioGachaStore {
  const pools = {} as Record<SanrioCharacterId, SanrioPoolProgress>;
  SANRIO_CHARACTER_IDS.forEach((id) => {
    pools[id] = { claimedSlices: [], finalPetClaimed: false };
  });
  return {
    tickets: STARTER_GACHA_TICKETS,
    selectedPool: 'cinnamoroll',
    pools,
    missions: createEmptyDailyMissions(),
  };
}

export function loadSanrioGachaStore(): SanrioGachaStore {
  const today = getTodayDateKey();
  const base = createDefaultSanrioStore();
  try {
    const raw = localStorage.getItem(SANRIO_GACHA_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SanrioGachaStore>;
    const tickets =
      typeof parsed.tickets === 'number' && parsed.tickets >= 0
        ? Math.floor(parsed.tickets)
        : base.tickets;
    const selectedPool =
      parsed.selectedPool && (SANRIO_CHARACTER_IDS as readonly string[]).includes(parsed.selectedPool)
        ? (parsed.selectedPool as SanrioCharacterId)
        : 'cinnamoroll';

    const pools = { ...base.pools };
    if (parsed.pools && typeof parsed.pools === 'object') {
      SANRIO_CHARACTER_IDS.forEach((cid) => {
        const src = parsed.pools?.[cid];
        if (src && Array.isArray(src.claimedSlices)) {
          const validIds = new Set(GACHA_SLICES.map((s) => s.id));
          const unique = Array.from(
            new Set(src.claimedSlices.filter((x): x is GachaSliceId => validIds.has(x)))
          );
          pools[cid] = {
            claimedSlices: unique,
            finalPetClaimed: Boolean(src.finalPetClaimed || unique.length >= GACHA_SLICES.length),
          };
        }
      });
    }

    const missions =
      parsed.missions && parsed.missions.dateKey === today
        ? { ...createEmptyDailyMissions(today), ...parsed.missions }
        : createEmptyDailyMissions(today);

    return { tickets, selectedPool, pools, missions };
  } catch {
    return base;
  }
}

export function saveSanrioGachaStore(store: SanrioGachaStore): void {
  try {
    localStorage.setItem(SANRIO_GACHA_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage failures on restricted WebViews
  }
}

export function loadCosmeticLoadout(): CosmeticLoadout {
  try {
    const raw = localStorage.getItem(COSMETIC_LOADOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CosmeticLoadout>;
      const bg = normalizeStyleTheme(parsed.background);
      const board = normalizeStyleTheme(parsed.board);
      const blocks = normalizeStyleTheme(parsed.blocks);
      const pet =
        parsed.pet && (SANRIO_CHARACTER_IDS as readonly string[]).includes(parsed.pet)
          ? (parsed.pet as SanrioCharacterId)
          : null;
      const title = isValidPlayerTitleId(parsed.title) ? parsed.title : null;
      const petSkin = parsed.petSkin === 'collector' ? 'collector' : 'classic';
      const petSkinsByChar: Partial<Record<SanrioCharacterId, 'classic' | 'collector'>> = {};
      if (parsed.petSkinsByChar && typeof parsed.petSkinsByChar === 'object') {
        for (const cid of SANRIO_CHARACTER_IDS) {
          const v = parsed.petSkinsByChar[cid];
          if ((v === 'classic' || v === 'collector') && v !== petSkin) {
            petSkinsByChar[cid] = v;
          }
        }
      }
      return {
        background: bg,
        board,
        blocks,
        pet,
        petSkin,
        ...(Object.keys(petSkinsByChar).length > 0 ? { petSkinsByChar } : {}),
        title,
      };
    }
    // Migrate from legacy single styleTheme
    const legacy = localStorage.getItem('blockfit-style-theme');
    const migrated = normalizeStyleTheme(legacy);
    return {
      background: migrated,
      board: migrated,
      blocks: migrated,
      pet: migrated === 'cinnamoroll' ? 'cinnamoroll' : null,
      petSkin: 'classic',
      title: null,
    };
  } catch {
    return {
      background: 'toybox',
      board: 'toybox',
      blocks: 'toybox',
      pet: null,
      petSkin: 'classic',
      title: null,
    };
  }
}

export function countCompletedSanrioPools(store: SanrioGachaStore): number {
  return SANRIO_CHARACTER_IDS.reduce((count, cid) => {
    const p = store.pools?.[cid];
    const done = Boolean(p && (p.finalPetClaimed || p.claimedSlices.length >= GACHA_SLICES.length));
    return count + (done ? 1 : 0);
  }, 0);
}

export function isAllSanrioPoolsComplete(store: SanrioGachaStore): boolean {
  return countCompletedSanrioPools(store) >= SANRIO_CHARACTER_IDS.length;
}

export function mergeUnlockedCosmetics(
  a: UnlockedCosmetics,
  b: UnlockedCosmetics
): UnlockedCosmetics {
  const bgs = new Set<StyleThemeId>(['toybox', ...a.backgrounds, ...b.backgrounds]);
  const boards = new Set<StyleThemeId>(['toybox', ...a.boards, ...b.boards]);
  const blocks = new Set<StyleThemeId>(['toybox', ...a.blocks, ...b.blocks]);
  const pets = new Set<SanrioCharacterId>([...a.pets, ...b.pets]);
  const titles = new Set<string>([...a.titles, ...b.titles]);
  const claimedMails = new Set<string>([...(a.claimedMails ?? []), ...(b.claimedMails ?? [])]);
  return {
    backgrounds: Array.from(bgs),
    boards: Array.from(boards),
    blocks: Array.from(blocks),
    pets: Array.from(pets),
    titles: Array.from(titles),
    claimedMails: Array.from(claimedMails),
  };
}

export function mergeSanrioGachaStores(
  local: SanrioGachaStore,
  remote: SanrioGachaStore,
  preferRemoteMutable = true
): SanrioGachaStore {
  const today = getTodayDateKey();
  const pools = { ...local.pools };
  const validIds = new Set(GACHA_SLICES.map((s) => s.id));
  SANRIO_CHARACTER_IDS.forEach((cid) => {
    const lp = local.pools?.[cid] || { claimedSlices: [], finalPetClaimed: false };
    const rp = remote.pools?.[cid] || { claimedSlices: [], finalPetClaimed: false };
    const mergedSlices = Array.from(
      new Set([...lp.claimedSlices, ...rp.claimedSlices].filter((x): x is GachaSliceId => validIds.has(x)))
    );
    pools[cid] = {
      claimedSlices: mergedSlices,
      finalPetClaimed: Boolean(
        lp.finalPetClaimed || rp.finalPetClaimed || mergedSlices.length >= GACHA_SLICES.length
      ),
    };
  });

  const lm = local.missions?.dateKey === today ? local.missions : createEmptyDailyMissions(today);
  const rm = remote.missions?.dateKey === today ? remote.missions : createEmptyDailyMissions(today);
  const missions: DailyTicketMissionState = {
    dateKey: today,
    loginClaimed: lm.loginClaimed || rm.loginClaimed,
    linesClearedToday: Math.max(lm.linesClearedToday || 0, rm.linesClearedToday || 0),
    linesMissionClaimed: lm.linesMissionClaimed || rm.linesMissionClaimed,
    comboOrDailyDone: lm.comboOrDailyDone || rm.comboOrDailyDone,
    comboMissionClaimed: lm.comboMissionClaimed || rm.comboMissionClaimed,
    blocksPlacedToday: Math.max(lm.blocksPlacedToday || 0, rm.blocksPlacedToday || 0),
    blocksMissionClaimed: lm.blocksMissionClaimed || rm.blocksMissionClaimed,
    coinExchangeBought: lm.coinExchangeBought || rm.coinExchangeBought,
  };

  return {
    tickets: preferRemoteMutable
      ? Math.max(0, Math.floor(remote.tickets ?? local.tickets))
      : Math.max(0, Math.floor(local.tickets)),
    selectedPool: preferRemoteMutable ? remote.selectedPool || local.selectedPool : local.selectedPool,
    pools,
    missions,
  };
}

export function saveCosmeticLoadout(loadout: CosmeticLoadout): void {
  try {
    localStorage.setItem(COSMETIC_LOADOUT_KEY, JSON.stringify(loadout));
  } catch {
    // Ignore storage error
  }
}

export function loadUnlockedCosmetics(gachaStore?: SanrioGachaStore): UnlockedCosmetics {
  const bgs = new Set<StyleThemeId>(['toybox']);
  const boards = new Set<StyleThemeId>(['toybox']);
  const blocks = new Set<StyleThemeId>(['toybox']);
  const pets = new Set<SanrioCharacterId>();
  const titles = new Set<string>();
  const claimedMails = new Set<string>();

  try {
    const raw = localStorage.getItem(UNLOCKED_COSMETICS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UnlockedCosmetics>;
      if (Array.isArray(parsed.backgrounds)) {
        parsed.backgrounds.forEach((id) => {
          const norm = normalizeStyleTheme(id);
          if (isValidStyleTheme(norm)) bgs.add(norm);
        });
      }
      if (Array.isArray(parsed.boards)) {
        parsed.boards.forEach((id) => {
          const norm = normalizeStyleTheme(id);
          if (isValidStyleTheme(norm)) boards.add(norm);
        });
      }
      if (Array.isArray(parsed.blocks)) {
        parsed.blocks.forEach((id) => {
          const norm = normalizeStyleTheme(id);
          if (isValidStyleTheme(norm)) blocks.add(norm);
        });
      }
      if (Array.isArray(parsed.pets)) {
        parsed.pets.forEach((id) => {
          if ((SANRIO_CHARACTER_IDS as readonly string[]).includes(id)) pets.add(id);
        });
      }
      if (Array.isArray(parsed.titles)) {
        parsed.titles.forEach((id) => {
          if (typeof id === 'string' && isValidPlayerTitleId(id)) titles.add(id);
        });
      }
      if (Array.isArray(parsed.claimedMails)) {
        parsed.claimedMails.forEach((id) => {
          if (typeof id === 'string' && id.trim()) claimedMails.add(id);
        });
      }
    } else {
      // One-time migration from legacy ownedThemes list
      const oldRaw = localStorage.getItem('blockfit-owned-themes');
      if (oldRaw) {
        const oldArr = JSON.parse(oldRaw);
        if (Array.isArray(oldArr)) {
          oldArr.forEach((id) => {
            if (typeof id === 'string') {
              const norm = normalizeStyleTheme(id);
              const basicSet: readonly BasicThemeId[] = [
                'toybox',
                'nordic',
                'matcha',
                'sunset',
                'nebula',
              ];
              if ((basicSet as readonly string[]).includes(norm)) {
                bgs.add(norm);
                boards.add(norm);
                blocks.add(norm);
              }
            }
          });
        }
      }
    }
  } catch {
    // Fallback cleanly
  }

  // Reconcile any Sanrio Gacha unlocks & All-8 Grand Collector unlock cleanly
  if (gachaStore) {
    SANRIO_CHARACTER_IDS.forEach((cid) => {
      const p = gachaStore.pools[cid];
      if (!p) return;
      if (p.claimedSlices.includes('background')) bgs.add(cid);
      if (p.claimedSlices.includes('board')) boards.add(cid);
      if (p.claimedSlices.includes('blocks')) blocks.add(cid);
      if (p.claimedSlices.includes('title')) titles.add(cid);
      if (p.finalPetClaimed || p.claimedSlices.length >= GACHA_SLICES.length) pets.add(cid);
    });
    if (isAllSanrioPoolsComplete(gachaStore)) {
      bgs.add('sanrio_allstars');
      boards.add('sanrio_allstars');
      blocks.add('sanrio_allstars');
      titles.add('sanrio_allstars');
    }
  }

  return {
    backgrounds: Array.from(bgs),
    boards: Array.from(boards),
    blocks: Array.from(blocks),
    pets: Array.from(pets),
    titles: Array.from(titles),
    claimedMails: Array.from(claimedMails),
  };
}

export function saveUnlockedCosmetics(unlocked: UnlockedCosmetics): void {
  try {
    localStorage.setItem(UNLOCKED_COSMETICS_KEY, JSON.stringify(unlocked));
  } catch {
    // Ignore storage error
  }
}

export function countClaimableMissions(missions: DailyTicketMissionState): number {
  let count = 0;
  if (!missions.loginClaimed) count++;
  if (missions.linesClearedToday >= 3 && !missions.linesMissionClaimed) count++;
  if (missions.comboOrDailyDone && !missions.comboMissionClaimed) count++;
  if (missions.blocksPlacedToday >= 15 && !missions.blocksMissionClaimed) count++;
  return count;
}
