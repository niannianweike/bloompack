/**
 * 《小鱼极速冲刺 · Fish Gate Rush》主编排控制器 (app.js)
 * - 串联双科教学内核 (edu_core)、9:16 跑酷引擎 (engine)、防爆音音频 (audio)、单手输入 (input)
 * - 提供大厅备战、实战顶部 HUD 与 1.1s 温和轻纠错条、结算错题复盘、15 分钟护眼提醒
 * - 暴露 window.__xiaoyuDebug 供 Playwright 自动化门禁与四画像压测调用
 */

import {
  EDITIONS,
  SEMESTERS,
  MATH_GRADES,
  HEROES,
  ENGLISH_MODES,
  SPEED_MODES,
  loadSave,
  persistSave,
  getHero,
  getUnitsForSemester,
  buildRunQueue,
  recordEnglishAnswer,
} from './edu_core.js';
import {
  unlockAudio,
  setMuted,
  isMuted,
  stopAllVoice,
  playSfx,
  playComboScale,
  speakWord,
  resolveWordAudioUrl,
  getAudioTelemetry,
} from './audio.js';
import { LaneInputController } from './input.js';
import { GateRushEngine } from './engine.js';

const $ = (id) => document.getElementById(id);

let save = loadSave();
let engine = null;
let inputCtrl = null;
let correctionTimer = null;
let eyeTickTimer = null;
let eyeBannerShownThisSession = false;

const BUILTIN_TUNING = {
  speeds: {
    relaxed: { label: '轻松', desc: '适合 1–2 年级 · 慢速宽间距', zPerSec: 0.25, gateSpacing: 1.18 },
    normal: { label: '标准', desc: '推荐节奏 · 顺畅心算反应', zPerSec: 0.34, gateSpacing: 1.05 },
    turbo: { label: '极速', desc: '高年级挑战 · 极速风驰电掣', zPerSec: 0.44, gateSpacing: 0.96 },
  },
  gatesPerRun: 10,
  strategyInterval: 3,
  boostDurationSec: 2.4,
  boostSpeedMult: 1.42,
  bossRatio: 0.62,
  squadRenderCap: 40,
  squadMax: 999,
  eyeGuardMinutes: 15,
};

async function loadOptionalTuning() {
  if (typeof location !== 'undefined' && location.protocol === 'file:') {
    return BUILTIN_TUNING;
  }
  try {
    const resp = await fetch('./data/tuning.json');
    if (resp.ok) return await resp.json();
  } catch {}
  return BUILTIN_TUNING;
}

function getHeroAvatarUrl(heroId) {
  return `./assets/sprites/heroes/${heroId}/portrait.png`;
}

