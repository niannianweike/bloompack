import { createEmptyCard, fsrs, generatorParameters, Rating } from '../vendor/ts-fsrs/index.mjs';
import {
  SEMESTERS,
  CLIMB_TIERS,
  ALL_UNITS,
  ALL_WORDS,
  WORD_MAP,
  UNIT_MAP,
  getEditionUnits,
  getEditionWords,
} from '../data/wordbooks.js';

const STORAGE_KEY = 'xiaoyu_word_splash_v1';

const fsrsParams = generatorParameters({
  enable_fuzz: true,
  enable_short_term: true,
});
const scheduler = fsrs(fsrsParams);

export const WEAPONS = [
  {
    id: 'classic',
    name: '经典青橙冲锋枪',
    desc: '青橙彩墨爆球 · 均衡顺手制式装备',
    fxTag: '青橙爆球',
    price: 0,
    colors: ['#00D2FF', '#FF7A00'],
    xpMult: 1,
    coinMult: 1,
    tag: '制式基础',
  },
  {
    id: 'twin_cyan',
    name: '极光电青双管炮',
    desc: '双联螺旋电弧弹 + 闪电击穿 · +20% 经验',
    fxTag: '双螺旋电弧',
    price: 40,
    colors: ['#00E5FF', '#38BDF8'],
    xpMult: 1.2,
    coinMult: 1,
    tag: '+20% 经验',
  },
  {
    id: 'frost_lance',
    name: '极寒冰晶狙击枪',
    desc: '高速冰蓝光矢 + 六角雪花爆裂 · +15% 经验与星币',
    fxTag: '穿透冰晶矢',
    price: 60,
    colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
    xpMult: 1.15,
    coinMult: 1.15,
    tag: '+15% 双加成',
  },
  {
    id: 'lava_cannon',
    name: '霓虹烈焰加农炮',
    desc: '重型熔岩火球 + 烈焰冲击波环 · +25% 星币',
    fxTag: '熔岩冲击波',
    price: 80,
    colors: ['#FF5E3A', '#FFC312'],
    xpMult: 1,
    coinMult: 1.25,
    tag: '+25% 星币',
  },
  {
    id: 'bubble_gatling',
    name: '泡泡加特林连射枪',
    desc: '四连发高速五彩泡泡齐射 · +20% 经验与星币',
    fxTag: '4连泡泡弹幕',
    price: 100,
    colors: ['#EC4899', '#00E5FF', '#FDE047'],
    xpMult: 1.2,
    coinMult: 1.2,
    tag: '4连发齐射',
  },
  {
    id: 'volt_whip',
    name: '雷霆磁暴电浆炮',
    desc: '瞬发全场锯齿闪电光束 + 6连电弧 · +30% 经验',
    fxTag: '贯通高压闪电',
    price: 120,
    colors: ['#FACC15', '#6366F1', '#FFFFFF'],
    xpMult: 1.3,
    coinMult: 1,
    tag: '+30% 经验',
  },
  {
    id: 'prism_ult',
    name: '星光彩虹终极炮',
    desc: '瞬发彩虹棱镜激光 + 双星彗尾 · +25% 经验与星币',
    fxTag: '彩虹棱镜激光',
    price: 150,
    colors: ['#00E5FF', '#C6FF00', '#FF5E3A', '#B44CFF'],
    xpMult: 1.25,
    coinMult: 1.25,
    tag: '双倍光环',
  },
  {
    id: 'galaxy_nova',
    name: '星云黑洞引力炮',
    desc: '深空星云旋涡炮 + 新星脉冲环 · +35% 经验与星币',
    fxTag: '星云旋涡新星',
    price: 220,
    colors: ['#7C3AED', '#F472B6', '#FDE047'],
    xpMult: 1.35,
    coinMult: 1.35,
    tag: '终极 +35%',
  },
];

const WEAPON_MAP = new Map(WEAPONS.map((w) => [w.id, w]));
const VALID_ROUND_SIZES = new Set([5, 10, 15]);
const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard']);
const VALID_EDITIONS = new Set(['pep', 'joinin']);

