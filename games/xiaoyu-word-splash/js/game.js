/**
 * 《INK SQUAD · 小鱼彩墨行动》核心游戏状态机与全屏控制台 UI 控制器
 */

import {
  EDITIONS,
  SEMESTERS,
  SEMESTER_SHORT_LABELS,
  CLIMB_TIERS,
  CONFUSABLE_CLUSTERS,
  ALL_WORDS,
  getEditionMeta,
  getEditionUnits,
  getEditionWords,
  getUnitById,
  PRAISE_LINES,
  ENCOURAGE_LINES,
  BOSS_LINES,
} from '../data/wordbooks.js';
import {
  WEAPONS,
  getCardState,
  recordReview,
  selectRoundWords,
  getWrongWords,
  getUnitProgress,
  unlockSticker,
  getUnlockedStickers,
  recordSessionResult,
  getDailyPlaySeconds,
  addDailyPlaySeconds,
  getProfile,
  addReward,
  getArsenal,
  buyOrEquipWeapon,
  toggleFavorite,
  isFavorite,
  getFavoriteWords,
  getSettings,
  saveSettings,
  getCustomWords,
  saveCustomWords,
  getClimbState,
  setClimbTier,
  recordClimbResult,
  selectClimbWords,
} from './memory.js';
import { audio, WORD_AUDIO_MAP } from './audio.js';
import { VfxStage } from './vfx.js';

const STORAGE_KEY = 'xiaoyu_word_splash_v1';
const EYE_REST_INTERVAL_SEC = 900; // 15 分钟 = 900 秒
const ENEMY_RHYTHM_SEC = 6.5;

const DIFFICULTY_CONFIG = {
  easy: {
    id: 'easy',
    label: '轻松',
    rhythm: 8.5,
    bossP1: 9.0,
    bossP2: 7.5,
    bossP3: 6.0,
    enemyDmg: 10,
    wrongDmg: 6,
    rewardMult: 1.0,
    smartDistractor: false,
    resetComboOnHit: false,
  },
  normal: {
    id: 'normal',
    label: '标准',
    rhythm: 6.5,
    bossP1: 7.5,
    bossP2: 6.0,
    bossP3: 4.8,
    enemyDmg: 15,
    wrongDmg: 10,
    rewardMult: 1.25,
    smartDistractor: true,
    resetComboOnHit: true,
  },
  hard: {
    id: 'hard',
    label: '硬核',
    rhythm: 4.5,
    bossP1: 5.5,
    bossP2: 4.5,
    bossP3: 3.8,
    enemyDmg: 20,
    wrongDmg: 14,
    rewardMult: 1.6,
    smartDistractor: true,
    resetComboOnHit: true,
  },
};

function getDifficultyConfig() {
  return DIFFICULTY_CONFIG[state.difficulty] || DIFFICULTY_CONFIG.normal;
}

const PHONICS_DISTRACTORS = [
  'ba', 'pe', 'ti', 'er', 'oo', 'ea', 'sh', 'ch', 'le', 'ing',
  'ca', 'bo', 'ra', 'mi', 'su', 'lo', 'ke', 'ta', 'ni', 'pl',
];

const PHONICS_CONFUSABLE_MAP = {
  ee: ['ea', 'ie'],
  ea: ['ee', 'ai'],
  ai: ['ay', 'ei'],
  ay: ['ai', 'ey'],
  sh: ['ch', 'th'],
  ch: ['sh', 'th'],
  th: ['sh', 'ch'],
  ow: ['ou', 'oa'],
  ou: ['ow', 'au'],
  oa: ['ow', 'oo'],
  oo: ['ou', 'oa'],
  ar: ['er', 'or'],
  er: ['ar', 'ir', 'ur'],
  ir: ['er', 'ur'],
  or: ['ar', 'er'],
  ck: ['ke', 'k'],
  igh: ['ite', 'y'],
  tion: ['sion', 'sh'],
  sion: ['tion', 'sh'],
  ph: ['f', 'gh'],
  wh: ['w', 'h'],
  kn: ['n', 'gn'],
};

const CONFUSABLE_MAP = new Map();
for (const cluster of CONFUSABLE_CLUSTERS) {
  const lowered = cluster.map((w) => String(w).toLowerCase());
  for (const w of lowered) {
    if (!CONFUSABLE_MAP.has(w)) CONFUSABLE_MAP.set(w, new Set());
    const set = CONFUSABLE_MAP.get(w);
    for (const peer of lowered) {
      if (peer !== w) set.add(peer);
    }
  }
}

