/**
 * 《小鱼岛守卫战 · Word Knight》v4.0 UI 壳层与引擎编排主入口 (纯 ESM)
 * - 4 位 8 方向无武器干员 + 8 把手绘分离武器 + 3 套绘本海岛主题
 * - 人教 PEP（851 词）+ 剑桥 Join In（1,456 词）双教材 3–6 年级 + 进阶爬坡 + 5 种出题样式
 * - 100dvh 战斗舞台 + 分离旋转炮塔/迫击炮/风车 + [C] 战术技 + 20 肉鸽词条三选一 + Lv3 分支进化
 * - 全端响应式：桌面 1280×800 / iPad 1024×768 / 手机横屏 844×390 / 手机竖屏 390×844
 * - 全局调试钩子 window.__xiaoyuDebug
 */

import {
  ARENA_THEMES,
  HERO_ROSTER,
  QUESTION_STYLES,
  DIFFICULTIES,
  BUILDINGS,
  WORLD_CONFIG,
  GAME_MODES,
  HERO_WEAPONS,
  PERK_POOL,
} from '../data/catalog.js';
import {
  loadProfile,
  saveProfile,
  getEditions,
  getSemesters,
  getClimbTiers,
  getUnits,
  getWordById,
  pickBountyWord,
  pickDistractors,
  buildPhonicsChallenge,
  recordReview,
  getWrongWords,
  removeWrongWord,
  clearWrongWords,
  getEditionSummary,
  recordRunSummary,
  getStats,
  getTrickyParts,
  createSessionWordDirector,
} from './memory.js';
import { WORD_AUDIO_MAP, audio } from './audio.js';
import { createInputManager } from './input.js';
import { createGameEngine } from './engine.js';

const memoryBridge = {
  loadProfile,
  saveProfile,
  getEditions,
  getSemesters,
  getClimbTiers,
  getUnits,
  getWordById,
  pickBountyWord,
  pickDistractors,
  buildPhonicsChallenge,
  recordReview,
  getWrongWords,
  removeWrongWord,
  clearWrongWords,
  getEditionSummary,
  recordRunSummary,
  getStats,
  getTrickyParts,
  createSessionWordDirector,
};

const WOOD_ICO_HTML =
  '<svg class="ico-wood" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="4" width="13" height="8" rx="2.5" fill="#D97706" stroke="#1E293B" stroke-width="1.4"/><line x1="4.5" y1="6.8" x2="11.5" y2="6.8" stroke="#FEF3C7" stroke-width="1.2" stroke-linecap="round"/><line x1="5.5" y1="9.2" x2="10.5" y2="9.2" stroke="#92400E" stroke-width="1.2" stroke-linecap="round"/></svg>';

const PERK_MAP = new Map(PERK_POOL.map((p) => [p.id, p]));
const MODE_MAP = new Map(GAME_MODES.map((m) => [m.id, m]));
const WEAPON_MAP = new Map(HERO_WEAPONS.map((w) => [w.id, w]));
const HERO_MAP = new Map(HERO_ROSTER.map((h) => [h.id, h]));
const THEME_MAP = new Map(ARENA_THEMES.map((t) => [t.id, t]));
const QSTYLE_MAP = new Map(QUESTION_STYLES.map((q) => [q.id, q]));

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTrickyWordHtml(en, tricky) {
  const parts = getTrickyParts(en, tricky);
  if (!parts || !parts.highlight) {
    return escapeHtml(en);
  }
  return `${escapeHtml(parts.prefix)}<mark class="tricky-hl">${escapeHtml(parts.highlight)}</mark>${escapeHtml(parts.suffix)}`;
}