function normalizeClimbEntry(entry) {
  const safe = entry && typeof entry === 'object' ? entry : {};
  const bestTier = Math.max(0, Math.min(CLIMB_TIERS.length - 1, Math.floor(Number(safe.bestTier) || 0)));
  const tier = Math.max(0, Math.min(bestTier, Math.floor(Number(safe.tier) || 0)));
  const wins = Math.max(0, Math.floor(Number(safe.wins) || 0));
  return { tier, bestTier, wins };
}

let memoryFallbackRaw = null;

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function splitWordSyllables(cleanEn) {
  const word = String(cleanEn || '');
  if (word.length <= 2) return [word];
  if (word.length === 3) {
    return [word.slice(0, 1), word.slice(1)];
  }

  const vowels = /[aeiouy]/i;
  const breakPoints = [];
  for (let i = 1; i < word.length - 1; i++) {
    const prevIsVowel = vowels.test(word[i - 1]);
    const currIsVowel = vowels.test(word[i]);
    const nextIsVowel = vowels.test(word[i + 1]);
    if (prevIsVowel && !currIsVowel && nextIsVowel) {
      breakPoints.push(i);
    } else if (!prevIsVowel && !currIsVowel && i >= 2 && vowels.test(word[i - 2])) {
      breakPoints.push(i + 1);
    }
  }

  // Deduplicate and keep points within safe bounds [1, word.length - 1]
  const validBreaks = Array.from(new Set(breakPoints)).filter((idx) => idx >= 2 && idx <= word.length - 2);
  let chunks = [];

  if (validBreaks.length >= 2 && word.length >= 6) {
    const b1 = validBreaks[0];
    const b2 = validBreaks.find((b) => b - b1 >= 2) ?? validBreaks[validBreaks.length - 1];
    if (b2 > b1) {
      chunks = [word.slice(0, b1), word.slice(b1, b2), word.slice(b2)];
    } else {
      chunks = [word.slice(0, b1), word.slice(b1)];
    }
  } else if (validBreaks.length >= 1) {
    const midTarget = Math.floor(word.length / 2);
    let best = validBreaks[0];
    for (const bp of validBreaks) {
      if (Math.abs(bp - midTarget) < Math.abs(best - midTarget)) {
        best = bp;
      }
    }
    if (word.length >= 7) {
      const t1 = Math.max(2, Math.floor(word.length / 3));
      const t2 = Math.min(word.length - 2, Math.floor((word.length * 2) / 3));
      if (t2 > t1) {
        chunks = [word.slice(0, t1), word.slice(t1, t2), word.slice(t2)];
      }
    }
    if (chunks.length === 0) {
      chunks = [word.slice(0, best), word.slice(best)];
    }
  } else if (word.length >= 7) {
    const t1 = Math.floor(word.length / 3);
    const t2 = Math.floor((word.length * 2) / 3);
    chunks = [word.slice(0, t1), word.slice(t1, t2), word.slice(t2)];
  } else {
    const mid = Math.ceil(word.length / 2);
    chunks = [word.slice(0, mid), word.slice(mid)];
  }

  const filtered = chunks.filter(Boolean);
  if (filtered.join('') !== word || filtered.length < 2) {
    const mid = Math.ceil(word.length / 2);
    return [word.slice(0, mid), word.slice(mid)].filter(Boolean);
  }
  return filtered;
}

function inferTrickyPart(cleanEn) {
  const lower = String(cleanEn || '').toLowerCase();
  const match = lower.match(/(tion|igh|ear|air|oo|ee|ea|ai|ay|oa|ow|ou|ch|sh|th|ph|ck|qu|[aeiou]{2}|[aeiou])/);
  if (match) {
    const idx = match.index ?? 0;
    return cleanEn.slice(idx, idx + match[0].length);
  }
  if (cleanEn.length >= 3) return cleanEn.slice(1, 3);
  return cleanEn.slice(0, 1);
}