function renderLobby() {
  const isEng = save.subject === 'english';
  $('tabSubjEnglish').classList.toggle('active', isEng);
  $('tabSubjMath').classList.toggle('active', !isEng);

  $('panelEnglishCfg').classList.toggle('hidden', !isEng);
  $('panelMathCfg').classList.toggle('hidden', isEng);

  // 英语教材切换
  $('btnEdPep').classList.toggle('active', save.edition === 'pep');
  $('btnEdJoinIn').classList.toggle('active', save.edition === 'joinin');

  // 学期下拉
  const semSel = $('selSemester');
  semSel.innerHTML = SEMESTERS.map(
    (s) => `<option value="${s.id}" ${s.id === save.semester ? 'selected' : ''}>${s.label}</option>`
  ).join('');

  // 单元下拉
  const units = getUnitsForSemester(save.edition, save.semester);
  if (!units.some((u) => u.id === save.unitId) && units[0]) {
    save.unitId = units[0].id;
  }
  const unitSel = $('selUnit');
  const wrongCount = (save.wrongWords?.[save.edition] || []).length;
  unitSel.innerHTML = [
    ...units.map((u) => {
      const label = [u.unitLabel, u.title].filter(Boolean).join(' · ') || u.id;
      return `<option value="${u.id}" ${u.id === save.unitId ? 'selected' : ''}>${label} (${u.words.length}词)</option>`;
    }),
  ].join('');
  unitSel.disabled = save.engScope !== 'unit';

  $('scopeUnit').classList.toggle('active', save.engScope === 'unit');
  $('scopeSem').classList.toggle('active', save.engScope === 'semester');
  $('scopeWrong').classList.toggle('active', save.engScope === 'wrong');
  $('wrongBadge').textContent = wrongCount > 0 ? `(${wrongCount})` : '';
  $('scopeWrong').disabled = wrongCount < 3;
  if (save.engScope === 'wrong' && wrongCount < 3) {
    save.engScope = 'unit';
    $('scopeUnit').classList.add('active');
    $('scopeWrong').classList.remove('active');
    unitSel.disabled = false;
  }

  // 英语模式
  $('engModeRow').innerHTML = ENGLISH_MODES.map(
    (m) => `<button type="button" class="chip-btn ${save.engMode === m.id ? 'active' : ''}" data-eng-mode="${m.id}">${m.label}</button>`
  ).join('');

  // 数学年级
  $('mathGradeGrid').innerHTML = MATH_GRADES.map(
    (g) => `<button type="button" class="grade-btn ${save.mathGrade === g.id ? 'active' : ''}" data-math-grade="${g.id}"><strong>${g.short}</strong><span>${g.desc}</span></button>`
  ).join('');

  // 跑速
  $('speedRow').innerHTML = SPEED_MODES.map(
    (sp) => `<button type="button" class="chip-btn ${save.speed === sp.id ? 'active' : ''}" data-speed="${sp.id}">${sp.label}</button>`
  ).join('');

  // 干员列表（舞台 + 右侧栏同步）
  const heroHtml = HEROES.map((h) => {
    const unlocked = save.unlockedHeroes.includes(h.id);
    const selected = save.heroId === h.id;
    const badge = unlocked ? (selected ? '出战中' : '已拥有') : `⭐${h.price}`;
    return `
      <button type="button" class="hero-card ${selected ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-hero="${h.id}">
        <img src="${getHeroAvatarUrl(h.id)}" alt="${h.name}" class="hero-thumb">
        <div class="hero-meta">
          <div class="hero-name">${h.name} <span class="hero-tag">${badge}</span></div>
          <div class="hero-skill">${h.tag}</div>
        </div>
      </button>`;
  }).join('');
  $('heroGridLobby').innerHTML = heroHtml;

  const sideHeroes = $('sideHeroList');
  if (sideHeroes) sideHeroes.innerHTML = heroHtml;

  // 顶栏星币 & 侧栏信息同步
  $('lobbyStars').textContent = save.stars;
  $('lobbyBest').textContent = save.bestScore;
  if ($('sideStars')) $('sideStars').textContent = save.stars;
  if ($('sideRuns')) $('sideRuns').textContent = save.totalRuns;
  if ($('sideMins')) $('sideMins').textContent = Math.floor((save.playSecondsToday || 0) / 60);

  if (engine) {
    engine.state.heroId = save.heroId;
    engine.state.heroObj = getHero(save.heroId);
  }
}

function showOverlay(name) {
  // 'lobby' | 'playing' | 'paused' | 'result'
  $('overlayLobby').classList.toggle('hidden', name !== 'lobby');
  $('overlayPause').classList.toggle('hidden', name !== 'paused');
  $('overlayResult').classList.toggle('hidden', name !== 'result');
  $('hudTop').classList.toggle('hidden', name !== 'playing' && name !== 'paused');
  $('questionDock').classList.toggle('hidden', name !== 'playing');
}

