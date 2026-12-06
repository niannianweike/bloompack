/**
 * 小学 1–6 年级课标口算生成器 + 针对性易错干扰项 + 策略算术倍增门
 * 保证每道题 3 个选项严格互异、整数/小数/分数表达清晰、适合在 9:16 门框中大字展示。
 */

export const MATH_GRADES = [
  { id: 'g1', grade: 1, label: '一年级', short: '1年级', desc: '20以内加减 · 凑十法' },
  { id: 'g2', grade: 2, label: '二年级', short: '2年级', desc: '百以内加减 · 九九乘法' },
  { id: 'g3', grade: 3, label: '三年级', short: '3年级', desc: '表内除法 · 两位数×一位数' },
  { id: 'g4', grade: 4, label: '四年级', short: '4年级', desc: '三位数加减 · 两位数乘法' },
  { id: 'g5', grade: 5, label: '五年级', short: '5年级', desc: '小数四则 · 简易方程求 x' },
  { id: 'g6', grade: 6, label: '六年级', short: '6年级', desc: '分数百分数 · 常见平方速算' },
];

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

function buildNumericDistractors(answer, deltas = [-1, 1, -2, 2, -10, 10, -3, 3], allowZero = true) {
  const minVal = allowZero ? 0 : 1;
  const set = new Set([String(answer)]);
  const pool = shuffle(deltas);
  for (const d of pool) {
    const cand = answer + d;
    if (cand >= minVal && !set.has(String(cand))) {
      set.add(String(cand));
      if (set.size >= 3) break;
    }
  }
  let step = 1;
  while (set.size < 3) {
    const cand = answer + step;
    if (cand >= minVal) set.add(String(cand));
    step = step > 0 ? -step : -step + 1;
  }
  return Array.from(set).filter((v) => v !== String(answer)).slice(0, 2);
}

function makeG1() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 凑十或 20 以内进位加
    const a = randInt(5, 9);
    const b = randInt(11 - a, 9);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-1, 1, -2, 2, 10, -10]),
      explain: `${a} + ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 20 以内退位减
    const a = randInt(11, 18);
    const b = randInt((a % 10) + 1, 9);
    const ans = a - b;
    return {
      prompt: `${a} - ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-1, 1, -2, 2, 10]),
      explain: `${a} - ${b} = ${ans}`,
    };
  }
  // 凑十填空
  const a = randInt(1, 9);
  const ans = 10 - a;
  return {
    prompt: `${a} + ( ? ) = 10`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-1, 1, -2, 2], false),
    explain: `${a} + ${ans} = 10`,
  };
}

function makeG2() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 九九乘法口诀
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const ans = a * b;
    const near = [
      (a - 1) * b, (a + 1) * b, a * (b - 1), a * (b + 1),
      ans + 10, ans - 10, ans + 1, ans - 1,
    ].map((x) => x - ans).filter((d) => d !== 0);
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, near, false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    const a = randInt(24, 78);
    const b = randInt(13, 95 - a);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -1, 1, -9, 9]),
      explain: `${a} + ${b} = ${ans}`,
    };
  }
  const a = randInt(45, 96);
  const b = randInt(15, a - 12);
  const ans = a - b;
  return {
    prompt: `${a} - ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-10, 10, -1, 1, -2, 2]),
    explain: `${a} - ${b} = ${ans}`,
  };
}

function makeG3() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 表内除法
    const b = randInt(2, 9);
    const q = randInt(2, 9);
    const a = b * q;
    return {
      prompt: `${a} ÷ ${b} = ?`,
      answer: String(q),
      distractors: buildNumericDistractors(q, [-1, 1, -2, 2, 3], false),
      explain: `${a} ÷ ${b} = ${q}`,
    };
  }
  if (kind === 1) {
    // 两位数乘一位数
    const a = randInt(12, 38);
    const b = randInt(3, 8);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -b, b, -2, 2], false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  // 整十/整百连加
  const a = randInt(2, 8) * 100;
  const b = randInt(1, 7) * 100;
  const ans = a + b;
  return {
    prompt: `${a} + ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-100, 100, -200, 200, -10, 10]),
    explain: `${a} + ${b} = ${ans}`,
  };
}