function sanitizeCustomWord(raw, idx) {
  if (!raw || typeof raw !== 'object') return null;
  const en = String(raw.en || '').trim().replace(/\s+/g, ' ');
  if (!en || !/[a-zA-Z]/.test(en)) return null;
  const cleanEn = en.replace(/\s+/g, '');
  const zh = String(raw.zh || '').trim() || '自定义词';
  let syllables = Array.isArray(raw.syllables) ? raw.syllables.map((s) => String(s)).filter(Boolean) : [];
  if (syllables.length === 0 || syllables.join('') !== cleanEn) {
    syllables = splitWordSyllables(cleanEn);
  }
  return {
    id: `custom-${idx}`,
    unitId: 'custom',
    en,
    zh,
    phonetic: '',
    emoji: '✨',
    syllables,
    tricky: String(raw.tricky || inferTrickyPart(cleanEn)),
  };
}

function ensureStoreShape(parsed) {
  const safe = parsed && typeof parsed === 'object' ? parsed : {};
  const rawProfile = safe.profile && typeof safe.profile === 'object' ? safe.profile : {};
  const rawArsenal = safe.arsenal && typeof safe.arsenal === 'object' ? safe.arsenal : {};
  const rawSettings = safe.settings && typeof safe.settings === 'object' ? safe.settings : {};

  const ownedSet = new Set(['classic']);
  if (Array.isArray(rawArsenal.owned)) {
    for (const id of rawArsenal.owned) {
      if (WEAPON_MAP.has(id)) ownedSet.add(id);
    }
  }
  const owned = Array.from(ownedSet);
  const equipped = ownedSet.has(rawArsenal.equipped) ? rawArsenal.equipped : 'classic';

  const favSet = new Set();
  if (Array.isArray(safe.favorites)) {
    for (const id of safe.favorites) {
      if (typeof id === 'string' && id.trim()) {
        favSet.add(id.trim());
      }
    }
  }

  const rawRoundSize = Number(rawSettings.roundSize);
  const roundSize = VALID_ROUND_SIZES.has(rawRoundSize) ? rawRoundSize : 10;
  const rawDifficulty = String(rawSettings.difficulty || '');
  const difficulty = VALID_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'normal';
  const rawEdition = String(rawSettings.edition || '');
  const edition = VALID_EDITIONS.has(rawEdition) ? rawEdition : 'pep';

  const rawClimb = safe.climb && typeof safe.climb === 'object' ? safe.climb : {};
  const climb = {
    pep: normalizeClimbEntry(rawClimb.pep),
    joinin: normalizeClimbEntry(rawClimb.joinin),
  };

  const customWords = [];
  if (Array.isArray(safe.customWords)) {
    safe.customWords.forEach((item) => {
      const normalized = sanitizeCustomWord(item, customWords.length);
      if (normalized) customWords.push(normalized);
    });
  }

  return {
    version: 1,
    cards: safe.cards && typeof safe.cards === 'object' ? safe.cards : {},
    stickers: safe.stickers && typeof safe.stickers === 'object' ? safe.stickers : {},
    daily: safe.daily && typeof safe.daily === 'object' ? safe.daily : {},
    profile: {
      xp: Math.max(0, Math.floor(Number(rawProfile.xp) || 0)),
      coins: Math.max(0, Math.floor(Number(rawProfile.coins) || 0)),
    },
    arsenal: {
      owned,
      equipped,
    },
    favorites: Array.from(favSet),
    settings: {
      roundSize,
      difficulty,
      edition,
    },
    climb,
    customWords,
  };
}

function createDefaultStore() {
  return ensureStoreShape(null);
}

function getStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function loadStore() {
  let raw = null;
  const storage = getStorage();
  if (storage) {
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      raw = memoryFallbackRaw;
    }
  } else {
    raw = memoryFallbackRaw;
  }

  if (!raw) {
    return createDefaultStore();
  }

  try {
    const parsed = JSON.parse(raw);
    return ensureStoreShape(parsed);
  } catch {
    return createDefaultStore();
  }
}

function saveStore(store) {
  const normalized = ensureStoreShape(store);
  const raw = JSON.stringify(normalized);
  memoryFallbackRaw = raw;
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, raw);
    } catch {
      // 隐私模式或配额不足时已保留内存降级副本
    }
  }
}

