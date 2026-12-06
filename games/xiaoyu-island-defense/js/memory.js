/**
 * 《小鱼岛守卫战 · Word Knight》v4.0 词库调度与 FSRS-6 记忆引擎 (纯 ESM)
 * - 接入双教材全 16 册：人教 PEP（3–6 年级 851 词）+ 剑桥 Join In（武汉专版 3–6 年级 1,456 词）
 * - 基于 ts-fsrs (FSRS-6) 到期优先 + 错词 3 题温和回炉 + 单单元连对两轮活水扩容 + 3→6 阶梯爬坡
 * - 50+ 组形近易混簇 + 编辑距离干扰项精选 + 自然拼读音节切分
 */

import { createEmptyCard, fsrs, generatorParameters, Rating } from '../vendor/ts-fsrs/index.mjs';
import {
  EDITIONS,
  SEMESTERS,
  CLIMB_TIERS,
  CONFUSABLE_CLUSTERS,
  PEP_UNITS,
  JOININ_UNITS,
  ALL_UNITS,
  ALL_WORDS,
  UNIT_MAP,
  WORD_MAP,
  getEditionMeta,
  getEditionUnits,
  getEditionWords,
  getUnitById,
  getWordById as getRawWordById,
} from '../data/wordbooks.js';

const STORAGE_KEY = 'xiaoyu_island_defense_v1';

const fsrsParams = generatorParameters({
  enable_fuzz: true,
  enable_short_term: true,
});
const scheduler = fsrs(fsrsParams);

const VALID_EDITIONS = new Set(['pep', 'joinin']);
const VALID_SEMESTERS = new Set(['all', 'climb', 'wrong', ...SEMESTERS.map((s) => s.id)]);
const VALID_DIFFICULTIES = new Set(['relaxed', 'standard', 'hero', 'easy', 'normal', 'hard']);
const VALID_GAME_MODES = new Set(['classic', 'endless', 'blitz']);
const VALID_WEAPONS = new Set([
  'blaster',
  'boomerang',
  'lightning',
  'frost_wand',
  'bubble_shotgun',
  'star_bow',
  'flame_cannon',
  'prism_laser',
]);
const VALID_HEROES = new Set(['fish_captain', 'bubble_knight', 'spark_cat', 'star_deer']);
const VALID_THEMES = new Set(['coral', 'sakura', 'citadel']);
const VALID_QUESTION_STYLES = new Set(['mixed', 'choose_word', 'choose_meaning', 'listen', 'phonics']);

const CLUSTER_NEIGHBORS = new Map();
for (const group of CONFUSABLE_CLUSTERS) {
  for (const w of group) {
    const key = String(w || '').toLowerCase();
    if (!CLUSTER_NEIGHBORS.has(key)) CLUSTER_NEIGHBORS.set(key, new Set());
    const set = CLUSTER_NEIGHBORS.get(key);
    for (const other of group) {
      const oKey = String(other || '').toLowerCase();
      if (oKey !== key) set.add(oKey);
    }
  }
}

let memoryFallbackRaw = null;

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

function inferTrickyPart(en) {
  const cleanEn = String(en || '').trim();
  if (!cleanEn) return '';
  const lower = cleanEn.toLowerCase();
  const match = lower.match(/(tion|igh|ear|air|oo|ee|ea|ai|ay|oa|ow|ou|ch|sh|th|ph|ck|qu|[aeiou]{2}|[aeiou])/);
  if (match) {
    const idx = match.index ?? 0;
    return cleanEn.slice(idx, idx + match[0].length);
  }
  if (cleanEn.length >= 3) return cleanEn.slice(1, 3);
  return cleanEn.slice(0, 1);
}