function updatePlayingHud() {
  if (!engine) return;
  const s = engine.state;
  $('hudSquad').textContent = s.squad;
  $('hudStreak').textContent = s.streak > 1 ? `🔥×${s.streak}` : '稳步';
  $('hudShield').textContent = s.shield > 0 ? `🛡️${s.shield}` : '';
  $('hudShield').classList.toggle('hidden', s.shield <= 0);

  const curIdx = s.phase === 'boss' ? s.totalGates : Math.min(s.totalGates, s.gatesCleared + 1);
  $('hudProgress').textContent = s.phase === 'boss' ? 'Boss 决战' : `${curIdx}/${s.totalGates}`;

  if ($('sideLiveSquad')) $('sideLiveSquad').textContent = s.squad;
  if ($('sideLiveScore')) $('sideLiveScore').textContent = s.score;
  if ($('sideLiveAcc')) {
    const t = s.correctCount + s.wrongCount;
    $('sideLiveAcc').textContent = t > 0 ? `${Math.round((s.correctCount / t) * 100)}%` : '—';
  }
}

function updateQuestionBanner(gate) {
  const dock = $('questionDock');
  const promptEl = $('questionPrompt');
  const subEl = $('questionSub');
  const audioBtn = $('btnReplayWord');

  if (!gate) {
    promptEl.textContent = '全员冲锋！撞碎终点大墨水怪！';
    subEl.textContent = '自动冲刺对撞中';
    audioBtn.classList.add('hidden');
    dock.classList.remove('strategy');
    return;
  }

  if (gate.isStrategy) {
    dock.classList.add('strategy');
    promptEl.textContent = gate.prompt;
    subEl.textContent = '快速心算对比左右两门增益';
    audioBtn.classList.add('hidden');
    return;
  }

  dock.classList.remove('strategy');
  const q = gate.question;
  if (q.subject === 'english') {
    const isBlind = q.mode === 'listen_en';
    promptEl.textContent = isBlind ? '🎧 听音辨词 · 切道撞门' : q.prompt;
    subEl.textContent = isBlind ? '盲听 +35% 星币 · 点右方喇叭或按 Space 重听' : '左右滑动或点赛道切道（可按 🔊 听美音）';
    audioBtn.classList.remove('hidden');
    if (isBlind) {
      speakWord(q.word.en);
    }
  } else {
    promptEl.textContent = q.prompt;
    subEl.textContent = '心算口算 · 撞穿正确得数光门';
    audioBtn.classList.add('hidden');
  }
}

function showGentleCorrection(text) {
  const bar = $('correctionBar');
  bar.textContent = `💡 正解：${text}`;
  bar.classList.remove('hidden');
  if (correctionTimer) clearTimeout(correctionTimer);
  correctionTimer = setTimeout(() => {
    bar.classList.add('hidden');
  }, 1150);
}

function pushSideWrongItem(item) {
  const list = $('sideWrongStream');
  if (!list) return;
  if (list.dataset.empty === '1') {
    list.innerHTML = '';
    list.dataset.empty = '0';
  }
  const li = document.createElement('div');
  li.className = 'side-wrong-item';
  li.innerHTML = `<span>${item.prompt}</span><strong>${item.answer}</strong>`;
  list.prepend(li);
}

function startGame() {
  unlockAudio();
  stopAllVoice();
  playSfx('click');

  const gatesPerRun = engine.tuning.gatesPerRun || 10;
  const strategyInterval = engine.tuning.strategyInterval || 3;
  const queue = buildRunQueue(save, gatesPerRun, strategyInterval);
  const hero = getHero(save.heroId);

  const sideList = $('sideWrongStream');
  if (sideList) {
    sideList.innerHTML = '<div class="muted-empty">本局暂未错题，继续保持！</div>';
    sideList.dataset.empty = '1';
  }
  $('correctionBar').classList.add('hidden');

  showOverlay('playing');
  engine.startRun({
    subject: save.subject,
    hero,
    speedId: save.speed,
    queue,
    isBlindAudio: save.subject === 'english' && save.engMode === 'listen_en',
  });
  updatePlayingHud();
  updateQuestionBanner(engine.state.activeGate);
}