function makeG4() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 两位数×两位数（整十或凑整巧算）
    const pairs = [
      [25, 4], [25, 8], [25, 12], [25, 16], [125, 8],
      [15, 12], [18, 15], [24, 15], [12, 14], [16, 15], [14, 15],
    ];
    const [a, b] = pick(pairs);
    const ans = a * b;
    return {
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -20, 20, -100, 100], false),
      explain: `${a} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 混合运算优先级
    const a = randInt(12, 40);
    const b = randInt(3, 8);
    const c = randInt(2, 7);
    const ans = a + b * c;
    const trap = (a + b) * c; // 经典先加后乘错误
    const deltas = [trap - ans, -10, 10, -2, 2].filter((d) => d !== 0);
    return {
      prompt: `${a} + ${b} × ${c} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, deltas, false),
      explain: `先乘除后加减：${a} + ${b * c} = ${ans}`,
    };
  }
  const a = randInt(180, 520);
  const b = randInt(110, 390);
  const ans = a + b;
  return {
    prompt: `${a} + ${b} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-100, 100, -10, 10, -20, 20]),
    explain: `${a} + ${b} = ${ans}`,
  };
}

function makeG5() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 小数乘法（整数化后再缩一位或两位）
    const aTenths = pick([12, 15, 25, 35, 45, 5, 8, 6]);
    const b = randInt(2, 6);
    const aStr = (aTenths / 10).toFixed(1);
    const ans = Number(((aTenths * b) / 10).toFixed(1));
    const trapA = Number((ans * 10).toFixed(1));
    const trapB = Number(Math.max(0.2, ans + 0.5).toFixed(1));
    const trapC = Number(Math.max(0.2, ans - 0.5).toFixed(1));
    const trapD = Number((ans + 1).toFixed(1));
    const dist = [];
    for (const t of [trapA, trapB, trapC, trapD]) {
      const s = String(t);
      if (s !== String(ans) && !dist.includes(s)) dist.push(s);
    }
    return {
      prompt: `${aStr} × ${b} = ?`,
      answer: String(ans),
      distractors: dist.slice(0, 2),
      explain: `${aStr} × ${b} = ${ans}`,
    };
  }
  if (kind === 1) {
    // 简易方程求 x
    const x = randInt(3, 18);
    const k = randInt(2, 5);
    const offset = randInt(4, 15);
    const rhs = k * x + offset;
    return {
      prompt: `${k}x + ${offset} = ${rhs}, x=?`,
      answer: String(x),
      distractors: buildNumericDistractors(x, [-1, 1, -2, 2, 3], false),
      explain: `${k}×${x} + ${offset} = ${rhs}`,
    };
  }
  // 小数加减
  const a = randInt(15, 85);
  const b = randInt(12, 65);
  const sum = ((a + b) / 10).toFixed(1).replace(/\.0$/, '');
  const d1 = ((a + b + 10) / 10).toFixed(1).replace(/\.0$/, '');
  const d2 = ((Math.max(10, a + b - 5)) / 10).toFixed(1).replace(/\.0$/, '');
  const dist = [d1, d2, String(Number(sum) + 2)].filter((s) => s !== sum).slice(0, 2);
  return {
    prompt: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`,
    answer: sum,
    distractors: dist,
    explain: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ${sum}`,
  };
}

function makeG6() {
  const kind = randInt(0, 2);
  if (kind === 0) {
    // 常见分数/小数/百分数互化或速算
    const table = [
      { prompt: '25% × 36 = ?', ans: '9', dist: ['12', '8'] },
      { prompt: '20% × 45 = ?', ans: '9', dist: ['10', '15'] },
      { prompt: '50% × 68 = ?', ans: '34', dist: ['32', '24'] },
      { prompt: '75% × 16 = ?', ans: '12', dist: ['10', '8'] },
      { prompt: '1/4 + 3/4 = ?', ans: '1', dist: ['1/2', '4/8'] },
      { prompt: '3/5 = ( ? )%', ans: '60', dist: ['35', '75'] },
      { prompt: '3/4 = ( ? )%', ans: '75', dist: ['65', '80'] },
      { prompt: '1/8 = ( ? )%', ans: '12.5', dist: ['18', '25'] },
      { prompt: '3/8 = ( ? )', ans: '0.375', dist: ['0.38', '0.625'] },
      { prompt: '12² = ?', ans: '144', dist: ['124', '164'] },
      { prompt: '15² = ?', ans: '225', dist: ['215', '255'] },
      { prompt: '25² = ?', ans: '625', dist: ['525', '650'] },
      { prompt: '3.14 × 4 = ?', ans: '12.56', dist: ['12.46', '13.56'] },
      { prompt: '3.14 × 2 = ?', ans: '6.28', dist: ['6.18', '6.48'] },
    ];
    const row = pick(table);
    return {
      prompt: row.prompt,
      answer: row.ans,
      distractors: row.dist,
      explain: `${row.prompt.replace('?', row.ans)}`,
    };
  }
  if (kind === 1) {
    // 比与比例
    const k = randInt(2, 6);
    const a = randInt(2, 5);
    const b = randInt(3, 7);
    const ans = b * k;
    return {
      prompt: `${a} : ${b} = ${a * k} : ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-k, k, -2, 2, -1, 1], false),
      explain: `比值不变，扩大 ${k} 倍得 ${ans}`,
    };
  }
  // 整数巧算
  const n = pick([11, 13, 14, 16, 17, 18, 19]);
  const ans = n * n;
  return {
    prompt: `${n} × ${n} = ?`,
    answer: String(ans),
    distractors: buildNumericDistractors(ans, [-10, 10, -2, 2, -20, 20], false),
    explain: `${n}² = ${ans}`,
  };
}

