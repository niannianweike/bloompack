// 双教材词库总注册表：人教 PEP（襄阳/通用 8 册） + 剑桥 Join In（武汉专版 8 册）
import { PEP_UNITS } from './words_pep.js';
import { JOININ_UNITS } from './words_joinin.js';

export const EDITIONS = [
  {
    id: 'pep',
    name: '人教 PEP',
    regionTag: '襄阳 / 湖北通用',
    desc: '三年级起点 · 3–6年级全8册 (851词)',
    shortLabel: '人教 PEP（襄阳/通用）',
  },
  {
    id: 'joinin',
    name: '剑桥 Join In',
    regionTag: '武汉专版',
    desc: '外研社剑桥版 · 3–6年级全8册 (1456词)',
    shortLabel: '剑桥 Join In（武汉）',
  },
];

export const SEMESTERS = [
  {
    "id": "g3s1",
    "label": "三年级上册",
    "short": "三上"
  },
  {
    "id": "g3s2",
    "label": "三年级下册",
    "short": "三下"
  },
  {
    "id": "g4s1",
    "label": "四年级上册",
    "short": "四上"
  },
  {
    "id": "g4s2",
    "label": "四年级下册",
    "short": "四下"
  },
  {
    "id": "g5s1",
    "label": "五年级上册",
    "short": "五上"
  },
  {
    "id": "g5s2",
    "label": "五年级下册",
    "short": "五下"
  },
  {
    "id": "g6s1",
    "label": "六年级上册",
    "short": "六上"
  },
  {
    "id": "g6s2",
    "label": "六年级下册",
    "short": "六下"
  }
];

export const SEMESTER_SHORT_LABELS = Object.fromEntries(
  SEMESTERS.map((s) => [s.id, s.short])
);

export const CLIMB_TIERS = SEMESTERS.map((s, idx) => ({
  tier: idx,
  semester: s.id,
  label: s.label,
  short: s.short,
  title: `第 ${idx + 1} 阶 · ${s.label}`,
  modeHint:
    idx <= 1
      ? '听音选词为主 · 夯实核心基础'
      : idx <= 3
        ? '选词 + 自然拼读 · 强化易混分辨'
        : idx <= 5
          ? '精英盲听 + 拼读 + 拼写进阶'
          : '全题型混合突击 + 高阶易混大挑战',
}));

export const CONFUSABLE_CLUSTERS = [
  [
    "red",
    "bed",
    "head",
    "bread",
    "read"
  ],
  [
    "pen",
    "ten",
    "hen",
    "men",
    "open"
  ],
  [
    "bag",
    "big",
    "pig",
    "dig",
    "leg"
  ],
  [
    "cat",
    "cap",
    "hat",
    "fat",
    "mat",
    "rat",
    "bat"
  ],
  [
    "book",
    "look",
    "cook",
    "foot",
    "good",
    "food"
  ],
  [
    "ear",
    "bear",
    "pear",
    "near",
    "hear",
    "wear",
    "year",
    "dear"
  ],
  [
    "eye",
    "bye",
    "my",
    "fly",
    "shy",
    "sky"
  ],
  [
    "nose",
    "rose",
    "close",
    "those",
    "whose"
  ],
  [
    "hand",
    "band",
    "land",
    "sand",
    "stand",
    "and"
  ],
  [
    "face",
    "race",
    "place",
    "space",
    "cake"
  ],
  [
    "rice",
    "nice",
    "ice",
    "mice",
    "dice"
  ],
  [
    "bike",
    "like",
    "hike",
    "kite",
    "white",
    "write"
  ],
  [
    "duck",
    "luck",
    "truck",
    "clock",
    "sock",
    "black",
    "back"
  ],
  [
    "tree",
    "three",
    "green",
    "sheep",
    "sleep",
    "sweet",
    "street"
  ],
  [
    "boat",
    "coat",
    "goat",
    "road"
  ],
  [
    "car",
    "card",
    "park",
    "dark",
    "star",
    "far",
    "arm",
    "farm"
  ],
  [
    "tall",
    "ball",
    "wall",
    "hall",
    "small",
    "fall",
    "call",
    "all"
  ],
  [
    "sun",
    "fun",
    "run",
    "gun",
    "mum",
    "one"
  ],
  [
    "hot",
    "not",
    "dog",
    "box",
    "fox",
    "lot"
  ],
  [
    "cold",
    "old",
    "gold",
    "hold",
    "told"
  ],
  [
    "cool",
    "pool",
    "school",
    "fool",
    "tool"
  ],
  [
    "fish",
    "dish",
    "wish",
    "wash"
  ],
  [
    "ship",
    "shop",
    "shoe",
    "short",
    "shirt",
    "skirt"
  ],
  [
    "chair",
    "hair",
    "fair",
    "pair",
    "stair"
  ],
  [
    "day",
    "may",
    "way",
    "say",
    "play",
    "stay",
    "today"
  ],
  [
    "night",
    "light",
    "right",
    "bright",
    "eight"
  ],
  [
    "rain",
    "train",
    "pain",
    "paint",
    "wait"
  ],
  [
    "snow",
    "slow",
    "show",
    "know",
    "window",
    "yellow",
    "shadow"
  ],
  [
    "cow",
    "how",
    "now",
    "brown",
    "down",
    "town"
  ],
  [
    "house",
    "mouse",
    "mouth",
    "month",
    "south"
  ],
  [
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen"
  ],
  [
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
    "twenty"
  ],
  [
    "tuesday",
    "thursday",
    "sunday",
    "monday",
    "friday",
    "saturday",
    "wednesday"
  ],
  [
    "january",
    "february",
    "june",
    "july",
    "april",
    "august"
  ],
  [
    "younger",
    "older",
    "taller",
    "shorter",
    "longer",
    "thinner",
    "heavier",
    "bigger",
    "smaller",
    "stronger",
    "smarter",
    "lower",
    "faster",
    "better"
  ],
  [
    "uncle",
    "aunt",
    "auntie",
    "cousin",
    "grandma",
    "grandad"
  ],
  [
    "kitchen",
    "chicken",
    "children"
  ],
  [
    "work",
    "walk",
    "word",
    "world",
    "warm"
  ],
  [
    "quiet",
    "quite",
    "quick"
  ],
  [
    "letter",
    "better",
    "later",
    "water"
  ],
  [
    "weather",
    "sweater",
    "father",
    "mother",
    "brother",
    "together"
  ],
  [
    "plane",
    "plant",
    "plan",
    "plate",
    "play"
  ],
  [
    "glass",
    "class",
    "grass",
    "pass"
  ],
  [
    "clean",
    "clear",
    "clever"
  ],
  [
    "wear",
    "where",
    "there",
    "here"
  ],
  [
    "live",
    "like",
    "love",
    "life",
    "left"
  ],
  [
    "study",
    "sunny",
    "funny",
    "bunny",
    "cloudy",
    "windy",
    "rainy",
    "snowy"
  ],
  [
    "diary",
    "dictionary",
    "dirty"
  ],
  [
    "cinema",
    "camera"
  ],
  [
    "habit",
    "rabbit"
  ],
  [
    "hero",
    "heroine"
  ],
  [
    "desert",
    "dessert"
  ],
  [
    "dairy",
    "diary"
  ]
];