const VALID_SEMESTER_IDS = new Set(SEMESTERS.map((s) => s.id));

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgNode(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createSvgIcon(kind, className = 'ui-ico', color = null) {
  const svg = createSvgNode('svg', {
    class: className,
    viewBox: '0 0 20 20',
    fill: 'none',
    'aria-hidden': 'true',
  });
  if (color) svg.style.color = color;

  if (kind === 'speaker') {
    svg.append(
      createSvgNode('path', { d: 'M3 8h4l5-4v12l-5-4H3V8z', fill: 'currentColor' }),
      createSvgNode('path', {
        d: 'M14.5 6.5a5 5 0 0 1 0 7',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
      })
    );
  } else if (kind === 'star' || kind === 'star-empty') {
    svg.append(
      createSvgNode('path', {
        d: 'M10 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L10 14.3l-4.8 2.6.9-5.4L2.2 7.7l5.4-.8L10 2z',
        fill: kind === 'star' ? 'currentColor' : 'none',
        stroke: 'currentColor',
        'stroke-width': '1.6',
        'stroke-linejoin': 'round',
      })
    );
  } else if (kind === 'lock') {
    svg.append(
      createSvgNode('rect', {
        x: '4',
        y: '9',
        width: '12',
        height: '8',
        rx: '2',
        stroke: 'currentColor',
        'stroke-width': '1.8',
      }),
      createSvgNode('path', {
        d: 'M7 9V6.5a3 3 0 0 1 6 0V9',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
      })
    );
  } else if (kind === 'check') {
    svg.append(
      createSvgNode('path', {
        d: 'M4 10.5l4 4L16 6',
        stroke: 'currentColor',
        'stroke-width': '2.2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    );
  } else if (kind === 'seed') {
    svg.append(
      createSvgNode('circle', {
        cx: '10',
        cy: '10',
        r: '6.5',
        stroke: 'currentColor',
        'stroke-width': '1.8',
      }),
      createSvgNode('path', {
        d: 'M10 6.5v4l2.5 1.5',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linecap': 'round',
      })
    );
  } else if (kind === 'play') {
    svg.append(createSvgNode('path', { d: 'M6 4l10 6-10 6V4z', fill: 'currentColor' }));
  } else if (kind === 'coin') {
    svg.append(
      createSvgNode('circle', {
        cx: '10',
        cy: '10',
        r: '7.5',
        fill: '#FFC312',
        stroke: '#121826',
        'stroke-width': '1.6',
      }),
      createSvgNode('path', {
        d: 'M10 5.4l1.4 3 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5 1.4-3z',
        fill: '#121826',
      })
    );
  } else if (kind === 'crest') {
    svg.append(
      createSvgNode('path', {
        d: 'M10 2l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V5l7-3z',
        fill: 'currentColor',
        'fill-opacity': '0.18',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linejoin': 'round',
      }),
      createSvgNode('circle', { cx: '10', cy: '10', r: '3', fill: 'currentColor' })
    );
  } else {
    svg.append(
      createSvgNode('path', {
        d: 'M11 2L4 11h6l-1 7 7-9h-6l1-7z',
        stroke: 'currentColor',
        'stroke-width': '1.8',
        'stroke-linejoin': 'round',
      })
    );
  }

  return svg;
}

const BOSS_PROFILES = {
  boss_dj: {
    skin: 'boss_dj',
    name: 'DJ 墨水大魔王',
    title: 'DJ 墨水大魔王试炼场',
    img: 'assets/sprites/boss/charge.png',
    tip: '绝招「DJ 声波冲击刃」！进入红区（<35%）时答对触发 COUNTER! 双倍破甲！',
  },
  boss_octo: {
    skin: 'boss_octo',
    name: '深海章鱼机甲王',
    title: '深海章鱼机甲王试炼场',
    img: 'assets/sprites/boss_octo/charge.png',
    tip: '绝招「深海三连墨弹」！擅长扇形齐射，红区答对可完美打断！',
  },
  boss_dino: {
    skin: 'boss_dino',
    name: '积木暴龙霸王',
    title: '积木暴龙霸王试炼场',
    img: 'assets/sprites/boss_dino/charge.png',
    tip: '绝招「积木烈焰陨石」！高抛重击伤害炸裂，抓准红区反击破甲！',
  },
};

function getBossSkinForUnit(unit) {
  if (unit?.bossSkin && BOSS_PROFILES[unit.bossSkin]) {
    return unit.bossSkin;
  }
  const active = getActiveUnits();
  const idx = unit ? active.findIndex((u) => u.id === unit.id) : 0;
  const skins = ['boss_dj', 'boss_octo', 'boss_dino'];
  return skins[(idx >= 0 ? idx : 0) % skins.length];
}

function createWeaponSvg(colors = ['#00D2FF', '#FF7A00'], weaponId = 'classic') {
  const c1 = colors[0] || '#00D2FF';
  const c2 = colors[1] || c1;
  const c3 = colors[2] || c2;
  const svg = createSvgNode('svg', {
    viewBox: '0 0 72 44',
    width: '66',
    height: '40',
    fill: 'none',
    'aria-hidden': 'true',
  });

  if (weaponId === 'frost_lance') {
    svg.append(
      createSvgNode('rect', { x: '12', y: '8', width: '24', height: '8', rx: '4', fill: c2, stroke: '#F8FAFC', 'stroke-width': '1.6' }),
      createSvgNode('path', { d: 'M8 17h44l14 3-14 4H25l-4 11H12l3-11H8V17z', fill: c1, stroke: '#F8FAFC', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
      createSvgNode('polygon', { points: '56,15 68,20 56,25', fill: '#E0F2FE', stroke: '#0F172A', 'stroke-width': '1.4' })
    );
    return svg;
  }

  if (weaponId === 'bubble_gatling') {
    svg.append(
      createSvgNode('circle', { cx: '24', cy: '11', r: '7', fill: c3, stroke: '#F8FAFC', 'stroke-width': '1.8' }),
      createSvgNode('rect', { x: '12', y: '17', width: '32', height: '12', rx: '4', fill: c1, stroke: '#F8FAFC', 'stroke-width': '2' }),
      createSvgNode('rect', { x: '44', y: '15', width: '20', height: '3.5', rx: '1.5', fill: c2, stroke: '#0F172A', 'stroke-width': '1' }),
      createSvgNode('rect', { x: '44', y: '20.5', width: '22', height: '3.5', rx: '1.5', fill: c3, stroke: '#0F172A', 'stroke-width': '1' }),
      createSvgNode('rect', { x: '44', y: '26', width: '20', height: '3.5', rx: '1.5', fill: c2, stroke: '#0F172A', 'stroke-width': '1' }),
      createSvgNode('path', { d: 'M18 29h10l-3 10H14l4-10z', fill: c2, stroke: '#F8FAFC', 'stroke-width': '1.6' })
    );
    return svg;
  }

  if (weaponId === 'volt_whip') {
    svg.append(
      createSvgNode('path', { d: 'M12 15h34l6-3h12v14H52l-6-3H26l-4 11H12l3-11h-3V15z', fill: c2, stroke: '#F8FAFC', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
      createSvgNode('rect', { x: '34', y: '11', width: '5', height: '16', rx: '2', fill: c1, stroke: '#0F172A', 'stroke-width': '1.3' }),
      createSvgNode('rect', { x: '42', y: '11', width: '5', height: '16', rx: '2', fill: c1, stroke: '#0F172A', 'stroke-width': '1.3' }),
      createSvgNode('path', { d: 'M59 13l-4 6h4l-2 6 6-7h-4l2-5z', fill: c1, stroke: '#0F172A', 'stroke-width': '1.1' })
    );
    return svg;
  }

  if (weaponId === 'galaxy_nova') {
    svg.append(
      createSvgNode('ellipse', { cx: '36', cy: '20', rx: '24', ry: '11', fill: c1, stroke: '#F8FAFC', 'stroke-width': '1.8' }),
      createSvgNode('ellipse', { cx: '36', cy: '20', rx: '14', ry: '5', fill: c2, stroke: '#FDE047', 'stroke-width': '1.5' }),
      createSvgNode('circle', { cx: '58', cy: '20', r: '6', fill: c3, stroke: '#0F172A', 'stroke-width': '1.6' }),
      createSvgNode('path', { d: 'M16 28h11l-4 10H13l3-10z', fill: c2, stroke: '#F8FAFC', 'stroke-width': '1.6' })
    );
    return svg;
  }

  if (weaponId === 'lava_cannon') {
    svg.append(
      createSvgNode('rect', { x: '14', y: '6', width: '28', height: '11', rx: '5', fill: c2, stroke: '#F8FAFC', 'stroke-width': '1.8' }),
      createSvgNode('path', { d: 'M8 16h44l10-3v16l-10-3H26l-4 11H12l3-11H8V16z', fill: c1, stroke: '#F8FAFC', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
      createSvgNode('circle', { cx: '57', cy: '21', r: '5', fill: c2, stroke: '#0F172A', 'stroke-width': '1.5' })
    );
    return svg;
  }

  // classic / twin_cyan / prism_ult
  svg.append(
    createSvgNode('rect', {
      x: '14',
      y: '6',
      width: '26',
      height: '11',
      rx: '5',
      fill: c2,
      stroke: '#F8FAFC',
      'stroke-width': '1.8',
    }),
    createSvgNode('path', {
      d: 'M10 17h38l8-4h7v12h-8l-5 4H26l-4 10H12l3-10h-5V17z',
      fill: c1,
      stroke: '#F8FAFC',
      'stroke-width': '2',
      'stroke-linejoin': 'round',
    }),
    createSvgNode('rect', {
      x: '58',
      y: '14',
      width: '6',
      height: '10',
      rx: '2',
      fill: c3,
      stroke: '#0F172A',
      'stroke-width': '1.4',
    }),
    createSvgNode('circle', {
      cx: '26',
      cy: '22',
      r: '3',
      fill: '#0F172A',
    })
  );
  return svg;
}

const initialSettings = getSettings();
const initialEdition = initialSettings.edition === 'joinin' ? 'joinin' : 'pep';
const initialUnits = getEditionUnits(initialEdition);

const state = {
  screen: 'home', // home | battle | result
  activeTab: 'lobby', // lobby | units | boss | wrong | arsenal
  edition: initialEdition, // pep | joinin
  mode: 'choice', // choice | phonics | spelling | mixed
  difficulty: initialSettings.difficulty || 'normal', // easy | normal | hard
  semester: 'g3s1', // g3s1..g6s2 | stickers
  wrongSubTab: 'wrong', // wrong | favorites | custom
  selectedUnitId: initialUnits[0]?.id || 'g3s1-u1',
  roundSize: initialSettings.roundSize || 10,

  bossTier: 15, // 15 | 25 | 40
  selectedBossSkin: 'boss_dj', // boss_dj | boss_octo | boss_dino
  arsenalPreviewWeaponId: null,
  isBossTrial: false,
  isClimbMode: false,
  climbTier: 0,
  climbResult: null,
  bossPhase: 1,
  interrupts: 0,

  unitId: null,
  customTitle: '',
  isWrongOnlyMode: false,
  roundWords: [],
  wordIndex: 0,
  encounters: [],
  encounterIndex: 0,
  questionStartedAt: 0,
  currentWordWrongOnce: false,
  currentWordUsedHint: false,

  heroHp: 100,
  heroMaxHp: 100,
  lowHpAlerted: false,
  lastDefeated: false,
  enemyRhythm: ENEMY_RHYTHM_SEC,
  enemyRhythmPaused: 0,

  combo: 0,
  maxCombo: 0,
  ultCharge: 0, // 0..3
  hasShield: false,
  showCnHint: true,
  isAnimatingShot: false,

  roundHitsCount: 0,
  roundXpEarned: 0,
  roundCoinsEarned: 0,
  roundLeveledUp: false,

  roundResults: new Map(), // wordId -> { word, firstTryRight, wrongAttempts }
  roundWrongWords: [],

  bossStartIndex: 7,
  bossMaxHp: 3,
  bossHp: 3,

  currentOptions: [],
  phonicsTiles: [],
  phonicsSlots: [],
  spellingHintedIndices: new Set(),

  dailySeconds: 0,
  unsavedSeconds: 0,
  nextEyeRestAt: EYE_REST_INTERVAL_SEC,
  eyeRestPending: false,
  eyeCountdownTimer: null,
};

let stage = null;
let arsenalStage = null;
const pendingTimers = new Set();

function scheduleTimer(fn, ms) {
  const id = setTimeout(() => {
    pendingTimers.delete(id);
    fn();
  }, ms);
  pendingTimers.add(id);
  return id;
}

function clearPendingTimers() {
  for (const id of pendingTimers) {
    clearTimeout(id);
  }
  pendingTimers.clear();
}

const $ = (id) => document.getElementById(id);

const els = {
  screens: {
    home: $('screen-home'),
    battle: $('screen-battle'),
    result: $('screen-result'),
  },
  tabPanels: {
    lobby: $('tab-lobby'),
    units: $('tab-units'),
    boss: $('tab-boss'),
    wrong: $('tab-wrong'),
    arsenal: $('tab-arsenal'),
  },
  tabWrongBadge: $('tab-wrong-badge'),
  homeTodayCount: $('home-today-count'),
  homeStickerCount: $('home-sticker-count'),
  stickersTabCount: $('stickers-tab-count'),
  homeEyeTimer: $('home-eye-timer'),
  btnHomeMute: $('btn-home-mute'),
  btnHomeBgm: $('btn-home-bgm'),
  btnQuickStart: $('btn-quick-start'),
  quickStartSub: $('quick-start-sub'),
  lobbyCurrentUnit: $('lobby-current-unit'),
  lobbyWrongStatus: $('lobby-wrong-status'),
  lobbyWrongCta: $('lobby-wrong-cta'),
  cardMissionUnits: $('card-mission-units'),
  cardMissionWrong: $('card-mission-wrong'),
  cardMissionStickers: $('card-mission-stickers'),

  homeLevel: $('home-level'),
  homeXpText: $('home-xp-text'),
  homeXpBar: $('home-xp-bar'),
  homeCoins: $('home-coins'),

  unitsSubtabTip: $('units-subtab-tip'),
  unitsEditionHint: $('units-edition-hint'),
  unitGrid: $('unit-grid'),
  stickerGallery: $('sticker-gallery'),

  climbTierLabel: $('climb-tier-label'),
  climbStepTrack: $('climb-step-track'),
  climbHintText: $('climb-hint-text'),
  btnStartClimb: $('btn-start-climb'),

  bossTrialSummary: $('boss-trial-summary'),
  bossShowcaseTitle: $('boss-showcase-title'),
  bossShowcaseImg: $('boss-showcase-img'),
  bossShowcaseTip: $('boss-showcase-tip'),
  btnStartBossTrial: $('btn-start-boss-trial'),

  wrongCountNum: $('wrong-count-num'),
  favCountNum: $('fav-count-num'),
  customCountNum: $('custom-count-num'),
  btnReviewWrong: $('btn-review-wrong'),
  btnReviewFav: $('btn-review-fav'),
  subpanelWrong: $('subpanel-wrong'),
  subpanelFavorites: $('subpanel-favorites'),
  subpanelCustom: $('subpanel-custom'),
  wrongWordList: $('wrong-word-list'),
  favWordList: $('fav-word-list'),
  customWordsInput: $('custom-words-input'),
  customWordsStatus: $('custom-words-status'),
  btnSaveCustomOnly: $('btn-save-custom-only'),
  btnSaveCustomPlay: $('btn-save-custom-play'),

  arsenalCoins: $('arsenal-coins'),
  arsenalEquippedName: $('arsenal-equipped-name'),
  arsenalGrid: $('arsenal-grid'),
  arsenalPreviewCanvas: $('arsenal-preview-canvas'),
  arsenalPreviewName: $('arsenal-preview-name'),
  arsenalPreviewFx: $('arsenal-preview-fx'),
  btnArsenalDemo: $('btn-arsenal-demo'),

  btnBattleBack: $('btn-battle-back'),
  btnBattleEsc: $('btn-battle-esc'),
  battleUnitLabel: $('battle-unit-label'),
  battleProgressText: $('battle-progress-text'),
  battleEyeTimer: $('battle-eye-timer'),
  btnBattleMute: $('btn-battle-mute'),
  btnBattleBgm: $('btn-battle-bgm'),
  enemyRhythmBox: $('enemy-rhythm-box'),
  enemyRhythmTime: $('enemy-rhythm-time'),

  battleCanvas: $('battle-canvas'),
  hudHeroCard: $('hud-hero-card'),
  heroHpFill: $('hero-hp-fill'),
  heroHpText: $('hero-hp-text'),
  heroWeaponBadge: $('hero-weapon-badge'),
  shieldStatus: $('shield-status'),
  enemyHudName: $('enemy-hud-name'),
  enemyHpText: $('enemy-hp-text'),
  enemyHpTrail: $('enemy-hp-trail'),
  enemyHpFill: $('enemy-hp-fill'),
  enemyRhythmBarFill: $('enemy-rhythm-bar-fill'),
  enemyRhythmState: $('enemy-rhythm-state'),
  stageRoundPill: $('stage-round-pill'),
  bossBanner: $('boss-banner'),

  promptModeLabel: $('prompt-mode-label'),
  promptEmoji: $('prompt-emoji'),
  promptPhonetic: $('prompt-phonetic'),
  promptCn: $('prompt-cn'),
  bountyPill: $('bounty-pill'),
  btnReplayAudio: $('btn-replay-audio'),
  btnToggleCn: $('btn-toggle-cn'),
  btnToggleFav: $('btn-toggle-fav'),
  teacherLine: $('teacher-line'),
  actionGuide: $('action-guide'),
  correctionBox: $('correction-box'),
  correctionWord: $('correction-word'),
  correctionCn: $('correction-cn'),

  skillQ: $('skill-q'),
  skillE: $('skill-e'),
  skillR: $('skill-r'),

  comboBadge: $('combo-badge'),
  energyText: $('energy-text'),
  battleStarSlots: $('battle-star-slots'),
  choiceArea: $('choice-area'),
  phonicsArea: $('phonics-area'),
  phonicsSlots: $('phonics-slots'),
  phonicsTiles: $('phonics-tiles'),
  btnPhonicsUndo: $('btn-phonics-undo'),
  btnPhonicsClear: $('btn-phonics-clear'),
  spellingArea: $('spelling-area'),
  spellingSlots: $('spelling-slots'),
  spellingInput: $('spelling-input'),
  btnSpellingFire: $('btn-spelling-fire'),

  battleLevel: $('battle-level'),
  battleXpBar: $('battle-xp-bar'),
  battleXpText: $('battle-xp-text'),
  battleCoins: $('battle-coins'),

  resultStars: $('result-stars'),
  resultTitle: $('result-title'),
  resultSubtitle: $('result-subtitle'),
  resultGainXp: $('result-gain-xp'),
  resultGainCoins: $('result-gain-coins'),
  resultLevelupBadge: $('result-levelup-badge'),
  resultStickerCard: $('result-sticker-card'),
  resultStickerCrest: $('result-sticker-crest'),
  resultStickerName: $('result-sticker-name'),
  resultClimbBanner: $('result-climb-banner'),
  reportUnitName: $('report-unit-name'),
  metricTodayWords: $('metric-today-words'),
  metricAccuracy: $('metric-accuracy'),
  metricMaxCombo: $('metric-max-combo'),
  resultWordList: $('result-word-list'),
  btnResultNextClimb: $('btn-result-next-climb'),
  btnResultRetryWrong: $('btn-result-retry-wrong'),
  btnResultReplay: $('btn-result-replay'),
  btnResultHome: $('btn-result-home'),

  modalEyeRest: $('modal-eye-rest'),
  eyeRestCountdown: $('eye-rest-countdown'),
  btnCloseEyeRest: $('btn-close-eye-rest'),
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom(arr) {
  if (!arr || arr.length === 0) return '';
  return arr[Math.floor(Math.random() * arr.length)];
}

function romanPhase(p) {
  if (p === 2) return 'Ⅱ';
  if (p === 3) return 'Ⅲ';
  return 'Ⅰ';
}

function getCurrentRhythmMax() {
  const diff = getDifficultyConfig();
  if (state.isBossTrial) {
    if (state.bossPhase === 2) return diff.bossP2;
    if (state.bossPhase === 3) return diff.bossP3;
    return diff.bossP1;
  }
  const enc = getCurrentEncounter();
  const mult = enc?.rhythmMult || 1.0;
  return Number(Math.max(2.6, diff.rhythm * mult).toFixed(1));
}

function formatTimeMMSS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getTodayWordsCountSafe() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return Number(parsed?.daily?.[key]?.words) || 0;
  } catch {
    return 0;
  }
}

function isModalOpen() {
  return Boolean(els.modalEyeRest && !els.modalEyeRest.classList.contains('hidden'));
}

function switchScreen(name) {
  state.screen = name;
  Object.entries(els.screens).forEach(([k, el]) => {
    if (!el) return;
    el.classList.toggle('active', k === name);
  });
  if (name === 'battle' && stage) {
    requestAnimationFrame(() => stage.resize());
  }
}

function switchHomeTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.lobby-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  Object.entries(els.tabPanels).forEach(([k, panel]) => {
    if (!panel) return;
    panel.classList.toggle('active', k === tabName);
  });
  if (tabName === 'arsenal') {
    ensureArsenalStage();
    requestAnimationFrame(() => {
      if (arsenalStage) {
        arsenalStage.resize();
        arsenalStage.setWeaponStyle(getArsenal().weapon);
      }
    });
  }
}

function syncAudioButtons() {
  const muted = audio.isMuted();
  const bgmOn = audio.isBgmOn();

  [els.btnHomeMute, els.btnBattleMute].forEach((btn) => {
    if (!btn) return;
    btn.classList.toggle('is-off', muted);
    const lbl = btn.querySelector('.chip-label');
    if (lbl) lbl.textContent = muted ? '静音' : '音效';
  });

  [els.btnHomeBgm, els.btnBattleBgm].forEach((btn) => {
    if (!btn) return;
    const off = !bgmOn || muted;
    btn.classList.toggle('is-off', off);
    const lbl = btn.querySelector('.chip-label');
    if (lbl) lbl.textContent = off ? '音乐' : '音乐开';
  });
}

function syncProfileUI() {
  const prof = getProfile();
  const lvLabel = `特工等级 Lv.${String(prof.level).padStart(2, '0')}`;
  const pct = Math.max(0, Math.min(100, Math.round((prof.levelXp / prof.nextLevelXp) * 100)));

  if (els.homeLevel) els.homeLevel.textContent = lvLabel;
  if (els.homeXpText) els.homeXpText.textContent = `${prof.levelXp} / ${prof.nextLevelXp} XP`;
  if (els.homeXpBar) els.homeXpBar.style.width = `${pct}%`;
  if (els.homeCoins) els.homeCoins.textContent = String(prof.coins);

  if (els.battleLevel) els.battleLevel.textContent = lvLabel;
  if (els.battleXpText) els.battleXpText.textContent = `${prof.levelXp}/${prof.nextLevelXp}`;
  if (els.battleXpBar) els.battleXpBar.style.width = `${pct}%`;
  if (els.battleCoins) els.battleCoins.textContent = String(prof.coins);
}

function updateEyeTimersUI() {
  const formatted = formatTimeMMSS(state.dailySeconds);
  if (els.homeEyeTimer) els.homeEyeTimer.textContent = formatted;
  if (els.battleEyeTimer) els.battleEyeTimer.textContent = formatted;
}

/* =========================================================
   首页大厅 & 5 Tab 渲染
   ========================================================= */

function getActiveUnits() {
  return getEditionUnits(state.edition);
}

function getActiveWords() {
  return getEditionWords(state.edition);
}

function getSemesterShort(grade) {
  return SEMESTER_SHORT_LABELS[grade] || '三上';
}

function switchEdition(nextEdition) {
  const ed = nextEdition === 'joinin' ? 'joinin' : 'pep';
  const saved = saveSettings({ edition: ed });
  state.edition = saved.edition;
  const activeUnits = getActiveUnits();
  if (!activeUnits.some((u) => u.id === state.selectedUnitId)) {
    const semTarget = state.semester === 'stickers' ? 'g3s1' : state.semester;
    const matched = activeUnits.find((u) => u.grade === semTarget) || activeUnits[0];
    if (matched) state.selectedUnitId = matched.id;
  }
  renderHome();
}

function getSelectedUnit() {
  const activeUnits = getActiveUnits();
  return (
    activeUnits.find((u) => u.id === state.selectedUnitId) ||
    activeUnits.find((u) => u.grade === state.semester) ||
    activeUnits[0]
  );
}

function renderCurriculumBar() {
  document.querySelectorAll('.edition-btn').forEach((btn) => {
    const active = btn.dataset.edition === state.edition;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const climb = getClimbState(state.edition);
  if (els.climbTierLabel) {
    els.climbTierLabel.textContent = `3→6 阶梯爬坡 · 第 ${climb.tier + 1}/${climb.maxTier + 1} 阶 ${climb.short}`;
  }
  if (els.climbHintText) {
    els.climbHintText.textContent = climb.modeHint;
  }
  if (els.climbStepTrack) {
    els.climbStepTrack.textContent = '';
    CLIMB_TIERS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const unlocked = item.tier <= climb.bestTier;
      const isCur = item.tier === climb.tier;
      const cleared = item.tier < climb.bestTier || (item.tier === climb.maxTier && climb.wins > 0 && climb.bestTier === climb.maxTier);
      btn.className = `climb-step-dot ${isCur ? 'is-current' : ''} ${cleared ? 'is-cleared' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}`.trim();
      btn.textContent = item.short;
      btn.title = unlocked
        ? `${item.title}（${item.modeHint}）· 点击切换挑战此阶`
        : `${item.title} · 通关前一阶（准确率≥80%）解锁`;
      btn.disabled = !unlocked;
      btn.dataset.climbTier = String(item.tier);
      btn.addEventListener('click', () => {
        audio.unlock();
        audio.playSfx('click');
        setClimbTier(item.tier, state.edition);
        renderHome();
      });
      els.climbStepTrack.appendChild(btn);
    });
  }
}

function renderHome() {
  const activeUnits = getActiveUnits();
  const editionMeta = getEditionMeta(state.edition);
  const unlockedStickers = getUnlockedStickers(state.edition);
  const wrongWords = getWrongWords(null, state.edition);
  const favoriteWords = getFavoriteWords();
  const customWords = getCustomWords();
  const todayWords = getTodayWordsCountSafe();
  const currentUnit = getSelectedUnit();

  if (els.homeTodayCount) els.homeTodayCount.textContent = String(todayWords);
  if (els.homeStickerCount) {
    els.homeStickerCount.textContent = `${unlockedStickers.length}/${activeUnits.length}`;
  }
  if (els.stickersTabCount) {
    els.stickersTabCount.textContent = `${unlockedStickers.length}/${activeUnits.length}`;
  }

  if (els.tabWrongBadge) {
    els.tabWrongBadge.textContent = String(wrongWords.length);
    els.tabWrongBadge.classList.toggle('hidden', wrongWords.length === 0);
  }

  if (els.lobbyCurrentUnit && currentUnit) {
    const semShort = getSemesterShort(currentUnit.grade);
    els.lobbyCurrentUnit.textContent = `${editionMeta.name} · ${semShort} ${currentUnit.unitLabel} · ${currentUnit.title}`;
  }

  if (els.quickStartSub && currentUnit) {
    const semShort = getSemesterShort(currentUnit.grade);
    els.quickStartSub.textContent = `${editionMeta.name} · ${semShort} ${currentUnit.unitLabel} · ${state.roundSize}词`;
  }

  if (els.unitsEditionHint) {
    els.unitsEditionHint.textContent = `${editionMeta.shortLabel} · 共 ${activeUnits.length} 关 ${getActiveWords().length} 词`;
  }

  if (els.lobbyWrongStatus && els.lobbyWrongCta) {
    if (wrongWords.length > 0) {
      els.lobbyWrongStatus.textContent = `FSRS 待巩固 ${wrongWords.length} 词 · 收藏 ${favoriteWords.length} 词`;
      els.lobbyWrongCta.textContent = '直接开练 →';
    } else {
      els.lobbyWrongStatus.textContent = `当前零错词 · 收藏 ${favoriteWords.length} 词`;
      els.lobbyWrongCta.textContent = '管理词单 →';
    }
  }

  // 模式海报卡 & 难度 & 轮次词数 & 年级 Tab 高亮
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
  document.querySelectorAll('.difficulty-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.difficulty === state.difficulty);
  });
  document.querySelectorAll('.round-size-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.roundSize) === state.roundSize);
  });
  document.querySelectorAll('.grade-tab').forEach((tab) => {
    const sem = tab.dataset.semester;
    const active = sem === state.semester;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
    if (sem && sem !== 'stickers') {
      const cntEl = tab.querySelector('.tab-count');
      if (cntEl) {
        const cnt = activeUnits.filter((u) => u.grade === sem).length;
        cntEl.textContent = `${cnt}`;
      }
    }
  });

  renderCurriculumBar();
  renderUnitsOrStickers(unlockedStickers);
  renderBossTab();
  renderWrongAndFavoritesTab(wrongWords, favoriteWords, customWords);
  renderArsenalTab();
  syncProfileUI();
  updateEyeTimersUI();
  syncAudioButtons();
}

function renderUnitsOrStickers(unlockedStickers) {
  const showStickers = state.semester === 'stickers';
  if (els.unitGrid) els.unitGrid.classList.toggle('hidden', showStickers);
  if (els.stickerGallery) els.stickerGallery.classList.toggle('hidden', !showStickers);

  if (els.unitsSubtabTip) {
    els.unitsSubtabTip.textContent = showStickers
      ? '通关每个单元的 Boss 关卡即可点亮对应潮玩徽章'
      : '选择任一竞技场关卡，击败守关 Boss 解锁专属潮玩贴纸';
  }

  if (showStickers) {
    renderStickersTab(unlockedStickers);
  } else {
    renderUnitGrid();
  }
}

function renderUnitGrid() {
  if (!els.unitGrid) return;
  els.unitGrid.textContent = '';

  const semesterUnits = getActiveUnits().filter((u) => u.grade === state.semester);

  for (const unit of semesterUnits) {
    const prog = getUnitProgress(unit.id);
    const pct = prog.total > 0 ? Math.round((prog.mastered / prog.total) * 100) : 0;
    const isSelected = unit.id === state.selectedUnitId;

    const card = document.createElement('article');
    card.className = `unit-card ${isSelected ? 'is-selected' : ''}`;

    const top = document.createElement('div');
    top.className = 'unit-top';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'unit-title-wrap';

    const iconBox = document.createElement('div');
    iconBox.className = 'unit-icon';
    iconBox.appendChild(createSvgIcon('crest', 'ui-ico-lg', unit.themeColor || '#00E5FF'));

    const titleCopy = document.createElement('div');
    const code = document.createElement('div');
    code.className = 'unit-code';
    code.textContent = `${unit.gradeLabel} · ${unit.unitLabel}`;

    const h3 = document.createElement('h3');
    h3.className = 'unit-name';
    h3.textContent = unit.title;

    const sub = document.createElement('p');
    sub.className = 'unit-cn';
    sub.textContent = `共 ${prog.total} 个核心单词`;

    titleCopy.append(code, h3, sub);
    titleWrap.append(iconBox, titleCopy);

    const stickerBadge = document.createElement('span');
    stickerBadge.className = `unit-sticker-badge ${prog.stickerUnlocked ? 'unlocked' : 'locked'}`;
    stickerBadge.appendChild(createSvgIcon(prog.stickerUnlocked ? 'star' : 'lock', 'ui-ico-sm'));
    const badgeLabel = document.createElement('span');
    badgeLabel.textContent = unit.sticker?.name || (prog.stickerUnlocked ? '已解锁' : '未解锁');
    stickerBadge.appendChild(badgeLabel);

    top.append(titleWrap, stickerBadge);

    const metaRow = document.createElement('div');
    metaRow.className = 'unit-meta-row';

    const masteryText = document.createElement('span');
    masteryText.textContent = `已掌握 ${prog.mastered}/${prog.total} 词 (${pct}%)`;

    const bossTag = document.createElement('span');
    bossTag.className = 'boss-tag';
    bossTag.textContent = `Boss: ${unit.bossName || 'DJ 墨水大魔王'}`;

    metaRow.append(masteryText, bossTag);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    fill.style.width = `${pct}%`;
    track.appendChild(fill);

    const footer = document.createElement('div');
    footer.className = 'unit-footer';

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'unit-select-btn';
    selectBtn.textContent = isSelected ? '当前出战' : '设为出战';
    selectBtn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      state.selectedUnitId = unit.id;
      renderHome();
    });

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'unit-start-btn';
    startBtn.appendChild(createSvgIcon('play', 'ui-ico-sm'));
    const startLabel = document.createElement('span');
    startLabel.textContent = prog.wrongCount > 0 ? `出战本关（含 ${prog.wrongCount} 待巩固）` : '出战本关';
    startBtn.appendChild(startLabel);
    startBtn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      state.selectedUnitId = unit.id;
      startUnitRound(unit.id, false);
    });

    footer.append(selectBtn, startBtn);
    card.append(top, metaRow, track, footer);
    els.unitGrid.appendChild(card);
  }
}

function renderStickersTab(unlockedStickers) {
  if (!els.stickerGallery) return;
  const unlockedMap = new Map(unlockedStickers.map((s) => [s.unitId, s]));
  els.stickerGallery.textContent = '';

  for (const unit of getActiveUnits()) {
    const rec = unlockedMap.get(unit.id);
    const cell = document.createElement('div');
    cell.className = `sticker-cell ${rec ? 'unlocked' : 'locked'}`;

    const crestBox = document.createElement('div');
    crestBox.className = 'sticker-crest-box';
    crestBox.appendChild(
      createSvgIcon('crest', 'ui-ico-lg', rec ? unit.themeColor || '#C6FF00' : '#94A3B8')
    );

    const name = document.createElement('div');
    name.className = 'sticker-cell-name';
    name.textContent = unit.sticker?.name || unit.title;

    const unitText = document.createElement('div');
    unitText.className = 'sticker-cell-unit';
    if (rec) {
      const starsRow = document.createElement('span');
      starsRow.className = 'sticker-stars-row';
      for (let i = 0; i < 3; i++) {
        starsRow.appendChild(createSvgIcon(i < rec.bestStars ? 'star' : 'star-empty', 'ui-ico-sm'));
      }
      const txt = document.createElement('span');
      txt.textContent = '已收集';
      unitText.append(starsRow, txt);
    } else {
      unitText.appendChild(createSvgIcon('lock', 'ui-ico-sm'));
      const txt = document.createElement('span');
      txt.textContent = `通关 ${unit.unitLabel} 解锁`;
      unitText.appendChild(txt);
    }

    cell.append(crestBox, name, unitText);
    els.stickerGallery.appendChild(cell);
  }
}

function renderBossTab() {
  document.querySelectorAll('.boss-select-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.bossSkin === state.selectedBossSkin);
  });
  document.querySelectorAll('.boss-tier-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.bossTier) === state.bossTier);
  });
  document.querySelectorAll('.boss-mode-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.bossMode === state.mode);
  });

  const bossProf = BOSS_PROFILES[state.selectedBossSkin] || BOSS_PROFILES.boss_dj;
  if (els.bossShowcaseTitle) els.bossShowcaseTitle.textContent = bossProf.title;
  if (els.bossShowcaseImg) {
    els.bossShowcaseImg.src = bossProf.img;
    els.bossShowcaseImg.alt = bossProf.name;
    els.bossShowcaseImg.style.display = '';
  }
  if (els.bossShowcaseTip) els.bossShowcaseTip.textContent = bossProf.tip;

  if (els.bossTrialSummary) {
    const tierName =
      state.bossTier === 40 ? '极限试炼' : state.bossTier === 25 ? '精英试炼' : '标准试炼';
    const modeName =
      state.mode === 'mixed'
        ? '混合突击'
        : state.mode === 'spelling'
          ? '键盘拼写'
          : state.mode === 'phonics'
            ? '自然拼读'
            : '听音选词';
    const diffName = getDifficultyConfig().label;
    els.bossTrialSummary.textContent = `当前配置：${bossProf.name} · ${tierName}（${state.bossTier} 词）· ${diffName}难度 · ${modeName}`;
  }
}