function hydrateCard(rawCard) {
  if (!rawCard || typeof rawCard !== 'object') {
    return createEmptyCard();
  }
  const empty = createEmptyCard();
  return {
    ...empty,
    ...rawCard,
    due: rawCard.due ? new Date(rawCard.due) : empty.due,
    last_review: rawCard.last_review ? new Date(rawCard.last_review) : undefined,
  };
}

function normalizeCardState(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    return {
      card: createEmptyCard(),
      wrongCount: 0,
      rightCount: 0,
      streak: 0,
      mastered: false,
      lastWrongAt: null,
    };
  }
  return {
    card: hydrateCard(rawState.card),
    wrongCount: Number(rawState.wrongCount) || 0,
    rightCount: Number(rawState.rightCount) || 0,
    streak: Number(rawState.streak) || 0,
    mastered: Boolean(rawState.mastered),
    lastWrongAt: rawState.lastWrongAt ?? null,
  };
}

function serializeCardState(state) {
  return {
    card: {
      ...state.card,
      due: state.card.due instanceof Date ? state.card.due.toISOString() : state.card.due,
      last_review:
        state.card.last_review instanceof Date
          ? state.card.last_review.toISOString()
          : state.card.last_review,
    },
    wrongCount: state.wrongCount,
    rightCount: state.rightCount,
    streak: state.streak,
    mastered: state.mastered,
    lastWrongAt: state.lastWrongAt,
  };
}

function toPublicCardState(state) {
  return {
    card: state.card,
    wrongCount: state.wrongCount,
    rightCount: state.rightCount,
    mastered: state.mastered,
    lastWrongAt: state.lastWrongAt,
  };
}

function ensureDailyBucket(store, dateKey = getLocalDateKey()) {
  if (!store.daily[dateKey] || typeof store.daily[dateKey] !== 'object') {
    store.daily[dateKey] = {
      playSeconds: 0,
      words: 0,
      sessions: 0,
    };
  }
  const bucket = store.daily[dateKey];
  bucket.playSeconds = Number(bucket.playSeconds) || 0;
  bucket.words = Number(bucket.words) || 0;
  bucket.sessions = Number(bucket.sessions) || 0;
  return bucket;
}

const OUTCOME_TO_RATING = {
  correct: Rating.Good,
  hint: Rating.Hard,
  fast: Rating.Easy,
  wrong: Rating.Again,
};

export function getCardState(wordId) {
  const store = loadStore();
  const state = normalizeCardState(store.cards[wordId]);
  return toPublicCardState(state);
}

export function recordReview(wordId, outcome) {
  const rating = OUTCOME_TO_RATING[outcome] ?? Rating.Good;
  const now = new Date();
  const store = loadStore();
  const current = normalizeCardState(store.cards[wordId]);
  const scheduled = scheduler.next(current.card, now, rating);

  const nextState = {
    card: scheduled.card,
    wrongCount: current.wrongCount,
    rightCount: current.rightCount,
    streak: current.streak,
    mastered: current.mastered,
    lastWrongAt: current.lastWrongAt,
  };

  if (outcome === 'wrong') {
    nextState.wrongCount += 1;
    nextState.streak = 0;
    nextState.mastered = false;
    nextState.lastWrongAt = now.getTime();
  } else if (outcome === 'hint') {
    nextState.rightCount += 1;
    nextState.streak = Math.max(0, nextState.streak);
  } else {
    // 'correct' | 'fast'
    nextState.rightCount += 1;
    nextState.streak += 1;
    if (nextState.wrongCount === 0 || nextState.streak >= 2) {
      nextState.mastered = true;
    }
  }

  store.cards[wordId] = serializeCardState(nextState);
  saveStore(store);

  return toPublicCardState(nextState);
}

function sortWrongEntries(entries) {
  return entries.sort((a, b) => {
    const wrongTimeDiff = (Number(b.state.lastWrongAt) || 0) - (Number(a.state.lastWrongAt) || 0);
    if (wrongTimeDiff !== 0) return wrongTimeDiff;
    const wrongCountDiff = b.state.wrongCount - a.state.wrongCount;
    if (wrongCountDiff !== 0) return wrongCountDiff;
    return a.state.card.due.getTime() - b.state.card.due.getTime();
  });
}