export { PEP_UNITS, JOININ_UNITS };
export const UNITS = PEP_UNITS;
export const ALL_UNITS = [...PEP_UNITS, ...JOININ_UNITS];
export const ALL_WORDS = ALL_UNITS.flatMap((unit) => unit.words);

export const UNIT_MAP = new Map(ALL_UNITS.map((unit) => [unit.id, unit]));
export const WORD_MAP = new Map(ALL_WORDS.map((word) => [word.id, word]));

export function getEditionMeta(edition) {
  return EDITIONS.find((e) => e.id === edition) || EDITIONS[0];
}

export function getEditionUnits(edition = 'pep') {
  return edition === 'joinin' ? JOININ_UNITS : PEP_UNITS;
}

export function getEditionWords(edition = 'pep') {
  return getEditionUnits(edition).flatMap((u) => u.words);
}

export function getUnitById(unitId) {
  return UNIT_MAP.get(unitId) || null;
}

export function getWordById(wordId) {
  return WORD_MAP.get(wordId) || null;
}

export const PRAISE_LINES = [
  '太棒啦，一发入魂！',
  '这都能秒答，你明明早就记住啦！',
  '彩墨泡泡炸开啦，小射手真厉害！',
  '耳朵真灵，一听就打中了！',
  '完美连击！小鱼老师给你点大大的赞！',
  '哇塞，这拼读功力又涨了一大截！',
  '准得像小神枪手，继续冲呀！',
  '墨水小怪都看呆啦，太强了吧！',
  '今天的状态像小太阳一样发光！',
  '这么难的词也被你轻松拿下啦！',
  '节奏感超好，单词小宇宙爆发啦！',
  '叮咚！又收服一个单词小精灵！',
];

export const ENCOURAGE_LINES = [
  '差一点点就打中啦，再听一遍小喇叭！',
  '没关系呀，刚才那发水花在帮你记住它呢！',
  '别着急，看看亮起来的小字母提示吧！',
  '小鱼老师陪着你，再来一发试试看！',
  '记住这个小机关，下一发一定能稳稳命中！',
  '很棒的尝试！多听一次发音就更熟啦！',
  '错一次没关系，它马上就会变成你的老朋友！',
  '深呼吸，瞄准亮晶晶的音节泡泡再打一次！',
];

export const BOSS_LINES = {
  intro: [
    '嘿嘿，我是懒洋洋墨水怪！敢来用彩墨水枪叫醒我吗？',
    '想拿走单元贴纸？先接住我的英语单词大考验吧！',
    '哇哈哈，我把这些单词藏进彩墨泡泡里啦，快来找找看！',
  ],
  deflate: [
    '哎哟！被你的彩墨水花打中了，好痒好舒服……',
    '哇啊！你竟然连这题都会，我的墨水盾牌漏气啦！',
    '停一停！你怎么越打越准呀，我要变小啦！',
  ],
  sneeze: [
    '阿嚏——！彩墨水花飞进鼻子里啦，但这次我先躲过去啦！',
    '呼呼，差点被水枪冲走！再给你一次出招的机会！',
    '阿嚏！这个小词可有点狡猾哦，看准字母再来一发！',
  ],
  victory: [
    '噗通！我彻底被你治好睡意啦，单元贴纸送给你！',
    '服气服气！你是真正的单词神射手，我们交个朋友吧！',
    '哇，浑身洗得亮晶晶的！这枚闪亮贴纸归你啦！',
  ],
};