function renderResult(won, res) {
  save.totalRuns += 1;
  save.stars += res.coins;
  save.bestScore = Math.max(save.bestScore, res.score);
  persistSave(save);

  $('resBadge').textContent = won ? '🏆 冲锋大捷！' : '💪 战术撤退 · 经验已保存';
  $('resStars').textContent = won ? '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars) : '☆☆☆';
  $('resScore').textContent = res.score;
  $('resAcc').textContent = `${res.accuracy}%`;
  $('resCoins').textContent = `+${res.coins}`;
  $('resSquad').textContent = res.remainingSquad;

  const wrongBox = $('resWrongList');
  if (!res.wrongLog.length) {
    wrongBox.innerHTML = '<div class="res-perfect">🎉 本局全对无错题，小鱼小队满分通关！</div>';
  } else {
    wrongBox.innerHTML = res.wrongLog.map((item, idx) => {
      const btn = item.word
        ? `<button type="button" class="mini-audio-btn" data-speak="${item.word.en}">🔊</button>`
        : '';
      return `
        <div class="res-wrong-row">
          <div class="res-wrong-main">
            <span class="res-wrong-q">${idx + 1}. ${item.prompt}</span>
            <span class="res-wrong-ans">正解：<b>${item.answer}</b>（误选：${item.chosen}）</span>
          </div>
          ${btn}
        </div>`;
    }).join('');
  }

  const wrongEngCount = (save.wrongWords?.[save.edition] || []).length;
  $('btnRetryWrong').classList.toggle('hidden', save.subject !== 'english' || wrongEngCount < 3);

  showOverlay('result');
  renderLobby();
}

function bindEvents() {
  $('tabSubjEnglish').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.subject = 'english';
    persistSave(save);
    renderLobby();
  });
  $('tabSubjMath').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.subject = 'math';
    persistSave(save);
    renderLobby();
  });

  $('btnEdPep').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.edition = 'pep';
    persistSave(save);
    renderLobby();
  });
  $('btnEdJoinIn').addEventListener('click', () => {
    unlockAudio();
    playSfx('click');
    save.edition = 'joinin';
    persistSave(save);
    renderLobby();
  });

  $('selSemester').addEventListener('change', (e) => {
    save.semester = e.target.value;
    const units = getUnitsForSemester(save.edition, save.semester);
    if (units[0]) save.unitId = units[0].id;
    persistSave(save);
    renderLobby();
  });
  $('selUnit').addEventListener('change', (e) => {
    save.unitId = e.target.value;
    persistSave(save);
    renderLobby();
  });

  $('scopeUnit').addEventListener('click', () => { save.engScope = 'unit'; persistSave(save); renderLobby(); });
  $('scopeSem').addEventListener('click', () => { save.engScope = 'semester'; persistSave(save); renderLobby(); });
  $('scopeWrong').addEventListener('click', () => { save.engScope = 'wrong'; persistSave(save); renderLobby(); });

  $('engModeRow').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-eng-mode]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.engMode = btn.dataset.engMode;
    persistSave(save);
    renderLobby();
  });

  $('mathGradeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-math-grade]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.mathGrade = btn.dataset.mathGrade;
    persistSave(save);
    renderLobby();
  });

  $('speedRow').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-speed]');
    if (!btn) return;
    unlockAudio();
    playSfx('click');
    save.speed = btn.dataset.speed;
    persistSave(save);
    renderLobby();
  });

  const handleHeroClick = (e) => {
    const card = e.target.closest('[data-hero]');
    if (!card) return;
    unlockAudio();
    const id = card.dataset.hero;
    const hero = getHero(id);
    if (save.unlockedHeroes.includes(id)) {
      playSfx('click');
      save.heroId = id;
      persistSave(save);
      renderLobby();
    } else if (save.stars >= hero.price) {
      playSfx('success');
      save.stars -= hero.price;
      save.unlockedHeroes.push(id);
      save.heroId = id;
      persistSave(save);
      renderLobby();
    } else {
      playSfx('error');
    }
  };
  $('heroGridLobby').addEventListener('click', handleHeroClick);
  $('sideHeroList')?.addEventListener('click', handleHeroClick);

  $('btnStartRun').addEventListener('click', startGame);

  $('btnReplayWord').addEventListener('click', () => {
    unlockAudio();
    const q = engine?.state.activeGate?.question;
    if (q?.word) speakWord(q.word.en);
  });

  $('btnMuteToggle').addEventListener('click', () => {
    unlockAudio();
    const m = setMuted(!isMuted());
    $('btnMuteToggle').textContent = m ? '🔇' : '🔊';
  });

  $('btnPauseToggle').addEventListener('click', () => {
    if (!engine) return;
    if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
      engine.pause();
      stopAllVoice();
      showOverlay('paused');
    }
  });

  $('btnResume').addEventListener('click', () => {
    engine?.resume();
    showOverlay('playing');
  });
  $('btnRestartRun').addEventListener('click', startGame);
  $('btnBackLobby').addEventListener('click', () => {
    stopAllVoice();
    engine?.stopToIdle();
    showOverlay('lobby');
  });

  $('btnPlayAgain').addEventListener('click', startGame);
  $('btnRetryWrong').addEventListener('click', () => {
    save.subject = 'english';
    save.engScope = 'wrong';
    persistSave(save);
    startGame();
  });
  $('btnResultLobby').addEventListener('click', () => {
    stopAllVoice();
    engine?.stopToIdle();
    showOverlay('lobby');
  });

  $('resWrongList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-speak]');
    if (!btn) return;
    unlockAudio();
    speakWord(btn.dataset.speak);
  });

  $('btnEyeGuardClose')?.addEventListener('click', () => {
    $('eyeGuardToast').classList.add('hidden');
  });
}