function speakWordWithFeedback(wordText, btnEl = null) {
  if (!wordText) return;
  audio.unlock();
  if (btnEl) btnEl.classList.add('is-speaking');
  audio.speakWord(wordText, {
    onEnd: () => {
      if (btnEl) btnEl.classList.remove('is-speaking');
    },
  });
}

function createWordListCard(word, extraText, onFavChanged) {
  const item = document.createElement('div');
  item.className = 'wrong-word-card';

  const main = document.createElement('div');
  main.className = 'wrong-word-main';

  const en = document.createElement('span');
  en.className = 'wrong-word-en';
  en.textContent = word.en;

  const meta = document.createElement('span');
  meta.className = 'wrong-word-meta';
  meta.textContent = extraText;

  main.append(en, meta);

  const actions = document.createElement('div');
  actions.className = 'word-card-actions';

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  const faved = isFavorite(word.id);
  favBtn.className = `word-fav-btn ${faved ? 'active' : ''}`;
  favBtn.title = faved ? '取消收藏' : '收藏此词';
  favBtn.setAttribute('aria-label', faved ? `取消收藏 ${word.en}` : `收藏 ${word.en}`);
  favBtn.appendChild(createSvgIcon(faved ? 'star' : 'star-empty', 'ui-ico-sm'));
  favBtn.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    toggleFavorite(word.id);
    if (typeof onFavChanged === 'function') onFavChanged();
  });

  const speakBtn = document.createElement('button');
  speakBtn.type = 'button';
  speakBtn.className = 'word-speak-btn';
  speakBtn.title = `听 ${word.en} 发音`;
  speakBtn.setAttribute('aria-label', `听 ${word.en} 发音`);
  speakBtn.appendChild(createSvgIcon('speaker', 'ui-ico'));
  speakBtn.addEventListener('click', () => {
    speakWordWithFeedback(word.en, speakBtn);
  });

  actions.append(favBtn, speakBtn);
  item.append(main, actions);
  return item;
}