export function splitWordSyllables(rawEn) {
  const word = String(rawEn || '').trim().replace(/\s+/g, '');
  if (!word) return ['word'];
  if (word.length <= 2) return [word];
  if (word.length <= 4) {
    const mid = Math.ceil(word.length / 2);
    return [word.slice(0, mid), word.slice(mid)].filter(Boolean);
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

  const validBreaks = Array.from(new Set(breakPoints)).filter((idx) => idx >= 2 && idx <= word.length - 2);
  let chunks = [];

  if (validBreaks.length >= 2 && word.length >= 6) {
    const b1 = validBreaks[0];
    const b2 = validBreaks.find((b) => b - b1 >= 2) ?? validBreaks[validBreaks.length - 1];
    chunks = b2 > b1 ? [word.slice(0, b1), word.slice(b1, b2), word.slice(b2)] : [word.slice(0, b1), word.slice(b1)];
  } else if (validBreaks.length >= 1) {
    const midTarget = Math.floor(word.length / 2);
    let best = validBreaks[0];
    for (const bp of validBreaks) {
      if (Math.abs(bp - midTarget) < Math.abs(best - midTarget)) best = bp;
    }
    if (word.length >= 7) {
      const t1 = Math.max(2, Math.floor(word.length / 3));
      const t2 = Math.min(word.length - 2, Math.floor((word.length * 2) / 3));
      if (t2 > t1) chunks = [word.slice(0, t1), word.slice(t1, t2), word.slice(t2)];
    }
    if (chunks.length === 0) chunks = [word.slice(0, best), word.slice(best)];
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

function formatWord(word) {
  if (!word) return null;
  let syllables = Array.isArray(word.syllables) && word.syllables.length > 0 ? [...word.syllables] : null;
  if (!syllables || syllables.length < 2) {
    syllables = splitWordSyllables(word.en);
  }
  return {
    id: word.id,
    unitId: word.unitId,
    semester: word.semester || inferSemesterFromUnit(word.unitId),
    edition: word.edition || (String(word.unitId || '').startsWith('joinin') ? 'joinin' : 'pep'),
    en: word.en,
    zh: word.zh,
    phonetic: word.phonetic || '',
    emoji: word.emoji || '✨',
    syllables,
    tricky: word.tricky || inferTrickyPart(word.en),
    example: word.example || '',
    exampleZh: word.exampleZh || '',
  };
}

function inferSemesterFromUnit(unitId) {
  const s = String(unitId || '');
  const m = s.match(/g([3-6])s([12])/);
  if (m) return `g${m[1]}s${m[2]}`;
  if (s.includes('s1')) return 'g3s1';
  if (s.includes('s2')) return 'g3s2';
  return 'g3s1';
}

function hydrateCard(rawCard) {
  const empty = createEmptyCard();
  if (!rawCard || typeof rawCard !== 'object') return empty;
  const src = rawCard.card && typeof rawCard.card === 'object' ? rawCard.card : rawCard;
  const dueDate = src.due ? new Date(src.due) : empty.due;
  const lastReviewDate = src.last_review ? new Date(src.last_review) : undefined;
  return {
    ...empty,
    ...src,
    due: Number.isNaN(dueDate.getTime()) ? empty.due : dueDate,
    last_review: lastReviewDate && !Number.isNaN(lastReviewDate.getTime()) ? lastReviewDate : undefined,
  };
}

function serializeCard(card) {
  return {
    ...card,
    due: card.due instanceof Date ? card.due.toISOString() : card.due,
    last_review: card.last_review instanceof Date ? card.last_review.toISOString() : card.last_review,
  };
}

function normalizeClimbTier(val) {
  const n = Math.floor(Number(val) || 0);
  return Math.max(0, Math.min(CLIMB_TIERS.length - 1, n));
}

function ensureProfileShape(raw) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  const today = getLocalDateKey();
  const storedDate = typeof safe.todayDate === 'string' && safe.todayDate ? safe.todayDate : today;
  const isSameDay = storedDate === today;

  const wrongIdSet = new Set();
  if (Array.isArray(safe.wrongIds)) {
    for (const id of safe.wrongIds) {
      if (typeof id === 'string' && WORD_MAP.has(id)) {
        wrongIdSet.add(id);
      }
    }
  }

  const rawWrongStats = safe.wrongStats && typeof safe.wrongStats === 'object' ? safe.wrongStats : {};
  const wrongStats = {};
  for (const [id, stat] of Object.entries(rawWrongStats)) {
    if (!WORD_MAP.has(id) || !stat || typeof stat !== 'object') continue;
    wrongStats[id] = {
      count: Math.max(0, Math.floor(Number(stat.count) || 0)),
      lastWrongAt: Number(stat.lastWrongAt) || 0,
      correctStreak: Math.max(0, Math.floor(Number(stat.correctStreak) || 0)),
    };
  }

  const rawCards = safe.cards && typeof safe.cards === 'object' ? safe.cards : {};
  const cards = {};
  for (const [id, cardData] of Object.entries(rawCards)) {
    if (!cardData || typeof cardData !== 'object') continue;
    cards[id] = serializeCard(hydrateCard(cardData));
  }

  const edition = VALID_EDITIONS.has(String(safe.edition || '')) ? String(safe.edition) : 'pep';
  const semester = VALID_SEMESTERS.has(String(safe.semester || '')) ? String(safe.semester) : 'g3s1';

  const rawDifficulty = String(safe.difficulty || 'standard');
  const difficulty = VALID_DIFFICULTIES.has(rawDifficulty) ? rawDifficulty : 'standard';

  const rawUnitScope = String(safe.unitScope || 'all');
  const unitScope = rawUnitScope === 'all' || UNIT_MAP.has(rawUnitScope) ? rawUnitScope : 'all';

  const rawGameMode = String(safe.gameMode || 'classic');
  const gameMode = VALID_GAME_MODES.has(rawGameMode) ? rawGameMode : 'classic';

  const rawWeaponId = String(safe.weaponId || 'blaster');
  const weaponId = VALID_WEAPONS.has(rawWeaponId) ? rawWeaponId : 'blaster';

  const rawHeroId = String(safe.heroId || 'fish_captain');
  const heroId = VALID_HEROES.has(rawHeroId) ? rawHeroId : 'fish_captain';

  const rawTheme = String(safe.arenaTheme || 'coral');
  const arenaTheme = VALID_THEMES.has(rawTheme) ? rawTheme : 'coral';

  const rawQStyle = String(safe.questionStyle || 'mixed');
  const questionStyle = VALID_QUESTION_STYLES.has(rawQStyle) ? rawQStyle : 'mixed';

  const rawClimb = safe.climbTier && typeof safe.climbTier === 'object' ? safe.climbTier : {};
  const climbTier = {
    pep: normalizeClimbTier(rawClimb.pep),
    joinin: normalizeClimbTier(rawClimb.joinin),
  };

  return {
    version: 4,
    xp: Math.max(0, Math.floor(Number(safe.xp) || 0)),
    coins: Math.max(0, Math.floor(Number(safe.coins) || 0)),
    edition,
    semester,
    unitScope,
    difficulty,
    gameMode,
    weaponId,
    heroId,
    arenaTheme,
    questionStyle,
    climbTier,
    bestEndlessWave: Math.max(0, Math.floor(Number(safe.bestEndlessWave) || 0)),
    bestBlitzScore: Math.max(0, Math.floor(Number(safe.bestBlitzScore) || 0)),
    soundMuted: Boolean(safe.soundMuted),
    bgmOn: Boolean(safe.bgmOn),
    bestStars: Math.max(0, Math.min(3, Math.floor(Number(safe.bestStars) || 0))),
    clearedRuns: Math.max(0, Math.floor(Number(safe.clearedRuns) || 0)),
    todayDate: today,
    todayPracticed: isSameDay ? Math.max(0, Math.floor(Number(safe.todayPracticed) || 0)) : 0,
    totalCorrect: Math.max(0, Math.floor(Number(safe.totalCorrect) || 0)),
    totalWrong: Math.max(0, Math.floor(Number(safe.totalWrong) || 0)),
    wrongIds: Array.from(wrongIdSet),
    wrongStats,
    cards,
    unlockedSubjects: ['pep', 'joinin'],
  };
}

export function loadProfile() {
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

  if (!raw) return ensureProfileShape(null);
  try {
    return ensureProfileShape(JSON.parse(raw));
  } catch {
    return ensureProfileShape(null);
  }
}

export function saveProfile(profile) {
  const normalized = ensureProfileShape(profile);
  const raw = JSON.stringify(normalized);
  memoryFallbackRaw = raw;
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, raw);
    } catch {
      // file:/// 降级
    }
  }
  return normalized;
}

