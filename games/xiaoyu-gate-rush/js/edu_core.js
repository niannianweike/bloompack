/**
 * 通用小学双科教学内核（edu_core.js）
 * - 英语：PEP（851词）⇄ Join In（1,456词）双教材 16 册 + ts-fsrs v5.2.3 遗忘曲线调度 + 50+ 易混干扰簇 + 3种跑酷题型
 * - 数学：1–6 年级课标口算生成器 + 针对性易错干扰项
 * - 4 位原创小鱼干员被动技能 + 双科持久化进度与 15 分钟护眼提醒
 */

import { createEmptyCard, fsrs, generatorParameters, Rating } from '../vendor/ts-fsrs/index.mjs';
import {
  EDITIONS,
  SEMESTERS,
  CONFUSABLE_CLUSTERS,
  getEditionUnits,
  getEditionWords,
  getUnitById,
  getWordById,
} from '../data/wordbooks.js';
import { MATH_GRADES, generateMathQuestion, generateStrategyGate } from '../data/math_curriculum.js';

export { EDITIONS, SEMESTERS, MATH_GRADES, generateStrategyGate };

const STORAGE_KEY = 'xiaoyu_gate_rush_v1';

const scheduler = fsrs(generatorParameters({
  enable_fuzz: true,
  enable_short_term: true,
}));

export const HEROES = [
  {
    id: 'fish_captain',
    name: '小鱼队长',
    tag: '连对增员 +1',
    desc: '初始 6 名队员，每次连续答对额外多召唤 +1 位小鱼队友。',
    price: 0,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.0,
    coinBonus: 1.0,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#00B4D8',
  },
  {
    id: 'bubble_knight',
    name: '团团骑士',
    tag: '开局 1 层护盾',
    desc: '开局自带 1 层泡泡护盾，首次撞错门免扣队员，稳扎稳打！',
    price: 0,
    startSquad: 6,
    startShield: 1,
    boostBonus: 1.0,
    coinBonus: 1.0,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#FF7A00',
  },
  {
    id: 'spark_cat',
    name: '喵呜技师',
    tag: '氮气 +35% · 星币 +15%',
    desc: '每次答对彩虹氮气加速延长 35%，本局星币结算额外 +15%。',
    price: 40,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.35,
    coinBonus: 1.15,
    bountyBonus: 1.0,
    speedGrace: 1.0,
    accent: '#EC4899',
  },
  {
    id: 'star_deer',
    name: '鹿鸣星使',
    tag: '盲听 +25% · 宽容减速',
    desc: '从容观察路况（门速微降 12%），盲听冲刺赏金额外 +25%。',
    price: 60,
    startSquad: 6,
    startShield: 0,
    boostBonus: 1.0,
    coinBonus: 1.05,
    bountyBonus: 1.25,
    speedGrace: 0.88,
    accent: '#8B5CF6',
  },
];

export const ENGLISH_MODES = [
  { id: 'zh_to_en', label: '看义撞词', desc: '静默读中文释义 · 撞破正确英文门' },
  { id: 'en_to_zh', label: '看词撞义', desc: '看英文单词 · 撞破正确中文门' },
  { id: 'listen_en', label: '盲听冲刺 +35%', desc: '仅听美音发音 · 盲选英文光门高赏金' },
];

export const SPEED_MODES = [
  { id: 'relaxed', label: '轻松', desc: '低年级友好' },
  { id: 'normal', label: '标准', desc: '推荐节奏' },
  { id: 'turbo', label: '极速', desc: '冲榜挑战' },
];