export function getWrongWords(unitId = null, edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const candidates = unitId
    ? UNIT_MAP.get(unitId)?.words ?? []
    : [...getEditionWords(activeEd), ...store.customWords];
  const wrongEntries = [];

  for (const word of candidates) {
    const state = normalizeCardState(store.cards[word.id]);
    if (state.wrongCount > 0 && !state.mastered) {
      wrongEntries.push({ word, state });
    }
  }

  return sortWrongEntries(wrongEntries).map((item) => item.word);
}

function prioritizeWordList(list, store, nowMs) {
  const wrongPriority = [];
  const duePriority = [];
  const unseenPriority = [];
  const reviewPriority = [];

  for (const word of list) {
    const state = normalizeCardState(store.cards[word.id]);
    const isSeen = state.card.reps > 0 || state.rightCount > 0 || state.wrongCount > 0;

    if (!state.mastered && state.wrongCount > 0) {
      wrongPriority.push({ word, state });
    } else if (isSeen && state.card.due.getTime() <= nowMs) {
      duePriority.push({ word, state });
    } else if (!isSeen) {
      unseenPriority.push({ word, state });
    } else {
      reviewPriority.push({ word, state });
    }
  }

  sortWrongEntries(wrongPriority);
  duePriority.sort((a, b) => a.state.card.due.getTime() - b.state.card.due.getTime());
  reviewPriority.sort((a, b) => {
    if (a.state.mastered !== b.state.mastered) {
      return a.state.mastered ? 1 : -1;
    }
    return a.state.card.due.getTime() - b.state.card.due.getTime();
  });

  return [
    ...wrongPriority.map((item) => item.word),
    ...duePriority.map((item) => item.word),
    ...unseenPriority.map((item) => item.word),
    ...reviewPriority.map((item) => item.word),
  ];
}

export function selectRoundWords(unitId, count = 8, options = {}) {
  const targetCount = Math.max(1, Number(count) || 8);
  const { wrongOnly = false, edition = null } = options || {};
  const store = loadStore();
  const nowMs = Date.now();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const editionWords = getEditionWords(activeEd);
  const unit = unitId ? UNIT_MAP.get(unitId) : null;
  const unitWords = unit ? unit.words : editionWords;

  const picked = [];
  const pickedIds = new Set();

  const addWords = (list) => {
    for (const word of list) {
      if (picked.length >= targetCount) break;
      if (!pickedIds.has(word.id)) {
        pickedIds.add(word.id);
        picked.push(word);
      }
    }
  };

  if (wrongOnly) {
    const unitWrong = [];
    for (const word of unitWords) {
      const state = normalizeCardState(store.cards[word.id]);
      if (state.wrongCount > 0 && !state.mastered) {
        unitWrong.push({ word, state });
      }
    }
    addWords(sortWrongEntries(unitWrong).map((item) => item.word));

    if (picked.length < targetCount) {
      const globalWrong = [];
      for (const word of editionWords) {
        if (pickedIds.has(word.id)) continue;
        const state = normalizeCardState(store.cards[word.id]);
        if (state.wrongCount > 0 && !state.mastered) {
          globalWrong.push({ word, state });
        }
      }
      addWords(sortWrongEntries(globalWrong).map((item) => item.word));
    }

    if (picked.length < targetCount) {
      const anyWrongUnit = [];
      for (const word of unitWords) {
        if (pickedIds.has(word.id)) continue;
        const state = normalizeCardState(store.cards[word.id]);
        if (state.wrongCount > 0) {
          anyWrongUnit.push({ word, state });
        }
      }
      addWords(sortWrongEntries(anyWrongUnit).map((item) => item.word));
    }

    if (picked.length < targetCount) {
      addWords(unitWords);
    }

    return picked;
  }

  // 正常出题队列：1. 最近答错待巩固词 -> 2. FSRS 已到期词 -> 3. 未学新词 -> 4. 其余巩固词
  addWords(prioritizeWordList(unitWords, store, nowMs));

  return picked;
}