function setupEyeGuard() {
  eyeTickTimer = setInterval(() => {
    if (document.hidden || !engine) return;
    if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
      save.playSecondsToday = (save.playSecondsToday || 0) + 5;
      persistSave(save);
      if ($('sideMins')) $('sideMins').textContent = Math.floor(save.playSecondsToday / 60);
      const limitSec = (engine.tuning.eyeGuardMinutes || 15) * 60;
      if (!eyeBannerShownThisSession && save.playSecondsToday >= limitSec) {
        eyeBannerShownThisSession = true;
        $('eyeGuardToast')?.classList.remove('hidden');
      }
    }
  }, 5000);
}

function setupDebugApi() {
  window.__xiaoyuDebug = {
    getState: () => {
      const s = engine?.state || {};
      const q = s.activeGate?.question || null;
      return {
        phase: s.phase,
        subject: s.subject,
        edition: save.edition,
        mathGrade: save.mathGrade,
        engMode: save.engMode,
        heroId: s.heroId,
        squad: s.squad,
        shield: s.shield,
        streak: s.streak,
        score: s.score,
        laneCount: s.laneCount,
        targetLane: s.targetLane,
        visualLane: s.visualLane,
        gatesCleared: s.gatesCleared,
        totalGates: s.totalGates,
        bossHp: s.bossHp,
        bossMaxHp: s.bossMaxHp,
        activeGate: s.activeGate ? {
          index: s.activeGate.index,
          isStrategy: s.activeGate.isStrategy,
          lanes: s.activeGate.lanes,
          z: Number(s.activeGate.z.toFixed(3)),
          prompt: s.activeGate.prompt,
          options: s.activeGate.options.map((o) => ({ label: o.label, isCorrect: !!o.isCorrect })),
        } : null,
        activeWord: q?.word?.en || null,
        audio: getAudioTelemetry(),
        stars: save.stars,
        wrongWordsCount: (save.wrongWords?.[save.edition] || []).length,
      };
    },
    setLane: (lane) => engine?.setLane(lane),
    forcePassGate: (correct = true) => engine?.forcePassGate(correct),
    jumpToBoss: () => engine?.jumpToBoss(),
    tuning: {
      get: () => engine?.tuning,
      set: (patch) => engine?.setTuning(patch),
    },
    runSelfTests: () => {
      const results = {};
      // 1. 画布尺寸与有限数值校验
      const c = $('gameCanvas');
      const rect = c.getBoundingClientRect();
      const s = engine.state;
      const finiteOk = Number.isFinite(s.squad) && Number.isFinite(s.score) && Number.isFinite(s.visualLane);
      results.finiteState = { pass: finiteOk, detail: `squad=${s.squad}, score=${s.score}` };
      results.canvasProportional = {
        pass: rect.width > 0 && rect.height > 0 && Math.abs((rect.width / rect.height) - (9 / 16)) < 0.03,
        detail: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
      };

      // 2. 双科出题 3 选项去重自检（各抽 20 题）
      let dupCount = 0;
      for (const g of MATH_GRADES) {
        const prev = save.subject;
        save.subject = 'math';
        save.mathGrade = g.id;
        for (let i = 0; i < 5; i++) {
          const q = buildRunQueue(save, 1, 99)[0].question;
          const labels = new Set(q.options.map((o) => o.label));
          if (labels.size !== 3 || q.options.filter((o) => o.isCorrect).length !== 1) dupCount += 1;
        }
        save.subject = prev;
      }
      results.mathOptionsUnique = { pass: dupCount === 0, detail: `dups=${dupCount}` };

      // 3. 离线单词发音路径正则验证
      const applePath = resolveWordAudioUrl('apple');
      const pathOk = applePath === './assets/audio/words/w_apple.mp3';
      results.audioPathRegex = { pass: pathOk, detail: String(applePath) };

      return results;
    },
  };
}