const DEFAULT_SAVE = {
  subject: 'english',       // 'english' | 'math'
  edition: 'pep',           // 'pep' | 'joinin'
  semester: 'g3s1',
  unitId: 'g3s1-u1',
  engScope: 'unit',         // 'unit' | 'semester' | 'wrong'
  engMode: 'zh_to_en',      // 'zh_to_en' | 'en_to_zh' | 'listen_en'
  mathGrade: 'g2',
  speed: 'normal',
  heroId: 'fish_captain',
  stars: 50,
  totalRuns: 0,
  bestScore: 0,
  unlockedHeroes: ['fish_captain', 'bubble_knight'],
  wrongWords: {},           // edition -> [wordId...]
  wrongMath: [],            // [{ prompt, answer, explain }]
  fsrsCards: {},            // wordId -> serialized FSRS card
  playSecondsToday: 0,
  lastPlayDate: '',
};

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
    }
    const parsed = JSON.parse(raw);
    const merged = {
      ...DEFAULT_SAVE,
      ...parsed,
      wrongWords: { ...(parsed.wrongWords || {}) },
      fsrsCards: { ...(parsed.fsrsCards || {}) },
      unlockedHeroes: Array.isArray(parsed.unlockedHeroes)
        ? Array.from(new Set(['fish_captain', 'bubble_knight', ...parsed.unlockedHeroes]))
        : [...DEFAULT_SAVE.unlockedHeroes],
    };
    if (merged.lastPlayDate !== todayKey()) {
      merged.playSecondsToday = 0;
      merged.lastPlayDate = todayKey();
    }
    return merged;
  } catch {
    return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {}
}

export function getHero(heroId) {
  return HEROES.find((h) => h.id === heroId) || HEROES[0];
}

export function getUnitsForSemester(edition, semesterId) {
  return getEditionUnits(edition).filter((u) => (u.grade || u.semester) === semesterId);
}

// 简易编辑距离（用于挑最像的易混单词）
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

const CONFUSABLE_LOOKUP = (() => {
  const map = new Map();
  for (const group of CONFUSABLE_CLUSTERS) {
    for (const w of group) {
      const k = w.toLowerCase();
      if (!map.has(k)) map.set(k, new Set());
      for (const peer of group) {
        if (peer.toLowerCase() !== k) map.get(k).add(peer.toLowerCase());
      }
    }
  }
  return map;
})();