function renderWrongAndFavoritesTab(wrongWords, favoriteWords, customWords) {
  if (els.wrongCountNum) els.wrongCountNum.textContent = String(wrongWords.length);
  if (els.favCountNum) els.favCountNum.textContent = String(favoriteWords.length);
  if (els.customCountNum) els.customCountNum.textContent = String(customWords.length);

  document.querySelectorAll('.wrong-subtab').forEach((btn) => {
    const active = btn.dataset.wrongSubtab === state.wrongSubTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  if (els.subpanelWrong) els.subpanelWrong.classList.toggle('hidden', state.wrongSubTab !== 'wrong');
  if (els.subpanelFavorites) els.subpanelFavorites.classList.toggle('hidden', state.wrongSubTab !== 'favorites');
  if (els.subpanelCustom) els.subpanelCustom.classList.toggle('hidden', state.wrongSubTab !== 'custom');

  if (els.btnReviewWrong) {
    els.btnReviewWrong.classList.toggle('hidden', state.wrongSubTab !== 'wrong');
    els.btnReviewWrong.disabled = wrongWords.length === 0;
  }
  if (els.btnReviewFav) {
    els.btnReviewFav.classList.toggle('hidden', state.wrongSubTab !== 'favorites');
    els.btnReviewFav.disabled = favoriteWords.length === 0;
  }

  // 1. 错词特训列表
  if (els.wrongWordList) {
    els.wrongWordList.textContent = '';
    if (wrongWords.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wrong-empty-box';
      empty.textContent = '当前没有 FSRS 待巩固错词，继续保持高命中率！';
      els.wrongWordList.appendChild(empty);
    } else {
      for (const word of wrongWords) {
        const cardState = getCardState(word.id);
        els.wrongWordList.appendChild(
          createWordListCard(
            word,
            `${word.zh} ${word.phonetic || ''} · 失误 ${cardState.wrongCount} 次`,
            () => renderHome()
          )
        );
      }
    }
  }

  // 2. 我的收藏词列表
  if (els.favWordList) {
    els.favWordList.textContent = '';
    if (favoriteWords.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wrong-empty-box';
      empty.textContent = '还没有收藏单词，在战斗题卡或结算清单点击小星星即可收藏！';
      els.favWordList.appendChild(empty);
    } else {
      for (const word of favoriteWords) {
        els.favWordList.appendChild(
          createWordListCard(
            word,
            `${word.zh} ${word.phonetic || ''}`,
            () => renderHome()
          )
        );
      }
    }
  }

  // 3. 自定义词表回显
  if (els.customWordsStatus) {
    els.customWordsStatus.textContent = `已保存 ${customWords.length} 词`;
  }
  if (els.customWordsInput && document.activeElement !== els.customWordsInput && !els.customWordsInput.value && customWords.length > 0) {
    els.customWordsInput.value = customWords.map((w) => `${w.en},${w.zh}`).join('\n');
  }
}

function ensureArsenalStage() {
  if (!arsenalStage && els.arsenalPreviewCanvas) {
    arsenalStage = new VfxStage(els.arsenalPreviewCanvas);
    arsenalStage.setWeaponStyle(getArsenal().weapon);
  }
}

let arsenalDemoTimer = null;

function fireArsenalDemo(weapon, opts = {}) {
  ensureArsenalStage();
  const fallbackWeapon = WEAPONS.find((w) => w.id === state.arsenalPreviewWeaponId) || getArsenal().weapon;
  const targetWeapon = weapon || fallbackWeapon;
  if (!targetWeapon) return;
  state.arsenalPreviewWeaponId = targetWeapon.id;

  if (els.arsenalPreviewName) els.arsenalPreviewName.textContent = targetWeapon.name;
  if (els.arsenalPreviewFx) els.arsenalPreviewFx.textContent = targetWeapon.desc;

  if (els.arsenalGrid) {
    els.arsenalGrid.querySelectorAll('.weapon-card').forEach((cardEl) => {
      cardEl.classList.toggle('is-previewing', cardEl.dataset.weaponId === targetWeapon.id);
    });
  }

  const runFire = () => {
    audio.playBubbleLaunch(targetWeapon.id);
    if (arsenalStage) {
      requestAnimationFrame(() => {
        arsenalStage.resize();
        arsenalStage.playWeaponDemo(targetWeapon);
      });
    }
  };

  if (arsenalDemoTimer) {
    clearTimeout(arsenalDemoTimer);
    arsenalDemoTimer = null;
  }

  const previewBar = els.arsenalPreviewCanvas?.closest('.arsenal-preview-bar');
  const scrollWrap = document.querySelector('.home-stage');
  let needScroll = false;
  if (previewBar && scrollWrap && opts.autoScroll !== false) {
    const pRect = previewBar.getBoundingClientRect();
    const sRect = scrollWrap.getBoundingClientRect();
    if (pRect.top < sRect.top - 4 || pRect.bottom > sRect.bottom + 4) {
      needScroll = true;
    }
  }

  if (needScroll && previewBar) {
    previewBar.scrollIntoView({ behavior: 'smooth', block: 'start' });
    arsenalDemoTimer = setTimeout(() => {
      arsenalDemoTimer = null;
      runFire();
    }, 320);
  } else {
    runFire();
  }
}

function renderArsenalTab() {
  const arsenal = getArsenal();
  const previewWeapon = WEAPONS.find((w) => w.id === state.arsenalPreviewWeaponId) || arsenal.weapon;
  if (!state.arsenalPreviewWeaponId && arsenal.weapon) {
    state.arsenalPreviewWeaponId = arsenal.weapon.id;
  }
  if (els.arsenalCoins) els.arsenalCoins.textContent = String(arsenal.coins);
  if (els.arsenalEquippedName) els.arsenalEquippedName.textContent = arsenal.weapon.name;
  if (els.arsenalPreviewName) els.arsenalPreviewName.textContent = previewWeapon.name;
  if (els.arsenalPreviewFx) els.arsenalPreviewFx.textContent = previewWeapon.desc;
  if (!els.arsenalGrid) return;

  els.arsenalGrid.textContent = '';
  for (const weapon of WEAPONS) {
    const owned = arsenal.owned.includes(weapon.id);
    const equipped = arsenal.equipped === weapon.id;
    const isPreviewing = previewWeapon.id === weapon.id;

    const card = document.createElement('article');
    card.className = `weapon-card ${equipped ? 'is-equipped' : ''} ${isPreviewing ? 'is-previewing' : ''}`.trim();
    card.dataset.weaponId = weapon.id;

    const top = document.createElement('div');
    top.className = 'weapon-card-top';

    const preview = document.createElement('div');
    preview.className = 'weapon-gun-preview';
    preview.appendChild(createWeaponSvg(weapon.colors, weapon.id));

    const info = document.createElement('div');
    info.className = 'weapon-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'weapon-title-row';

    const name = document.createElement('h3');
    name.className = 'weapon-name';
    name.textContent = weapon.name;

    const tag = document.createElement('span');
    tag.className = 'weapon-tag';
    tag.textContent = weapon.tag;

    titleRow.append(name, tag);

    const desc = document.createElement('p');
    desc.className = 'weapon-desc';
    desc.textContent = weapon.desc;

    info.append(titleRow, desc);
    top.append(preview, info);

    const trail = document.createElement('div');
    trail.className = 'weapon-trail-preview';
    const stops = weapon.colors.length >= 2 ? weapon.colors.join(', ') : `${weapon.colors[0]}, ${weapon.colors[0]}`;
    trail.style.background = `linear-gradient(90deg, ${stops})`;

    const footer = document.createElement('div');
    footer.className = 'weapon-card-footer';

    const priceBadge = document.createElement('span');
    priceBadge.className = 'weapon-price-badge';
    if (owned) {
      priceBadge.appendChild(createSvgIcon('check', 'ui-ico-sm', '#15803D'));
      const txt = document.createElement('span');
      txt.textContent = equipped ? '当前已装备' : '已解锁';
      priceBadge.appendChild(txt);
    } else {
      priceBadge.appendChild(createSvgIcon('coin', 'ui-ico-sm'));
      const txt = document.createElement('span');
      txt.textContent = `${weapon.price} 星币`;
      priceBadge.appendChild(txt);
    }

    const demoBtn = document.createElement('button');
    demoBtn.type = 'button';
    demoBtn.className = 'weapon-demo-btn';
    demoBtn.textContent = '试射';
    demoBtn.addEventListener('click', () => {
      audio.unlock();
      fireArsenalDemo(weapon);
    });

    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    if (equipped) {
      actionBtn.className = 'weapon-action-btn is-equipped';
      actionBtn.textContent = '已装备';
      actionBtn.disabled = true;
    } else if (owned) {
      actionBtn.className = 'weapon-action-btn';
      actionBtn.textContent = '装备水枪';
    } else {
      actionBtn.className = 'weapon-action-btn is-buy';
      actionBtn.textContent = `花费 ${weapon.price} 星币解锁`;
      actionBtn.disabled = arsenal.coins < weapon.price;
    }

    actionBtn.addEventListener('click', () => {
      audio.unlock();
      const res = buyOrEquipWeapon(weapon.id);
      if (res.ok) {
        audio.playSfx(res.reason === 'purchased' ? 'success' : 'click');
        state.arsenalPreviewWeaponId = res.arsenal.weapon.id;
        if (stage) stage.setWeaponStyle(res.arsenal.weapon);
        renderHome();
        fireArsenalDemo(res.arsenal.weapon);
      } else {
        audio.playSfx('error');
      }
    });

    const rightActions = document.createElement('div');
    rightActions.className = 'weapon-card-actions';
    rightActions.append(demoBtn, actionBtn);

    footer.append(priceBadge, rightActions);
    card.append(top, trail, footer);
    els.arsenalGrid.appendChild(card);
  }
}

/* =========================================================
   战斗回合管理
   ========================================================= */

function ensureStage() {
  if (!stage && els.battleCanvas) {
    stage = new VfxStage(els.battleCanvas, {
      onHpTrailTick: (hp, hpTrail, maxHp) => {
        syncEnemyHpBar(hp, hpTrail, maxHp);
      },
      onBossSneeze: () => {
        if (state.screen !== 'battle' || !isCurrentBoss()) return;
        const line = pickRandom(BOSS_LINES?.sneeze) || 'DJ 墨水大魔王喷出墨雾，看准字母继续射！';
        setTeacherLine(line);
      },
    });
    stage.setWeaponStyle(getArsenal().weapon);
  }
}

function makeEncounter(archetype, hp, unit, opts = {}) {
  const safeHp = Math.max(1, hp);
  const seq = Number(opts.seq) || 0;
  if (archetype === 'boss') {
    const bossSkin = opts.bossSkinOverride || getBossSkinForUnit(unit);
    const bossProf = BOSS_PROFILES[bossSkin] || BOSS_PROFILES.boss_dj;
    const displayName = opts.bossSkinOverride
      ? bossProf.name
      : unit?.bossName || bossProf.name;
    return {
      enemyType: 'boss',
      archetype: 'boss',
      skin: bossProf.skin,
      name: `${displayName} · Boss`,
      maxHp: safeHp,
      hp: safeHp,
      rhythmMult: 1.0,
      coinBonus: 8,
    };
  }
  if (archetype === 'elite') {
    return {
      enemyType: 'slime',
      archetype: 'elite',
      skin: 'enemy_bot',
      name: '双盾铁甲机器人 [ELITE]',
      maxHp: safeHp,
      hp: safeHp,
      rhythmMult: 0.9,
      coinBonus: 4,
    };
  }
  if (archetype === 'raider') {
    return {
      enemyType: 'slime',
      archetype: 'raider',
      skin: 'enemy_skate',
      name: '霓虹滑板小子 [SPEED]',
      maxHp: safeHp,
      hp: safeHp,
      rhythmMult: 0.74,
      coinBonus: 6,
    };
  }
  const useJelly = seq % 2 === 1 || (unit && (unit.id.endsWith('u2') || unit.id.endsWith('u4')));
  return {
    enemyType: 'slime',
    archetype: 'normal',
    skin: useJelly ? 'enemy_jelly' : 'slime',
    name: useJelly ? '弹簧果冻怪' : '街头涂鸦小恶魔',
    maxHp: safeHp,
    hp: safeHp,
    rhythmMult: 1.0,
    coinBonus: 0,
  };
}

function buildEncounterPlan(totalWords, isBossTrial, unit) {
  const n = Math.max(1, Number(totalWords) || 1);
  if (isBossTrial) {
    return [makeEncounter('boss', n, unit, { bossSkinOverride: state.selectedBossSkin })];
  }
  if (n === 5) {
    return [
      makeEncounter('normal', 1, unit, { seq: 0 }),
      makeEncounter('elite', 2, unit, { seq: 1 }),
      makeEncounter('boss', 2, unit, { seq: 2 }),
    ];
  }
  if (n === 10) {
    return [
      makeEncounter('normal', 1, unit, { seq: 0 }),
      makeEncounter('elite', 2, unit, { seq: 1 }),
      makeEncounter('raider', 1, unit, { seq: 2 }),
      makeEncounter('normal', 1, unit, { seq: 3 }),
      makeEncounter('elite', 2, unit, { seq: 4 }),
      makeEncounter('boss', 3, unit, { seq: 5 }),
    ];
  }
  if (n === 15) {
    return [
      makeEncounter('normal', 1, unit, { seq: 0 }),
      makeEncounter('elite', 2, unit, { seq: 1 }),
      makeEncounter('raider', 1, unit, { seq: 2 }),
      makeEncounter('normal', 1, unit, { seq: 3 }),
      makeEncounter('elite', 2, unit, { seq: 4 }),
      makeEncounter('raider', 1, unit, { seq: 5 }),
      makeEncounter('elite', 2, unit, { seq: 6 }),
      makeEncounter('boss', 5, unit, { seq: 7 }),
    ];
  }
  if (n <= 4) {
    const plan = [];
    for (let i = 0; i < n; i++) {
      plan.push(makeEncounter(i === n - 1 ? 'elite' : 'normal', 1, unit, { seq: i }));
    }
    return plan;
  }

  const bossHp = Math.min(4, Math.max(2, Math.floor(n * 0.3)));
  let rem = n - bossHp;
  const plan = [];
  const pattern = ['normal', 'elite', 'raider'];
  let idx = 0;
  while (rem > 0) {
    const arch = pattern[idx % pattern.length];
    const hp = arch === 'elite' && rem >= 2 ? 2 : 1;
    plan.push(makeEncounter(arch, hp, unit, { seq: idx }));
    rem -= hp;
    idx += 1;
  }
  plan.push(makeEncounter('boss', bossHp, unit, { seq: idx }));
  return plan;
}

function getCurrentWord() {
  return state.roundWords[state.wordIndex] || null;
}

function getCurrentEncounter() {
  if (!state.encounters || state.encounters.length === 0) return null;
  return state.encounters[state.encounterIndex] || state.encounters[state.encounters.length - 1] || null;
}

function isCurrentBoss() {
  if (state.isBossTrial) return true;
  return getCurrentEncounter()?.enemyType === 'boss';
}

function getEffectiveMode() {
  if (state.isClimbMode) {
    const enc = getCurrentEncounter();
    const t = state.climbTier;
    if (t <= 1) {
      if (enc?.enemyType === 'boss' && state.wordIndex % 2 === 1) return 'phonics';
      return 'choice';
    }
    if (t <= 3) {
      if (enc?.archetype === 'raider' || enc?.enemyType === 'boss') return 'phonics';
      return state.wordIndex % 3 === 2 ? 'phonics' : 'choice';
    }
    if (t <= 5) {
      if (enc?.enemyType === 'boss' && enc.hp <= 1) return 'spelling';
      if (enc?.archetype === 'raider' || enc?.archetype === 'elite') return 'phonics';
      return state.wordIndex % 3 === 1 ? 'phonics' : 'choice';
    }
    if (enc?.enemyType === 'boss' || state.wordIndex % 4 === 3) return 'spelling';
    return state.wordIndex % 2 === 1 ? 'phonics' : 'choice';
  }
  if (state.mode !== 'mixed') return state.mode;
  const enc = getCurrentEncounter();
  if (state.isBossTrial) {
    if (state.wordIndex % 3 === 2) return 'spelling';
    return state.wordIndex % 2 === 1 ? 'phonics' : 'choice';
  }
  if (!enc || enc.archetype === 'normal') return 'choice';
  if (enc.archetype === 'elite') {
    return enc.hp === enc.maxHp ? 'choice' : 'phonics';
  }
  if (enc.archetype === 'raider') return 'phonics';
  if (enc.hp <= 1 || state.wordIndex % 3 === 2) return 'spelling';
  return enc.hp % 2 === 0 ? 'choice' : 'phonics';
}

function getTotalEncounters() {
  if (state.isBossTrial) return state.roundWords.length;
  return Math.max(1, state.encounters.length);
}

function getCurrentEncounterNumber() {
  if (state.isBossTrial) return state.wordIndex + 1;
  return Math.min(getTotalEncounters(), state.encounterIndex + 1);
}

function startUnitRound(unitId, wrongOnly = false) {
  clearPendingTimers();
  const selected = selectRoundWords(unitId, state.roundSize, { wrongOnly, edition: state.edition });
  if (!selected || selected.length === 0) return;
  beginRound({
    unitId,
    isWrongOnlyMode: wrongOnly,
    isBossTrial: false,
    isClimbMode: false,
    words: selected,
  });
}

function startCustomWrongRound(wordsList, title = '错词特训') {
  clearPendingTimers();
  if (!wordsList || wordsList.length === 0) return;
  beginRound({
    unitId: null,
    customTitle: title,
    isWrongOnlyMode: true,
    isBossTrial: false,
    isClimbMode: false,
    words: wordsList.slice(0, state.roundSize),
  });
}

function startCustomWordsRound(wordsList, title = '自定义词表') {
  clearPendingTimers();
  if (!wordsList || wordsList.length === 0) return;
  beginRound({
    unitId: null,
    customTitle: title,
    isWrongOnlyMode: false,
    isBossTrial: false,
    isClimbMode: false,
    words: wordsList,
  });
}

function startBossTrial(tier = state.bossTier) {
  clearPendingTimers();
  const count = Math.max(10, Number(tier) || 15);
  state.bossTier = count;
  const words = selectRoundWords(null, count, { wrongOnly: false, edition: state.edition });
  if (!words || words.length === 0) return;
  beginRound({
    unitId: null,
    customTitle: `Boss 试炼 (${count}词)`,
    isWrongOnlyMode: false,
    isBossTrial: true,
    isClimbMode: false,
    words: shuffleArray(words),
  });
}

function startClimbRound(tierOverride = null) {
  clearPendingTimers();
  const climb = getClimbState(state.edition);
  const targetTier =
    tierOverride !== null && tierOverride !== undefined
      ? Math.max(0, Math.min(CLIMB_TIERS.length - 1, Number(tierOverride) || 0))
      : climb.tier;
  const tierMeta = CLIMB_TIERS[targetTier] || CLIMB_TIERS[0];
  const words = selectClimbWords(targetTier, state.roundSize, state.edition);
  if (!words || words.length === 0) return;
  const edMeta = getEditionMeta(state.edition);
  beginRound({
    unitId: null,
    customTitle: `${edMeta.name} 阶梯爬坡 · 第${targetTier + 1}阶 (${tierMeta.short})`,
    isWrongOnlyMode: false,
    isBossTrial: false,
    isClimbMode: true,
    climbTier: targetTier,
    words,
  });
}

function beginRound({
  unitId,
  customTitle = '',
  isWrongOnlyMode = false,
  isBossTrial = false,
  isClimbMode = false,
  climbTier = 0,
  words,
}) {
  ensureStage();
  state.unitId = unitId;
  state.customTitle = customTitle;
  state.isWrongOnlyMode = isWrongOnlyMode;
  state.isBossTrial = isBossTrial;
  state.isClimbMode = Boolean(isClimbMode);
  state.climbTier = Number(climbTier) || 0;
  state.climbResult = null;
  state.bossPhase = 1;
  state.interrupts = 0;

  state.roundWords = words;
  state.wordIndex = 0;

  state.heroHp = 100;
  state.heroMaxHp = 100;
  state.lowHpAlerted = false;
  state.lastDefeated = false;
  state.showCnHint = state.difficulty !== 'hard';

  const unit = unitId ? getUnitById(unitId) : null;
  state.encounters = buildEncounterPlan(words.length, isBossTrial, unit);
  state.encounterIndex = 0;

  state.enemyRhythm = getCurrentRhythmMax();
  state.enemyRhythmPaused = 0;

  state.combo = 0;
  state.maxCombo = 0;
  state.ultCharge = 0;
  state.hasShield = false;
  state.isAnimatingShot = false;

  state.roundHitsCount = 0;
  state.roundXpEarned = 0;
  state.roundCoinsEarned = 0;
  state.roundLeveledUp = false;

  state.roundResults = new Map();
  state.roundWrongWords = [];

  for (const w of words) {
    state.roundResults.set(w.id, {
      word: w,
      firstTryRight: true,
      wrongAttempts: 0,
    });
  }

  const bossEnc = state.encounters.find((e) => e.enemyType === 'boss');
  if (isBossTrial) {
    state.bossStartIndex = 0;
    state.bossMaxHp = words.length;
    state.bossHp = words.length;
  } else if (bossEnc) {
    state.bossStartIndex = words.length - bossEnc.maxHp;
    state.bossMaxHp = bossEnc.maxHp;
    state.bossHp = bossEnc.hp;
  } else {
    state.bossStartIndex = words.length + 1;
    state.bossMaxHp = 0;
    state.bossHp = 0;
  }

  if (stage) {
    stage.resetArenaInk();
    stage.setWeaponStyle(getArsenal().weapon);
    stage.setHeroHp(state.heroHp, state.heroMaxHp);
  }

  if (els.battleUnitLabel) {
    const edMeta = getEditionMeta(state.edition);
    if (isBossTrial) {
      els.battleUnitLabel.textContent = `Boss 试炼 · ${edMeta.name} / 阶段 Ⅰ · ${words.length}词`;
    } else if (unit) {
      const semShort = getSemesterShort(unit.grade);
      els.battleUnitLabel.textContent = `${edMeta.name} / ${semShort} ${unit.unitLabel}`;
    } else {
      els.battleUnitLabel.textContent = `${customTitle || '错词特训'}`;
    }
  }

  switchScreen('battle');
  syncProfileUI();
  loadCurrentQuestion(true);
}

function syncBountyPill() {
  if (!els.bountyPill) return;
  const isBlind = !state.showCnHint;
  els.bountyPill.classList.toggle('hidden', !isBlind);
}

function loadCurrentQuestion(isEncounterStart = false) {
  const word = getCurrentWord();
  const enc = getCurrentEncounter();
  if (!word || !enc) {
    finishRound({ defeated: false });
    return;
  }

  const effMode = getEffectiveMode();
  if (state.difficulty === 'hard') {
    state.showCnHint = false;
  } else if (state.isClimbMode && state.climbTier >= 4) {
    state.showCnHint = !(effMode === 'choice' && (enc.archetype === 'elite' || enc.archetype === 'boss'));
  } else if (state.mode === 'mixed') {
    state.showCnHint = !(effMode === 'choice' && (enc.archetype === 'elite' || enc.archetype === 'boss'));
  }

  const rhythmMax = getCurrentRhythmMax();
  state.questionStartedAt = performance.now();
  state.currentWordWrongOnce = false;
  state.currentWordUsedHint = false;
  state.isAnimatingShot = false;
  state.enemyRhythm = rhythmMax;
  state.enemyRhythmPaused = 0;

  if (els.correctionBox) els.correctionBox.classList.add('hidden');
  if (els.promptModeLabel) {
    const prefix = state.isClimbMode
      ? `第${state.climbTier + 1}阶爬坡 · `
      : state.mode === 'mixed'
        ? '混合突击 · '
        : '目标情报 / ';
    const modeTag =
      effMode === 'spelling'
        ? '键盘拼写'
        : effMode === 'phonics'
          ? '自然拼读'
          : !state.showCnHint
            ? '盲听选词'
            : '听音选词';
    els.promptModeLabel.textContent = `${prefix}${modeTag}`;
  }
  if (els.promptCn) {
    els.promptCn.textContent = word.zh;
    els.promptCn.classList.toggle('hidden', !state.showCnHint);
  }
  if (els.btnToggleCn) {
    els.btnToggleCn.classList.toggle('active', state.showCnHint);
    const lbl = els.btnToggleCn.querySelector('span');
    if (lbl) lbl.textContent = state.showCnHint ? '隐藏中文' : '看中文';
  }
  syncBountyPill();
  syncPromptFavoriteBtn(word);
  updateActionGuide(word);

  if (els.promptEmoji) els.promptEmoji.textContent = word.emoji || '';
  if (els.promptPhonetic) els.promptPhonetic.textContent = word.phonetic || '';

  const isBoss = enc.enemyType === 'boss';
  if (els.bossBanner) {
    els.bossBanner.classList.toggle('hidden', !isBoss);
  }

  if (stage) {
    if (isEncounterStart) {
      stage.setEncounter({
        enemyType: enc.enemyType,
        enemyArchetype: enc.archetype,
        enemySkin: enc.skin,
        enemyName: enc.name,
        maxHp: enc.maxHp,
        hp: enc.hp,
        combo: state.combo,
        hasShield: state.hasShield,
      });

      if (isBoss) {
        if (state.isBossTrial) {
          stage.playBossPhaseBanner(1, '阶段 Ⅰ · 狂躁前奏');
          setTeacherLine('Boss 试炼开启！倒计时进红区答对可触发双倍削甲完美打断！');
        } else {
          setTeacherLine(pickRandom(BOSS_LINES?.intro) || 'DJ 墨水大魔王登场！红区反击可双倍削甲！');
        }
        audio.playSfx('low_health');
      } else if (enc.archetype === 'elite') {
        setTeacherLine(`双盾精英怪登场（${enc.maxHp} 格护甲）！红区反击可直接触发双倍破甲！`);
      } else if (enc.archetype === 'raider') {
        setTeacherLine('疾风突袭怪高速逼近！抓紧时间，红区反击收益翻倍！');
      } else if (state.wordIndex === 0) {
        setTeacherLine(
          !state.showCnHint
            ? '硬核盲听模式开启：隐藏中文答对额外 +50% 经验与星币！'
            : '听好发音，瞄准正确的单词发射彩墨水枪吧！'
        );
      }
    } else {
      stage.setCombo(state.combo);
      stage.setShield(state.hasShield);
    }
    stage.setEnemyRhythm(state.enemyRhythm, rhythmMax, state.enemyRhythmPaused);
  }

  updateBattleHUD();
  renderActionZone(word);

  // 常规题目默认静默，由玩家主动点「听发音」或按空格读词；仅盲听（隐藏中文）模式自动读 1 次
  if (!state.showCnHint) {
    scheduleTimer(() => {
      if (state.screen === 'battle' && getCurrentWord()?.id === word.id) {
        speakWordWithFeedback(word.en, els.btnReplayAudio);
      }
    }, 320);
  }

  if (state.eyeRestPending && !state.isAnimatingShot) {
    showEyeRestModal();
  }
}

function syncPromptFavoriteBtn(word) {
  if (!els.btnToggleFav || !word) return;
  const faved = isFavorite(word.id);
  els.btnToggleFav.classList.toggle('active', faved);
  els.btnToggleFav.textContent = '';
  els.btnToggleFav.appendChild(createSvgIcon(faved ? 'star' : 'star-empty', 'ui-ico-sm'));
  const span = document.createElement('span');
  span.textContent = faved ? '已收藏' : '收藏';
  els.btnToggleFav.appendChild(span);
}

function syncEnemyHpBar(hp, hpTrail, maxHp) {
  const safeMax = Math.max(1, maxHp);
  const fillPct = Math.max(0, Math.min(100, (hp / safeMax) * 100));
  const trailPct = Math.max(fillPct, Math.min(100, (hpTrail / safeMax) * 100));

  if (els.enemyHpFill) els.enemyHpFill.style.width = `${fillPct}%`;
  if (els.enemyHpTrail) els.enemyHpTrail.style.width = `${trailPct}%`;
  if (els.enemyHpText) els.enemyHpText.textContent = `${hp}/${safeMax}`;
}

function syncEnemyRhythmVisuals(rhythmMax, isBoss) {
  const isUrgent = state.enemyRhythm < rhythmMax * 0.35 && state.enemyRhythmPaused <= 0;
  if (els.enemyRhythmTime && els.enemyRhythmBox) {
    els.enemyRhythmTime.textContent = `${state.enemyRhythm.toFixed(1)}s`;
    els.enemyRhythmBox.classList.toggle('is-urgent', isUrgent);
  }
  const chargePct = Math.max(0, Math.min(100, Math.round((1 - state.enemyRhythm / Math.max(0.5, rhythmMax)) * 100)));
  if (els.enemyRhythmBarFill) {
    els.enemyRhythmBarFill.style.width = `${chargePct}%`;
    els.enemyRhythmBarFill.classList.toggle('is-urgent', isUrgent);
  }
  if (els.enemyRhythmState) {
    els.enemyRhythmState.classList.toggle('is-urgent', isUrgent);
    els.enemyRhythmState.textContent =
      state.enemyRhythmPaused > 0
        ? `冻结 ${state.enemyRhythmPaused.toFixed(0)}s`
        : isUrgent
          ? '快反击 COUNTER!'
          : isBoss
            ? '大招蓄力'
            : '蓄力中';
  }
}

function updateBattleHUD() {
  const totalEnc = getTotalEncounters();
  const curEnc = getCurrentEncounterNumber();
  const enc = getCurrentEncounter();
  const isBoss = isCurrentBoss();
  const rhythmMax = getCurrentRhythmMax();
  const diff = getDifficultyConfig();
  const weapon = getArsenal().weapon;

  if (state.isBossTrial && els.battleUnitLabel) {
    els.battleUnitLabel.textContent = `Boss 试炼 / 阶段 ${romanPhase(state.bossPhase)} · ${diff.label} · 护甲 ${state.bossHp} 层`;
  }

  if (els.battleProgressText) {
    if (state.isBossTrial) {
      els.battleProgressText.textContent = `阶段 ${romanPhase(state.bossPhase)} · 护甲 ${state.bossHp}/${state.bossMaxHp}`;
    } else if (enc && enc.maxHp > 1) {
      els.battleProgressText.textContent = `波次 ${curEnc}/${totalEnc} · 护甲 ${enc.hp}/${enc.maxHp}`;
    } else {
      els.battleProgressText.textContent = `波次 ${curEnc}/${totalEnc} · ${diff.label}`;
    }
  }

  // 我方 HUD
  if (els.heroHpFill) {
    const heroPct = Math.max(0, Math.min(100, (state.heroHp / state.heroMaxHp) * 100));
    els.heroHpFill.style.width = `${heroPct}%`;
  }
  if (els.hudHeroCard) {
    els.hudHeroCard.classList.toggle('is-low-hp', state.heroHp > 0 && state.heroHp <= state.heroMaxHp * 0.3);
  }
  if (els.heroHpText) {
    els.heroHpText.textContent = `HP ${state.heroHp}/${state.heroMaxHp}`;
  }
  if (els.heroWeaponBadge && weapon) {
    els.heroWeaponBadge.textContent = weapon.fxTag || weapon.name;
  }
  if (els.shieldStatus) {
    els.shieldStatus.textContent = state.hasShield ? '护盾 ON' : '护盾 00';
    els.shieldStatus.classList.toggle('active', state.hasShield);
  }

  // 敌方 HUD
  if (els.enemyHudName) {
    if (state.isBossTrial) {
      const bossProf = BOSS_PROFILES[state.selectedBossSkin] || BOSS_PROFILES.boss_dj;
      els.enemyHudName.textContent = `${bossProf.name} · 阶段 ${romanPhase(state.bossPhase)}`;
    } else {
      els.enemyHudName.textContent = enc?.name || '街头涂鸦小恶魔';
    }
  }
  const hpState = stage
    ? stage.getHpState()
    : {
        hp: enc ? enc.hp : 1,
        hpTrail: enc ? enc.hp : 1,
        maxHp: enc ? enc.maxHp : 1,
      };
  syncEnemyHpBar(hpState.hp, hpState.hpTrail, hpState.maxHp);

  // 舞台底边胶囊
  if (els.stageRoundPill) {
    if (state.isBossTrial) {
      els.stageRoundPill.textContent = `Boss 试炼 (${diff.label}) · 命中 ${state.roundHitsCount} · 完美打断 ${state.interrupts} · 待巩固 ${state.roundWrongWords.length}`;
    } else {
      els.stageRoundPill.textContent = `第 ${state.wordIndex + 1}/${state.roundWords.length} 词 (${diff.label}) · 反击打断 ${state.interrupts} · 待巩固 ${state.roundWrongWords.length}`;
    }
  }

  // 敌方节奏倒计时框与蓄力条
  syncEnemyRhythmVisuals(rhythmMax, isBoss);

  // 右栏连击与能量块
  if (els.comboBadge) {
    const isFever = state.combo >= 3;
    els.comboBadge.classList.toggle('active', state.combo >= 1);
    els.comboBadge.classList.toggle('rainbow-fever', isFever);
    els.comboBadge.textContent = isFever
      ? `连续命中 ${String(state.combo).padStart(2, '0')} · 狂热回血`
      : `连续命中 ${String(state.combo).padStart(2, '0')}`;
  }

  if (els.energyText) {
    els.energyText.textContent = `${state.ultCharge}/3`;
  }
  if (els.battleStarSlots) {
    els.battleStarSlots.querySelectorAll('.energy-cell').forEach((cell, idx) => {
      cell.classList.toggle('filled', idx < state.ultCharge);
    });
  }

  // Q/E/R 技能槽状态
  if (els.skillQ) {
    els.skillQ.disabled = state.isAnimatingShot || state.ultCharge < 1 || state.hasShield;
  }
  if (els.skillE) {
    els.skillE.disabled = state.isAnimatingShot || state.ultCharge < 1;
  }
  if (els.skillR) {
    els.skillR.disabled = state.isAnimatingShot || state.ultCharge < 3;
  }
}

function setTeacherLine(text) {
  if (els.teacherLine) {
    els.teacherLine.textContent = text;
  }
}

function updateActionGuide(word) {
  if (!els.actionGuide || !word) return;
  const effMode = getEffectiveMode();
  if (effMode === 'spelling') {
    els.actionGuide.textContent = state.showCnHint
      ? `拼写出「${word.zh}」对应的英文单词开火`
      : '听发音用键盘拼写出英文单词开火';
  } else if (effMode === 'phonics') {
    els.actionGuide.textContent = state.showCnHint
      ? `按顺序拼出「${word.zh}」音节块开火`
      : '听发音按顺序装填音节积木开火';
  } else {
    els.actionGuide.textContent = state.showCnHint
      ? `选出「${word.zh}」对应的英文单词开火`
      : '盲听挑战！选出听到的英文单词 (+50% 赏金)';
  }
}

/* =========================================================
   下区作答渲染（选词 / 自然拼读 / 键盘拼写）
   ========================================================= */

function renderActionZone(word) {
  const effMode = getEffectiveMode();
  const isPhonics = effMode === 'phonics';
  const isSpelling = effMode === 'spelling';
  const isChoice = !isPhonics && !isSpelling;

  if (els.choiceArea) els.choiceArea.classList.toggle('hidden', !isChoice);
  if (els.phonicsArea) els.phonicsArea.classList.toggle('hidden', !isPhonics);
  if (els.spellingArea) els.spellingArea.classList.toggle('hidden', !isSpelling);

  if (isSpelling) {
    setupSpellingRound(word);
  } else if (isPhonics) {
    setupPhonicsRound(word);
  } else {
    setupChoiceRound(word);
  }
}

function levenshteinDist(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  const m = s1.length;
  const n = s2.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 4) return Math.abs(m - n) + 2;
  const dp = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n];
}