async function init() {
  const canvas = $('gameCanvas');
  engine = new GateRushEngine(canvas, {
    onLaneStep: () => playSfx('click'),
    onGateSpawn: (gate) => {
      updatePlayingHud();
      updateQuestionBanner(gate);
    },
    onGateAnswer: (q, isCorrect) => {
      if (isCorrect) {
        playComboScale(engine.state.streak);
        if (q.subject === 'english' && q.word && q.mode !== 'listen_en') {
          // 撞对时温和发一声真美音加深记忆
          speakWord(q.word.en);
        }
      } else {
        playSfx('hurt');
        showGentleCorrection(q.explain || q.answer);
        pushSideWrongItem({ prompt: q.prompt, answer: q.answer });
      }
      if (q.subject === 'english' && q.word) {
        recordEnglishAnswer(save, q.word, isCorrect);
        persistSave(save);
      }
      updatePlayingHud();
    },
    onStrategyGate: () => {
      playSfx('combo');
      updatePlayingHud();
    },
    onBossStart: () => {
      stopAllVoice();
      playSfx('shield');
      updatePlayingHud();
      updateQuestionBanner(null);
    },
    onBossClashTick: () => {
      playSfx('impact');
      updatePlayingHud();
    },
    onFinish: (won, res) => {
      stopAllVoice();
      playSfx(won ? 'success' : 'failure');
      renderResult(won, res);
    },
  });

  const tuning = await loadOptionalTuning();
  engine.setTuning(tuning);

  inputCtrl = new LaneInputController(canvas, {
    getLaneCount: () => engine?.state.laneCount || 3,
    getCurrentLane: () => engine?.state.targetLane ?? 1,
    isActive: () => engine?.state.phase === 'running',
    onSetLane: (lane) => engine?.setLane(lane),
    onStepLane: (d) => engine?.stepLane(d),
    onReplayAudio: () => {
      const q = engine?.state.activeGate?.question;
      if (q?.word) speakWord(q.word.en);
    },
    onTogglePause: () => {
      if (engine.state.phase === 'running' || engine.state.phase === 'boss') {
        engine.pause();
        stopAllVoice();
        showOverlay('paused');
      } else if (engine.state.phase === 'paused') {
        engine.resume();
        showOverlay('playing');
      }
    },
    onFirstGesture: () => unlockAudio(),
  });

  bindEvents();
  renderLobby();
  showOverlay('lobby');
  setupEyeGuard();
  setupDebugApi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