export function getUnitProgress(unitId) {
  const unit = UNIT_MAP.get(unitId);
  if (!unit) {
    return {
      total: 0,
      seen: 0,
      mastered: 0,
      wrongCount: 0,
      stickerUnlocked: false,
      bestStars: 0,
    };
  }

  const store = loadStore();
  let seen = 0;
  let mastered = 0;
  let wrongCount = 0;

  for (const word of unit.words) {
    const state = normalizeCardState(store.cards[word.id]);
    const isSeen = state.card.reps > 0 || state.rightCount > 0 || state.wrongCount > 0;
    if (isSeen) seen += 1;
    if (state.mastered) mastered += 1;
    if (state.wrongCount > 0 && !state.mastered) wrongCount += 1;
  }

  const stickerRecord = store.stickers[unitId];
  return {
    total: unit.words.length,
    seen,
    mastered,
    wrongCount,
    stickerUnlocked: Boolean(stickerRecord?.unlocked),
    bestStars: Number(stickerRecord?.bestStars) || 0,
  };
}

export function unlockSticker(unitId, stars = 3) {
  const unit = UNIT_MAP.get(unitId);
  const store = loadStore();
  const clampedStars = Math.max(1, Math.min(3, Math.round(Number(stars) || 3)));
  const existing = store.stickers[unitId];

  const record = {
    unitId,
    unlocked: true,
    bestStars: Math.max(Number(existing?.bestStars) || 0, clampedStars),
    unlockedAt: existing?.unlockedAt || new Date().toISOString(),
  };

  store.stickers[unitId] = record;
  saveStore(store);

  return {
    ...record,
    ...(unit?.sticker || {}),
  };
}

export function getUnlockedStickers(edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const units = getEditionUnits(activeEd);
  const result = [];

  for (const unit of units) {
    const record = store.stickers[unit.id];
    if (record?.unlocked) {
      result.push({
        unitId: unit.id,
        id: unit.sticker.id,
        name: unit.sticker.name,
        icon: unit.sticker.icon,
        desc: unit.sticker.desc,
        bestStars: Number(record.bestStars) || 0,
        unlockedAt: record.unlockedAt,
      });
    }
  }

  return result;
}

export function recordSessionResult(summary = {}) {
  const store = loadStore();
  const bucket = ensureDailyBucket(store);
  const wordsDelta = Math.max(
    0,
    Number(summary.wordsCount ?? summary.correctCount ?? summary.total ?? 0) || 0
  );

  bucket.words += wordsDelta;
  bucket.sessions += 1;
  saveStore(store);

  const totalStickers = Object.values(store.stickers).filter((item) => item?.unlocked).length;

  return {
    todayWords: bucket.words,
    todaySessions: bucket.sessions,
    totalStickers,
  };
}

export function getDailyPlaySeconds() {
  const store = loadStore();
  const bucket = ensureDailyBucket(store);
  return bucket.playSeconds;
}

export function addDailyPlaySeconds(deltaSec) {
  const delta = Math.max(0, Number(deltaSec) || 0);
  const store = loadStore();
  const bucket = ensureDailyBucket(store);
  bucket.playSeconds += delta;
  saveStore(store);
  return bucket.playSeconds;
}

function computeProfile(rawProfile) {
  const xp = Math.max(0, Math.floor(Number(rawProfile?.xp) || 0));
  const coins = Math.max(0, Math.floor(Number(rawProfile?.coins) || 0));
  const level = Math.floor(xp / 100) + 1;
  const levelXp = xp % 100;
  return {
    xp,
    level,
    levelXp,
    nextLevelXp: 100,
    coins,
  };
}

export function getProfile() {
  const store = loadStore();
  return computeProfile(store.profile);
}

export function addReward({ xp = 0, coins = 0 } = {}) {
  const store = loadStore();
  const oldLevel = Math.floor(store.profile.xp / 100) + 1;
  const gainXp = Math.max(0, Math.floor(Number(xp) || 0));
  const gainCoins = Math.max(0, Math.floor(Number(coins) || 0));

  store.profile.xp += gainXp;
  store.profile.coins += gainCoins;
  saveStore(store);

  const nextProfile = computeProfile(store.profile);
  return {
    ...nextProfile,
    leveledUp: nextProfile.level > oldLevel,
  };
}