function extractZhTokens(zh) {
  return new Set(
    String(zh || '')
      .replace(/\([^)]*\)|（[^）]*）/g, '')
      .split(/[；;，,、/\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 1)
  );
}

function isSemanticallyConflicting(wordA, wordB) {
  const tA = extractZhTokens(wordA?.zh);
  const tB = extractZhTokens(wordB?.zh);
  if (tA.size === 0 || tB.size === 0) return false;
  for (const tok of tA) {
    if (tB.has(tok)) return true;
  }
  return false;
}

function buildChoiceOptions(targetWord) {
  const diff = getDifficultyConfig();
  const useSmart = diff.smartDistractor || (state.isClimbMode && state.climbTier >= 2);
  const desiredCount = state.difficulty !== 'easy' || state.wordIndex >= 2 ? 4 : 3;
  const targetEn = String(targetWord.en || '').toLowerCase().trim();
  const seenEn = new Set([targetEn]);
  const confPeers = CONFUSABLE_MAP.get(targetEn);
  const targetGrade = String(targetWord.unitId || '').replace(/^ji-/, '').slice(0, 4);
  const targetSuffix2 = targetEn.length >= 4 ? targetEn.slice(-2) : '';
  const targetSuffix3 = targetEn.length >= 5 ? targetEn.slice(-3) : '';

  const activePool = getActiveWords();
  const basePool = activePool.length >= 12 ? activePool : ALL_WORDS;
  const candidates = basePool.filter(
    (w) =>
      w.id !== targetWord.id &&
      String(w.en || '').toLowerCase().trim() !== targetEn &&
      !isSemanticallyConflicting(targetWord, w)
  );

  const scored = candidates.map((w) => {
    const en = String(w.en || '').toLowerCase().trim();
    const wGrade = String(w.unitId || '').replace(/^ji-/, '').slice(0, 4);
    let score = Math.random() * 1.15;
    if (w.unitId === targetWord.unitId) {
      score += useSmart ? 2.6 : 4.2;
    } else if (targetGrade && wGrade === targetGrade) {
      score += 1.4;
    }
    if (useSmart) {
      if (confPeers && confPeers.has(en)) score += 9.0;
      const dist = levenshteinDist(en, targetEn);
      if (dist === 1) score += 6.5;
      else if (dist === 2) score += 3.8;
      if (en[0] && targetEn[0] && en[0] === targetEn[0]) score += 2.4;
      if (targetSuffix3 && en.endsWith(targetSuffix3)) score += 3.4;
      else if (targetSuffix2 && en.endsWith(targetSuffix2)) score += 2.1;
      if (Math.abs(en.length - targetEn.length) <= 1) score += 1.6;
    }
    return { w, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const distractors = [];
  for (const item of scored) {
    if (distractors.length >= desiredCount - 1) break;
    const key = String(item.w.en || '').toLowerCase().trim();
    if (!seenEn.has(key)) {
      seenEn.add(key);
      distractors.push(item.w);
    }
  }

  return shuffleArray([targetWord, ...distractors]);
}

function setupChoiceRound(word) {
  if (!els.choiceArea) return;
  const options = buildChoiceOptions(word);
  state.currentOptions = options;

  els.choiceArea.textContent = '';
  els.choiceArea.classList.toggle('cols-3', options.length === 3);

  options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    btn.dataset.wordId = opt.id;
    btn.dataset.index = String(idx);

    const keyHint = document.createElement('span');
    keyHint.className = 'choice-key';
    keyHint.textContent = String(idx + 1);

    const wordSpan = document.createElement('span');
    wordSpan.className = 'choice-word';
    wordSpan.textContent = opt.en;

    const sylSpan = document.createElement('span');
    sylSpan.className = 'choice-syllables';
    sylSpan.textContent =
      Array.isArray(opt.syllables) && opt.syllables.length > 1
        ? opt.syllables.join(' · ')
        : opt.phonetic || '';

    btn.append(keyHint, wordSpan, sylSpan);
    btn.addEventListener('click', () => handleChoiceClick(opt, btn));
    els.choiceArea.appendChild(btn);
  });
}

function handleChoiceClick(selectedWord, btnEl) {
  if (state.isAnimatingShot || state.screen !== 'battle') return;
  const target = getCurrentWord();
  if (!target || btnEl.disabled) return;

  audio.unlock();

  if (selectedWord.id === target.id) {
    btnEl.classList.add('is-correct');
    triggerCorrectShot(target);
  } else {
    btnEl.classList.add('is-wrong');
    btnEl.disabled = true;
    triggerWrongFeedback(target);
  }
}

function getTargetSyllables(word) {
  if (Array.isArray(word.syllables) && word.syllables.length > 0) {
    return word.syllables;
  }
  const clean = word.en.replace(/\s+/g, '');
  if (clean.length <= 2) return [clean];
  const mid = Math.ceil(clean.length / 2);
  return [clean.slice(0, mid), clean.slice(mid)];
}

function setupPhonicsRound(word) {
  const needed = getTargetSyllables(word);
  const neededSet = new Set(needed.map((s) => s.toLowerCase()));

  const confusableSyllables = [];
  for (const seg of needed) {
    const low = seg.toLowerCase();
    for (const [pat, alts] of Object.entries(PHONICS_CONFUSABLE_MAP)) {
      if (low.includes(pat)) {
        for (const alt of alts) {
          const swapped = low.replace(pat, alt);
          if (swapped && !neededSet.has(swapped) && !confusableSyllables.includes(swapped)) {
            confusableSyllables.push(swapped);
          }
          if (!neededSet.has(alt) && !confusableSyllables.includes(alt)) {
            confusableSyllables.push(alt);
          }
        }
      }
    }
  }

  const unit = getUnitById(word.unitId);
  const candidateDistractors = [...confusableSyllables];
  if (unit) {
    for (const w of unit.words) {
      if (w.id === word.id || !Array.isArray(w.syllables)) continue;
      for (const s of w.syllables) {
        if (!neededSet.has(s.toLowerCase()) && !candidateDistractors.includes(s)) {
          candidateDistractors.push(s);
        }
      }
    }
  }
  for (const s of PHONICS_DISTRACTORS) {
    if (!neededSet.has(s.toLowerCase()) && !candidateDistractors.includes(s)) {
      candidateDistractors.push(s);
    }
  }

  const targetTotalTiles = Math.min(6, Math.max(4, needed.length + 2));
  const extraCount = Math.max(1, targetTotalTiles - needed.length);
  const priorityConf = confusableSyllables.slice(0, Math.min(2, extraCount));
  const remainingPool = candidateDistractors.filter((s) => !priorityConf.includes(s));
  const extras = [...priorityConf, ...shuffleArray(remainingPool)].slice(0, extraCount);

  const rawTiles = [...needed, ...extras];
  const shuffled = shuffleArray(
    rawTiles.map((text, idx) => ({
      id: `tile-${idx}-${text}`,
      text,
      used: false,
      colorClass: `tile-c${idx % 6}`,
    }))
  );

  state.phonicsTiles = shuffled;
  state.phonicsSlots = [];
  renderPhonicsBoard();
}

function renderPhonicsBoard() {
  const word = getCurrentWord();
  if (!word || !els.phonicsSlots || !els.phonicsTiles) return;
  const needed = getTargetSyllables(word);

  els.phonicsSlots.textContent = '';
  for (let i = 0; i < needed.length; i++) {
    const slot = document.createElement('div');
    const tileId = state.phonicsSlots[i];
    const tile = tileId ? state.phonicsTiles.find((t) => t.id === tileId) : null;
    slot.className = `phonics-slot ${tile ? 'filled' : ''}`;
    slot.textContent = tile ? tile.text : '?';
    els.phonicsSlots.appendChild(slot);
  }

  els.phonicsTiles.textContent = '';
  state.phonicsTiles.forEach((tile) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `phonics-tile ${tile.colorClass} ${tile.used ? 'used' : ''}`;
    btn.textContent = tile.text;
    btn.disabled = tile.used || state.isAnimatingShot;
    btn.addEventListener('click', () => handlePhonicsTileClick(tile.id));
    els.phonicsTiles.appendChild(btn);
  });
}