export function getEditions() {
  return EDITIONS;
}

export function getSemesters() {
  return SEMESTERS;
}

export function getClimbTiers() {
  return CLIMB_TIERS;
}

export function getUnits(edition = 'pep', semester = 'all') {
  const units = getEditionUnits(edition);
  if (!semester || semester === 'all' || semester === 'climb' || semester === 'wrong') {
    return units;
  }
  return units.filter((u) => (u.semester || inferSemesterFromUnit(u.id)) === semester);
}

export function getWordById(id) {
  if (!id) return null;
  const word = getRawWordById(String(id));
  return formatWord(word);
}

function getScopedPool({ edition = 'pep', semester = 'all', unitScope = 'all', climbTier = 0 } = {}) {
  const edWords = getEditionWords(edition);
  if (unitScope && unitScope !== 'all' && UNIT_MAP.has(unitScope)) {
    return UNIT_MAP.get(unitScope).words;
  }
  if (semester === 'wrong') {
    const profile = loadProfile();
    const wrongPool = profile.wrongIds.map((id) => WORD_MAP.get(id)).filter(Boolean);
    return wrongPool.length > 0 ? wrongPool : edWords;
  }
  if (semester === 'climb') {
    const tierSem = CLIMB_TIERS[normalizeClimbTier(climbTier)]?.semester || 'g3s1';
    const semWords = edWords.filter((w) => (w.semester || inferSemesterFromUnit(w.unitId)) === tierSem);
    return semWords.length > 0 ? semWords : edWords;
  }
  if (semester && semester !== 'all') {
    const semWords = edWords.filter((w) => (w.semester || inferSemesterFromUnit(w.unitId)) === semester);
    return semWords.length > 0 ? semWords : edWords;
  }
  return edWords;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function levenshtein(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  const m = s1.length;
  const n = s2.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function hasMeaningOverlap(zhA, zhB) {
  const splitMeanings = (s) =>
    String(s || '')
      .split(/[；;，,、/\s]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);
  const aParts = splitMeanings(zhA);
  const bParts = splitMeanings(zhB);
  for (const a of aParts) {
    for (const b of bParts) {
      if (a === b) return true;
    }
  }
  return false;
}

export function pickBountyWord(scopeOpts = 'all', excludeIds = []) {
  const opts = typeof scopeOpts === 'string' ? { unitScope: scopeOpts } : scopeOpts || {};
  const pool = getScopedPool(opts);
  if (pool.length === 0) return null;

  const excludeSet = new Set(Array.isArray(excludeIds) ? excludeIds : Array.from(excludeIds || []));
  let candidates = pool.filter((w) => !excludeSet.has(w.id));
  if (candidates.length === 0) {
    const lastExcluded = Array.isArray(excludeIds) && excludeIds.length > 0 ? excludeIds[excludeIds.length - 1] : null;
    candidates = pool.length > 1 && lastExcluded ? pool.filter((w) => w.id !== lastExcluded) : pool;
  }

  const profile = loadProfile();
  const wrongSet = new Set(profile.wrongIds);
  const nowMs = Date.now();

  const weighted = candidates.map((word) => {
    const rawCard = profile.cards[word.id];
    const card = rawCard ? hydrateCard(rawCard) : null;
    const wrongCount = profile.wrongStats[word.id]?.count || 0;
    const isWrong = wrongSet.has(word.id);
    const isSeen = Boolean(card && card.reps > 0);
    const isDue = Boolean(card && isSeen && card.due.getTime() <= nowMs);

    let weight = 1;
    if (isWrong) {
      weight = 10 + Math.min(8, wrongCount * 2);
      if (isDue) weight += 4;
    } else if (isDue) {
      weight = 7;
    } else if (!isSeen) {
      weight = 3;
    }
    return { word, weight };
  });

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) {
    return formatWord(candidates[Math.floor(Math.random() * candidates.length)]);
  }
  let r = Math.random() * totalWeight;
  for (const item of weighted) {
    r -= item.weight;
    if (r <= 0) return formatWord(item.word);
  }
  return formatWord(weighted[weighted.length - 1].word);
}

/**
 * 精选形近易混干扰项（移植自《小鱼彩墨行动》v6.0）：
 * - 形近易混簇加权 + 编辑距离 + 首尾字母/尾韵相似度 + 过滤同中文释义双正解冲突
 */
export function pickDistractors(targetWord, count = 2, unitScope = 'all', edition = 'pep') {
  const targetCount = Math.max(0, Math.floor(Number(count) || 2));
  if (targetCount === 0) return [];

  const resolvedTarget =
    typeof targetWord === 'string'
      ? WORD_MAP.get(targetWord) || ALL_WORDS.find((w) => w.en.toLowerCase() === targetWord.toLowerCase())
      : targetWord;

  const targetEnLower = String(resolvedTarget?.en || '').trim().toLowerCase();
  const targetZh = String(resolvedTarget?.zh || '').trim();
  const targetEd = resolvedTarget?.edition || edition || 'pep';
  const targetUnitId = resolvedTarget?.unitId || (unitScope !== 'all' ? unitScope : null);

  const neighborSet = CLUSTER_NEIGHBORS.get(targetEnLower) || new Set();
  const usedEn = new Set(targetEnLower ? [targetEnLower] : []);
  const usedZh = new Set(targetZh ? [targetZh] : []);

  // 汇总候选池（优先同教材同册，再兜底全教材）
  const candidateMap = new Map();
  const addCandidates = (list) => {
    for (const w of list) {
      if (!w || !w.id || candidateMap.has(w.id)) continue;
      candidateMap.set(w.id, w);
    }
  };
  if (targetUnitId && UNIT_MAP.has(targetUnitId)) {
    addCandidates(UNIT_MAP.get(targetUnitId).words);
  }
  addCandidates(getEditionWords(targetEd));
  addCandidates(ALL_WORDS);

  const scored = [];
  for (const w of candidateMap.values()) {
    const enLower = String(w.en || '').trim().toLowerCase();
    const zhTrim = String(w.zh || '').trim();
    if (!enLower || !zhTrim) continue;
    if (usedEn.has(enLower) || usedZh.has(zhTrim)) continue;
    if (hasMeaningOverlap(targetZh, zhTrim)) continue;

    let score = Math.random() * 1.4;
    if (neighborSet.has(enLower)) score += 16;
    if (targetEnLower) {
      const dist = levenshtein(targetEnLower, enLower);
      if (dist <= 2) score += 9 - dist * 2;
      if (enLower[0] === targetEnLower[0]) score += 2.2;
      if (enLower.slice(-2) === targetEnLower.slice(-2) && enLower.length >= 3) score += 3.5;
      if (Math.abs(enLower.length - targetEnLower.length) <= 1) score += 1.5;
    }
    if (w.unitId === targetUnitId) score += 2.0;
    if ((w.edition || 'pep') === targetEd) score += 1.2;

    scored.push({ word: w, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const picked = [];
  // 从高分池前 12 名随机抽选避免每次都一模一样
  const topSlice = scored.slice(0, Math.max(targetCount * 3, 12));
  for (const item of shuffleArray(topSlice)) {
    if (picked.length >= targetCount) break;
    const enLower = String(item.word.en || '').trim().toLowerCase();
    const zhTrim = String(item.word.zh || '').trim();
    if (usedEn.has(enLower) || usedZh.has(zhTrim)) continue;
    usedEn.add(enLower);
    usedZh.add(zhTrim);
    picked.push(formatWord(item.word));
  }

  if (picked.length < targetCount) {
    for (const item of scored) {
      if (picked.length >= targetCount) break;
      const enLower = String(item.word.en || '').trim().toLowerCase();
      const zhTrim = String(item.word.zh || '').trim();
      if (usedEn.has(enLower) || usedZh.has(zhTrim)) continue;
      usedEn.add(enLower);
      usedZh.add(zhTrim);
      picked.push(formatWord(item.word));
    }
  }
  return picked;
}

/**
 * 为「音节拼读」出题模式生成步骤与易混音节块：
 * 返回 { steps: string[], distractors: string[] }
 */
export function buildPhonicsChallenge(targetWord, distractCount = 2) {
  const formatted = formatWord(targetWord);
  if (!formatted) return { steps: ['ap', 'ple'], distractors: ['ba', 'le'] };
  const steps = formatted.syllables.length >= 2 ? [...formatted.syllables] : splitWordSyllables(formatted.en);

  const stepLowerSet = new Set(steps.map((s) => s.toLowerCase()));
  const distractorSyllables = [];
  const nearWords = pickDistractors(formatted, 4, formatted.unitId, formatted.edition);

  for (const nw of nearWords) {
    for (const syl of nw.syllables || []) {
      const clean = String(syl || '').trim();
      if (!clean || stepLowerSet.has(clean.toLowerCase())) continue;
      if (distractorSyllables.some((d) => d.toLowerCase() === clean.toLowerCase())) continue;
      distractorSyllables.push(clean);
      if (distractorSyllables.length >= distractCount) break;
    }
    if (distractorSyllables.length >= distractCount) break;
  }

  const fallbackPool = ['ba', 'ti', 'mo', 'ke', 'pl', 'sh', 'ing', 'er', 'oo', 'ch'];
  for (const fb of shuffleArray(fallbackPool)) {
    if (distractorSyllables.length >= distractCount) break;
    if (!stepLowerSet.has(fb) && !distractorSyllables.includes(fb)) {
      distractorSyllables.push(fb);
    }
  }
  return { steps, distractors: distractorSyllables.slice(0, distractCount) };
}

export function recordReview(wordId, isCorrect) {
  const id = String(wordId || '');
  const profile = loadProfile();
  const now = new Date();
  const currentCard = hydrateCard(profile.cards[id]);
  const rating = isCorrect ? Rating.Good : Rating.Again;
  const scheduled = scheduler.next(currentCard, now, rating);

  profile.cards[id] = serializeCard(scheduled.card);
  profile.todayPracticed += 1;

  const existingStat = profile.wrongStats[id] || {
    count: 0,
    lastWrongAt: 0,
    correctStreak: 0,
  };

  let masteredFromWrong = false;

  if (isCorrect) {
    profile.totalCorrect += 1;
    if (existingStat.count > 0 || profile.wrongIds.includes(id)) {
      existingStat.correctStreak += 1;
      profile.wrongStats[id] = existingStat;
      if (existingStat.correctStreak >= 2) {
        profile.wrongIds = profile.wrongIds.filter((item) => item !== id);
        masteredFromWrong = true;
      }
    }
  } else {
    profile.totalWrong += 1;
    existingStat.count += 1;
    existingStat.lastWrongAt = now.getTime();
    existingStat.correctStreak = 0;
    profile.wrongStats[id] = existingStat;
    profile.wrongIds = [id, ...profile.wrongIds.filter((item) => item !== id)];
  }

  saveProfile(profile);

  return {
    wordId: id,
    isCorrect: Boolean(isCorrect),
    card: scheduled.card,
    wrongCount: profile.wrongStats[id]?.count || 0,
    mastered: masteredFromWrong || !profile.wrongIds.includes(id),
  };
}

export function getWrongWords(edition = null) {
  const profile = loadProfile();
  const list = [];
  for (const id of profile.wrongIds) {
    const word = WORD_MAP.get(id);
    if (!word) continue;
    if (edition && (word.edition || 'pep') !== edition) continue;
    const stat = profile.wrongStats[id];
    list.push({
      ...formatWord(word),
      wrongCount: Math.max(1, stat?.count || 1),
      lastWrongAt: stat?.lastWrongAt || 0,
      correctStreak: stat?.correctStreak || 0,
    });
  }
  list.sort((a, b) => {
    if (b.lastWrongAt !== a.lastWrongAt) return b.lastWrongAt - a.lastWrongAt;
    return b.wrongCount - a.wrongCount;
  });
  return list;
}

export function removeWrongWord(wordId) {
  const id = String(wordId || '');
  const profile = loadProfile();
  profile.wrongIds = profile.wrongIds.filter((item) => item !== id);
  if (profile.wrongStats[id]) {
    profile.wrongStats[id].correctStreak = Math.max(2, profile.wrongStats[id].correctStreak || 0);
  }
  saveProfile(profile);
  return getWrongWords();
}

export function clearWrongWords() {
  const profile = loadProfile();
  profile.wrongIds = [];
  saveProfile(profile);
  return [];
}

export function getEditionSummary(edition = 'pep', semester = 'all') {
  const profile = loadProfile();
  const pool = getScopedPool({ edition, semester, unitScope: 'all', climbTier: profile.climbTier?.[edition] || 0 });
  const nowMs = Date.now();
  const wrongSet = new Set(profile.wrongIds);

  let learned = 0;
  let due = 0;
  let wrong = 0;
  for (const w of pool) {
    const rawCard = profile.cards[w.id];
    if (rawCard && Number(rawCard.reps) > 0) {
      learned += 1;
      const card = hydrateCard(rawCard);
      if (card.due.getTime() <= nowMs) due += 1;
    }
    if (wrongSet.has(w.id)) wrong += 1;
  }
  return {
    total: pool.length,
    learned,
    due,
    wrong,
  };
}

export function recordRunSummary({
  victory = false,
  mode = 'classic',
  edition = 'pep',
  semester = 'all',
  dayReached = 1,
  waveReached = 0,
  blitzScore = 0,
  kills = 0,
  wordsCollected = 0,
  wrongCount = 0,
  wrongWordIds = [],
  stars = 0,
  xp,
  coins,
} = {}) {
  const profile = loadProfile();
  const safeDays = Math.max(1, Math.floor(Number(dayReached) || 1));
  const safeWave = Math.max(0, Math.floor(Number(waveReached) || 0));
  const safeBlitz = Math.max(0, Math.floor(Number(blitzScore) || 0));
  const safeKills = Math.max(0, Math.floor(Number(kills) || 0));
  const safeWords = Math.max(0, Math.floor(Number(wordsCollected) || 0));
  const clampedStars = victory ? Math.max(1, Math.min(3, Math.round(Number(stars) || 1))) : 0;

  let climbPromoted = false;
  let climbNextTier = profile.climbTier?.[edition] || 0;
  if (semester === 'climb' && victory) {
    const totalAns = safeWords + Math.max(0, Math.floor(Number(wrongCount) || 0));
    const acc = totalAns > 0 ? (safeWords / totalAns) * 100 : 100;
    if (acc >= 80 && climbNextTier < CLIMB_TIERS.length - 1) {
      climbNextTier += 1;
      profile.climbTier[edition] = climbNextTier;
      climbPromoted = true;
    }
  }

  const earnedXp = Number.isFinite(xp)
    ? Math.max(0, Math.floor(xp))
    : Math.max(10, safeKills * 4 + safeWords * 15 + safeDays * 20 + safeWave * 18 + (victory ? 60 : 0) + clampedStars * 20);
  const earnedCoins = Number.isFinite(coins)
    ? Math.max(0, Math.floor(coins))
    : Math.max(5, safeKills * 2 + safeWords * 8 + safeDays * 10 + safeWave * 10 + (victory ? 40 : 0) + clampedStars * 15 + (climbPromoted ? 25 : 0));

  profile.xp += earnedXp;
  profile.coins += earnedCoins;

  if (mode === 'endless') {
    profile.bestEndlessWave = Math.max(profile.bestEndlessWave || 0, safeWave || safeDays);
  } else if (mode === 'blitz') {
    profile.bestBlitzScore = Math.max(profile.bestBlitzScore || 0, safeBlitz);
  }

  if (victory) {
    profile.clearedRuns += 1;
    profile.bestStars = Math.max(profile.bestStars, clampedStars);
  }

  saveProfile(profile);

  return {
    victory: Boolean(victory),
    mode,
    dayReached: safeDays,
    waveReached: safeWave,
    blitzScore: safeBlitz,
    kills: safeKills,
    wordsCollected: safeWords,
    wrongWordIds: Array.isArray(wrongWordIds) ? [...wrongWordIds] : [],
    stars: clampedStars,
    climbPromoted,
    climbNextTier,
    earnedXp,
    earnedCoins,
    xp: profile.xp,
    coins: profile.coins,
    clearedRuns: profile.clearedRuns,
    bestStars: profile.bestStars,
    bestEndlessWave: profile.bestEndlessWave,
    bestBlitzScore: profile.bestBlitzScore,
  };
}

export function getStats() {
  const profile = loadProfile();
  const totalAttempts = profile.totalCorrect + profile.totalWrong;
  const accuracy = totalAttempts > 0 ? Math.round((profile.totalCorrect / totalAttempts) * 100) : 0;

  let seenCount = 0;
  let masteredCount = 0;
  const wrongSet = new Set(profile.wrongIds);
  for (const word of ALL_WORDS) {
    const rawCard = profile.cards[word.id];
    if (rawCard && Number(rawCard.reps) > 0) {
      seenCount += 1;
      if (!wrongSet.has(word.id)) masteredCount += 1;
    }
  }

  return {
    todayDate: profile.todayDate,
    todayPracticed: profile.todayPracticed,
    totalCorrect: profile.totalCorrect,
    totalWrong: profile.totalWrong,
    accuracy,
    wrongCount: profile.wrongIds.length,
    bestStars: profile.bestStars,
    bestEndlessWave: profile.bestEndlessWave || 0,
    bestBlitzScore: profile.bestBlitzScore || 0,
    clearedRuns: profile.clearedRuns,
    xp: profile.xp,
    coins: profile.coins,
    seenCount,
    masteredCount,
    totalWords: ALL_WORDS.length,
    pepWords: getEditionWords('pep').length,
    joininWords: getEditionWords('joinin').length,
  };
}

export function getTrickyParts(en, tricky) {
  const word = String(en || '');
  if (!word) return { prefix: '', highlight: '', suffix: '' };

  const needle = String(tricky || '').trim();
  if (needle) {
    const idx = word.toLowerCase().indexOf(needle.toLowerCase());
    if (idx >= 0) {
      return {
        prefix: word.slice(0, idx),
        highlight: word.slice(idx, idx + needle.length),
        suffix: word.slice(idx + needle.length),
      };
    }
  }

  const midIdx = Math.floor((word.length - 1) / 2);
  return {
    prefix: word.slice(0, midIdx),
    highlight: word.slice(midIdx, midIdx + 1),
    suffix: word.slice(midIdx + 1),
  };
}

/**
 * v4.0 活水词库调度器（支持双教材、册别、3→6阶梯爬坡、错词特训与单元连对自动解锁扩容）
 */
export function createSessionWordDirector(scopeArg = 'all') {
  const opts =
    typeof scopeArg === 'string'
      ? { edition: 'pep', semester: 'all', unitScope: scopeArg }
      : scopeArg || {};

  const edition = VALID_EDITIONS.has(opts.edition) ? opts.edition : 'pep';
  const semester = VALID_SEMESTERS.has(opts.semester) ? opts.semester : 'all';
  const unitScope = opts.unitScope || 'all';
  const profile = loadProfile();
  const climbTier = normalizeClimbTier(
    opts.climbTier !== undefined ? opts.climbTier : profile.climbTier?.[edition] || 0
  );

  const edUnits = getEditionUnits(edition);
  const scopedUnits = getUnits(edition, semester);
  const orderedUnitIds = scopedUnits.map((u) => u.id);
  const singleUnitMode = Boolean(unitScope && unitScope !== 'all' && UNIT_MAP.has(unitScope));
  const unlockedUnitIds = singleUnitMode ? [unitScope] : [...orderedUnitIds];

  // 阶梯爬坡词池：70% 本阶册别 + 30% 前置册别复习
  let climbMainPool = [];
  let climbReviewPool = [];
  if (semester === 'climb') {
    const tierSem = CLIMB_TIERS[climbTier]?.semester || 'g3s1';
    const prevSemIds = new Set(CLIMB_TIERS.slice(0, climbTier).map((t) => t.semester));
    const edWords = getEditionWords(edition);
    climbMainPool = edWords.filter((w) => (w.semester || inferSemesterFromUnit(w.unitId)) === tierSem);
    climbReviewPool = edWords.filter((w) => prevSemIds.has(w.semester || inferSemesterFromUnit(w.unitId)));
  }

  const sessionWordCorrect = new Map();
  const rehearsalQueue = [];
  let pendingExpandedUnit = null;

  const getActivePool = () => {
    if (semester === 'wrong') {
      const p = loadProfile();
      const wrongPool = p.wrongIds
        .map((id) => WORD_MAP.get(id))
        .filter((w) => w && (w.edition || 'pep') === edition);
      if (wrongPool.length > 0) return wrongPool;
    }
    if (semester === 'climb' && climbMainPool.length > 0) {
      if (climbReviewPool.length > 0 && Math.random() < 0.3) {
        return climbReviewPool;
      }
      return climbMainPool;
    }
    const words = [];
    for (const uid of unlockedUnitIds) {
      const u = UNIT_MAP.get(uid);
      if (u && Array.isArray(u.words)) words.push(...u.words);
    }
    return words.length > 0 ? words : getEditionWords(edition);
  };

  const checkAutoExpand = () => {
    if (!singleUnitMode || unlockedUnitIds.length >= edUnits.length) return null;
    if (rehearsalQueue.length > 0) return null;

    const latestUnitId = unlockedUnitIds[unlockedUnitIds.length - 1];
    const latestUnit = UNIT_MAP.get(latestUnitId);
    if (!latestUnit || !Array.isArray(latestUnit.words) || latestUnit.words.length === 0) return null;

    let mastered = 0;
    for (const w of latestUnit.words) {
      if ((sessionWordCorrect.get(w.id) || 0) >= 2) mastered += 1;
    }
    if (mastered < latestUnit.words.length) return null;

    const edIds = edUnits.map((u) => u.id);
    const startIdx = edIds.indexOf(latestUnitId);
    for (let step = 1; step < edIds.length; step++) {
      const nextId = edIds[(startIdx + step) % edIds.length];
      if (!unlockedUnitIds.includes(nextId)) {
        unlockedUnitIds.push(nextId);
        const nextUnit = UNIT_MAP.get(nextId);
        pendingExpandedUnit = nextUnit
          ? { id: nextUnit.id, unitLabel: nextUnit.unitLabel, title: nextUnit.title }
          : null;
        return pendingExpandedUnit;
      }
    }
    return null;
  };

  function getProgress() {
    const latestUnitId = unlockedUnitIds[unlockedUnitIds.length - 1] || orderedUnitIds[0];
    const latestUnit = UNIT_MAP.get(latestUnitId);
    let masteredInUnit = 0;
    const totalInUnit = latestUnit?.words?.length || 0;
    if (latestUnit?.words) {
      for (const w of latestUnit.words) {
        if ((sessionWordCorrect.get(w.id) || 0) >= 2) masteredInUnit += 1;
      }
    }
    const semLabel =
      semester === 'climb'
        ? CLIMB_TIERS[climbTier]?.title || '阶梯爬坡'
        : semester === 'wrong'
          ? '错词特训营'
          : semester === 'all'
            ? `${getEditionMeta(edition).name} 全8册`
            : SEMESTERS.find((s) => s.id === semester)?.label || '单元活水';

    return {
      edition,
      semester,
      allMode: !singleUnitMode,
      unlockedCount: unlockedUnitIds.length,
      totalUnits: orderedUnitIds.length,
      currentUnitId: latestUnitId,
      currentUnitLabel: singleUnitMode ? latestUnit?.unitLabel || 'Unit' : semLabel,
      currentUnitTitle: singleUnitMode ? latestUnit?.title || '' : semLabel,
      masteredInUnit,
      totalInUnit,
      rehearsalCount: rehearsalQueue.length,
      climbTier,
    };
  }

  function nextBountyWord(excludeIds = []) {
    const excludeSet = new Set(Array.isArray(excludeIds) ? excludeIds : Array.from(excludeIds || []));

    for (const item of rehearsalQueue) {
      item.cooldown -= 1;
    }
    const readyWrong =
      rehearsalQueue.find((item) => item.cooldown <= 0 && !excludeSet.has(item.id)) ||
      rehearsalQueue.find((item) => item.cooldown <= 0);
    if (readyWrong && WORD_MAP.has(readyWrong.id)) {
      const expanded = pendingExpandedUnit;
      pendingExpandedUnit = null;
      return {
        word: formatWord(WORD_MAP.get(readyWrong.id)),
        isRehearsal: true,
        expandedUnit: expanded,
        progress: getProgress(),
      };
    }

    const pool = getActivePool();
    let candidates = pool.filter((w) => !excludeSet.has(w.id));
    if (candidates.length === 0) {
      const lastId = Array.isArray(excludeIds) && excludeIds.length > 0 ? excludeIds[excludeIds.length - 1] : null;
      candidates = pool.length > 1 && lastId ? pool.filter((w) => w.id !== lastId) : pool;
    }

    const unmastered = candidates.filter((w) => (sessionWordCorrect.get(w.id) || 0) < 2);
    const drawFrom = unmastered.length > 0 ? unmastered : candidates;

    const curProfile = loadProfile();
    const wrongSet = new Set(curProfile.wrongIds);
    const nowMs = Date.now();
    const weighted = drawFrom.map((w) => {
      const sessDone = sessionWordCorrect.get(w.id) || 0;
      const card = curProfile.cards[w.id] ? hydrateCard(curProfile.cards[w.id]) : null;
      const isDue = Boolean(card && card.reps > 0 && card.due.getTime() <= nowMs);
      let weight = sessDone === 0 ? 5 : sessDone === 1 ? 3 : 1;
      if (wrongSet.has(w.id)) weight += 4;
      if (isDue) weight += 3;
      return { word: w, weight };
    });

    const totalWeight = weighted.reduce((acc, it) => acc + it.weight, 0);
    let chosen = weighted[0].word;
    if (totalWeight > 0) {
      let r = Math.random() * totalWeight;
      for (const it of weighted) {
        r -= it.weight;
        if (r <= 0) {
          chosen = it.word;
          break;
        }
      }
    }

    const expanded = pendingExpandedUnit;
    pendingExpandedUnit = null;
    return {
      word: formatWord(chosen),
      isRehearsal: false,
      expandedUnit: expanded,
      progress: getProgress(),
    };
  }

  function recordSessionResult(wordId, isCorrect) {
    const id = String(wordId || '');
    const res = recordReview(id, isCorrect);
    if (!id) {
      return { ...res, expandedUnit: null, progress: getProgress() };
    }

    const idx = rehearsalQueue.findIndex((item) => item.id === id);
    if (isCorrect) {
      sessionWordCorrect.set(id, (sessionWordCorrect.get(id) || 0) + 1);
      if (idx >= 0) {
        rehearsalQueue[idx].streak += 1;
        if (rehearsalQueue[idx].streak >= 2) {
          rehearsalQueue.splice(idx, 1);
        } else {
          rehearsalQueue[idx].cooldown = 2;
        }
      }
    } else {
      if (idx >= 0) {
        rehearsalQueue[idx].cooldown = 3;
        rehearsalQueue[idx].streak = 0;
      } else {
        rehearsalQueue.push({ id, cooldown: 3, streak: 0 });
      }
    }

    const expandedUnit = checkAutoExpand();
    return {
      ...res,
      expandedUnit,
      progress: getProgress(),
    };
  }

  function pickDistractorsForSession(targetWord, count = 2) {
    return pickDistractors(targetWord, count, singleUnitMode ? unlockedUnitIds[unlockedUnitIds.length - 1] : 'all', edition);
  }

  return {
    nextBountyWord,
    recordSessionResult,
    pickDistractors: pickDistractorsForSession,
    buildPhonicsChallenge: (w, n = 2) => buildPhonicsChallenge(w, n),
    getProgress,
    getUnlockedUnitIds: () => [...unlockedUnitIds],
  };
}

const UNITS = PEP_UNITS;
export { EDITIONS, SEMESTERS, CLIMB_TIERS, UNITS, PEP_UNITS, JOININ_UNITS, ALL_UNITS, ALL_WORDS, UNIT_MAP, WORD_MAP };