function formatArsenalState(store) {
  const equipped = store.arsenal.equipped;
  const weapon = WEAPON_MAP.get(equipped) || WEAPONS[0];
  return {
    owned: [...store.arsenal.owned],
    equipped: weapon.id,
    weapon,
    coins: store.profile.coins,
  };
}

export function getArsenal() {
  const store = loadStore();
  return formatArsenalState(store);
}

export function buyOrEquipWeapon(weaponId) {
  const weapon = WEAPON_MAP.get(weaponId);
  const store = loadStore();
  if (!weapon) {
    return {
      ok: false,
      reason: 'not_found',
      arsenal: formatArsenalState(store),
    };
  }

  if (store.arsenal.owned.includes(weapon.id)) {
    store.arsenal.equipped = weapon.id;
    saveStore(store);
    return {
      ok: true,
      reason: 'equipped',
      arsenal: formatArsenalState(store),
    };
  }

  if (store.profile.coins < weapon.price) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      arsenal: formatArsenalState(store),
    };
  }

  store.profile.coins -= weapon.price;
  store.arsenal.owned.push(weapon.id);
  store.arsenal.equipped = weapon.id;
  saveStore(store);

  return {
    ok: true,
    reason: 'purchased',
    arsenal: formatArsenalState(store),
  };
}

export function toggleFavorite(wordId) {
  if (!wordId) return false;
  const store = loadStore();
  const idx = store.favorites.indexOf(wordId);
  let active = false;
  if (idx >= 0) {
    store.favorites.splice(idx, 1);
    active = false;
  } else {
    store.favorites.push(wordId);
    active = true;
  }
  saveStore(store);
  return active;
}

export function isFavorite(wordId) {
  if (!wordId) return false;
  const store = loadStore();
  return store.favorites.includes(wordId);
}

export function getFavoriteWords() {
  const store = loadStore();
  const customMap = new Map(store.customWords.map((w) => [w.id, w]));
  const result = [];
  for (const id of store.favorites) {
    const word = WORD_MAP.get(id) || customMap.get(id);
    if (word) result.push(word);
  }
  return result;
}

export function getSettings() {
  const store = loadStore();
  return {
    roundSize: store.settings.roundSize,
    difficulty: store.settings.difficulty,
    edition: store.settings.edition,
  };
}

export function saveSettings(partial = {}) {
  const store = loadStore();
  if (partial && partial.roundSize !== undefined) {
    const num = Number(partial.roundSize);
    if (VALID_ROUND_SIZES.has(num)) {
      store.settings.roundSize = num;
    }
  }
  if (partial && partial.difficulty !== undefined) {
    const diff = String(partial.difficulty || '');
    if (VALID_DIFFICULTIES.has(diff)) {
      store.settings.difficulty = diff;
    }
  }
  if (partial && partial.edition !== undefined) {
    const ed = String(partial.edition || '');
    if (VALID_EDITIONS.has(ed)) {
      store.settings.edition = ed;
    }
  }
  saveStore(store);
  return {
    roundSize: store.settings.roundSize,
    difficulty: store.settings.difficulty,
    edition: store.settings.edition,
  };
}

export function getClimbState(edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const entry = normalizeClimbEntry(store.climb?.[activeEd]);
  const tierMeta = CLIMB_TIERS[entry.tier] || CLIMB_TIERS[0];
  return {
    edition: activeEd,
    tier: entry.tier,
    bestTier: entry.bestTier,
    wins: entry.wins,
    maxTier: CLIMB_TIERS.length - 1,
    ...tierMeta,
  };
}

export function setClimbTier(tier, edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const entry = normalizeClimbEntry(store.climb?.[activeEd]);
  const target = Math.max(0, Math.min(entry.bestTier, Math.floor(Number(tier) || 0)));
  store.climb[activeEd] = { ...entry, tier: target };
  saveStore(store);
  return getClimbState(activeEd);
}