function handlePhonicsTileClick(tileId) {
  if (state.isAnimatingShot || state.screen !== 'battle') return;
  const word = getCurrentWord();
  if (!word) return;
  const needed = getTargetSyllables(word);
  if (state.phonicsSlots.length >= needed.length) return;

  const tile = state.phonicsTiles.find((t) => t.id === tileId);
  if (!tile || tile.used) return;

  audio.unlock();
  audio.playSfx('type');

  tile.used = true;
  state.phonicsSlots.push(tile.id);
  renderPhonicsBoard();

  if (state.phonicsSlots.length === needed.length) {
    const built = state.phonicsSlots
      .map((id) => state.phonicsTiles.find((t) => t.id === id)?.text || '')
      .join('');
    const expected = needed.join('');

    if (built.toLowerCase() === expected.toLowerCase()) {
      triggerCorrectShot(word);
    } else {
      triggerWrongFeedback(word);
      scheduleTimer(() => {
        if (state.screen === 'battle' && getCurrentWord()?.id === word.id) {
          clearPhonicsSlots(false);
        }
      }, 480);
    }
  }
}

function undoPhonicsSlot() {
  if (state.isAnimatingShot || state.phonicsSlots.length === 0) return;
  audio.unlock();
  audio.playSfx('click');
  const lastId = state.phonicsSlots.pop();
  const tile = state.phonicsTiles.find((t) => t.id === lastId);
  if (tile) tile.used = false;
  renderPhonicsBoard();
}

function clearPhonicsSlots(playSound = true) {
  if (state.isAnimatingShot) return;
  if (playSound) {
    audio.unlock();
    audio.playSfx('reload');
  }
  state.phonicsSlots = [];
  state.phonicsTiles.forEach((t) => {
    t.used = false;
  });
  renderPhonicsBoard();
}

/* ---------- 键盘拼写模式 ---------- */

function setupSpellingRound(word) {
  state.spellingHintedIndices = new Set();
  if (els.spellingInput) {
    els.spellingInput.value = '';
    els.spellingInput.disabled = false;
  }
  if (els.btnSpellingFire) {
    els.btnSpellingFire.disabled = false;
  }
  renderSpellingSlots(word, '');
  requestAnimationFrame(() => {
    if (state.screen === 'battle' && getEffectiveMode() === 'spelling' && els.spellingInput) {
      els.spellingInput.focus();
    }
  });
}