function formatSecClock(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function isTouchPreferred() {
  if (typeof window === 'undefined') return false;
  const smallViewport = window.innerWidth <= 1024;
  const coarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const hasTouchPoints = (navigator.maxTouchPoints || 0) > 0;
  return smallViewport || coarsePointer || hasTouchPoints;
}

function bootApp() {
  const els = {
    screenLobby: document.getElementById('screen-lobby'),
    screenPlay: document.getElementById('screen-play'),
    canvasStage: document.getElementById('canvas-stage'),
    canvas: document.getElementById('game-canvas'),

    // 大厅
    statToday: document.getElementById('stat-today'),
    statWrong: document.getElementById('stat-wrong'),
    statCoins: document.getElementById('stat-coins'),
    statEndless: document.getElementById('stat-endless'),
    statBlitz: document.getElementById('stat-blitz'),
    btnLobbyMute: document.getElementById('btn-lobby-mute'),
    btnLobbyBgm: document.getElementById('btn-lobby-bgm'),
    heroCurriculumTag: document.getElementById('hero-curriculum-tag'),
    heroThemeTag: document.getElementById('hero-theme-tag'),
    heroModeTag: document.getElementById('hero-mode-tag'),
    heroPreviewCanvas: document.getElementById('hero-preview-canvas'),
    heroPortraitImg: document.getElementById('hero-portrait-img'),
    heroWeaponBadge: document.getElementById('hero-weapon-badge'),
    heroWeaponThumb: document.getElementById('hero-weapon-thumb'),
    heroLoadoutTxt: document.getElementById('hero-loadout-txt'),
    heroLoadoutDesc: document.getElementById('hero-loadout-desc'),
    heroPassiveTag: document.getElementById('hero-passive-tag'),
    heroPassiveDesc: document.getElementById('hero-passive-desc'),
    heroSkillTag: document.getElementById('hero-skill-tag'),
    heroSkillDesc: document.getElementById('hero-skill-desc'),
    modeSelector: document.getElementById('mode-selector'),
    heroSelector: document.getElementById('hero-selector'),
    weaponSelector: document.getElementById('weapon-selector'),
    themeSelector: document.getElementById('theme-selector'),
    editionTabs: document.getElementById('edition-tabs'),
    semesterTabs: document.getElementById('semester-tabs'),
    wordbookStats: document.getElementById('wordbook-stats'),
    unitSelector: document.getElementById('unit-selector'),
    unitWordSummary: document.getElementById('unit-word-summary'),
    questionStyleSelector: document.getElementById('question-style-selector'),
    difficultySelector: document.getElementById('difficulty-selector'),
    btnOpenWrong: document.getElementById('btn-open-wrong'),
    lobbyWrongBadge: document.getElementById('lobby-wrong-badge'),
    btnStartGame: document.getElementById('btn-start-game'),

    // 战斗 HUD
    hudDayBadge: document.getElementById('hud-day-badge'),
    hudPhaseBadge: document.getElementById('hud-phase-badge'),
    hudTimer: document.getElementById('hud-timer'),
    btnSkipDay: document.getElementById('btn-skip-day'),
    hudBaseItem: document.getElementById('hud-base-item'),
    hudBaseBar: document.getElementById('hud-base-bar'),
    hudBaseTxt: document.getElementById('hud-base-txt'),
    hudHeroItem: document.getElementById('hud-hero-item'),
    hudHeroBar: document.getElementById('hud-hero-bar'),
    hudHeroTxt: document.getElementById('hud-hero-txt'),
    hudHeroShield: document.getElementById('hud-hero-shield'),
    hudWoodPill: document.getElementById('hud-wood-pill'),
    hudWood: document.getElementById('hud-wood'),
    hudCrystalPill: document.getElementById('hud-crystal-pill'),
    hudCrystal: document.getElementById('hud-crystal'),
    hudBlitzScorePill: document.getElementById('hud-blitz-score-pill'),
    hudBlitzScore: document.getElementById('hud-blitz-score'),
    hudComboPill: document.getElementById('hud-combo-pill'),
    hudCombo: document.getElementById('hud-combo'),
    hudAmmoPill: document.getElementById('hud-ammo-pill'),
    hudTowerEnergyPill: document.getElementById('hud-tower-energy-pill'),
    btnTacticSkill: document.getElementById('btn-tactic-skill'),
    hudSkillIco: document.getElementById('hud-skill-ico'),
    hudSkillTxt: document.getElementById('hud-skill-txt'),
    hudWordProgress: document.getElementById('hud-word-progress'),

    hudBountyPanel: document.getElementById('hud-bounty-panel'),
    bountyModeTag: document.getElementById('bounty-mode-tag'),
    bountyPrefix: document.getElementById('bounty-prefix'),
    bountyZh: document.getElementById('bounty-zh'),
    bountyEmoji: document.getElementById('bounty-emoji'),
    bountyPhonetic: document.getElementById('bounty-phonetic'),
    bountyComboTag: document.getElementById('bounty-combo-tag'),
    phonicsSlots: document.getElementById('phonics-slots'),
    btnSpeakWord: document.getElementById('btn-speak-word'),
    wrongFeedbackBanner: document.getElementById('wrong-feedback-banner'),
    wrongFeedbackText: document.getElementById('wrong-feedback-text'),

    hudNightPanel: document.getElementById('hud-night-panel'),
    nightWaveTitle: document.getElementById('night-wave-title'),
    hudEnemiesLeft: document.getElementById('hud-enemies-left'),
    nightCrateBanner: document.getElementById('night-crate-banner'),
    nightCrateZh: document.getElementById('night-crate-zh'),
    btnNightCrateSpeak: document.getElementById('btn-night-crate-speak'),
    bossHpWrap: document.getElementById('boss-hp-wrap'),
    bossHpTxt: document.getElementById('boss-hp-txt'),
    bossHpBar: document.getElementById('boss-hp-bar'),

    hudPerksStrip: document.getElementById('hud-perks-strip'),

    playEyecareTimer: document.getElementById('play-eyecare-timer'),
    btnPlayMute: document.getElementById('btn-play-mute'),
    btnPlayBgm: document.getElementById('btn-play-bgm'),
    btnToggleTouch: document.getElementById('btn-toggle-touch'),
    btnBackLobby: document.getElementById('btn-back-lobby'),
    eyecareBanner: document.getElementById('eyecare-banner'),
    btnDismissEyecare: document.getElementById('btn-dismiss-eyecare'),
    playToast: document.getElementById('play-toast'),

    // 底部建造栏
    buildBar: document.getElementById('build-bar'),
    buildPadName: document.getElementById('build-pad-name'),
    buildPadStatus: document.getElementById('build-pad-status'),
    buildOptions: document.getElementById('build-options'),
    buildExisting: document.getElementById('build-existing'),
    existingName: document.getElementById('existing-name'),
    existingHpBar: document.getElementById('existing-hp-bar'),
    existingHpTxt: document.getElementById('existing-hp-txt'),
    btnPadUpgrade: document.getElementById('btn-pad-upgrade'),
    upgradeBtnLabel: document.getElementById('upgrade-btn-label'),
    btnPadBranchA: document.getElementById('btn-pad-branch-a'),
    branchALabel: document.getElementById('branch-a-label'),
    btnPadBranchB: document.getElementById('btn-pad-branch-b'),
    branchBLabel: document.getElementById('branch-b-label'),
    btnPadRepair: document.getElementById('btn-pad-repair'),
    repairBtnLabel: document.getElementById('repair-btn-label'),
    btnPadDemolish: document.getElementById('btn-pad-demolish'),

    // 触控按键区
    touchControls: document.getElementById('touch-controls'),
    touchJoystick: document.getElementById('touch-joystick'),
    joystickThumb: document.getElementById('joystick-thumb'),
    btnTouchAttack: document.getElementById('btn-touch-attack'),
    btnTouchRoll: document.getElementById('btn-touch-roll'),
    touchRollPct: document.getElementById('touch-roll-pct'),
    btnTouchBuild: document.getElementById('btn-touch-build'),
    touchBuildLbl: document.getElementById('touch-build-lbl'),
    btnTouchSpeak: document.getElementById('btn-touch-speak'),
    btnTouchSkill: document.getElementById('btn-touch-skill'),
    touchSkillIco: document.getElementById('touch-skill-ico'),
    touchSkillLbl: document.getElementById('touch-skill-lbl'),

    // 弹窗
    modalWrong: document.getElementById('modal-wrong'),
    wrongModalList: document.getElementById('wrong-modal-list'),
    btnCloseWrong: document.getElementById('btn-close-wrong'),
    btnCloseWrongFoot: document.getElementById('btn-close-wrong-foot'),
    btnClearWrong: document.getElementById('btn-clear-wrong'),

    modalPerk: document.getElementById('modal-perk'),
    perkModalTitle: document.getElementById('perk-modal-title'),
    perkModalSub: document.getElementById('perk-modal-sub'),
    perkCardsGrid: document.getElementById('perk-cards-grid'),

    modalResult: document.getElementById('modal-result'),
    resultStars: document.getElementById('result-stars'),
    modalResultTitle: document.getElementById('modal-result-title'),
    resultSubtitle: document.getElementById('result-subtitle'),
    resultModeBanner: document.getElementById('result-mode-banner'),
    resKills: document.getElementById('res-kills'),
    resWords: document.getElementById('res-words'),
    resCombo: document.getElementById('res-combo'),
    resCoins: document.getElementById('res-coins'),
    resultWrongList: document.getElementById('result-wrong-list'),
    btnResultLobby: document.getElementById('btn-result-lobby'),
    btnResultRetry: document.getElementById('btn-result-retry'),
  };

  const profile = loadProfile();
  const appState = {
    gameMode: MODE_MAP.has(profile.gameMode) ? profile.gameMode : 'classic',
    heroId: HERO_MAP.has(profile.heroId) ? profile.heroId : 'fish_captain',
    weaponId: WEAPON_MAP.has(profile.weaponId) ? profile.weaponId : 'blaster',
    arenaTheme: THEME_MAP.has(profile.arenaTheme) ? profile.arenaTheme : 'coral',
    edition: profile.edition === 'joinin' ? 'joinin' : 'pep',
    semester: profile.semester || 'g3s1',
    climbTier:
      profile.climbTier && typeof profile.climbTier === 'object'
        ? { pep: Number(profile.climbTier.pep) || 0, joinin: Number(profile.climbTier.joinin) || 0 }
        : { pep: 0, joinin: 0 },
    unitScope: profile.unitScope || 'all',
    questionStyle: QSTYLE_MAP.has(profile.questionStyle) ? profile.questionStyle : 'mixed',
    difficulty: DIFFICULTIES[profile.difficulty] ? profile.difficulty : 'standard',
    currentBountyWord: null,
    currentBountyMode: 'choose_word',
    currentPhonics: null,
    activePad: null,
    activeBranchIds: null,
    perkChoices: [],
    lastPerkStripSig: '',
    hudState: {
      mode: MODE_MAP.has(profile.gameMode) ? profile.gameMode : 'classic',
      heroId: HERO_MAP.has(profile.heroId) ? profile.heroId : 'fish_captain',
      weaponId: WEAPON_MAP.has(profile.weaponId) ? profile.weaponId : 'blaster',
      arenaTheme: THEME_MAP.has(profile.arenaTheme) ? profile.arenaTheme : 'coral',
      day: 1,
      wave: 1,
      totalDays: WORLD_CONFIG.totalDays,
      phase: 'day',
      wood: 0,
      crystal: 0,
      blitzScore: 0,
      cratesCount: 0,
      ammo: 18,
      maxAmmo: 18,
      heroShield: 0,
      heroMaxShield: 0,
      skillCharge: 3,
      skillCooldown: 0,
      aegisTimer: 0,
      towerEnergy: 100,
      towerEnergyMax: 100,
      wordProgress: null,
      activePerks: {},
    },
    inPlay: false,
    touchManualOverride: null,
    eyeCareSeconds: 0,
    eyeCareWarned: false,
    sessionWrongIds: [],
    sessionKills: 0,
    prevEnemyCount: 0,
    prevPhase: 'day',
    lastSpeakCount: audio.getDebugState().speakCount || 0,
    speakPulseTimer: null,
    toastTimer: null,
    wrongFeedbackTimer: null,
    eyeCareInterval: null,
  };

  // 初始化音频静音与 BGM 偏好（静默不发声）
  audio.setMuted(Boolean(profile.soundMuted));
  audio.setBgmEnabled(Boolean(profile.bgmOn));

  let inputManager = null;
  let engine = null;

  function persistPrefs() {
    const latest = loadProfile();
    latest.gameMode = appState.gameMode;
    latest.heroId = appState.heroId;
    latest.weaponId = appState.weaponId;
    latest.arenaTheme = appState.arenaTheme;
    latest.edition = appState.edition;
    latest.semester = appState.semester;
    latest.climbTier = { ...appState.climbTier };
    latest.unitScope = appState.unitScope;
    latest.questionStyle = appState.questionStyle;
    latest.difficulty = appState.difficulty;
    latest.soundMuted = audio.isMuted();
    latest.bgmOn = audio.isBgmOn();
    saveProfile(latest);
  }

  function syncAudioButtons() {
    const isMuted = audio.isMuted();
    const isBgm = audio.isBgmOn();

    [els.btnLobbyMute, els.btnPlayMute].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-off', isMuted);
      btn.setAttribute('aria-pressed', String(!isMuted));
      if (btn === els.btnPlayMute) {
        btn.textContent = isMuted ? '🔇' : '🔊';
      } else {
        const ico = btn.querySelector('.chip-ico');
        if (ico) ico.textContent = isMuted ? '🔇' : '🔊';
      }
    });

    [els.btnLobbyBgm, els.btnPlayBgm].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-off', !isBgm);
      btn.setAttribute('aria-pressed', String(isBgm));
    });
  }

  function refreshLobbyStats() {
    const stats = getStats();
    if (els.statToday) els.statToday.textContent = String(stats.todayPracticed || 0);
    if (els.statWrong) els.statWrong.textContent = String(stats.wrongCount || 0);
    if (els.statCoins) els.statCoins.textContent = String(stats.coins || 0);
    if (els.statEndless) els.statEndless.textContent = `${stats.bestEndlessWave || 0}波`;
    if (els.statBlitz) els.statBlitz.textContent = `${stats.bestBlitzScore || 0}分`;
    if (els.lobbyWrongBadge) {
      const count = stats.wrongCount || 0;
      els.lobbyWrongBadge.textContent = String(count);
      els.lobbyWrongBadge.classList.toggle('hidden', count <= 0);
    }
    renderModeSelector(stats);
  }

  // 大厅 8 方向活体干员 + 武器旋转预览缓存
  const previewAssets = { heroes: {}, weapons: {} };
  for (const h of HERO_ROSTER) {
    const dirs = h.dirMode === 'dir5' ? ['s', 'se', 'e', 'ne', 'n'] : ['s', 'e', 'n'];
    const map = {};
    for (const d of dirs) {
      map[d] = [1, 2, 3, 4].map((idx) => {
        const img = new Image();
        img.src = `${h.spriteDir}/${d}-${idx}.png`;
        return img;
      });
    }
    previewAssets.heroes[h.id] = map;
  }
  for (const w of HERO_WEAPONS) {
    const img = new Image();
    img.src = w.sprite || 'assets/sprites/weapons/wpn-1.png';
    previewAssets.weapons[w.id] = img;
  }

  let previewRafId = 0;
  function renderHeroPreviewFrame(nowMs) {
    const c = els.heroPreviewCanvas;
    if (c && !appState.inPlay) {
      const pctx = c.getContext?.('2d');
      if (pctx) {
        const w = c.width;
        const h = c.height;
        const cx = w * 0.5;
        const cy = h * 0.56;
        const t = (nowMs || 0) * 0.001;
        const heroObj = HERO_MAP.get(appState.heroId) || HERO_ROSTER[0];
        const wpnObj = WEAPON_MAP.get(appState.weaponId) || HERO_WEAPONS[0];
        const dirCycle = [2, 1, 0, 7, 6, 5, 4, 3];
        const cycleIdx = Math.floor(t / 0.72) % dirCycle.length;
        const dir8 = dirCycle[cycleIdx];
        const dir5Map = [
          ['e', false],
          ['se', false],
          ['s', false],
          ['se', true],
          ['e', true],
          ['ne', true],
          ['n', false],
          ['ne', false],
        ];
        const dir3Map = [
          ['e', false],
          ['s', false],
          ['s', false],
          ['s', true],
          ['e', true],
          ['n', true],
          ['n', false],
          ['n', false],
        ];
        const [dirKey, flipX] = (heroObj.dirMode === 'dir5' ? dir5Map : dir3Map)[dir8] || ['s', false];
        const fIdx = Math.floor(t * 7.2) % 4;
        const heroImg = previewAssets.heroes[heroObj.id]?.[dirKey]?.[fIdx];
        const wpnImg = previewAssets.weapons[wpnObj.id];
        const aimAngle = dir8 * (Math.PI / 4) + Math.sin(t * 3) * 0.14;
        const aimBehind = Math.sin(aimAngle) < -0.28;
        const aimLeft = Math.cos(aimAngle) < 0;

        pctx.clearRect(0, 0, w, h);

        // 地面投影
        pctx.fillStyle = 'rgba(30, 41, 59, 0.18)';
        pctx.beginPath();
        pctx.ellipse(cx, cy + 44, 34, 11, 0, 0, Math.PI * 2);
        pctx.fill();

        const drawWeaponPreview = () => {
          if (!wpnImg || !wpnImg.complete || wpnImg.naturalWidth <= 0) return;
          const wSize = (wpnObj.drawSize || 42) * 1.45;
          const gx = wpnObj.gripX ?? 0.3;
          const gy = wpnObj.gripY ?? 0.52;
          const hx = cx + Math.cos(aimAngle) * 18;
          const hy = cy - 4 + Math.sin(aimAngle) * 14;
          pctx.save();
          pctx.translate(hx, hy);
          pctx.rotate(aimAngle);
          if (aimLeft) pctx.scale(1, -1);
          pctx.drawImage(wpnImg, -wSize * gx, -wSize * gy, wSize, wSize);
          pctx.restore();
        };

        if (aimBehind) drawWeaponPreview();

        const stride = 1 + Math.sin(t * 14.4) * 0.04;
        pctx.save();
        pctx.translate(cx, cy - 8 + Math.abs(Math.sin(t * 7.2)) * -4);
        pctx.scale((flipX ? -1 : 1) * stride, 1 / stride);
        if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
          pctx.drawImage(heroImg, -56, -56, 112, 112);
        }
        pctx.restore();

        if (!aimBehind) drawWeaponPreview();
      }
    }
    previewRafId = requestAnimationFrame(renderHeroPreviewFrame);
  }
  if (typeof requestAnimationFrame === 'function' && els.heroPreviewCanvas) {
    previewRafId = requestAnimationFrame(renderHeroPreviewFrame);
  }

  function syncHeroLoadoutPreview() {
    const modeObj = MODE_MAP.get(appState.gameMode) || GAME_MODES[0];
    const heroObj = HERO_MAP.get(appState.heroId) || HERO_ROSTER[0];
    const weaponObj = WEAPON_MAP.get(appState.weaponId) || HERO_WEAPONS[0];
    const themeObj = THEME_MAP.get(appState.arenaTheme) || ARENA_THEMES[0];
    const edObj = getEditions().find((e) => e.id === appState.edition) || getEditions()[0];
    const edSummary = getEditionSummary(appState.edition, 'all');

    if (els.heroCurriculumTag) {
      els.heroCurriculumTag.textContent = `${edObj?.name || '人教 PEP'} · ${edSummary.total} 词`;
    }
    if (els.heroThemeTag) {
      els.heroThemeTag.textContent = `${themeObj.icon} ${themeObj.name}`;
    }
    if (els.heroModeTag) {
      els.heroModeTag.textContent = `${modeObj.icon} ${modeObj.name}`;
    }
    if (els.heroPortraitImg) {
      els.heroPortraitImg.src = heroObj.portrait;
      els.heroPortraitImg.alt = heroObj.name;
    }
    if (els.heroWeaponThumb) {
      els.heroWeaponThumb.src = weaponObj.sprite || 'assets/sprites/weapons/wpn-1.png';
      els.heroWeaponThumb.alt = weaponObj.name;
    }
    if (els.heroWeaponBadge?.animate) {
      els.heroWeaponBadge.animate(
        [{ transform: 'scale(0.86)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }],
        { duration: 220, easing: 'ease-out' }
      );
    }
    if (els.heroLoadoutTxt) {
      els.heroLoadoutTxt.textContent = `${heroObj.icon} ${heroObj.name} × ${weaponObj.icon} ${weaponObj.name}`;
    }
    if (els.heroPassiveTag) {
      els.heroPassiveTag.textContent = `被动 · ${heroObj.passiveName}`;
    }
    if (els.heroPassiveDesc) {
      els.heroPassiveDesc.textContent = heroObj.passiveDesc;
    }
    if (els.heroSkillTag) {
      els.heroSkillTag.textContent = `${heroObj.skillIcon} [C] ${heroObj.skillName}`;
    }
    if (els.heroSkillDesc) {
      els.heroSkillDesc.textContent = heroObj.skillDesc;
    }
    if (els.heroLoadoutDesc) {
      els.heroLoadoutDesc.textContent = `${weaponObj.desc} · ${themeObj.desc}`;
    }
  }

  function showToast(msg, tone = 'info') {
    if (!els.playToast || !msg) return;
    els.playToast.textContent = String(msg);
    els.playToast.className = `play-toast tone-${tone}`;
    clearTimeout(appState.toastTimer);
    appState.toastTimer = setTimeout(() => {
      els.playToast.classList.add('hidden');
    }, 2400);
  }

  function pulseSpeakButtons() {
    [els.btnSpeakWord, els.btnTouchSpeak, els.btnNightCrateSpeak].forEach((btn) => {
      if (btn) btn.classList.add('is-speaking');
    });
    clearTimeout(appState.speakPulseTimer);
    appState.speakPulseTimer = setTimeout(() => {
      [els.btnSpeakWord, els.btnTouchSpeak, els.btnNightCrateSpeak].forEach((btn) => {
        if (btn) btn.classList.remove('is-speaking');
      });
    }, 850);
  }

  function renderModeSelector(statsOverride = null) {
    if (!els.modeSelector) return;
    const stats = statsOverride || getStats();
    els.modeSelector.innerHTML = '';

    for (const mode of GAME_MODES) {
      const btn = createEl('button', 'mode-card');
      btn.type = 'button';
      btn.dataset.modeId = mode.id;
      btn.classList.toggle('active', appState.gameMode === mode.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.gameMode === mode.id));

      let recordBadge = mode.badge;
      if (mode.id === 'classic' && stats.bestStars > 0) {
        recordBadge = `${'⭐'.repeat(stats.bestStars)}`;
      } else if (mode.id === 'endless' && stats.bestEndlessWave > 0) {
        recordBadge = `最高第${stats.bestEndlessWave}波`;
      } else if (mode.id === 'blitz' && stats.bestBlitzScore > 0) {
        recordBadge = `最高${stats.bestBlitzScore}分`;
      }

      const head = createEl('div', 'mode-head');
      head.appendChild(createEl('span', 'mode-name', `${mode.icon} ${mode.name}`));
      head.appendChild(createEl('span', 'mode-record-badge', recordBadge));
      btn.appendChild(head);
      btn.appendChild(createEl('span', 'mode-desc', mode.desc));

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        selectMode(mode.id);
      });

      els.modeSelector.appendChild(btn);
    }
  }

  function renderWeaponSelector() {
    if (!els.weaponSelector) return;
    els.weaponSelector.innerHTML = '';

    for (const w of HERO_WEAPONS) {
      const btn = createEl('button', 'weapon-card');
      btn.type = 'button';
      btn.dataset.weaponId = w.id;
      btn.title = w.desc;
      btn.classList.toggle('active', appState.weaponId === w.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.weaponId === w.id));

      const head = createEl('div', 'weapon-head');
      const thumb = createEl('img', 'weapon-thumb');
      thumb.src = w.sprite || 'assets/sprites/weapons/wpn-1.png';
      thumb.alt = w.name;
      thumb.width = 42;
      thumb.height = 42;
      head.appendChild(thumb);
      head.appendChild(createEl('span', 'weapon-name', w.name));
      btn.appendChild(head);

      const badges = createEl('div', 'weapon-badges');
      badges.appendChild(createEl('span', 'weapon-tag', w.tag));
      badges.appendChild(createEl('span', 'weapon-mag', `💧${w.magSize || 12}发`));
      btn.appendChild(badges);

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        selectWeapon(w.id);
      });

      els.weaponSelector.appendChild(btn);
    }
  }

  function selectMode(modeId) {
    if (!MODE_MAP.has(modeId)) return false;
    appState.gameMode = modeId;
    persistPrefs();
    renderModeSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function selectWeapon(weaponId) {
    if (!WEAPON_MAP.has(weaponId)) return false;
    appState.weaponId = weaponId;
    persistPrefs();
    renderWeaponSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function renderHeroSelector() {
    if (!els.heroSelector) return;
    els.heroSelector.innerHTML = '';
    for (const h of HERO_ROSTER) {
      const btn = createEl('button', 'hero-select-card');
      btn.type = 'button';
      btn.dataset.heroId = h.id;
      btn.title = `${h.passiveName}：${h.passiveDesc}\n[C] ${h.skillName}：${h.skillDesc}`;
      btn.classList.toggle('active', appState.heroId === h.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.heroId === h.id));

      const thumb = createEl('img', 'hero-select-thumb');
      thumb.src = h.portrait;
      thumb.alt = h.name;
      thumb.width = 40;
      thumb.height = 40;
      btn.appendChild(thumb);

      const meta = createEl('div', 'hero-select-meta');
      meta.appendChild(createEl('span', 'hero-select-name', `${h.icon} ${h.name}`));
      meta.appendChild(createEl('span', 'hero-select-sub', `${h.title} · ❤️${h.hp}${h.shield ? ` 🛡️${h.shield}` : ''}`));
      btn.appendChild(meta);

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        selectHero(h.id);
      });

      els.heroSelector.appendChild(btn);
    }
  }

  function selectHero(heroId) {
    if (!HERO_MAP.has(heroId)) return false;
    appState.heroId = heroId;
    persistPrefs();
    renderHeroSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function renderThemeSelector() {
    if (!els.themeSelector) return;
    els.themeSelector.innerHTML = '';
    for (const th of ARENA_THEMES) {
      const btn = createEl('button', 'theme-select-card');
      btn.type = 'button';
      btn.dataset.themeId = th.id;
      btn.title = th.desc;
      btn.classList.toggle('active', appState.arenaTheme === th.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.arenaTheme === th.id));

      const sw = createEl('img', 'theme-swatch');
      sw.src = th.bgTile;
      sw.alt = th.name;
      sw.width = 34;
      sw.height = 34;
      btn.appendChild(sw);

      const meta = createEl('div', 'theme-select-meta');
      meta.appendChild(createEl('span', 'theme-select-name', `${th.icon} ${th.name}`));
      meta.appendChild(createEl('span', 'theme-select-desc', th.desc));
      btn.appendChild(meta);

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        selectTheme(th.id);
      });

      els.themeSelector.appendChild(btn);
    }
  }

  function selectTheme(themeId) {
    if (!THEME_MAP.has(themeId)) return false;
    appState.arenaTheme = themeId;
    persistPrefs();
    renderThemeSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function selectEdition(editionId) {
    if (editionId !== 'pep' && editionId !== 'joinin') return false;
    appState.edition = editionId;
    appState.unitScope = 'all';
    persistPrefs();
    renderEditionAndSemesterSelectors();
    renderUnitSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function selectSemester(semId) {
    appState.semester = semId || 'all';
    appState.unitScope = 'all';
    persistPrefs();
    renderEditionAndSemesterSelectors();
    renderUnitSelector();
    syncHeroLoadoutPreview();
    return true;
  }

  function renderEditionAndSemesterSelectors() {
    if (els.editionTabs) {
      els.editionTabs.innerHTML = '';
      for (const ed of getEditions()) {
        const sum = getEditionSummary(ed.id, 'all');
        const btn = createEl('button', 'edition-tab');
        btn.type = 'button';
        btn.dataset.editionId = ed.id;
        btn.classList.toggle('active', appState.edition === ed.id);
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(appState.edition === ed.id));
        btn.appendChild(createEl('span', 'edition-name', `📘 ${ed.name} (${sum.total}词)`));
        btn.appendChild(createEl('span', 'edition-tag', ed.regionTag || '全8册'));
        btn.addEventListener('click', () => {
          audio.unlock?.();
          audio.playSfx?.('click');
          selectEdition(ed.id);
        });
        els.editionTabs.appendChild(btn);
      }
    }

    if (els.semesterTabs) {
      els.semesterTabs.innerHTML = '';
      const items = [
        { id: 'all', label: '全8册', cls: '' },
        ...getSemesters().map((s) => ({ id: s.id, label: s.short, cls: '' })),
        { id: 'climb', label: '🏔️ 爬坡阶梯', cls: 'is-climb' },
        { id: 'wrong', label: '🎯 错词专练', cls: 'is-wrong' },
      ];
      for (const item of items) {
        const btn = createEl('button', `semester-pill ${item.cls}`.trim(), item.label);
        btn.type = 'button';
        btn.dataset.semesterId = item.id;
        btn.classList.toggle('active', appState.semester === item.id);
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(appState.semester === item.id));
        btn.addEventListener('click', () => {
          audio.unlock?.();
          audio.playSfx?.('click');
          selectSemester(item.id);
        });
        els.semesterTabs.appendChild(btn);
      }
    }

    if (els.wordbookStats) {
      const sum = getEditionSummary(appState.edition, appState.semester);
      els.wordbookStats.textContent = `当前范围 ${sum.total} 词 · 已学 ${sum.learned} · 待复习 ${sum.due} · 错词 ${sum.wrong}`;
    }
  }

  function renderUnitSelector() {
    if (!els.unitSelector) return;
    els.unitSelector.innerHTML = '';

    if (appState.semester === 'climb') {
      const tiers = getClimbTiers();
      const curTierIdx = appState.climbTier[appState.edition] || 0;
      tiers.forEach((tierObj, idx) => {
        const btn = createEl('button', 'unit-chip');
        btn.type = 'button';
        btn.dataset.climbTier = String(idx);
        btn.classList.toggle('active', curTierIdx === idx);
        btn.appendChild(createEl('span', '', tierObj.title));
        btn.appendChild(createEl('span', 'unit-chip-sub', tierObj.short));
        btn.addEventListener('click', () => {
          audio.unlock?.();
          audio.playSfx?.('click');
          appState.climbTier[appState.edition] = idx;
          appState.unitScope = 'all';
          persistPrefs();
          renderEditionAndSemesterSelectors();
          renderUnitSelector();
        });
        els.unitSelector.appendChild(btn);
      });
      if (els.unitWordSummary) {
        const activeTier = tiers[curTierIdx] || tiers[0];
        els.unitWordSummary.textContent = `爬坡模式：${activeTier.title}（${activeTier.modeHint}）`;
      }
      return;
    }

    if (appState.semester === 'wrong') {
      const wrongList = getWrongWords(appState.edition);
      const chip = createEl('span', 'unit-chip active', `🎯 本教材待巩固错词 ${wrongList.length} 个（零错词自动回退全册）`);
      els.unitSelector.appendChild(chip);
      if (els.unitWordSummary) {
        els.unitWordSummary.textContent = `已选：错词专练（${wrongList.length}词）`;
      }
      return;
    }

    const units = getUnits(appState.edition, appState.semester);

    const makeChip = (id, label, sub, wordCount) => {
      const btn = createEl('button', 'unit-chip');
      btn.type = 'button';
      btn.dataset.unitId = id;
      btn.classList.toggle('active', appState.unitScope === id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.unitScope === id));
      btn.appendChild(createEl('span', '', label));
      if (sub) btn.appendChild(createEl('span', 'unit-chip-sub', sub));

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        appState.unitScope = id;
        persistPrefs();
        renderUnitSelector();
      });
      return { btn, wordCount };
    };

    const totalCount = units.reduce((acc, u) => acc + (u.words?.length || 0), 0);
    const allChip = makeChip('all', '🌟 全部单元', `${totalCount}词`, totalCount);
    els.unitSelector.appendChild(allChip.btn);

    let activeText = `全部 ${totalCount} 词`;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const uCount = u.words?.length || 0;
      const chipLabel = `${u.icon || '📘'} ${u.unitLabel || `Unit ${i + 1}`}`;
      const chipSub = `${u.title || ''} (${uCount})`;
      const { btn } = makeChip(u.id, chipLabel, chipSub, uCount);
      if (appState.unitScope === u.id) {
        activeText = `${u.gradeLabel || ''} ${u.unitLabel} · ${u.title}（${uCount}词）`;
      }
      els.unitSelector.appendChild(btn);
    }

    if (els.unitWordSummary) {
      els.unitWordSummary.textContent = `已选：${activeText}`;
    }
  }

  function renderQuestionStyleSelector() {
    if (!els.questionStyleSelector) return;
    els.questionStyleSelector.innerHTML = '';
    for (const qs of QUESTION_STYLES) {
      const btn = createEl('button', 'qstyle-card');
      btn.type = 'button';
      btn.dataset.qstyleId = qs.id;
      btn.title = qs.desc;
      btn.classList.toggle('active', appState.questionStyle === qs.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.questionStyle === qs.id));

      btn.appendChild(createEl('span', 'qstyle-title', `${qs.icon} ${qs.name}`));
      btn.appendChild(createEl('span', 'qstyle-sub', qs.badge));

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        selectQuestionStyle(qs.id);
      });

      els.questionStyleSelector.appendChild(btn);
    }
  }

  function selectQuestionStyle(styleId) {
    if (!QSTYLE_MAP.has(styleId)) return false;
    appState.questionStyle = styleId;
    persistPrefs();
    renderQuestionStyleSelector();
    return true;
  }

  function renderDifficultySelector() {
    if (!els.difficultySelector) return;
    els.difficultySelector.innerHTML = '';
    for (const diff of Object.values(DIFFICULTIES)) {
      const btn = createEl('button', 'diff-card');
      btn.type = 'button';
      btn.dataset.difficulty = diff.id;
      btn.classList.toggle('active', appState.difficulty === diff.id);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(appState.difficulty === diff.id));

      const head = createEl('div', 'diff-head');
      head.appendChild(createEl('span', 'diff-name', diff.name));
      head.appendChild(createEl('span', 'diff-tag', diff.tag));
      btn.appendChild(head);
      btn.appendChild(
        createEl('span', 'diff-desc', `白 ${diff.daySec}s / 夜 ${diff.nightSec}s · ${diff.rewardMult}x星币`)
      );

      btn.addEventListener('click', () => {
        audio.unlock?.();
        audio.playSfx?.('click');
        appState.difficulty = diff.id;
        persistPrefs();
        renderDifficultySelector();
      });

      els.difficultySelector.appendChild(btn);
    }
  }

  function renderWrongModalList() {
    if (!els.wrongModalList) return;
    const wrongWords = getWrongWords();
    els.wrongModalList.innerHTML = '';

    if (!wrongWords || wrongWords.length === 0) {
      els.wrongModalList.appendChild(
        createEl('div', 'wrong-empty', '🎉 太棒了！目前错词图鉴空空如也，继续保持呀！')
      );
      return;
    }

    for (const item of wrongWords) {
      const word = typeof item === 'string' ? getWordById(item) : item;
      if (!word) continue;

      const card = createEl('div', 'wrong-word-card');
      const main = createEl('div', 'wrong-word-main');
      const enEl = createEl('div', 'wrong-word-en');
      enEl.innerHTML = `${escapeHtml(word.emoji || '📘')} ${renderTrickyWordHtml(word.en, word.tricky)}`;
      const metaEl = createEl(
        'div',
        'wrong-word-meta',
        `${word.zh || ''} ${word.phonetic || ''} · 错${item.wrongCount || 1}次`
      );
      main.appendChild(enEl);
      main.appendChild(metaEl);

      const actions = createEl('div', 'wrong-word-actions');
      const speakBtn = createEl('button', 'wrong-mini-btn', '🔊 读');
      speakBtn.type = 'button';
      speakBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.unlock?.();
        audio.speakWord(word.en);
      });

      const masterBtn = createEl('button', 'wrong-mini-btn is-mastered', '✅ 掌握');
      masterBtn.type = 'button';
      masterBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.playSfx?.('success');
        removeWrongWord(word.id);
        renderWrongModalList();
        refreshLobbyStats();
      });

      actions.appendChild(speakBtn);
      actions.appendChild(masterBtn);

      card.appendChild(main);
      card.appendChild(actions);
      card.addEventListener('click', () => {
        audio.unlock?.();
        audio.speakWord(word.en);
      });

      els.wrongModalList.appendChild(card);
    }
  }

  function openWrongModal() {
    renderWrongModalList();
    els.modalWrong?.classList.remove('hidden');
  }

  function closeWrongModal() {
    els.modalWrong?.classList.add('hidden');
  }

  function choosePerk(perkId) {
    if (!perkId) return false;
    const res = engine?.selectPerk?.(perkId);
    audio.playSfx?.('success');
    appState.perkChoices = [];
    els.modalPerk?.classList.add('hidden');
    return res !== false;
  }

  function handlePerkChoice({ choices, reason } = {}) {
    const list = Array.isArray(choices) ? choices.slice(0, 3) : [];
    if (list.length === 0) return;
    appState.perkChoices = list;

    if (els.perkModalTitle) {
      els.perkModalTitle.textContent =
        reason === 'wave' ? '🌊 波次突破 · 选一项强力词条！' : '✨ 词学觉醒 · 选一项海岛词条！';
    }
    if (els.perkCardsGrid) {
      els.perkCardsGrid.innerHTML = '';
      list.forEach((rawPerk, index) => {
        const meta = PERK_MAP.get(rawPerk.id) || rawPerk;
        const perk = { ...meta, ...rawPerk };
        const curStack = Number(
          perk.currentStack ?? perk.stack ?? appState.hudState.activePerks?.[perk.id] ?? 0
        );
        const maxStack = Number(perk.maxStack ?? 3);
        const nextStack = Math.min(maxStack, curStack + 1);

        const card = createEl('button', 'perk-card');
        card.type = 'button';
        card.dataset.perkId = perk.id;
        card.dataset.choiceIndex = String(index);

        card.appendChild(createEl('span', 'perk-card-num', String(index + 1)));
        card.appendChild(createEl('span', 'perk-card-cat', perk.category || '强化'));
        card.appendChild(createEl('div', 'perk-card-icon', perk.icon || '✨'));
        card.appendChild(createEl('h3', 'perk-card-name', perk.name || perk.id));
        card.appendChild(
          createEl(
            'span',
            'perk-card-stack',
            curStack >= maxStack ? `已满层 Lv.${maxStack}` : `Lv.${curStack} → Lv.${nextStack}`
          )
        );
        card.appendChild(createEl('p', 'perk-card-desc', perk.desc || ''));

        card.addEventListener('click', () => {
          audio.unlock?.();
          choosePerk(perk.id);
        });

        els.perkCardsGrid.appendChild(card);
      });
    }

    els.modalPerk?.classList.remove('hidden');
  }

  function renderPerksStrip(activePerks) {
    if (!els.hudPerksStrip) return;
    const entries = activePerks && typeof activePerks === 'object'
      ? Object.entries(activePerks).filter(([, lv]) => Number(lv) > 0)
      : [];
    const sig = entries.map(([id, lv]) => `${id}:${lv}`).join('|');
    if (sig === appState.lastPerkStripSig) return;
    appState.lastPerkStripSig = sig;

    if (entries.length === 0) {
      els.hudPerksStrip.innerHTML = '';
      els.hudPerksStrip.classList.add('hidden');
      return;
    }

    els.hudPerksStrip.innerHTML = '';
    for (const [id, lv] of entries) {
      const perk = PERK_MAP.get(id);
      const icon = perk?.icon || '✨';
      const name = perk?.name || id;
      const chip = createEl('span', 'perk-chip', `${icon}×${lv}`);
      chip.title = `${name} Lv.${lv}`;
      els.hudPerksStrip.appendChild(chip);
    }
    els.hudPerksStrip.classList.remove('hidden');
  }

  function renderBuildOptionsMarkup() {
    if (!els.buildOptions) return;
    els.buildOptions.innerHTML = '';
    const order = [
      { type: 'wall', key: '1' },
      { type: 'turret', key: '2' },
      { type: 'frost', key: '3' },
      { type: 'windmill', key: '4' },
      { type: 'mortar', key: '5' },
    ];
    for (const slot of order) {
      const cfg = BUILDINGS[slot.type];
      if (!cfg) continue;
      const lv1 = cfg.levels[0];
      const btn = createEl('button', 'build-card-btn');
      btn.type = 'button';
      btn.dataset.buildType = slot.type;
      btn.title = cfg.shortDesc || '';

      const top = createEl('div', 'build-card-top');
      top.appendChild(createEl('span', '', `${cfg.icon} ${cfg.name}`));
      const kbd = createEl('kbd', 'kbd-cap', slot.key);
      top.appendChild(kbd);
      btn.appendChild(top);

      const cost = createEl('div', 'build-cost-row');
      const woodCostSpan = createEl('span', 'cost-chip');
      woodCostSpan.innerHTML = `${WOOD_ICO_HTML}${lv1.wood}`;
      cost.appendChild(woodCostSpan);
      if (lv1.crystal > 0) cost.appendChild(createEl('span', 'cost-chip', `💎${lv1.crystal}`));
      btn.appendChild(cost);

      btn.addEventListener('click', () => {
        audio.unlock?.();
        engine?.buildAtActivePad?.(slot.type);
      });

      els.buildOptions.appendChild(btn);
    }
  }

  function updateBuildBar(padInfo) {
    appState.activePad = padInfo || null;
    if (!els.buildBar) return;

    const near = Boolean(padInfo);
    els.buildBar.classList.toggle('hidden', !near);
    if (els.btnTouchBuild) {
      els.btnTouchBuild.classList.toggle('is-ready', near);
      if (els.touchBuildLbl) {
        els.touchBuildLbl.textContent = near && padInfo.building ? '升级' : '建造';
      }
    }
    if (!near) {
      appState.activeBranchIds = null;
      return;
    }

    if (els.buildPadName) {
      els.buildPadName.textContent =
        padInfo.pad?.label || padInfo.label || padInfo.pad?.id || padInfo.id || '海岛基座';
    }

    const wood = Number(appState.hudState.wood) || 0;
    const crystal = Number(appState.hudState.crystal) || 0;
    const bld = padInfo.building || null;

    if (!bld) {
      appState.activeBranchIds = null;
      if (els.buildPadStatus) els.buildPadStatus.textContent = '空基座 · 选择建筑';
      els.buildOptions?.classList.remove('hidden');
      els.buildExisting?.classList.add('hidden');

      const buttons = els.buildOptions?.querySelectorAll('.build-card-btn') || [];
      buttons.forEach((btn) => {
        const type = btn.dataset.buildType;
        const lv1 = BUILDINGS[type]?.levels?.[0];
        if (!lv1) return;
        const canAfford = wood >= lv1.wood && crystal >= lv1.crystal;
        btn.classList.toggle('is-affordable', canAfford);
        btn.classList.toggle('is-short', !canAfford);
      });
    } else {
      const cfg = BUILDINGS[bld.type] || {};
      const lv = Number(bld.level ?? bld.lv ?? 1);
      const maxLv = cfg.levels?.length || 3;
      const hp = Math.max(0, Math.round(Number(bld.hp) || 0));
      const maxHp = Math.max(1, Math.round(Number(bld.maxHp) || 1));
      const branchId = bld.branch || bld.branchId || null;
      const branchInfo = branchId && cfg.branches?.[branchId] ? cfg.branches[branchId] : null;

      if (els.buildPadStatus) {
        els.buildPadStatus.textContent = branchInfo
          ? `已进化 · ${branchInfo.name}`
          : `已驻守 Lv.${lv}`;
      }
      els.buildOptions?.classList.add('hidden');
      els.buildExisting?.classList.remove('hidden');

      if (els.existingName) {
        const icon = branchInfo ? branchInfo.icon : cfg.icon || '🏰';
        const title = branchInfo ? branchInfo.name : cfg.name || bld.type;
        els.existingName.textContent = `${icon} ${title} Lv.${lv}`;
      }
      if (els.existingHpBar) {
        els.existingHpBar.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
      }
      if (els.existingHpTxt) {
        els.existingHpTxt.textContent = `${hp}/${maxHp}`;
      }

      const nextCfg = cfg.levels?.[lv];
      const canUp = Boolean(nextCfg && wood >= nextCfg.wood && crystal >= nextCfg.crystal);
      const branchList = cfg.branches && lv === 2 && nextCfg ? Object.values(cfg.branches) : null;

      if (branchList && branchList.length >= 2) {
        const [branchA, branchB] = branchList;
        appState.activeBranchIds = [branchA.id, branchB.id];

        els.btnPadUpgrade?.classList.add('hidden');
        els.btnPadBranchA?.classList.remove('hidden');
        els.btnPadBranchB?.classList.remove('hidden');

        const costHtml = `${WOOD_ICO_HTML}${nextCfg.wood}${nextCfg.crystal ? ` 💎${nextCfg.crystal}` : ''}`;
        if (els.branchALabel) {
          els.branchALabel.innerHTML = `${escapeHtml(branchA.icon)} ${escapeHtml(branchA.name)} ${costHtml}`;
        }
        if (els.branchBLabel) {
          els.branchBLabel.innerHTML = `${escapeHtml(branchB.icon)} ${escapeHtml(branchB.name)} ${costHtml}`;
        }
        if (els.btnPadBranchA) {
          els.btnPadBranchA.title = branchA.desc || '';
          els.btnPadBranchA.disabled = !canUp;
        }
        if (els.btnPadBranchB) {
          els.btnPadBranchB.title = branchB.desc || '';
          els.btnPadBranchB.disabled = !canUp;
        }
      } else {
        appState.activeBranchIds = null;
        els.btnPadBranchA?.classList.add('hidden');
        els.btnPadBranchB?.classList.add('hidden');
        els.btnPadUpgrade?.classList.remove('hidden');

        if (els.btnPadUpgrade && els.upgradeBtnLabel) {
          if (!nextCfg || lv >= maxLv) {
            els.upgradeBtnLabel.textContent = branchInfo ? `已进化·${branchInfo.name}` : '已满级';
            els.btnPadUpgrade.disabled = true;
          } else {
            els.upgradeBtnLabel.innerHTML = `升级 ${WOOD_ICO_HTML}${nextCfg.wood}${nextCfg.crystal ? ` 💎${nextCfg.crystal}` : ''}`;
            els.btnPadUpgrade.disabled = !canUp;
          }
        }
      }

      if (els.btnPadRepair && els.repairBtnLabel) {
        const damaged = hp < maxHp;
        els.btnPadRepair.disabled = !damaged;
        els.repairBtnLabel.textContent = damaged ? '修复' : '满血';
      }
    }
  }

  function syncTouchControlsVisibility() {
    if (!els.touchControls) return;
    const shouldShow =
      appState.touchManualOverride !== null ? appState.touchManualOverride : isTouchPreferred();
    els.touchControls.classList.toggle('hidden', !shouldShow);
    if (els.btnToggleTouch) {
      els.btnToggleTouch.classList.toggle('is-off', !shouldShow);
    }
  }

  function syncJoystickThumb() {
    const zone = els.touchJoystick;
    if (!els.joystickThumb || !inputManager?.getJoystickVisual) return;
    const vis = inputManager.getJoystickVisual();
    if (!vis || !vis.active) {
      zone?.classList.remove('is-dragging');
      els.joystickThumb.style.transform = 'translate(0px, 0px)';
      return;
    }
    zone?.classList.add('is-dragging');
    const dx = (vis.kx || 0) - (vis.ox || 0);
    const dy = (vis.ky || 0) - (vis.oy || 0);
    const scale = 28 / Math.max(1, vis.radius || 54);
    els.joystickThumb.style.transform = `translate(${(dx * scale).toFixed(1)}px, ${(dy * scale).toFixed(1)}px)`;
  }

  function handleStateSync(hudState) {
    if (!hudState) return;
    appState.hudState = { ...appState.hudState, ...hudState };

    const mode = hudState.mode || hudState.gameMode || appState.gameMode || 'classic';
    const day = Number(hudState.day || 1);
    const wave = Number(hudState.wave ?? hudState.day ?? 1);
    const totalDays = Number(hudState.totalDays || WORLD_CONFIG.totalDays || 3);
    const rawPhase = hudState.phase || 'day';
    const phase =
      rawPhase === 'night'
        ? 'night'
        : rawPhase === 'victory'
          ? 'victory'
          : rawPhase === 'defeat'
            ? 'defeat'
            : 'day';
    const timeLeft = Math.max(0, Math.ceil(Number(hudState.timeLeft ?? hudState.phaseTimer ?? 0)));

    // 统计夜晚/突袭击杀数
    const enemyCountNow = Math.max(
      0,
      Math.floor(Number(hudState.enemiesRemaining ?? hudState.enemiesLeft ?? hudState.enemyCount ?? 0))
    );
    if (phase === 'night' && appState.prevPhase === 'night' && enemyCountNow < appState.prevEnemyCount) {
      appState.sessionKills += appState.prevEnemyCount - enemyCountNow;
    }
    appState.prevPhase = phase;
    appState.prevEnemyCount = enemyCountNow;

    if (mode === 'blitz') {
      if (els.hudDayBadge) els.hudDayBadge.textContent = '⚡ 极速突袭';
      if (els.hudPhaseBadge) {
        els.hudPhaseBadge.textContent = '🔥 狂热冲分';
        els.hudPhaseBadge.classList.add('is-day');
        els.hudPhaseBadge.classList.remove('is-night');
      }
      if (els.btnSkipDay) els.btnSkipDay.classList.add('hidden');
      els.hudBaseItem?.classList.add('hidden');
      els.hudWoodPill?.classList.add('hidden');
      els.hudCrystalPill?.classList.add('hidden');
      els.hudBlitzScorePill?.classList.remove('hidden');
      if (els.hudBlitzScore) {
        els.hudBlitzScore.textContent = String(Math.floor(Number(hudState.blitzScore ?? 0)));
      }
    } else {
      els.hudBaseItem?.classList.remove('hidden');
      els.hudWoodPill?.classList.remove('hidden');
      els.hudCrystalPill?.classList.remove('hidden');
      els.hudBlitzScorePill?.classList.add('hidden');

      if (els.hudDayBadge) {
        els.hudDayBadge.textContent =
          mode === 'endless' ? `♾️ 无尽第 ${wave} 波` : `第 ${day}/${totalDays} 天`;
      }
      if (els.hudPhaseBadge) {
        if (mode === 'endless') {
          els.hudPhaseBadge.textContent =
            phase === 'night' ? '🌙 怪潮' : phase === 'victory' ? '🏆 胜利' : phase === 'defeat' ? '🛡️ 整备' : '☀️ 整备';
        } else {
          els.hudPhaseBadge.textContent =
            phase === 'night' ? '🌙 夜晚' : phase === 'victory' ? '🏆 胜利' : phase === 'defeat' ? '🛡️ 整备' : '☀️ 白天';
        }
        els.hudPhaseBadge.classList.toggle('is-day', phase === 'day');
        els.hudPhaseBadge.classList.toggle('is-night', phase === 'night');
      }
      if (els.btnSkipDay) els.btnSkipDay.classList.toggle('hidden', phase !== 'day');
    }

    if (els.hudTimer) els.hudTimer.textContent = `${timeLeft}s`;

    const baseHp = Math.max(0, Math.round(Number(hudState.baseHp ?? WORLD_CONFIG.baseMaxHp)));
    const baseMaxHp = Math.max(1, Math.round(Number(hudState.baseMaxHp ?? WORLD_CONFIG.baseMaxHp)));
    if (els.hudBaseBar) els.hudBaseBar.style.width = `${Math.min(100, (baseHp / baseMaxHp) * 100)}%`;
    if (els.hudBaseTxt) els.hudBaseTxt.textContent = `${baseHp}`;

    const heroHp = Math.max(0, Math.round(Number(hudState.heroHp ?? WORLD_CONFIG.heroMaxHp)));
    const heroMaxHp = Math.max(1, Math.round(Number(hudState.heroMaxHp ?? WORLD_CONFIG.heroMaxHp)));
    if (els.hudHeroBar) els.hudHeroBar.style.width = `${Math.min(100, (heroHp / heroMaxHp) * 100)}%`;
    if (els.hudHeroTxt) {
      els.hudHeroTxt.textContent = hudState.heroDead ? '复活中' : `${heroHp}`;
    }
    if (els.hudHeroShield) {
      const shield = Math.max(0, Math.round(Number(hudState.heroShield ?? 0)));
      const aegis = Number(hudState.aegisTimer || 0) > 0;
      els.hudHeroShield.classList.toggle('hidden', shield <= 0 && !aegis);
      els.hudHeroShield.textContent = aegis ? '🫧无敌' : `🛡️${shield}`;
    }

    if (els.hudWood) els.hudWood.textContent = String(Math.floor(Number(hudState.wood ?? 0)));
    if (els.hudCrystal) els.hudCrystal.textContent = String(Math.floor(Number(hudState.crystal ?? 0)));

    const combo = Math.max(0, Math.floor(Number(hudState.combo ?? 0)));
    if (els.hudComboPill && els.hudCombo) {
      els.hudComboPill.classList.toggle('hidden', combo <= 0);
      els.hudCombo.textContent = String(combo);
    }
    if (els.bountyComboTag) {
      els.bountyComboTag.classList.toggle('hidden', combo <= 0);
      els.bountyComboTag.textContent = `🔥 ${combo}连击`;
    }

    // 左卡：实时弹匣 & 炮塔词能 & 干员战术技胶囊
    const weaponObj = WEAPON_MAP.get(hudState.weaponId || appState.weaponId) || HERO_WEAPONS[0];
    const maxAmmo = Math.max(1, Math.round(Number(hudState.maxAmmo ?? weaponObj.magSize ?? 18)));
    const ammo = Math.max(0, Math.round(Number(hudState.ammo ?? maxAmmo)));
    const isReloading = Boolean(
      hudState.reloading ?? hudState.isReloading ?? Number(hudState.reloadTimer || 0) > 0
    );
    const isUnlimited = Boolean(
      hudState.unlimitedAmmo ??
        (Number(hudState.overloadTimer || 0) > 0 ||
          Number(hudState.unlimitedAmmoTimer || 0) > 0 ||
          Number(hudState.wordOverloadTimer || 0) > 0)
    );
    if (els.hudAmmoPill) {
      els.hudAmmoPill.classList.toggle('is-reloading', isReloading && !isUnlimited);
      els.hudAmmoPill.classList.toggle('is-unlimited', isUnlimited);
      if (isUnlimited) {
        els.hudAmmoPill.textContent = '🌟 无限弹药';
      } else if (isReloading) {
        els.hudAmmoPill.textContent = '🔄 装弹中';
      } else {
        els.hudAmmoPill.textContent = `💧 ${ammo}/${maxAmmo}`;
      }
    }

    if (els.hudTowerEnergyPill) {
      els.hudTowerEnergyPill.classList.toggle('hidden', mode === 'blitz');
      if (mode !== 'blitz') {
        let energyPct = 100;
        const rawEnergy = hudState.avgTowerEnergy ?? hudState.towerEnergyPct;
        if (Number.isFinite(Number(rawEnergy))) {
          energyPct = Math.round(Number(rawEnergy));
        } else if (hudState.towerEnergy && typeof hudState.towerEnergy === 'object') {
          const val = Number(hudState.towerEnergy.value ?? hudState.towerEnergy.current ?? 100);
          const mx = Math.max(
            1,
            Number(hudState.towerEnergy.max ?? hudState.towerEnergyMax ?? hudState.maxTowerEnergy ?? 100)
          );
          energyPct = Math.round((val / mx) * 100);
        } else if (
          hudState.towerEnergy !== undefined &&
          hudState.towerEnergy !== null &&
          Number.isFinite(Number(hudState.towerEnergy))
        ) {
          const val = Number(hudState.towerEnergy);
          const mx = Number(hudState.towerEnergyMax ?? hudState.maxTowerEnergy ?? 100);
          energyPct = mx > 0 ? Math.round((val / mx) * 100) : Math.round(val);
        }
        energyPct = Math.max(0, Math.min(100, energyPct));
        els.hudTowerEnergyPill.textContent = `⚡ 词能 ${energyPct}%`;
        els.hudTowerEnergyPill.classList.toggle('is-low', energyPct < 30);
      }
    }

    const activeHeroObj = HERO_MAP.get(hudState.heroId || appState.heroId) || HERO_ROSTER[0];
    const skillCharge = Math.max(0, Math.min(3, Math.floor(Number(hudState.skillCharge ?? 0))));
    const skillCd = Number(hudState.skillCooldown ?? 0);
    const skillReady = skillCharge >= 3 && skillCd <= 0.05;
    if (els.btnTacticSkill) {
      els.btnTacticSkill.classList.toggle('is-ready', skillReady);
      if (els.hudSkillIco) els.hudSkillIco.textContent = activeHeroObj.skillIcon || '🌀';
      if (els.hudSkillTxt) {
        els.hudSkillTxt.textContent = skillCd > 0.1
          ? `冷却 ${Math.ceil(skillCd)}s`
          : skillReady
            ? `${activeHeroObj.skillName} [C]`
            : `战术技 ${skillCharge}/3`;
      }
    }
    if (els.btnTouchSkill) {
      els.btnTouchSkill.classList.toggle('is-ready', skillReady);
      if (els.touchSkillIco) els.touchSkillIco.textContent = activeHeroObj.skillIcon || '🌀';
      if (els.touchSkillLbl) {
        els.touchSkillLbl.textContent = skillCd > 0.1 ? `${Math.ceil(skillCd)}s` : skillReady ? '技能' : `${skillCharge}/3`;
      }
    }

    // 中卡右侧：活水词库进度徽章
    if (els.hudWordProgress) {
      const wp = hudState.wordProgress;
      if (wp && typeof wp === 'object') {
        let text = wp.allMode
          ? `📚 ${wp.currentUnitLabel || '全册活水'}`
          : `📚 ${wp.currentUnitLabel || 'Unit'} · ${wp.masteredInUnit ?? 0}/${wp.totalInUnit ?? 0}`;
        const rehearsal = Math.max(0, Math.floor(Number(wp.rehearsalCount ?? 0)));
        if (rehearsal > 0) {
          text += ` · 🔁回炉${rehearsal}`;
        }
        els.hudWordProgress.textContent = text;
        els.hudWordProgress.classList.toggle('has-rehearsal', rehearsal > 0);
        els.hudWordProgress.title = wp.allMode
          ? '全册活水调度：智能优先复习生词与错词'
          : `${wp.currentUnitLabel || ''} ${wp.currentUnitTitle || ''}：全部单词连对2轮自动解锁下一单元`;
      } else {
        els.hudWordProgress.textContent = appState.unitScope === 'all' ? '📚 全册活水' : '📚 活水词库';
        els.hudWordProgress.classList.remove('has-rehearsal');
      }
    }

    // 中心面板：极速突袭全程 & 白天显示悬赏词；夜晚显示波次、宝箱与 Boss
    const showBounty = mode === 'blitz' || phase === 'day';
    const showNight = mode !== 'blitz' && phase === 'night';
    if (els.hudBountyPanel && els.hudNightPanel) {
      els.hudBountyPanel.classList.toggle('hidden', !showBounty);
      els.hudNightPanel.classList.toggle('hidden', !showNight);
    }

    if (showNight) {
      if (els.nightWaveTitle) {
        els.nightWaveTitle.textContent =
          mode === 'endless' ? `♾️ 无尽第 ${wave} 波怪潮中` : '🌙 夜晚怪潮守卫中';
      }
      const enemiesLeft = Math.max(
        0,
        Math.floor(Number(hudState.enemiesRemaining ?? hudState.enemiesLeft ?? hudState.enemyCount ?? 0))
      );
      if (els.hudEnemiesLeft) els.hudEnemiesLeft.textContent = String(enemiesLeft);

      const cratesCount = Number(hudState.cratesCount ?? 0);
      const crateWord = hudState.bountyWord || appState.currentBountyWord;
      const crateMode = hudState.resolvedQuestionMode || appState.currentBountyMode || 'choose_word';
      const showCrate = cratesCount > 0 && Boolean(crateWord);
      if (els.nightCrateBanner) {
        els.nightCrateBanner.classList.toggle('hidden', !showCrate);
        if (showCrate && els.nightCrateZh) {
          els.nightCrateZh.textContent = formatNightCratePrompt(crateWord, crateMode);
        }
      }

      const bossObj = hudState.boss && typeof hudState.boss === 'object' ? hudState.boss : null;
      const bossHp = Number(bossObj ? bossObj.hp : hudState.bossHp ?? 0);
      const bossMaxHp = Math.max(1, Number(bossObj ? bossObj.maxHp : hudState.bossMaxHp ?? 760));
      const bossActive = Boolean(
        bossObj?.active ?? hudState.bossActive ?? (bossObj && bossHp > 0) ?? (day >= 3 && bossHp > 0)
      );

      if (els.bossHpWrap) {
        els.bossHpWrap.classList.toggle('hidden', !bossActive);
        if (bossActive) {
          if (els.bossHpBar) {
            els.bossHpBar.style.width = `${Math.max(0, Math.min(100, (bossHp / bossMaxHp) * 100))}%`;
          }
          if (els.bossHpTxt) {
            els.bossHpTxt.textContent = `${Math.max(0, Math.round(bossHp))} / ${Math.round(bossMaxHp)}`;
          }
        }
      }
    }

    renderPerksStrip(hudState.activePerks);

    if (els.touchRollPct) {
      const pct = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            Number(
              hudState.rollChargePct ??
                hudState.ultPercent ??
                hudState.ultCharge ??
                (hudState.rollReady === false ? 0 : 100)
            )
          )
        )
      );
      els.touchRollPct.textContent = `${pct}%`;
    }

    // 监测音频 speakCount 变化以同步按钮 .is-speaking 脉冲
    const currentSpeakCount = audio.getDebugState().speakCount || 0;
    if (currentSpeakCount > appState.lastSpeakCount) {
      appState.lastSpeakCount = currentSpeakCount;
      pulseSpeakButtons();
    }

    if (appState.activePad) {
      updateBuildBar(appState.activePad);
    }
    syncJoystickThumb();
  }

  function formatNightCratePrompt(word, qMode = 'choose_word') {
    if (!word) return '';
    if (qMode === 'choose_meaning') {
      return `选中文：${word.en || ''}${word.phonetic ? ` ${word.phonetic}` : ''}`;
    }
    if (qMode === 'listen') {
      return '🎧 盲听找宝箱 · 点我听音';
    }
    return `找：${word.zh || word.en || ''} ${word.emoji || ''}`.trim();
  }

  function handleBountyChange(payload) {
    const word = payload && payload.word ? payload.word : payload;
    const qMode = payload?.mode || 'choose_word';
    const phonics = payload?.phonics || null;

    appState.currentBountyWord = word || null;
    appState.currentBountyMode = qMode;
    appState.currentPhonics = phonics;
    if (!word) return;

    if (els.bountyModeTag) {
      els.bountyModeTag.classList.remove('is-listen', 'is-phonics');
      if (qMode === 'choose_meaning') {
        els.bountyModeTag.textContent = '看词选义';
      } else if (qMode === 'listen') {
        els.bountyModeTag.textContent = '🎧 听音辨词 +35%';
        els.bountyModeTag.classList.add('is-listen');
      } else if (qMode === 'phonics') {
        els.bountyModeTag.textContent = '🧩 音节拼读';
        els.bountyModeTag.classList.add('is-phonics');
      } else {
        els.bountyModeTag.textContent = '看义选词';
      }
    }

    if (qMode === 'choose_meaning') {
      if (els.bountyPrefix) els.bountyPrefix.textContent = '选中文：';
      if (els.bountyZh) els.bountyZh.textContent = word.en || '';
      if (els.bountyEmoji) els.bountyEmoji.textContent = '🔤';
      if (els.bountyPhonetic) els.bountyPhonetic.textContent = word.phonetic || '';
    } else if (qMode === 'listen') {
      if (els.bountyPrefix) els.bountyPrefix.textContent = '盲听：';
      if (els.bountyZh) els.bountyZh.textContent = '🎧 听语音找单词';
      if (els.bountyEmoji) els.bountyEmoji.textContent = '👂';
      if (els.bountyPhonetic) els.bountyPhonetic.textContent = '';
    } else if (qMode === 'phonics') {
      if (els.bountyPrefix) els.bountyPrefix.textContent = '拼读：';
      if (els.bountyZh) els.bountyZh.textContent = word.zh || word.en || '';
      if (els.bountyEmoji) els.bountyEmoji.textContent = word.emoji || '🧩';
      if (els.bountyPhonetic) els.bountyPhonetic.textContent = word.phonetic || '';
    } else {
      if (els.bountyPrefix) els.bountyPrefix.textContent = '找：';
      if (els.bountyZh) els.bountyZh.textContent = word.zh || word.en || '';
      if (els.bountyEmoji) els.bountyEmoji.textContent = word.emoji || '✨';
      if (els.bountyPhonetic) els.bountyPhonetic.textContent = word.phonetic || '';
    }

    if (els.phonicsSlots) {
      if (qMode === 'phonics' && phonics && Array.isArray(phonics.steps)) {
        els.phonicsSlots.innerHTML = '';
        phonics.steps.forEach((syl, idx) => {
          const slot = createEl('span', 'phonics-slot');
          const maskLen = Math.max(2, String(syl || '').length);
          if (idx < phonics.stepIdx) {
            slot.classList.add('is-done');
            slot.textContent = `✓ ${syl}`;
          } else if (idx === phonics.stepIdx) {
            slot.classList.add('is-current');
            if ((phonics.stepMisses || 0) >= 1 && syl.length >= 2) {
              slot.textContent = `💡 ${syl[0]}${'_'.repeat(syl.length - 1)}`;
            } else {
              slot.textContent = `❓ ${'_'.repeat(maskLen)}`;
            }
          } else {
            slot.textContent = '_'.repeat(maskLen);
          }
          els.phonicsSlots.appendChild(slot);
        });
        els.phonicsSlots.classList.remove('hidden');
      } else {
        els.phonicsSlots.innerHTML = '';
        els.phonicsSlots.classList.add('hidden');
      }
    }

    if (els.nightCrateZh) {
      els.nightCrateZh.textContent = formatNightCratePrompt(word, qMode);
    }
    if (els.wrongFeedbackBanner) els.wrongFeedbackBanner.classList.add('hidden');
  }

  function handleWrongFeedback({ targetWord, targetLabel, expectedWord, mode, stepIdx } = {}) {
    const expected = expectedWord || appState.currentBountyWord;
    if (expected?.id && !appState.sessionWrongIds.includes(expected.id)) {
      appState.sessionWrongIds.push(expected.id);
    }
    if (!els.wrongFeedbackBanner || !els.wrongFeedbackText) return;
    if (!expected) return;

    let feedbackHtml = '';
    if (mode === 'phonics') {
      feedbackHtml = `点到干扰音节 <b>${escapeHtml(targetLabel || '')}</b>，请听发音拼「${escapeHtml(expected.zh)}」的第 ${(stepIdx ?? 0) + 1} 段！`;
    } else if (mode === 'choose_meaning') {
      feedbackHtml = `点到 <b>${escapeHtml(targetLabel || targetWord?.zh || '')}</b>，<b>${escapeHtml(expected.en)}</b> 的意思是「${escapeHtml(expected.zh)}」`;
    } else if (mode === 'listen') {
      feedbackHtml = `点到 <b>${escapeHtml(targetWord?.en || '')}</b>，再听一遍发音（提示：${escapeHtml(expected.zh)}）`;
    } else {
      const targetHtml = targetWord
        ? `点到 <b>${escapeHtml(targetWord.en)}</b>（${escapeHtml(targetWord.zh)}），`
        : '';
      const trickyWordHtml = renderTrickyWordHtml(expected.en, expected.tricky);
      feedbackHtml = `${targetHtml}我们要找的是 ${trickyWordHtml}（${escapeHtml(expected.zh)}）`;
    }
    els.wrongFeedbackText.innerHTML = feedbackHtml;
    els.wrongFeedbackBanner.classList.remove('hidden');

    clearTimeout(appState.wrongFeedbackTimer);
    appState.wrongFeedbackTimer = setTimeout(() => {
      els.wrongFeedbackBanner.classList.add('hidden');
    }, 4500);
  }

  function handleGameOver(result = {}) {
    els.modalPerk?.classList.add('hidden');
    const mode = result.mode || appState.hudState.mode || appState.gameMode || 'classic';
    const victory = Boolean(result.victory);
    const wordsCount = Number(result.wordsLearnedCount ?? result.wordsCollected ?? result.words ?? 0);
    const killsCount = Number(result.kills ?? appState.sessionKills ?? 0);
    const waveReached = Number(result.waveReached ?? result.wave ?? appState.hudState.wave ?? result.day ?? 1);
    const blitzScore = Number(result.blitzScore ?? appState.hudState.blitzScore ?? 0);
    const baseHpRatio = Math.max(0, Number(result.baseHp ?? 0)) / Math.max(1, WORLD_CONFIG.baseMaxHp);
    const computedStars = victory
      ? result.stars || (baseHpRatio >= 0.75 ? 3 : baseHpRatio >= 0.4 ? 2 : 1)
      : 0;

    const summary = recordRunSummary({
      victory,
      mode,
      edition: appState.edition,
      semester: appState.semester,
      dayReached: result.day ?? appState.hudState.day ?? 1,
      waveReached,
      blitzScore,
      kills: killsCount,
      wordsCollected: wordsCount,
      wrongCount: appState.sessionWrongIds.length,
      wrongWordIds: appState.sessionWrongIds,
      stars: computedStars,
    });

    refreshLobbyStats();
    const stars = victory ? Math.max(1, Math.min(3, Number(summary.stars) || 3)) : 0;

    if (els.resultStars) {
      if (mode === 'endless') {
        els.resultStars.textContent = waveReached >= 5 ? '🏆♾️🏆' : '♾️';
      } else if (mode === 'blitz') {
        els.resultStars.textContent = blitzScore >= 500 ? '🏆⚡🏆' : '⚡';
      } else {
        els.resultStars.textContent = victory ? '⭐'.repeat(stars) : '🛡️';
      }
    }

    if (els.modalResultTitle) {
      if (mode === 'endless') {
        els.modalResultTitle.textContent = `♾️ 无尽守岛结算 · 第 ${waveReached} 波`;
      } else if (mode === 'blitz') {
        els.modalResultTitle.textContent = '⚡ 极速突袭结算！';
      } else {
        els.modalResultTitle.textContent = victory ? '🎉 海岛守卫成功！' : '🛡️ 战术整备撤退';
      }
    }

    if (els.resultSubtitle) {
      if (mode === 'endless') {
        els.resultSubtitle.textContent = `成功抵御至第 ${waveReached} 波怪潮，历史最高：第 ${summary.bestEndlessWave} 波！`;
      } else if (mode === 'blitz') {
        els.resultSubtitle.textContent = `120秒单词突袭获得 ${blitzScore} 分，历史最高：${summary.bestBlitzScore} 分！`;
      } else {
        els.resultSubtitle.textContent = victory
          ? '小鱼和防线稳稳守住了整座海岛与单词宝藏！'
          : '本轮收获的经验与星币已全数保留，复习错词后再战！';
      }
    }

    if (els.resultModeBanner) {
      if (mode === 'endless') {
        els.resultModeBanner.textContent = `♾️ 到达波数：第 ${waveReached} 波 ｜ 最高纪录：第 ${summary.bestEndlessWave} 波`;
        els.resultModeBanner.classList.remove('hidden');
      } else if (mode === 'blitz') {
        els.resultModeBanner.textContent = `⚡ 本局积分：${blitzScore} 分 ｜ 最高纪录：${summary.bestBlitzScore} 分`;
        els.resultModeBanner.classList.remove('hidden');
      } else {
        els.resultModeBanner.classList.add('hidden');
      }
    }

    if (els.resKills) els.resKills.textContent = String(killsCount);
    if (els.resWords) els.resWords.textContent = String(wordsCount);
    if (els.resCombo) els.resCombo.textContent = String(result.maxCombo ?? result.combo ?? 0);
    if (els.resCoins) els.resCoins.textContent = `+${summary.earnedCoins ?? result.earnedCoins ?? 0}`;

    // 渲染本局 FSRS 错词清单（优先本局错词，补充近期错词本）
    if (els.resultWrongList) {
      els.resultWrongList.innerHTML = '';
      const rawIds =
        Array.isArray(result.wrongWords) && result.wrongWords.length > 0
          ? result.wrongWords
          : appState.sessionWrongIds.length > 0
            ? appState.sessionWrongIds
            : getWrongWords().slice(0, 6);
      const seen = new Set();
      const cards = [];
      for (const entry of rawIds) {
        const word = typeof entry === 'string' ? getWordById(entry) : entry;
        if (!word || seen.has(word.id)) continue;
        seen.add(word.id);
        cards.push(word);
      }

      if (cards.length === 0) {
        els.resultWrongList.appendChild(
          createEl('div', 'wrong-empty', '🌟 本局零错词，全词一次命中！太厉害啦！')
        );
      } else {
        for (const word of cards) {
          const card = createEl('div', 'wrong-word-card');
          const main = createEl('div', 'wrong-word-main');
          const enEl = createEl('div', 'wrong-word-en');
          enEl.innerHTML = `${escapeHtml(word.emoji || '📘')} ${renderTrickyWordHtml(word.en, word.tricky)}`;
          main.appendChild(enEl);
          main.appendChild(createEl('div', 'wrong-word-meta', `${word.zh || ''} ${word.phonetic || ''}`));

          const speakBtn = createEl('button', 'wrong-mini-btn', '🔊 跟读');
          speakBtn.type = 'button';
          speakBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.unlock?.();
            audio.speakWord(word.en);
          });

          card.appendChild(main);
          card.appendChild(speakBtn);
          card.addEventListener('click', () => {
            audio.unlock?.();
            audio.speakWord(word.en);
          });
          els.resultWrongList.appendChild(card);
        }
      }
    }

    els.modalResult?.classList.remove('hidden');
  }

  function ensureEngineReady() {
    if (!inputManager) {
      inputManager = createInputManager(els.canvas, {
        fire: els.btnTouchAttack,
        roll: els.btnTouchRoll,
        skill: els.btnTouchSkill,
        build: els.btnTouchBuild,
        speak: els.btnTouchSpeak,
      });
    }
    if (!engine) {
      engine = createGameEngine({
        canvas: els.canvas,
        memory: memoryBridge,
        audio,
        input: inputManager,
        callbacks: {
          onStateChange: handleStateSync,
          onStateSync: handleStateSync,
          onBountyChange: handleBountyChange,
          onPadNear: updateBuildBar,
          onWrongFeedback: handleWrongFeedback,
          onPerkChoice: handlePerkChoice,
          onPhaseBanner: (b) => b?.title && showToast(b.title, 'info'),
          onToast: showToast,
          onGameOver: handleGameOver,
        },
      });
    }
  }

  function startEyeCareClock() {
    clearInterval(appState.eyeCareInterval);
    appState.eyeCareSeconds = 0;
    appState.eyeCareWarned = false;
    els.eyecareBanner?.classList.add('hidden');
    if (els.playEyecareTimer) els.playEyecareTimer.textContent = '00:00';

    appState.eyeCareInterval = setInterval(() => {
      if (!appState.inPlay) return;
      appState.eyeCareSeconds += 1;
      if (els.playEyecareTimer) {
        els.playEyecareTimer.textContent = formatSecClock(appState.eyeCareSeconds);
      }
      if (appState.eyeCareSeconds >= 900 && !appState.eyeCareWarned) {
        appState.eyeCareWarned = true;
        els.eyecareBanner?.classList.remove('hidden');
      }
    }, 1000);
  }

  function enterPlayScreen() {
    audio.unlock?.();
    audio.preloadSfx?.();
    closeWrongModal();
    els.modalPerk?.classList.add('hidden');
    els.modalResult?.classList.add('hidden');

    appState.inPlay = true;
    appState.activePad = null;
    appState.activeBranchIds = null;
    appState.perkChoices = [];
    appState.lastPerkStripSig = '';
    appState.currentBountyWord = null;
    appState.sessionWrongIds = [];
    appState.sessionKills = 0;
    appState.prevEnemyCount = 0;
    appState.prevPhase = 'day';
    appState.hudState.mode = appState.gameMode;
    appState.hudState.heroId = appState.heroId;
    appState.hudState.weaponId = appState.weaponId;
    appState.hudState.arenaTheme = appState.arenaTheme;
    const initHero = HERO_MAP.get(appState.heroId) || HERO_ROSTER[0];
    const initWeapon = WEAPON_MAP.get(appState.weaponId) || HERO_WEAPONS[0];
    appState.hudState.ammo = initWeapon.magSize || 18;
    appState.hudState.maxAmmo = initWeapon.magSize || 18;
    appState.hudState.heroShield = initHero.shield || 0;
    appState.hudState.heroMaxShield = initHero.shield || 0;
    appState.hudState.skillCharge = 3;
    appState.hudState.skillCooldown = 0;
    appState.hudState.aegisTimer = 0;
    appState.hudState.towerEnergy = 100;
    appState.hudState.towerEnergyMax = 100;
    appState.hudState.wordProgress = null;
    appState.hudState.activePerks = {};
    renderPerksStrip({});
    if (els.hudHeroShield) {
      els.hudHeroShield.classList.toggle('hidden', !initHero.shield);
      els.hudHeroShield.textContent = `🛡️${initHero.shield || 0}`;
    }
    if (els.btnTacticSkill) {
      els.btnTacticSkill.classList.add('is-ready');
      if (els.hudSkillIco) els.hudSkillIco.textContent = initHero.skillIcon || '🌀';
      if (els.hudSkillTxt) els.hudSkillTxt.textContent = `${initHero.skillName} [C]`;
    }
    if (els.hudAmmoPill) {
      els.hudAmmoPill.className = 'res-pill res-ammo';
      els.hudAmmoPill.textContent = `💧 ${appState.hudState.ammo}/${appState.hudState.maxAmmo}`;
    }
    if (els.hudTowerEnergyPill) {
      els.hudTowerEnergyPill.className = 'res-pill res-energy';
      els.hudTowerEnergyPill.classList.toggle('hidden', appState.gameMode === 'blitz');
      els.hudTowerEnergyPill.textContent = '⚡ 词能 100%';
    }
    if (els.hudWordProgress) {
      els.hudWordProgress.classList.remove('has-rehearsal');
      els.hudWordProgress.textContent = appState.unitScope === 'all' ? '📚 全册活水' : '📚 活水词库';
    }

    els.screenLobby?.classList.remove('active');
    els.screenPlay?.classList.add('active');

    syncTouchControlsVisibility();
    syncAudioButtons();
    updateBuildBar(null);
    ensureEngineReady();

    requestAnimationFrame(() => {
      engine?.resize?.();
      engine?.start?.({
        edition: appState.edition,
        semester: appState.semester,
        climbTier: appState.climbTier[appState.edition] || 0,
        unitScope: appState.unitScope,
        questionStyle: appState.questionStyle,
        difficulty: appState.difficulty,
        mode: appState.gameMode,
        gameMode: appState.gameMode,
        heroId: appState.heroId,
        arenaTheme: appState.arenaTheme,
        weaponId: appState.weaponId,
      });
    });

    startEyeCareClock();
  }

  function returnToLobby() {
    appState.inPlay = false;
    clearInterval(appState.eyeCareInterval);
    engine?.stop?.();
    els.modalPerk?.classList.add('hidden');
    els.modalResult?.classList.add('hidden');
    els.screenPlay?.classList.remove('active');
    els.screenLobby?.classList.add('active');
    refreshLobbyStats();
    syncAudioButtons();
  }

  function triggerSpeakBounty() {
    audio.unlock?.();
    if (engine?.speakCurrentWord) {
      engine.speakCurrentWord();
    } else if (appState.currentBountyWord) {
      audio.speakWord(appState.currentBountyWord.en);
    }
    pulseSpeakButtons();
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    [els.btnLobbyMute, els.btnPlayMute].forEach((btn) => {
      btn?.addEventListener('click', () => {
        audio.unlock?.();
        audio.toggleMute();
        persistPrefs();
        syncAudioButtons();
      });
    });

    [els.btnLobbyBgm, els.btnPlayBgm].forEach((btn) => {
      btn?.addEventListener('click', () => {
        audio.unlock?.();
        audio.toggleBgm();
        persistPrefs();
        syncAudioButtons();
      });
    });

    els.btnOpenWrong?.addEventListener('click', () => {
      audio.unlock?.();
      audio.playSfx?.('click');
      openWrongModal();
    });

    els.btnCloseWrong?.addEventListener('click', closeWrongModal);
    els.btnCloseWrongFoot?.addEventListener('click', closeWrongModal);
    els.modalWrong?.addEventListener('click', (e) => {
      if (e.target === els.modalWrong) closeWrongModal();
    });

    els.btnClearWrong?.addEventListener('click', () => {
      clearWrongWords();
      audio.playSfx?.('click');
      renderWrongModalList();
      refreshLobbyStats();
    });

    els.btnStartGame?.addEventListener('click', enterPlayScreen);
    els.btnBackLobby?.addEventListener('click', returnToLobby);

    els.btnSkipDay?.addEventListener('click', () => {
      audio.unlock?.();
      engine?.skipDayToNight?.();
    });

    els.btnSpeakWord?.addEventListener('click', triggerSpeakBounty);
    els.btnNightCrateSpeak?.addEventListener('click', triggerSpeakBounty);
    els.btnTacticSkill?.addEventListener('click', () => {
      audio.unlock?.();
      engine?.triggerHeroTacticSkill?.();
    });

    els.btnPadUpgrade?.addEventListener('click', () => {
      audio.unlock?.();
      engine?.upgradeActivePad?.();
    });

    els.btnPadBranchA?.addEventListener('click', () => {
      audio.unlock?.();
      const branchId = appState.activeBranchIds?.[0];
      engine?.upgradeActivePad?.(branchId);
    });

    els.btnPadBranchB?.addEventListener('click', () => {
      audio.unlock?.();
      const branchId = appState.activeBranchIds?.[1];
      engine?.upgradeActivePad?.(branchId);
    });

    els.btnPadRepair?.addEventListener('click', () => {
      audio.unlock?.();
      engine?.repairActivePad?.();
    });

    els.btnPadDemolish?.addEventListener('click', () => {
      audio.unlock?.();
      engine?.demolishActivePad?.();
    });

    els.btnToggleTouch?.addEventListener('click', () => {
      const currentlyShown = !els.touchControls?.classList.contains('hidden');
      appState.touchManualOverride = !currentlyShown;
      syncTouchControlsVisibility();
    });

    els.btnDismissEyecare?.addEventListener('click', () => {
      els.eyecareBanner?.classList.add('hidden');
    });

    els.btnResultLobby?.addEventListener('click', returnToLobby);
    els.btnResultRetry?.addEventListener('click', enterPlayScreen);

    // 键盘快捷键：三选一 1/2/3、4 建风车、Q 选分支B、F 修复、X 拆除、Esc 关错词弹窗
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') {
          if (!els.modalWrong?.classList.contains('hidden')) {
            closeWrongModal();
          }
          return;
        }
        if (!appState.inPlay) return;

        // 肉鸽三选一弹窗打开时，优先捕获 1/2/3 秒选
        if (els.modalPerk && !els.modalPerk.classList.contains('hidden')) {
          const idx =
            e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1'
              ? 0
              : e.code === 'Digit2' || e.code === 'Numpad2' || e.key === '2'
                ? 1
                : e.code === 'Digit3' || e.code === 'Numpad3' || e.key === '3'
                  ? 2
                  : -1;
          if (idx >= 0 && appState.perkChoices[idx]) {
            e.preventDefault();
            e.stopPropagation();
            audio.unlock?.();
            choosePerk(appState.perkChoices[idx].id);
          }
          return;
        }

        const keyLower = (e.key || '').toLowerCase();
        if (e.code === 'KeyF' || keyLower === 'f') {
          engine?.repairActivePad?.();
        } else if (e.code === 'KeyX' || keyLower === 'x') {
          engine?.demolishActivePad?.();
        } else if (e.code === 'KeyQ' || keyLower === 'q') {
          const branchB = appState.activeBranchIds?.[1];
          if (branchB) engine?.upgradeActivePad?.(branchB);
        } else if (e.code === 'Digit4' || e.code === 'Numpad4' || keyLower === '4') {
          if (appState.activePad && !appState.activePad.building) {
            engine?.buildAtActivePad?.('windmill');
          }
        } else if (e.code === 'Digit5' || e.code === 'Numpad5' || keyLower === '5') {
          if (appState.activePad && !appState.activePad.building) {
            engine?.buildAtActivePad?.('mortar');
          }
        }
      },
      true
    );

    window.addEventListener('resize', () => {
      if (appState.inPlay) {
        syncTouchControlsVisibility();
        engine?.resize?.();
      }
    });

    // 拖动左半屏动态摇杆时立即隐藏静态提示圈，松开恢复
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((evtName) => {
      els.canvas?.addEventListener(evtName, () => {
        if (appState.inPlay) syncJoystickThumb();
      });
    });
    ['pointerup', 'pointercancel'].forEach((evtName) => {
      window.addEventListener(evtName, () => {
        if (appState.inPlay) syncJoystickThumb();
      });
    });
  }

  // ==================== 全局调试钩子 window.__xiaoyuDebug ====================
  window.__xiaoyuDebug = {
    getSnapshot() {
      return engine?.getDebugSnapshot?.() || null;
    },
    getWordAudioMapSize() {
      return Object.keys(WORD_AUDIO_MAP || {}).length;
    },
    getPerkPoolSize() {
      return PERK_POOL.length;
    },
    getBountyWord() {
      return appState.currentBountyWord || engine?.getDebugSnapshot?.()?.bountyWord || null;
    },
    getAudioState() {
      return audio.getDebugState();
    },
    getMemoryStats() {
      return getStats();
    },
    getWordbookSummary() {
      return {
        edition: appState.edition,
        semester: appState.semester,
        pep: getEditionSummary('pep', 'all'),
        joinin: getEditionSummary('joinin', 'all'),
      };
    },
    forcePhase(day, phase) {
      return engine?.debugForcePhase?.(day, phase);
    },
    teleport(x, y) {
      return engine?.debugTeleport?.(x, y);
    },
    hitTarget(kind) {
      return engine?.debugHitTarget?.(kind);
    },
    buildAt(type) {
      return engine?.buildAtActivePad?.(type);
    },
    upgradePad(branchId) {
      return engine?.upgradeActivePad?.(branchId);
    },
    demolishPad() {
      return engine?.demolishActivePad?.();
    },
    selectMode(modeId) {
      return selectMode(modeId);
    },
    selectHero(heroId) {
      return selectHero(heroId);
    },
    selectWeapon(weaponId) {
      return selectWeapon(weaponId);
    },
    selectTheme(themeId) {
      const ok = selectTheme(themeId);
      if (ok && appState.inPlay) {
        engine?.setArenaTheme?.(themeId);
      }
      return ok;
    },
    selectEdition(editionId) {
      return selectEdition(editionId);
    },
    selectSemester(semId) {
      return selectSemester(semId);
    },
    selectQuestionStyle(styleId) {
      return selectQuestionStyle(styleId);
    },
    triggerSkill() {
      return engine?.triggerHeroTacticSkill?.() ?? false;
    },
    step(dt) {
      return engine?.debugStep?.(dt);
    },
    triggerPerkChoice() {
      if (typeof engine?.debugTriggerPerkChoice === 'function') {
        return engine.debugTriggerPerkChoice();
      }
      if (typeof engine?.triggerPerkChoice === 'function') {
        return engine.triggerPerkChoice();
      }
      handlePerkChoice({ choices: PERK_POOL.slice(0, 3), reason: 'debug' });
      return true;
    },
    selectPerk(perkId) {
      return choosePerk(perkId);
    },
    setVirtualInput(patch) {
      return inputManager?.setVirtualState?.(patch);
    },
    openWrongModal() {
      openWrongModal();
    },
  };

  // 首屏初始化
  renderModeSelector();
  renderHeroSelector();
  renderWeaponSelector();
  renderThemeSelector();
  renderEditionAndSemesterSelectors();
  renderUnitSelector();
  renderQuestionStyleSelector();
  renderDifficultySelector();
  renderBuildOptionsMarkup();
  syncHeroLoadoutPreview();
  refreshLobbyStats();
  syncAudioButtons();
  bindEvents();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp, { once: true });
} else {
  bootApp();
}