export function recordClimbResult(tier, accuracy, defeated = false, edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const entry = normalizeClimbEntry(store.climb?.[activeEd]);
  const currentTier = Math.max(0, Math.min(CLIMB_TIERS.length - 1, Math.floor(Number(tier) || 0)));
  const maxTier = CLIMB_TIERS.length - 1;

  if (defeated || accuracy < 80) {
    return {
      promoted: false,
      passed: !defeated && accuracy >= 60,
      prevTier: currentTier,
      nextTier: currentTier,
      bestTier: entry.bestTier,
      bonusCoins: 0,
      reachedTop: false,
    };
  }

  const promoted = currentTier < maxTier && currentTier >= entry.bestTier;
  const nextTier = currentTier < maxTier ? currentTier + 1 : currentTier;
  const nextBest = Math.max(entry.bestTier, nextTier);
  const bonusCoins = promoted ? 25 : currentTier === maxTier ? 30 : 12;

  store.climb[activeEd] = {
    tier: nextTier,
    bestTier: nextBest,
    wins: entry.wins + 1,
  };
  store.profile.coins += bonusCoins;
  saveStore(store);

  return {
    promoted,
    passed: true,
    prevTier: currentTier,
    nextTier,
    bestTier: nextBest,
    bonusCoins,
    reachedTop: currentTier === maxTier,
  };
}

export function selectClimbWords(tier = 0, count = 10, edition = null) {
  const store = loadStore();
  const activeEd = VALID_EDITIONS.has(edition) ? edition : store.settings.edition;
  const targetTier = Math.max(0, Math.min(SEMESTERS.length - 1, Math.floor(Number(tier) || 0)));
  const targetCount = Math.max(1, Number(count) || 10);
  const nowMs = Date.now();
  const units = getEditionUnits(activeEd);

  const curSemId = SEMESTERS[targetTier].id;
  const prevSemIds = new Set(SEMESTERS.slice(0, targetTier).map((s) => s.id));

  const curWords = units.filter((u) => u.grade === curSemId).flatMap((u) => u.words);
  const prevWords = units.filter((u) => prevSemIds.has(u.grade)).flatMap((u) => u.words);

  const reviewRatio = targetTier === 0 ? 0 : Math.min(0.35, 0.2 + targetTier * 0.02);
  const prevTarget = Math.min(prevWords.length, Math.round(targetCount * reviewRatio));
  const curTarget = targetCount - prevTarget;

  const picked = [];
  const pickedIds = new Set();
  const addFrom = (list, limit) => {
    for (const w of list) {
      if (picked.length >= limit || picked.length >= targetCount) break;
      if (!pickedIds.has(w.id)) {
        pickedIds.add(w.id);
        picked.push(w);
      }
    }
  };

  addFrom(prioritizeWordList(curWords, store, nowMs), curTarget);
  if (prevTarget > 0) {
    addFrom(prioritizeWordList(prevWords, store, nowMs), curTarget + prevTarget);
  }
  if (picked.length < targetCount) {
    addFrom(prioritizeWordList(curWords, store, nowMs), targetCount);
  }
  if (picked.length < targetCount) {
    addFrom(prioritizeWordList(prevWords, store, nowMs), targetCount);
  }

  return picked;
}

export function getCustomWords() {
  const store = loadStore();
  return [...store.customWords];
}

export function saveCustomWords(rawText) {
  const store = loadStore();
  const lines = String(rawText || '').split(/\r?\n/);
  const parsedWords = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let enPart = '';
    let zhPart = '';
    if (line.includes('\t')) {
      const parts = line.split('\t');
      enPart = parts[0] || '';
      zhPart = parts.slice(1).join(' ').trim();
    } else if (line.includes(',') || line.includes('，')) {
      const idx = line.search(/[,，]/);
      enPart = line.slice(0, idx);
      zhPart = line.slice(idx + 1).trim();
    } else {
      enPart = line;
      zhPart = '';
    }

    const sanitized = sanitizeCustomWord(
      { en: enPart, zh: zhPart },
      parsedWords.length
    );
    if (sanitized) {
      parsedWords.push(sanitized);
    }
  }

  store.customWords = parsedWords;
  saveStore(store);

  return {
    ok: true,
    count: parsedWords.length,
    words: [...parsedWords],
  };
}

export { WORD_MAP };