function normalizeSpellingToken(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\.{2,}/g, '')
    .replace(/[\s'’\-!?.,"]/g, '');
}

function renderSpellingSlots(word, typedRaw) {
  if (!els.spellingSlots || !word) return;
  els.spellingSlots.textContent = '';

  const targetFull = String(word.en || '').replace(/\.{2,}/g, ' ').replace(/\s+/g, ' ').trim();
  const typedClean = normalizeSpellingToken(typedRaw);
  let letterIdx = 0;

  for (let i = 0; i < targetFull.length; i++) {
    const ch = targetFull[i];
    if (/[\s'’\-!?.,"]/.test(ch)) {
      if (/\s/.test(ch)) {
        const gap = document.createElement('div');
        gap.className = 'spelling-space-gap';
        els.spellingSlots.appendChild(gap);
      } else {
        const punct = document.createElement('div');
        punct.className = 'spelling-slot is-punct';
        punct.textContent = ch;
        els.spellingSlots.appendChild(punct);
      }
      continue;
    }

    const slot = document.createElement('div');
    const typedChar = typedClean[letterIdx];
    const isHinted = state.spellingHintedIndices.has(letterIdx);
    slot.className = 'spelling-slot';

    if (typedChar !== undefined) {
      slot.textContent = typedChar;
      if (typedChar.toLowerCase() === ch.toLowerCase()) {
        slot.classList.add('is-match');
        if (isHinted) slot.classList.add('is-hinted');
      } else {
        slot.classList.add('is-mismatch');
      }
    } else {
      slot.textContent = '';
    }

    els.spellingSlots.appendChild(slot);
    letterIdx += 1;
  }
}

function submitSpellingAnswer() {
  if (state.isAnimatingShot || state.screen !== 'battle' || getEffectiveMode() !== 'spelling') return;
  const word = getCurrentWord();
  if (!word || !els.spellingInput) return;

  const typedClean = normalizeSpellingToken(els.spellingInput.value);
  const targetClean = normalizeSpellingToken(word.en);

  audio.unlock();
  if (!typedClean) {
    els.spellingInput.focus();
    setTeacherLine('先在输入框拼写出英文单词再开火哦！');
    return;
  }

  if (typedClean === targetClean) {
    triggerCorrectShot(word);
  } else {
    triggerWrongFeedback(word);
    els.spellingInput.focus();
    els.spellingInput.select();
  }
}

/* =========================================================
   命中 & 错词反馈演出 + RPG 经验星币实时发放
   ========================================================= */

function triggerCorrectShot(word, isRainbowUlt = false) {
  if (state.isAnimatingShot) return;
  state.isAnimatingShot = true;

  document
    .querySelectorAll('.choice-card, .phonics-tile, .skill-slot, #btn-spelling-fire')
    .forEach((el) => {
      el.disabled = true;
    });
  if (els.spellingInput) els.spellingInput.disabled = true;

  const elapsedSec = (performance.now() - state.questionStartedAt) / 1000;
  let outcome = 'correct';
  if (state.currentWordUsedHint) {
    outcome = 'hint';
  } else if (elapsedSec <= 3.5 && !state.currentWordWrongOnce) {
    outcome = 'fast';
  }

  if (!state.currentWordWrongOnce) {
    recordReview(word.id, outcome);
  }

  state.combo += 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.roundHitsCount += 1;
  if (!isRainbowUlt) {
    state.ultCharge = Math.min(3, state.ultCharge + 1);
  }

  const enc = getCurrentEncounter();
  const isBoss = enc?.enemyType === 'boss';
  const rhythmMax = getCurrentRhythmMax();
  const isInterrupt =
    state.enemyRhythm < rhythmMax * 0.35 &&
    state.enemyRhythmPaused <= 0;

  if (isInterrupt) {
    state.interrupts += 1;
    state.ultCharge = Math.min(3, state.ultCharge + 1);
  }

  let nextHp = 0;
  let encounterDefeated = true;
  if (enc) {
    const damage = isInterrupt || isRainbowUlt ? 2 : 1;
    enc.hp = Math.max(0, enc.hp - damage);
    nextHp = enc.hp;
    encounterDefeated = enc.hp <= 0;
    if (isBoss) {
      state.bossHp = enc.hp;
    }

    if (state.isBossTrial && state.bossHp > 0) {
      const diff = getDifficultyConfig();
      const hpRatio = state.bossHp / Math.max(1, state.bossMaxHp);
      const nextPhase = hpRatio <= 0.34 ? 3 : hpRatio <= 0.67 ? 2 : 1;
      if (nextPhase > state.bossPhase) {
        state.bossPhase = nextPhase;
        const nextDur = nextPhase === 2 ? diff.bossP2 : diff.bossP3;
        const phaseTitle = nextPhase === 2 ? `暴走加速 (${nextDur}s)` : `终极狂热 (${nextDur}s)`;
        if (stage) {
          stage.playBossPhaseBanner(newPhaseOrValue(nextPhase), phaseTitle);
        }
      }
    }
  }

  // 3 连击狂热回血 (+15 HP)
  let healedAmount = 0;
  if (state.combo > 0 && state.combo % 3 === 0 && state.heroHp < state.heroMaxHp) {
    healedAmount = Math.min(15, state.heroMaxHp - state.heroHp);
    state.heroHp += healedAmount;
    if (state.heroHp > state.heroMaxHp * 0.3) {
      state.lowHpAlerted = false;
    }
    if (stage) {
      stage.setHeroHp(state.heroHp, state.heroMaxHp);
      stage.playHeroHeal(healedAmount);
    }
  }

  // 水枪 + 难度 + 盲听 + 完美打断赏金实时结算 XP & 彩墨星币
  const weapon = getArsenal().weapon;
  const diff = getDifficultyConfig();
  const isBlindBounty = !state.showCnHint;
  const blindMult = isBlindBounty ? 1.5 : 1.0;
  const counterMult = isInterrupt ? 1.4 : 1.0;
  const killBonusCoin = encounterDefeated && enc ? enc.coinBonus || 0 : 0;

  const baseXp = 10 + (state.combo >= 2 ? state.combo * 2 : 0) + (isBoss ? 8 : 0) + (isInterrupt ? 6 : 0);
  const baseCoins = 5 + (state.combo >= 3 ? 3 : 0) + (isBoss ? 5 : 0) + (isInterrupt ? 4 : 0) + killBonusCoin;
  const gainXp = Math.max(1, Math.round(baseXp * (weapon?.xpMult || 1) * diff.rewardMult * blindMult * counterMult));
  const gainCoins = Math.max(1, Math.round(baseCoins * (weapon?.coinMult || 1) * diff.rewardMult * blindMult * counterMult));

  const rewardRes = addReward({ xp: gainXp, coins: gainCoins });
  state.roundXpEarned += gainXp;
  state.roundCoinsEarned += gainCoins;
  if (rewardRes.leveledUp) {
    state.roundLeveledUp = true;
  }

  syncProfileUI();
  updateBattleHUD();
  audio.playBubbleLaunch(weapon?.id || 'classic');

  if (isInterrupt) {
    setTeacherLine('COUNTER! 红区完美反击打断！双倍削甲并额外 +1 能量！');
  } else if (healedAmount > 0) {
    setTeacherLine(`3 连击狂热回血 +${healedAmount} HP！${isBlindBounty ? '盲听 +50% 赏金到手！' : '继续保持！'}`);
  } else if (isBoss) {
    if (nextHp <= 0) {
      setTeacherLine(pickRandom(BOSS_LINES?.victory) || '暴击击破！DJ 墨水大魔王已被彩墨洗礼！');
    } else {
      setTeacherLine(pickRandom(BOSS_LINES?.deflate) || '精准命中 Boss！继续稳住连击压制它！');
    }
  } else if (rewardRes.leveledUp) {
    setTeacherLine(`特工升级 Lv.${String(rewardRes.level).padStart(2, '0')}！彩墨火力全开！`);
  } else if (isBlindBounty) {
    setTeacherLine(`盲听命中！+50% 经验与星币赏金 (+${gainCoins} 星币)！`);
  } else {
    setTeacherLine(pickRandom(PRAISE_LINES) || '太帅了，一发命中！');
  }

  scheduleTimer(() => {
    if (state.screen !== 'battle') return;
    audio.playSfx('impact');
    audio.playComboNote(state.combo);
    if (isRainbowUlt || isInterrupt) {
      audio.playVoice('skill');
    } else if (state.combo === 3 || state.combo === 5) {
      audio.playVoice('praise_2');
    }
  }, 240);

  const advanceNext = () => {
    scheduleTimer(() => {
      if (state.screen !== 'battle') return;
      state.wordIndex += 1;
      if (encounterDefeated) {
        state.encounterIndex += 1;
      }
      if (state.encounterIndex >= state.encounters.length || state.wordIndex >= state.roundWords.length) {
        finishRound({ defeated: false });
      } else {
        loadCurrentQuestion(encounterDefeated);
      }
    }, 220);
  };

  if (stage) {
    stage.playHitSequence(
      {
        combo: state.combo,
        newHp: nextHp,
        isRainbowUlt,
        isInterrupt,
        label: isBlindBounty && !isInterrupt ? '盲听 +50% 赏金!' : '',
      },
      advanceNext
    );
  } else {
    scheduleTimer(advanceNext, 420);
  }
}

function newPhaseOrValue(p) {
  return p;
}

function triggerWrongFeedback(word) {
  const weapon = getArsenal().weapon;
  const diff = getDifficultyConfig();
  audio.playBubbleLaunch(weapon?.id || 'classic');

  const resEntry = state.roundResults.get(word.id);
  if (resEntry) {
    resEntry.firstTryRight = false;
    resEntry.wrongAttempts += 1;
  }

  if (!state.currentWordWrongOnce) {
    state.currentWordWrongOnce = true;
    recordReview(word.id, 'wrong');
    if (!state.roundWrongWords.some((w) => w.id === word.id)) {
      state.roundWrongWords.push(word);
    }
  }

  let shielded = false;
  if (state.hasShield) {
    state.hasShield = false;
    shielded = true;
    if (stage) stage.setShield(false);
    setTeacherLine('橡皮护盾挡住失误！连击数保住了，看清高亮字母再射一发！');
  } else {
    state.combo = 0;
    state.heroHp = Math.max(0, state.heroHp - diff.wrongDmg);
    if (state.heroHp > 0 && state.heroHp <= state.heroMaxHp * 0.3 && !state.lowHpAlerted) {
      state.lowHpAlerted = true;
      audio.playSfx('low_health');
    }
    if (stage) stage.setHeroHp(state.heroHp, state.heroMaxHp);
    setTeacherLine(pickRandom(ENCOURAGE_LINES) || '差一点点，看下方易混提醒再听一遍发音！');
  }

  updateBattleHUD();
  showCorrectionHighlight(word);

  scheduleTimer(() => {
    if (state.screen !== 'battle') return;
    audio.playBubbleBounce();
    audio.playSfx(shielded ? 'shield' : 'error');
    audio.speakWord(word.en);
  }, 190);

  if (!shielded) {
    scheduleTimer(() => {
      if (state.screen === 'battle') {
        audio.playVoice(Math.random() < 0.5 ? 'encourage_1' : 'encourage_2');
      }
    }, 1050);
  }

  if (stage) {
    stage.setCombo(state.combo);
    stage.playBounceSequence({ shielded });
  }

  if (state.heroHp <= 0) {
    state.isAnimatingShot = true;
    scheduleTimer(() => {
      if (state.screen === 'battle') {
        finishRound({ defeated: true });
      }
    }, 480);
  }
}

function showCorrectionHighlight(word) {
  if (!els.correctionBox || !els.correctionWord || !els.correctionCn) return;
  els.correctionBox.classList.remove('hidden');
  els.correctionWord.textContent = '';

  const full = String(word.en || '');
  const tricky = String(word.tricky || '');
  const lowerFull = full.toLowerCase();
  const lowerTricky = tricky.toLowerCase();
  const idx = tricky ? lowerFull.indexOf(lowerTricky) : -1;

  if (idx >= 0) {
    const before = full.slice(0, idx);
    const match = full.slice(idx, idx + tricky.length);
    const after = full.slice(idx + tricky.length);
    if (before) els.correctionWord.appendChild(document.createTextNode(before));
    const span = document.createElement('span');
    span.className = 'tricky-highlight';
    span.textContent = match;
    els.correctionWord.appendChild(span);
    if (after) els.correctionWord.appendChild(document.createTextNode(after));
  } else {
    els.correctionWord.textContent = full;
  }

  els.correctionCn.textContent = `(${word.zh})`;
}

/* =========================================================
   Q / E / R 客户端技能系统
   ========================================================= */

function normalizeSkillKind(kind) {
  const k = String(kind || '').toLowerCase();
  if (k === 'q' || k === 'shield') return 'shield';
  if (k === 'e' || k === 'magnifier') return 'magnifier';
  if (k === 'r' || k === 'rainbow') return 'rainbow';
  return '';
}

function handleSkill(rawKind) {
  if (state.isAnimatingShot || state.screen !== 'battle') return;
  const kind = normalizeSkillKind(rawKind);
  const word = getCurrentWord();
  if (!kind || !word) return;

  if (kind === 'shield') {
    if (state.ultCharge < 1 || state.hasShield) return;
    audio.unlock();
    state.ultCharge -= 1;
    state.hasShield = true;
    if (stage) {
      stage.setShield(true);
      stage.playShieldCast();
    }
    audio.playSfx('shield');
    audio.playVoice('skill');
    setTeacherLine('[Q] 橡皮护盾已展开！全息护盾可抵消下一次失误或偷袭！');
    updateBattleHUD();
    return;
  }

  if (kind === 'magnifier') {
    if (state.ultCharge < 1) return;
    audio.unlock();
    state.ultCharge -= 1;
    state.currentWordUsedHint = true;
    state.enemyRhythmPaused = Math.max(state.enemyRhythmPaused, 2.0);
    audio.playSfx('support');
    audio.speakWord(word.en);
    if (stage) {
      stage.pauseBoss(2.0);
      stage.playScanLock();
    }

    const effMode = getEffectiveMode();
    if (effMode === 'choice') {
      const wrongBtns = Array.from(els.choiceArea.querySelectorAll('.choice-card')).filter(
        (btn) => !btn.disabled && btn.dataset.wordId !== word.id
      );
      if (wrongBtns.length > 0) {
        const pick = wrongBtns[Math.floor(Math.random() * wrongBtns.length)];
        pick.disabled = true;
        pick.classList.add('eliminated');
      }
      setTeacherLine('[E] 弱点锁定！已排除一个干扰选项并稳住敌方节奏 2 秒！');
    } else if (effMode === 'phonics') {
      const needed = getTargetSyllables(word);
      let prefixLen = 0;
      while (
        prefixLen < state.phonicsSlots.length &&
        prefixLen < needed.length &&
        state.phonicsTiles.find((t) => t.id === state.phonicsSlots[prefixLen])?.text.toLowerCase() ===
          needed[prefixLen].toLowerCase()
      ) {
        prefixLen += 1;
      }
      while (state.phonicsSlots.length > prefixLen) {
        const popped = state.phonicsSlots.pop();
        const t = state.phonicsTiles.find((item) => item.id === popped);
        if (t) t.used = false;
      }
      const nextText = needed[prefixLen];
      const nextTile = state.phonicsTiles.find(
        (t) => !t.used && t.text.toLowerCase() === nextText.toLowerCase()
      );
      if (nextTile) {
        nextTile.used = true;
        state.phonicsSlots.push(nextTile.id);
      }
      renderPhonicsBoard();
      setTeacherLine(`[E] 弱点锁定！已自动装填音节块「${nextText}」！`);

      if (state.phonicsSlots.length === needed.length) {
        const built = state.phonicsSlots
          .map((id) => state.phonicsTiles.find((t) => t.id === id)?.text || '')
          .join('');
        if (built.toLowerCase() === needed.join('').toLowerCase()) {
          updateBattleHUD();
          triggerCorrectShot(word);
          return;
        }
      }
    } else if (effMode === 'spelling' && els.spellingInput) {
      const targetClean = normalizeSpellingToken(word.en);
      const currentClean = normalizeSpellingToken(els.spellingInput.value);
      let prefixLen = 0;
      while (
        prefixLen < currentClean.length &&
        prefixLen < targetClean.length &&
        currentClean[prefixLen].toLowerCase() === targetClean[prefixLen].toLowerCase()
      ) {
        prefixLen += 1;
      }
      const nextClean = targetClean.slice(0, Math.min(targetClean.length, prefixLen + 1));
      state.spellingHintedIndices.add(prefixLen);
      els.spellingInput.value = nextClean;
      renderSpellingSlots(word, nextClean);
      setTeacherLine(`[E] 弱点锁定！已自动填出第 ${prefixLen + 1} 位字母「${targetClean[prefixLen] || ''}」！`);

      if (nextClean.toLowerCase() === targetClean.toLowerCase()) {
        updateBattleHUD();
        triggerCorrectShot(word);
        return;
      }
      els.spellingInput.focus();
    }

    updateBattleHUD();
    return;
  }

  if (kind === 'rainbow') {
    if (state.ultCharge < 3) return;
    audio.unlock();
    state.ultCharge = 0;
    state.currentWordUsedHint = true;
    updateBattleHUD();
    triggerCorrectShot(word, true);
  }
}

/* =========================================================
   结算战报 (#screen-result)
   ========================================================= */

function finishRound({ defeated = false } = {}) {
  clearPendingTimers();
  state.isAnimatingShot = false;
  state.lastDefeated = Boolean(defeated);
  flushDailySeconds();

  const entries = Array.from(state.roundResults.values());
  const total = entries.length;
  const firstRightCount = entries.filter((e) => e.firstTryRight).length;
  const accuracy = total > 0 ? Math.round((firstRightCount / total) * 100) : 100;

  let stars = defeated ? 0 : 1;
  if (!defeated) {
    if (accuracy >= 90) stars = 3;
    else if (accuracy >= 70) stars = 2;
  }

  const sessionStats = recordSessionResult({ wordsCount: state.roundHitsCount || total });

  const unit = state.unitId ? getUnitById(state.unitId) : null;
  let unlockedSticker = null;
  if (!defeated && unit && !state.isWrongOnlyMode && !state.isBossTrial && !state.isClimbMode) {
    unlockedSticker = unlockSticker(unit.id, stars);
  }

  let climbRes = null;
  if (state.isClimbMode) {
    climbRes = recordClimbResult(state.climbTier, accuracy, defeated, state.edition);
    state.climbResult = climbRes;
    if (climbRes.bonusCoins > 0) {
      state.roundCoinsEarned += climbRes.bonusCoins;
    }
  }

  if (els.resultStars) {
    els.resultStars.textContent = '';
    for (let i = 0; i < 3; i++) {
      const starSvg = createSvgIcon(
        i < stars ? 'star' : 'star-empty',
        'result-star-svg',
        i < stars ? '#FFC312' : '#475569'
      );
      els.resultStars.appendChild(starSvg);
    }
  }

  if (els.resultTitle) {
    if (defeated) {
      els.resultTitle.textContent = '战术撤退 · 重整再战！';
    } else if (state.isBossTrial) {
      els.resultTitle.textContent = `Boss 试炼凯旋！成功击破 ${state.bossMaxHp} 层词汇护甲！`;
    } else {
      els.resultTitle.textContent =
        stars === 3
          ? '完美涂鸦胜利！竞技场已被霓虹彩墨占领！'
          : stars === 2
            ? '行动完成！小鱼水枪越来越精准！'
            : '成功突围！每个错词都已记入特训档案！';
    }
  }
  if (els.resultSubtitle) {
    els.resultSubtitle.textContent = defeated
      ? '已保留本局全部经验与星币，错词已加入特训档案，休整后马上复仇！'
      : state.isBossTrial
        ? `累计完美打断 ${state.interrupts} 次 · 最高连击 ×${state.maxCombo}`
        : unit
          ? `${unit.gradeLabel} ${unit.unitLabel}《${unit.title}》行动结算`
          : `${state.customTitle || 'FSRS 专项错词特训'}结算`;
  }

  if (els.resultGainXp) els.resultGainXp.textContent = `+${state.roundXpEarned} XP`;
  if (els.resultGainCoins) els.resultGainCoins.textContent = `+${state.roundCoinsEarned}`;
  if (els.resultLevelupBadge) {
    els.resultLevelupBadge.classList.toggle('hidden', !state.roundLeveledUp);
  }

  if (els.resultStickerCard && els.resultStickerCrest && els.resultStickerName) {
    if (unlockedSticker) {
      els.resultStickerCard.classList.remove('hidden');
      els.resultStickerCrest.textContent = '';
      els.resultStickerCrest.appendChild(
        createSvgIcon('crest', 'ui-ico-lg', unit?.themeColor || '#C6FF00')
      );
      els.resultStickerName.textContent = `${unlockedSticker.name || '单元徽章'} · ${unlockedSticker.desc || '闯关解锁'}`;
    } else {
      els.resultStickerCard.classList.add('hidden');
    }
  }

  if (els.reportUnitName) {
    els.reportUnitName.textContent = state.isBossTrial
      ? `Boss 试炼 (${state.bossTier}词)`
      : unit
        ? `${unit.unitLabel} · ${unit.title}`
        : state.customTitle || '专项错词特训';
  }
  if (els.metricTodayWords) els.metricTodayWords.textContent = String(sessionStats.todayWords);
  if (els.metricAccuracy) els.metricAccuracy.textContent = `${accuracy}%`;
  if (els.metricMaxCombo) els.metricMaxCombo.textContent = `×${state.maxCombo}`;

  if (els.resultWordList) {
    els.resultWordList.textContent = '';
    for (const entry of entries) {
      const li = document.createElement('li');
      li.className = `result-word-item ${entry.firstTryRight ? '' : 'is-need-review'}`;

      const left = document.createElement('div');
      left.className = 'result-word-main';

      const en = document.createElement('span');
      en.className = 'result-word-en';
      en.textContent = entry.word.en;

      const cn = document.createElement('span');
      cn.className = 'result-word-cn';
      cn.textContent = `${entry.word.zh} ${entry.word.phonetic || ''}`;

      left.append(en, cn);

      const right = document.createElement('div');
      right.className = 'result-word-right';

      const tag = document.createElement('span');
      tag.className = 'word-status-tag';
      tag.appendChild(createSvgIcon(entry.firstTryRight ? 'check' : 'seed', 'ui-ico-sm'));
      const tagTxt = document.createElement('span');
      tagTxt.textContent = entry.firstTryRight ? '已攻克' : '待巩固';
      tag.appendChild(tagTxt);

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      const syncResultFav = () => {
        const faved = isFavorite(entry.word.id);
        favBtn.className = `word-fav-btn ${faved ? 'active' : ''}`;
        favBtn.title = faved ? '取消收藏' : '收藏此词';
        favBtn.setAttribute('aria-label', faved ? `取消收藏 ${entry.word.en}` : `收藏 ${entry.word.en}`);
        favBtn.textContent = '';
        favBtn.appendChild(createSvgIcon(faved ? 'star' : 'star-empty', 'ui-ico-sm'));
      };
      syncResultFav();
      favBtn.addEventListener('click', () => {
        audio.unlock();
        audio.playSfx('click');
        toggleFavorite(entry.word.id);
        syncResultFav();
      });

      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'word-speak-btn';
      speakBtn.title = `听 ${entry.word.en} 发音`;
      speakBtn.setAttribute('aria-label', `听 ${entry.word.en} 发音`);
      speakBtn.appendChild(createSvgIcon('speaker', 'ui-ico-sm'));
      speakBtn.addEventListener('click', () => {
        speakWordWithFeedback(entry.word.en, speakBtn);
      });

      right.append(tag, favBtn, speakBtn);
      li.append(left, right);
      els.resultWordList.appendChild(li);
    }
  }

  if (els.resultClimbBanner) {
    if (state.isClimbMode && climbRes) {
      els.resultClimbBanner.classList.remove('hidden');
      const curMeta = CLIMB_TIERS[state.climbTier] || CLIMB_TIERS[0];
      const nextMeta = CLIMB_TIERS[climbRes.nextTier] || curMeta;
      if (climbRes.promoted) {
        els.resultClimbBanner.className = 'result-climb-banner is-promoted';
        els.resultClimbBanner.textContent = `阶梯晋级！成功解锁 第${climbRes.nextTier + 1}阶 · ${nextMeta.label}（额外 +${climbRes.bonusCoins} 星币）`;
      } else if (climbRes.reachedTop) {
        els.resultClimbBanner.className = 'result-climb-banner is-promoted';
        els.resultClimbBanner.textContent = `巅峰通关！已制霸 3–6 年级全部 8 阶词库（额外 +${climbRes.bonusCoins} 星币）`;
      } else if (climbRes.passed) {
        els.resultClimbBanner.className = 'result-climb-banner';
        els.resultClimbBanner.textContent = `第${state.climbTier + 1}阶·${curMeta.short} 稳步通关！已保级，再冲下一阶（+${climbRes.bonusCoins} 星币）`;
      } else {
        els.resultClimbBanner.className = 'result-climb-banner is-keep';
        els.resultClimbBanner.textContent = `稳步巩固中！第${state.climbTier + 1}阶不掉级，准确率达到 80% 即可晋级下一阶！`;
      }
    } else {
      els.resultClimbBanner.classList.add('hidden');
    }
  }

  if (els.btnResultNextClimb) {
    const showNext =
      state.isClimbMode &&
      climbRes &&
      (climbRes.promoted || (climbRes.passed && state.climbTier < CLIMB_TIERS.length - 1));
    els.btnResultNextClimb.classList.toggle('hidden', !showNext);
    if (showNext) {
      const nextMeta = CLIMB_TIERS[climbRes.nextTier] || CLIMB_TIERS[0];
      els.btnResultNextClimb.textContent = `冲刺第${climbRes.nextTier + 1}阶（${nextMeta.short}）→`;
    }
  }

  if (els.btnResultRetryWrong) {
    els.btnResultRetryWrong.classList.toggle('hidden', state.roundWrongWords.length === 0);
  }

  switchScreen('result');
  audio.playSfx(defeated ? 'failure' : 'success');
  if (!defeated) {
    scheduleTimer(() => audio.playVoice('victory'), 250);
  }
}

/* =========================================================
   15 分钟护眼休息提醒 & 敌方节奏循环
   ========================================================= */

function showEyeRestModal() {
  if (!els.modalEyeRest) return;
  state.eyeRestPending = false;
  if (state.nextEyeRestAt <= state.dailySeconds) {
    state.nextEyeRestAt =
      (Math.floor(state.dailySeconds / EYE_REST_INTERVAL_SEC) + 1) * EYE_REST_INTERVAL_SEC;
  }

  let remain = 20;
  if (els.eyeRestCountdown) els.eyeRestCountdown.textContent = String(remain);
  if (state.eyeCountdownTimer) clearInterval(state.eyeCountdownTimer);
  state.eyeCountdownTimer = setInterval(() => {
    remain = Math.max(0, remain - 1);
    if (els.eyeRestCountdown) els.eyeRestCountdown.textContent = String(remain);
    if (remain <= 0) {
      clearInterval(state.eyeCountdownTimer);
      state.eyeCountdownTimer = null;
    }
  }, 1000);

  if (stage) stage.pauseBoss(25);
  els.modalEyeRest.classList.remove('hidden');
}

function closeEyeRestModal() {
  if (state.eyeCountdownTimer) {
    clearInterval(state.eyeCountdownTimer);
    state.eyeCountdownTimer = null;
  }
  if (els.modalEyeRest) els.modalEyeRest.classList.add('hidden');
}

function flushDailySeconds() {
  if (state.unsavedSeconds > 0) {
    addDailyPlaySeconds(state.unsavedSeconds);
    state.unsavedSeconds = 0;
  }
}

function startTimers() {
  state.dailySeconds = getDailyPlaySeconds();
  state.nextEyeRestAt =
    (Math.floor(state.dailySeconds / EYE_REST_INTERVAL_SEC) + 1) * EYE_REST_INTERVAL_SEC;
  updateEyeTimersUI();

  // 1 秒护眼统计
  setInterval(() => {
    if (isModalOpen() || document.hidden) return;

    state.dailySeconds += 1;
    state.unsavedSeconds += 1;
    if (state.unsavedSeconds >= 5) {
      flushDailySeconds();
    }
    updateEyeTimersUI();

    if (state.dailySeconds >= state.nextEyeRestAt) {
      state.nextEyeRestAt += EYE_REST_INTERVAL_SEC;
      if (state.isAnimatingShot) {
        state.eyeRestPending = true;
      } else {
        showEyeRestModal();
      }
    }
  }, 1000);

  // 100ms 敌方节奏倒计时
  setInterval(() => {
    if (state.screen !== 'battle' || state.isAnimatingShot || isModalOpen() || document.hidden) return;
    if (!getCurrentWord()) return;

    const dt = 0.1;
    const rhythmMax = getCurrentRhythmMax();
    const diff = getDifficultyConfig();

    if (state.enemyRhythmPaused > 0) {
      state.enemyRhythmPaused = Math.max(0, state.enemyRhythmPaused - dt);
    } else {
      state.enemyRhythm = Math.max(0, state.enemyRhythm - dt);
      if (state.enemyRhythm <= 0) {
        state.enemyRhythm = rhythmMax;
        const shielded = state.hasShield;
        const dmg = shielded ? 0 : diff.enemyDmg;
        if (shielded) {
          state.hasShield = false;
          if (stage) stage.setShield(false);
          setTeacherLine('橡皮护盾展开格挡！敌方弹幕即将撞上护盾！');
        } else {
          state.heroHp = Math.max(0, state.heroHp - dmg);
          if (diff.resetComboOnHit) {
            state.combo = 0;
          }
          if (state.heroHp > 0 && state.heroHp <= state.heroMaxHp * 0.3 && !state.lowHpAlerted) {
            state.lowHpAlerted = true;
            audio.playSfx('low_health');
          }
          setTeacherLine('敌方发射墨弹偷袭！抓紧节奏反击打断它！');
        }

        const willDefeat = state.heroHp <= 0;
        if (willDefeat) {
          state.isAnimatingShot = true;
        }
        audio.playEnemyLaunch();

        const onEnemyImpact = () => {
          if (state.screen !== 'battle') return;
          if (shielded) {
            audio.playSfx('shield');
            setTeacherLine('橡皮护盾成功弹反敌方攻击！');
          } else {
            if (stage) {
              stage.setHeroHp(state.heroHp, state.heroMaxHp);
              stage.setCombo(state.combo);
            }
            audio.playSfx('hurt');
          }
          updateBattleHUD();
          if (willDefeat) {
            scheduleTimer(() => {
              if (state.screen === 'battle') {
                finishRound({ defeated: true });
              }
            }, 420);
          }
        };

        if (stage) {
          stage.playEnemyAttackSequence(
            {
              shielded,
              damage: dmg,
              isBoss: isCurrentBoss(),
              enemySkin: getCurrentEncounter()?.skin,
            },
            onEnemyImpact
          );
        } else {
          onEnemyImpact();
        }
      }
    }

    if (stage) {
      stage.setEnemyRhythm(state.enemyRhythm, rhythmMax, state.enemyRhythmPaused);
    }
    syncEnemyRhythmVisuals(rhythmMax, isCurrentBoss());
  }, 100);

  window.addEventListener('beforeunload', flushDailySeconds);
}

/* =========================================================
   事件绑定与调试契约
   ========================================================= */

function returnToLobby() {
  clearPendingTimers();
  flushDailySeconds();
  state.isAnimatingShot = false;
  switchScreen('home');
  renderHome();
}

function bindEvents() {
  const unlockOnce = () => audio.unlock();
  window.addEventListener('pointerdown', unlockOnce, { once: true });
  window.addEventListener('keydown', unlockOnce, { once: true });

  // 顶部大厅 5 Tab 切换
  document.querySelectorAll('.lobby-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      switchHomeTab(tabBtn.dataset.tab || 'lobby');
      renderHome();
    });
  });

  // 顶部难度切换 (easy / normal / hard)
  document.querySelectorAll('.difficulty-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const next = saveSettings({ difficulty: btn.dataset.difficulty });
      state.difficulty = next.difficulty;
      renderHome();
    });
  });

  // 顶部轮次词数切换 (5 / 10 / 15)
  document.querySelectorAll('.round-size-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const next = saveSettings({ roundSize: Number(btn.dataset.roundSize) });
      state.roundSize = next.roundSize;
      renderHome();
    });
  });

  // 大厅模式海报卡切换 (choice / phonics / spelling / mixed)
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const m = btn.dataset.mode;
      state.mode = m === 'phonics' || m === 'spelling' || m === 'mixed' ? m : 'choice';
      renderHome();
    });
  });

  // 战备水枪靶场试射按钮（重放当前预览中的水枪）
  els.btnArsenalDemo?.addEventListener('click', () => {
    audio.unlock();
    fireArsenalDemo(null, { autoScroll: false });
  });

  // Boss 试炼场：Boss 选择、档位与模式切换
  document.querySelectorAll('.boss-select-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const skin = btn.dataset.bossSkin;
      state.selectedBossSkin = BOSS_PROFILES[skin] ? skin : 'boss_dj';
      renderHome();
    });
  });

  document.querySelectorAll('.boss-tier-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      state.bossTier = Number(btn.dataset.bossTier) || 15;
      renderHome();
    });
  });

  document.querySelectorAll('.boss-mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const m = btn.dataset.bossMode;
      state.mode = m === 'phonics' || m === 'spelling' || m === 'mixed' ? m : 'choice';
      renderHome();
    });
  });

  els.btnStartBossTrial?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    startBossTrial(state.bossTier);
  });

  // 大厅 3 张紧凑任务卡联动
  els.cardMissionUnits?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    if (state.semester === 'stickers') state.semester = 'g3s1';
    switchHomeTab('units');
    renderHome();
  });

  els.cardMissionWrong?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const wrongList = getWrongWords();
    if (wrongList.length > 0) {
      startCustomWrongRound(wrongList, 'FSRS 错词特训');
    } else {
      switchHomeTab('wrong');
      renderHome();
    }
  });

  els.cardMissionStickers?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    state.semester = 'stickers';
    switchHomeTab('units');
    renderHome();
  });

  // 教材版本切换（人教 PEP ⇄ 剑桥 Join In）
  document.querySelectorAll('.edition-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      switchEdition(btn.dataset.edition);
    });
  });

  // 3→6 年级阶梯爬坡开战
  els.btnStartClimb?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    startClimbRound();
  });

  // 单元远征年级 & 贴纸切换
  document.querySelectorAll('.grade-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const sem = tab.dataset.semester || 'g3s1';
      state.semester = sem === 'stickers' || VALID_SEMESTER_IDS.has(sem) ? sem : 'g3s1';
      if (state.semester !== 'stickers') {
        const firstInSem = getActiveUnits().find((u) => u.grade === state.semester);
        if (firstInSem) state.selectedUnitId = firstInSem.id;
      }
      renderHome();
    });
  });

  // 错词与收藏子页签切换
  document.querySelectorAll('.wrong-subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.unlock();
      audio.playSfx('click');
      const sub = btn.dataset.wrongSubtab;
      state.wrongSubTab = sub === 'favorites' || sub === 'custom' ? sub : 'wrong';
      renderHome();
    });
  });

  // 底部进入彩墨行动主按钮
  els.btnQuickStart?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const targetUnit = getSelectedUnit();
    if (targetUnit) {
      startUnitRound(targetUnit.id, false);
    }
  });

  // 错词特训 / 收藏特训按钮
  els.btnReviewWrong?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const wrongList = getWrongWords();
    if (wrongList.length > 0) {
      startCustomWrongRound(wrongList, 'FSRS 错词特训');
    }
  });

  els.btnReviewFav?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const favList = getFavoriteWords();
    if (favList.length > 0) {
      startCustomWordsRound(favList, '我的收藏词特训');
    }
  });

  // 自定义词表保存 & 开打
  els.btnSaveCustomOnly?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const res = saveCustomWords(els.customWordsInput?.value || '');
    if (els.customWordsStatus) {
      els.customWordsStatus.textContent = `已保存 ${res.count} 词`;
    }
    renderHome();
  });

  els.btnSaveCustomPlay?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const res = saveCustomWords(els.customWordsInput?.value || '');
    if (els.customWordsStatus) {
      els.customWordsStatus.textContent = `已保存 ${res.count} 词`;
    }
    if (res.count > 0) {
      startCustomWordsRound(res.words, '自定义词表行动');
    } else {
      audio.playSfx('error');
    }
  });

  // 音效 & BGM 切换
  const handleToggleMute = () => {
    audio.unlock();
    audio.toggleMute();
    syncAudioButtons();
  };
  const handleToggleBgm = () => {
    audio.unlock();
    audio.toggleBgm();
    syncAudioButtons();
  };
  els.btnHomeMute?.addEventListener('click', handleToggleMute);
  els.btnBattleMute?.addEventListener('click', handleToggleMute);
  els.btnHomeBgm?.addEventListener('click', handleToggleBgm);
  els.btnBattleBgm?.addEventListener('click', handleToggleBgm);

  // 护眼弹窗
  els.btnCloseEyeRest?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    closeEyeRestModal();
  });

  // 战斗返回
  els.btnBattleBack?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    returnToLobby();
  });
  els.btnBattleEsc?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    returnToLobby();
  });

  // 听发音
  const handleReplayAudio = () => {
    const word = getCurrentWord();
    if (!word) return;
    speakWordWithFeedback(word.en, els.btnReplayAudio);
    setTeacherLine(`正在朗读：${word.en}（${word.zh}）`);
    state.enemyRhythmPaused = Math.max(state.enemyRhythmPaused, 2.0);
    if (stage) stage.pauseBoss(2.0);
  };
  els.btnReplayAudio?.addEventListener('click', handleReplayAudio);

  // 战斗题干收藏星标
  els.btnToggleFav?.addEventListener('click', () => {
    const word = getCurrentWord();
    if (!word) return;
    audio.unlock();
    audio.playSfx('click');
    toggleFavorite(word.id);
    syncPromptFavoriteBtn(word);
  });

  // 中文显隐开关
  els.btnToggleCn?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    state.showCnHint = !state.showCnHint;
    if (els.promptCn) {
      els.promptCn.classList.toggle('hidden', !state.showCnHint);
    }
    if (els.btnToggleCn) {
      els.btnToggleCn.classList.toggle('active', state.showCnHint);
      const lbl = els.btnToggleCn.querySelector('span');
      if (lbl) lbl.textContent = state.showCnHint ? '隐藏中文' : '看中文';
    }
    syncBountyPill();
    const word = getCurrentWord();
    if (word) updateActionGuide(word);
  });

  els.btnPhonicsUndo?.addEventListener('click', undoPhonicsSlot);
  els.btnPhonicsClear?.addEventListener('click', () => clearPhonicsSlots(true));

  // 键盘拼写模式实时槽位 & 提交
  let prevSpellLen = 0;
  els.spellingInput?.addEventListener('input', () => {
    const word = getCurrentWord();
    if (!word) return;
    const val = els.spellingInput.value || '';
    if (val.length > prevSpellLen) {
      audio.unlock();
      audio.playSfx('type');
    }
    prevSpellLen = val.length;
    renderSpellingSlots(word, val);
  });

  els.spellingInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitSpellingAnswer();
    }
  });

  els.btnSpellingFire?.addEventListener('click', submitSpellingAnswer);

  // Q/E/R 技能槽点击
  [els.skillQ, els.skillE, els.skillR].forEach((btn) => {
    btn?.addEventListener('click', () => {
      handleSkill(btn.dataset.skill || btn.dataset.ult);
    });
  });

  // 结算页按钮
  els.btnResultRetryWrong?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    if (state.roundWrongWords.length > 0) {
      startCustomWrongRound(state.roundWrongWords, '错词巩固特训');
    }
  });

  els.btnResultNextClimb?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    const nextTier = state.climbResult?.nextTier ?? getClimbState(state.edition).tier;
    startClimbRound(nextTier);
  });

  els.btnResultReplay?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    if (state.isClimbMode) {
      startClimbRound(state.climbTier);
    } else if (state.isBossTrial) {
      startBossTrial(state.bossTier);
    } else if (state.unitId) {
      startUnitRound(state.unitId, state.isWrongOnlyMode);
    } else if (state.isWrongOnlyMode) {
      startCustomWrongRound(state.roundWords, state.customTitle || '错词特训');
    } else {
      startCustomWordsRound(state.roundWords, state.customTitle || '自定义词表行动');
    }
  });

  els.btnResultHome?.addEventListener('click', () => {
    audio.unlock();
    audio.playSfx('click');
    switchScreen('home');
    renderHome();
  });

  // 键盘快捷键：1-4 选词，Q/E/R 技能，Space 听发音，ESC 返回大厅
  window.addEventListener('keydown', (e) => {
    if (state.screen !== 'battle') return;
    if (isModalOpen()) return;

    const activeEl = document.activeElement;
    const isTypingInput =
      activeEl &&
      (activeEl === els.spellingInput ||
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA');

    if (e.key === 'Escape') {
      e.preventDefault();
      audio.unlock();
      audio.playSfx('click');
      returnToLobby();
      return;
    }

    if (isTypingInput) {
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      handleReplayAudio();
      return;
    }

    if (state.isAnimatingShot) return;

    const k = e.key.toLowerCase();
    if (k === 'q' || k === 'e' || k === 'r') {
      e.preventDefault();
      handleSkill(k);
      return;
    }

    if (getEffectiveMode() === 'choice') {
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const idx = num - 1;
        const btn = els.choiceArea?.querySelector(`.choice-card[data-index="${idx}"]`);
        const opt = state.currentOptions[idx];
        if (btn && !btn.disabled && opt) {
          handleChoiceClick(opt, btn);
        }
      }
    }
  });
}