function pickConfusableWords(target, poolWords, need = 2) {
  const targetEn = target.en.toLowerCase();
  const targetZh = target.zh.trim();
  const candidates = poolWords.filter(
    (w) => w.id !== target.id && w.en.toLowerCase() !== targetEn && w.zh.trim() !== targetZh
  );

  const clusterPeers = CONFUSABLE_LOOKUP.get(targetEn) || new Set();
  const scored = candidates.map((w) => {
    const en = w.en.toLowerCase();
    let score = 0;
    if (clusterPeers.has(en)) score += 100;
    const dist = levenshtein(targetEn, en);
    score += Math.max(0, 12 - dist * 2);
    if (en[0] === targetEn[0]) score += 4;
    if (en.slice(-2) === targetEn.slice(-2)) score += 3;
    if (Math.abs(en.length - targetEn.length) <= 1) score += 2;
    return { w, score: score + Math.random() * 1.8 };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = [];
  const seenEn = new Set([targetEn]);
  const seenZh = new Set([targetZh]);

  for (const item of scored) {
    const en = item.w.en.toLowerCase();
    const zh = item.w.zh.trim();
    if (seenEn.has(en) || seenZh.has(zh)) continue;
    seenEn.add(en);
    seenZh.add(zh);
    chosen.push(item.w);
    if (chosen.length >= need) break;
  }
  return chosen;
}

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildEnglishPool(save) {
  const edition = save.edition || 'pep';
  const allEditionWords = getEditionWords(edition);

  if (save.engScope === 'wrong') {
    const ids = save.wrongWords?.[edition] || [];
    const list = ids.map((id) => getWordById(id)).filter(Boolean);
    if (list.length >= 3) return { targetPool: list, distractorPool: allEditionWords };
  }

  if (save.engScope === 'semester') {
    const units = getUnitsForSemester(edition, save.semester);
    const words = units.flatMap((u) => u.words);
    if (words.length >= 3) return { targetPool: words, distractorPool: allEditionWords };
  }

  const unit = getUnitById(save.unitId) || getUnitsForSemester(edition, save.semester)[0] || getEditionUnits(edition)[0];
  return {
    targetPool: unit ? unit.words : allEditionWords.slice(0, 12),
    distractorPool: allEditionWords,
  };
}

export function selectNextEnglishWord(save, usedIds) {
  const { targetPool, distractorPool } = buildEnglishPool(save);
  const wrongSet = new Set(save.wrongWords?.[save.edition] || []);
  const now = Date.now();

  let candidates = targetPool.filter((w) => !usedIds.has(w.id));
  if (!candidates.length) candidates = targetPool;

  // FSRS 到期 & 错词优先加权排序
  const ranked = candidates.map((w) => {
    let prio = Math.random() * 4;
    if (wrongSet.has(w.id)) prio += 12;
    const rawCard = save.fsrsCards?.[w.id];
    if (!rawCard) {
      prio += 6;
    } else if (rawCard.due && new Date(rawCard.due).getTime() <= now) {
      prio += 10;
    }
    return { w, prio };
  });
  ranked.sort((a, b) => b.prio - a.prio);
  const target = ranked[0].w;
  const distractors = pickConfusableWords(target, distractorPool, 2);

  const mode = save.engMode || 'zh_to_en';
  let prompt = target.zh;
  let options = [];

  if (mode === 'en_to_zh') {
    prompt = target.en;
    options = shuffle([
      { label: target.zh, isCorrect: true, word: target },
      ...distractors.map((d) => ({ label: d.zh, isCorrect: false, word: d })),
    ]);
  } else {
    // zh_to_en 或 listen_en：选项是英文词
    prompt = mode === 'listen_en' ? '🔊 听美音选单词' : target.zh;
    options = shuffle([
      { label: target.en, isCorrect: true, word: target },
      ...distractors.map((d) => ({ label: d.en, isCorrect: false, word: d })),
    ]);
  }

  return {
    id: target.id,
    subject: 'english',
    mode,
    word: target,
    prompt,
    answer: mode === 'en_to_zh' ? target.zh : target.en,
    explain: `${target.en} · ${target.zh}`,
    options,
  };
}

export function recordEnglishAnswer(save, wordObj, isCorrect) {
  if (!wordObj?.id) return;
  const edition = save.edition || 'pep';
  if (!save.wrongWords[edition]) save.wrongWords[edition] = [];
  const list = save.wrongWords[edition];

  if (isCorrect) {
    const idx = list.indexOf(wordObj.id);
    if (idx !== -1) list.splice(idx, 1);
  } else if (!list.includes(wordObj.id)) {
    list.unshift(wordObj.id);
    if (list.length > 80) list.pop();
  }

  try {
    const raw = save.fsrsCards[wordObj.id];
    const card = raw ? { ...createEmptyCard(), ...raw, due: new Date(raw.due) } : createEmptyCard();
    const rating = isCorrect ? Rating.Good : Rating.Again;
    const next = scheduler.next(card, new Date(), rating);
    save.fsrsCards[wordObj.id] = {
      ...next.card,
      due: next.card.due.toISOString(),
      last_review: next.card.last_review ? next.card.last_review.toISOString() : new Date().toISOString(),
    };
  } catch {}
}

export function buildRunQueue(save, gatesPerRun = 10, strategyInterval = 3) {
  const items = [];
  const usedIds = new Set();
  for (let i = 1; i <= gatesPerRun; i++) {
    const isStrat = i < gatesPerRun && (i % strategyInterval === 0);
    if (isStrat) {
      items.push({ index: i, kind: 'strategy' });
    } else if (save.subject === 'math') {
      const q = generateMathQuestion(save.mathGrade || 'g2');
      items.push({ index: i, kind: 'question', question: q });
    } else {
      const q = selectNextEnglishWord(save, usedIds);
      usedIds.add(q.id);
      items.push({ index: i, kind: 'question', question: q });
    }
  }
  return items;
}