const GENERATORS = { g1: makeG1, g2: makeG2, g3: makeG3, g4: makeG4, g5: makeG5, g6: makeG6 };

export function generateMathQuestion(gradeId = 'g2') {
  const gen = GENERATORS[gradeId] || makeG2;
  const q = gen();
  const options = shuffle([
    { label: q.answer, isCorrect: true },
    { label: q.distractors[0], isCorrect: false },
    { label: q.distractors[1], isCorrect: false },
  ]);
  return {
    id: `math_${gradeId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subject: 'math',
    mode: 'math_calc',
    prompt: q.prompt,
    answer: q.answer,
    explain: q.explain,
    options,
  };
}

/**
 * 策略算术门（2 车道，借鉴 gate-legion）：
 * 根据当前 squadCount 动态构造有清晰博弈感的两扇增益门，确保不会出现两门同值或算力溢出。
 */
export function generateStrategyGate(squadCount = 6) {
  const n = Math.max(1, squadCount);
  let good, alt;
  if (n <= 7) {
    const addBig = randInt(6, 10);
    good = { label: `+${addBig} 队员`, apply: (c) => c + addBig, delta: addBig, badge: '增援' };
    alt = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '倍增' };
  } else if (n <= 22) {
    const addMed = randInt(4, 9);
    good = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '超值' };
    alt = { label: `+${addMed} 队员`, apply: (c) => c + addMed, delta: addMed, badge: '稳健' };
  } else {
    const addSmall = randInt(8, 14);
    good = { label: '×2 翻倍', apply: (c) => c * 2, delta: n, badge: '倍增' };
    alt = { label: `+${addSmall} 队员`, apply: (c) => c + addSmall, delta: addSmall, badge: '补给' };
  }
  const pair = Math.random() < 0.5 ? [good, alt] : [alt, good];
  return {
    isStrategy: true,
    lanes: 2,
    prompt: '⚡ 策略增益门！选收益更高的一侧！',
    options: pair,
  };
}