function registerDebugHook() {
  window.__xiaoyuDebug = {
    getState: () => {
      const prof = getProfile();
      const arsenal = getArsenal();
      const enc = getCurrentEncounter();
      const rhythmMax = getCurrentRhythmMax();
      const climb = getClimbState(state.edition);
      const edMeta = getEditionMeta(state.edition);
      return {
        screen: state.screen,
        activeTab: state.activeTab,
        edition: state.edition,
        editionLabel: edMeta.shortLabel,
        editionUnitCount: getActiveUnits().length,
        editionWordCount: getActiveWords().length,
        climbTier: state.isClimbMode ? state.climbTier : climb.tier,
        climbBestTier: climb.bestTier,
        isClimbMode: state.isClimbMode,
        mode: state.mode,
        effectiveMode: getEffectiveMode(),
        difficulty: state.difficulty,
        semester: state.semester,
        unitId: state.unitId,
        wordIndex: state.wordIndex,
        totalWords: state.roundWords.length,
        encounterIndex: getCurrentEncounterNumber(),
        totalEncounters: getTotalEncounters(),
        encounterArchetype: enc?.archetype || 'normal',
        enemySkin: enc?.skin || 'slime',
        selectedBossSkin: state.selectedBossSkin,
        arsenalPreviewWeaponId: state.arsenalPreviewWeaponId || arsenal.equipped,
        weaponCount: WEAPONS.length,
        wordAudioMapSize: Object.keys(WORD_AUDIO_MAP || {}).length,
        encounterHp: enc?.hp ?? 0,
        encounterMaxHp: enc?.maxHp ?? 0,
        isBoss: isCurrentBoss(),
        isBossTrial: state.isBossTrial,
        bossPhase: state.bossPhase,
        interrupts: state.interrupts,
        bossHp: state.bossHp,
        bossMaxHp: state.bossMaxHp,
        heroHp: state.heroHp,
        heroMaxHp: state.heroMaxHp,
        enemyRhythm: Number(state.enemyRhythm.toFixed(1)),
        enemyRhythmMax: rhythmMax,
        isRedZone: state.enemyRhythm < rhythmMax * 0.35 && state.enemyRhythmPaused <= 0,
        showCnHint: state.showCnHint,
        lastDefeated: state.lastDefeated,
        combo: state.combo,
        maxCombo: state.maxCombo,
        ultCharge: state.ultCharge,
        hasShield: state.hasShield,
        dailySeconds: state.dailySeconds,
        wrongCount: getWrongWords(null, state.edition).length,
        isAnimatingShot: state.isAnimatingShot,
        level: prof.level,
        xp: prof.xp,
        levelXp: prof.levelXp,
        nextLevelXp: prof.nextLevelXp,
        coins: prof.coins,
        equippedWeapon: arsenal.equipped,
        roundSize: state.roundSize,
        favoriteCount: getFavoriteWords().length,
        enemyMode: stage ? stage.state.enemyMode : 'idle',
        currentOptionsEn: state.currentOptions.map((o) => o.en),
      };
    },
    setEdition: (ed) => {
      switchEdition(ed);
      return state.edition;
    },
    startClimb: (tier = null) => {
      startClimbRound(tier);
      return state.climbTier;
    },
    grantCoins: (amount = 100) => {
      const res = addReward({ xp: 0, coins: Number(amount) || 0 });
      renderHome();
      syncProfileUI();
      return res.coins;
    },
    forceEnemyRhythm: (sec = 0.2) => {
      const rhythmMax = getCurrentRhythmMax();
      state.enemyRhythmPaused = 0;
      state.enemyRhythm = Math.max(0, Math.min(rhythmMax, Number(sec) || 0));
      if (stage) {
        stage.setEnemyRhythm(state.enemyRhythm, rhythmMax, 0);
      }
      syncEnemyRhythmVisuals(rhythmMax, isCurrentBoss());
      return state.enemyRhythm;
    },
    setHeroHp: (hp = 100) => {
      state.heroHp = Math.max(0, Math.min(state.heroMaxHp, Number(hp) || 0));
      if (stage) stage.setHeroHp(state.heroHp, state.heroMaxHp);
      updateBattleHUD();
      return state.heroHp;
    },
    fireWeaponDemo: (weaponId = null) => {
      const targetWeapon = WEAPONS.find((w) => w.id === weaponId) || getArsenal().weapon;
      fireArsenalDemo(targetWeapon);
      return targetWeapon.id;
    },
    triggerEyeRest: () => {
      showEyeRestModal();
    },
    triggerSkill: (kind) => {
      handleSkill(kind);
    },
    getCurrentAnswer: () => {
      const w = getCurrentWord();
      if (!w) return null;
      return {
        id: w.id,
        en: w.en,
        zh: w.zh,
        syllables: w.syllables,
        tricky: w.tricky,
      };
    },
  };
}

function init() {
  bindEvents();
  registerDebugHook();
  startTimers();
  switchScreen('home');
  switchHomeTab('lobby');
  renderHome();
}

init();
