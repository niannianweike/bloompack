/**
 * 9:16 阳光海滨伪 3D 透视跑酷引擎（融合 sky-runner 纵深赛道 + gate-legion 小队算术门与终点 Boss 对撞）
 * 逻辑坐标：450 × 800；Canvas resize() 严格读取容器真实宽高并受 dpr <= 2 约束。
 */

import { generateStrategyGate } from '../data/math_curriculum.js';

export const LOGICAL_W = 450;
export const LOGICAL_H = 800;

const DEFAULT_TUNING = {
  speeds: {
    relaxed: { label: '轻松', zPerSec: 0.25, gateSpacing: 1.18 },
    normal: { label: '标准', zPerSec: 0.34, gateSpacing: 1.05 },
    turbo: { label: '极速', zPerSec: 0.44, gateSpacing: 0.96 },
  },
  gatesPerRun: 10,
  strategyInterval: 3,
  boostDurationSec: 2.4,
  boostSpeedMult: 1.42,
  bossRatio: 0.62,
  squadRenderCap: 40,
  squadMax: 999,
};

const HORIZON_Y = 218;
const ROAD_TOP_HALF = 56;
const ROAD_BOT_HALF = 212;
const PLAYER_Z = 0.89;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rand(a, b) { return a + Math.random() * (b - a); }

export class GateRushEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.tuning = structuredClone(DEFAULT_TUNING);

    this.sprites = {
      heroes: {},
      boss: [],
      scenic: [],
    };
    this._loadSprites();

    this.rafId = 0;
    this.lastTs = 0;
    this.animTime = 0;

    this.state = {
      phase: 'idle',      // 'idle' | 'running' | 'paused' | 'boss' | 'won' | 'lost'
      subject: 'english',
      heroId: 'fish_captain',
      speedId: 'normal',
      laneCount: 3,
      targetLane: 1,
      visualLane: 1,
      squad: 6,
      shield: 0,
      streak: 0,
      maxStreak: 0,
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      boostTimer: 0,
      shake: 0,
      flash: 0,
      distance: 0,
      gatesCleared: 0,
      totalGates: 10,
      bossHp: 0,
      bossMaxHp: 0,
      bossHitPulse: 0,
      bossCarry: 0,
      bossClock: 0,
      peakTheorySquad: 16,
      isBlindAudio: false,
      activeGate: null,
      upcomingQueue: [],
      wrongLog: [],
    };

    this.particles = [];
    this.floats = [];
    this.rings = [];
    this._lastWidth = 0;
    this._lastHeight = 0;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();
    this._startLoop();
  }

  _loadSprites() {
    const heroes = ['fish_captain', 'bubble_knight', 'spark_cat', 'star_deer'];
    for (const h of heroes) {
      this.sprites.heroes[h] = [];
      for (let i = 1; i <= 4; i++) {
        const im = new Image();
        im.src = `./assets/sprites/heroes/${h}/n-${i}.png`;
        this.sprites.heroes[h].push(im);
      }
    }
    for (let i = 1; i <= 4; i++) {
      const b = new Image();
      b.src = `./assets/sprites/enemies/boss-${i}.png`;
      this.sprites.boss.push(b);
      const s = new Image();
      s.src = `./assets/sprites/props/scenic-${i}.png`;
      this.sprites.scenic.push(s);
    }
  }

  setTuning(data) {
    if (!data || typeof data !== 'object') return;
    this.tuning = {
      ...DEFAULT_TUNING,
      ...data,
      speeds: { ...DEFAULT_TUNING.speeds, ...(data.speeds || {}) },
    };
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (w !== this._lastWidth || h !== this._lastHeight) {
      this.canvas.width = w;
      this.canvas.height = h;
      this._lastWidth = w;
      this._lastHeight = h;
    }
  }

  _startLoop() {
    const tick = (ts) => {
      const dt = this.lastTs ? Math.min(0.04, (ts - this.lastTs) / 1000) : 0.016;
      this.lastTs = ts;
      this.animTime += dt;
      if (!document.hidden) {
        if (this.state.phase === 'running' || this.state.phase === 'boss') {
          this._update(dt);
        } else {
          this._updateFx(dt);
        }
      }
      this._render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startRun(cfg) {
    const { subject, hero, speedId, queue, isBlindAudio } = cfg;
    const s = this.state;
    s.phase = 'running';
    s.subject = subject;
    s.heroId = hero.id;
    s.heroObj = hero;
    s.speedId = speedId || 'normal';
    s.squad = hero.startSquad || 6;
    s.shield = hero.startShield || 0;
    s.streak = 0;
    s.maxStreak = 0;
    s.score = 0;
    s.correctCount = 0;
    s.wrongCount = 0;
    s.boostTimer = 0;
    s.shake = 0;
    s.flash = 0;
    s.distance = 0;
    s.gatesCleared = 0;
    s.totalGates = queue.length;
    s.bossHp = 0;
    s.bossMaxHp = 0;
    s.bossCarry = 0;
    s.bossClock = 0;
    s.bossHitPulse = 0;
    s.isBlindAudio = !!isBlindAudio;
    s.upcomingQueue = [...queue];
    s.wrongLog = [];
    s.activeGate = null;
    s.laneCount = 3;
    s.targetLane = 1;
    s.visualLane = 1;
    this.particles = [];
    this.floats = [];
    this.rings = [];

    // 估算满配理论峰值，用来动态锚定终点 Boss 血量（答对 ≥65% 稳过）
    s.peakTheorySquad = Math.round((hero.startSquad + queue.length * 3.5) * 1.6);

    this._spawnNextGate(0.06);
  }

  pause() {
    if (this.state.phase === 'running' || this.state.phase === 'boss') {
      this._prevPhase = this.state.phase;
      this.state.phase = 'paused';
    }
  }

  resume() {
    if (this.state.phase === 'paused') {
      this.state.phase = this._prevPhase || 'running';
    }
  }

  stopToIdle() {
    this.state.phase = 'idle';
    this.state.activeGate = null;
  }

  setLane(lane) {
    const s = this.state;
    if (s.phase !== 'running') return;
    const clamped = clamp(lane, 0, s.laneCount - 1);
    if (clamped !== s.targetLane) {
      s.targetLane = clamped;
      this.cb.onLaneStep?.();
    }
  }

  stepLane(delta) {
    this.setLane(this.state.targetLane + delta);
  }

  _spawnNextGate(startZ = 0.02) {
    const s = this.state;
    if (!s.upcomingQueue.length) {
      s.activeGate = null;
      this._enterBoss();
      return;
    }
    const item = s.upcomingQueue.shift();
    let gate;
    if (item.kind === 'strategy') {
      const strat = generateStrategyGate(s.squad);
      gate = {
        index: item.index,
        isStrategy: true,
        lanes: 2,
        prompt: strat.prompt,
        options: strat.options,
        z: startZ,
        resolved: false,
      };
      s.laneCount = 2;
      s.targetLane = clamp(s.targetLane, 0, 1);
      s.visualLane = clamp(s.visualLane, 0, 1);
    } else {
      gate = {
        index: item.index,
        isStrategy: false,
        lanes: 3,
        question: item.question,
        prompt: item.question.prompt,
        options: item.question.options,
        z: startZ,
        resolved: false,
      };
      const prevLanes = s.laneCount;
      s.laneCount = 3;
      if (prevLanes === 2) {
        s.targetLane = s.targetLane === 0 ? 0 : 2;
      }
      s.targetLane = clamp(s.targetLane, 0, 2);
    }
    s.activeGate = gate;
    this.cb.onGateSpawn?.(gate);
  }

  _enterBoss() {
    const s = this.state;
    s.phase = 'boss';
    s.laneCount = 3;
    s.targetLane = 1;
    // 动态 Boss 血量：既保证答对大多数能爽推 Boss，也避免低分无脑碾压
    const ratio = this.tuning.bossRatio || 0.62;
    s.bossMaxHp = Math.max(8, Math.round(s.peakTheorySquad * ratio));
    s.bossHp = s.bossMaxHp;
    s.bossCarry = 0;
    s.bossClock = 0;
    this.cb.onBossStart?.(s.bossMaxHp);
  }

  _update(dt) {
    const s = this.state;
    this._updateFx(dt);

    // 视觉车道插值
    s.visualLane += (s.targetLane - s.visualLane) * Math.min(1, dt * 15);

    if (s.phase === 'running') {
      const spCfg = this.tuning.speeds[s.speedId] || this.tuning.speeds.normal;
      const heroGrace = s.heroObj?.speedGrace || 1.0;
      const boostMult = s.boostTimer > 0 ? (this.tuning.boostSpeedMult || 1.42) : 1.0;
      if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);

      const zRate = spCfg.zPerSec * heroGrace * boostMult;
      s.distance += zRate * dt * 220;

      if (s.activeGate) {
        s.activeGate.z += zRate * dt;
        if (!s.activeGate.resolved && s.activeGate.z >= PLAYER_Z) {
          this._resolveGate(s.activeGate);
        }
        if (s.activeGate && s.activeGate.z >= 1.06) {
          this._spawnNextGate(0.03);
        }
      }
    } else if (s.phase === 'boss') {
      s.bossClock += dt;
      if (s.bossHitPulse > 0) s.bossHitPulse = Math.max(0, s.bossHitPulse - dt * 5);

      // 冲锋动画：先有 0.6s 起跑冲击，然后快速对撞
      if (s.bossClock > 0.45) {
        const rate = Math.max(s.squad, s.bossHp) / 2.2;
        s.bossCarry += rate * dt;
        const dmg = Math.min(s.squad, s.bossHp, Math.floor(s.bossCarry));
        if (dmg > 0) {
          s.bossCarry -= dmg;
          s.squad -= dmg;
          s.bossHp -= dmg;
          s.bossHitPulse = 1;
          s.shake = Math.max(s.shake, 4);
          this._burst(LOGICAL_W * 0.5, 360, '#FFE066', 5);
          this.cb.onBossClashTick?.();
        }
      }

      if (s.bossHp <= 0) {
        s.phase = 'won';
        s.score += s.squad * 25 + 300;
        this._confetti(LOGICAL_W * 0.5, 320, 70);
        this.cb.onFinish?.(true, this._buildResult());
      } else if (s.squad <= 0) {
        s.phase = 'lost';
        this.cb.onFinish?.(false, this._buildResult());
      }
    }
  }

  _resolveGate(gate) {
    const s = this.state;
    gate.resolved = true;
    s.gatesCleared += 1;
    const lane = clamp(s.targetLane, 0, gate.lanes - 1);
    const chosen = gate.options[lane];
    const gx = this._laneX(lane, gate.lanes, PLAYER_Z);
    const gy = this._zToY(PLAYER_Z) - 42;

    if (gate.isStrategy) {
      const before = s.squad;
      s.squad = clamp(chosen.apply(before), 1, this.tuning.squadMax || 999);
      const gained = s.squad - before;
      s.score += gained * 15;
      s.boostTimer = (this.tuning.boostDurationSec || 2.4) * 0.7 * (s.heroObj?.boostBonus || 1);
      this._burst(gx, gy, '#FFD166', 24);
      this._floatText(gx, gy - 20, `${chosen.label} (+${gained})`, '#FFE066');
      this.cb.onStrategyGate?.(chosen, gained);
      return;
    }

    const q = gate.question;
    if (chosen.isCorrect) {
      s.correctCount += 1;
      s.streak += 1;
      s.maxStreak = Math.max(s.maxStreak, s.streak);
      const heroExtra = s.heroId === 'fish_captain' && s.streak >= 2 ? 1 : 0;
      const add = 3 + Math.min(3, Math.floor(s.streak / 2)) + heroExtra;
      s.squad = clamp(s.squad + add, 1, this.tuning.squadMax || 999);
      const blindMult = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
      s.score += Math.round((100 + s.streak * 20) * blindMult);
      s.boostTimer = (this.tuning.boostDurationSec || 2.4) * (s.heroObj?.boostBonus || 1);
      s.flash = 0.14;
      this._burst(gx, gy, '#4ADE80', 26);
      this.rings.push({ x: gx, y: gy, life: 0.3 });
      this._floatText(gx, gy - 24, `+${add} 队友!`, '#FFF7AE');
      this.cb.onGateAnswer?.(q, true, chosen);
    } else {
      s.wrongCount += 1;
      s.streak = 0;
      s.boostTimer = 0;
      s.shake = 10;
      s.wrongLog.push({
        subject: q.subject,
        prompt: q.prompt,
        chosen: chosen.label,
        answer: q.answer,
        explain: q.explain,
        word: q.word || null,
      });

      if (s.shield > 0) {
        s.shield -= 1;
        this._burst(gx, gy, '#38BDF8', 22);
        this._floatText(gx, gy - 24, '护盾挡住啦!', '#BAE6FD');
      } else {
        const loss = Math.max(1, Math.floor(s.squad * 0.35));
        s.squad = Math.max(1, s.squad - loss);
        this._burst(gx, gy, '#FB7185', 22);
        this._floatText(gx, gy - 24, `-${loss} 队友`, '#FECDD3');
      }
      this.cb.onGateAnswer?.(q, false, chosen);
    }
  }

  forcePassGate(correct = true) {
    const g = this.state.activeGate;
    if (!g || g.resolved) return false;
    if (!g.isStrategy) {
      const targetIdx = g.options.findIndex((o) => o.isCorrect === correct);
      if (targetIdx >= 0) {
        this.state.targetLane = targetIdx;
        this.state.visualLane = targetIdx;
      }
    }
    g.z = PLAYER_Z;
    this._resolveGate(g);
    this._spawnNextGate(0.05);
    return true;
  }

  jumpToBoss() {
    this.state.upcomingQueue = [];
    this.state.activeGate = null;
    this._enterBoss();
  }

  _buildResult() {
    const s = this.state;
    const totalQ = Math.max(1, s.correctCount + s.wrongCount);
    const acc = Math.round((s.correctCount / totalQ) * 100);
    const stars = s.phase === 'won' ? (acc >= 85 ? 3 : acc >= 65 ? 2 : 1) : 0;
    const blindBonus = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
    const coinMult = s.heroObj?.coinBonus || 1;
    const baseCoins = s.correctCount * 4 + (s.phase === 'won' ? 18 : 6);
    const coins = Math.max(4, Math.round(baseCoins * blindBonus * coinMult));
    return {
      won: s.phase === 'won',
      stars,
      accuracy: acc,
      correctCount: s.correctCount,
      wrongCount: s.wrongCount,
      maxStreak: s.maxStreak,
      remainingSquad: s.squad,
      remainingBossHp: s.bossHp,
      score: s.score,
      coins,
      wrongLog: [...s.wrongLog],
    };
  }

  _updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y -= 52 * dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    if (this.state.shake > 0) this.state.shake = Math.max(0, this.state.shake - dt * 28);
    if (this.state.flash > 0) this.state.flash = Math.max(0, this.state.flash - dt);
  }

  _burst(x, y, color, count = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: rand(-190, 190),
        vy: rand(-260, 40),
        life: rand(0.45, 0.85),
        size: rand(3, 6),
        color,
      });
    }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  _confetti(x, y, count = 60) {
    const palette = ['#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + rand(-120, 120),
        y: y + rand(-40, 40),
        vx: rand(-240, 240),
        vy: rand(-340, -80),
        life: rand(0.9, 1.6),
        size: rand(4, 8),
        color: palette[i % palette.length],
      });
    }
  }

  _floatText(x, y, text, color) {
    this.floats.push({ x, y, text, color, life: 1.05 });
  }

  _zToY(z) {
    // 透视加速曲线：远密近疏
    return HORIZON_Y + (LOGICAL_H - HORIZON_Y) * (0.14 * z + 0.86 * z * z);
  }

  _roadHalfAt(z) {
    return ROAD_TOP_HALF + (ROAD_BOT_HALF - ROAD_TOP_HALF) * z;
  }

  _laneX(laneIdx, laneCount, z) {
    const half = this._roadHalfAt(z);
    const norm = ((laneIdx + 0.5) / laneCount) * 2 - 1;
    return LOGICAL_W * 0.5 + norm * half * 0.9;
  }

  _render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (cw <= 0 || ch <= 0) return;

    ctx.setTransform(cw / LOGICAL_W, 0, 0, ch / LOGICAL_H, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    ctx.save();
    if (this.state.shake > 0) {
      ctx.translate(rand(-this.state.shake, this.state.shake), rand(-this.state.shake, this.state.shake));
    }

    this._drawBackdrop(ctx);
    this._drawRoad(ctx);
    this._drawScenicProps(ctx);

    if (this.state.phase === 'running' && this.state.activeGate) {
      this._drawGate(ctx, this.state.activeGate);
    }

    if (this.state.phase === 'boss' || this.state.phase === 'won' || this.state.phase === 'lost') {
      this._drawBossArena(ctx);
    }

    if (this.state.phase !== 'idle') {
      this._drawSquad(ctx);
    } else {
      this._drawIdlePreview(ctx);
    }

    this._drawParticlesAndFloats(ctx);
    ctx.restore();

    if (this.state.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.28, this.state.flash * 1.6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.restore();
    }
  }

  _drawBackdrop(ctx) {
    // 晴空海滨渐变
    const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
    sky.addColorStop(0, '#38BDF8');
    sky.addColorStop(0.65, '#93E4FF');
    sky.addColorStop(1, '#E0F7FA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 4);

    // 柔和太阳与白云
    ctx.fillStyle = '#FFF59D';
    ctx.beginPath();
    ctx.arc(385, 62, 26, 0, Math.PI * 2);
    ctx.fill();

    const cloudOffset = (this.animTime * 10) % (LOGICAL_W + 120);
    const drawCloud = (cx, cy, s) => {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2);
      ctx.arc(cx + 16 * s, cy - 6 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 34 * s, cy, 16 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud((cloudOffset - 60) % (LOGICAL_W + 80), 92, 0.9);
    drawCloud(((cloudOffset + 210) % (LOGICAL_W + 100)) - 40, 128, 0.72);

    // 碧海条带与海岛山丘
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, HORIZON_Y - 26, LOGICAL_W, 28);
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_Y);
    ctx.quadraticCurveTo(80, HORIZON_Y - 26, 175, HORIZON_Y);
    ctx.quadraticCurveTo(320, HORIZON_Y - 30, 450, HORIZON_Y);
    ctx.lineTo(450, HORIZON_Y + 6);
    ctx.lineTo(0, HORIZON_Y + 6);
    ctx.fill();

    // 两侧青绿草地
    const grass = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    grass.addColorStop(0, '#6EE7B7');
    grass.addColorStop(0.4, '#34D399');
    grass.addColorStop(1, '#10B981');
    ctx.fillStyle = grass;
    ctx.fillRect(0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y);
  }

  _drawRoad(ctx) {
    // 暖奶油金海滨木板/跑道
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF - 8, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF + 8, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF + 16, LOGICAL_H);
    ctx.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF - 16, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    const roadGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    roadGrad.addColorStop(0, '#FEF3C7');
    roadGrad.addColorStop(0.5, '#FDE68A');
    roadGrad.addColorStop(1, '#FCD34D');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF, HORIZON_Y);
    ctx.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF, LOGICAL_H);
    ctx.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    // 滚动横线表现前进速度感
    const scrollPhase = (this.state.distance * 0.008) % 1;
    for (let i = 0; i < 12; i++) {
      const z = (i / 12 + scrollPhase) % 1;
      const y = this._zToY(z);
      const half = this._roadHalfAt(z);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.fillRect(LOGICAL_W * 0.5 - half, y, half * 2, 1.5 + z * 2.5);
    }

    // 车道虚线（3 车道绘 2 条分隔线，2 车道绘 1 条中线）
    const lanes = this.state.laneCount || 3;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 14]);
    ctx.lineDashOffset = -(this.state.distance * 1.4);
    for (let i = 1; i < lanes; i++) {
      const norm = (i / lanes) * 2 - 1;
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W * 0.5 + norm * ROAD_TOP_HALF * 0.9, HORIZON_Y);
      ctx.lineTo(LOGICAL_W * 0.5 + norm * ROAD_BOT_HALF * 0.9, LOGICAL_H);
      ctx.stroke();
    }
    ctx.restore();

    // 玩家所在车道高亮提示光带
    if (this.state.phase === 'running') {
      const topL = LOGICAL_W * 0.5 + (((this.state.visualLane) / lanes) * 2 - 1) * ROAD_TOP_HALF * 0.9;
      const topR = LOGICAL_W * 0.5 + (((this.state.visualLane + 1) / lanes) * 2 - 1) * ROAD_TOP_HALF * 0.9;
      const botL = LOGICAL_W * 0.5 + (((this.state.visualLane) / lanes) * 2 - 1) * ROAD_BOT_HALF * 0.9;
      const botR = LOGICAL_W * 0.5 + (((this.state.visualLane + 1) / lanes) * 2 - 1) * ROAD_BOT_HALF * 0.9;
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)';
      ctx.beginPath();
      ctx.moveTo(topL, HORIZON_Y);
      ctx.lineTo(topR, HORIZON_Y);
      ctx.lineTo(botR, LOGICAL_H);
      ctx.lineTo(botL, LOGICAL_H);
      ctx.closePath();
      ctx.fill();
    }

    // 氮气加速两侧风线
    if (this.state.boostTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      for (let i = 0; i < 8; i++) {
        const yy = (i * 110 + this.animTime * 900) % LOGICAL_H;
        const xx = i % 2 === 0 ? 16 : LOGICAL_W - 22;
        ctx.fillRect(xx, yy, 5, 42);
      }
    }
  }

  _drawScenicProps(ctx) {
    const scroll = (this.state.distance * 0.004) % 1;
    for (let i = 0; i < 5; i++) {
      const z = (i / 5 + scroll) % 1;
      if (z < 0.04) continue;
      const y = this._zToY(z);
      const half = this._roadHalfAt(z);
      const size = 24 + z * 58;
      const imL = this.sprites.scenic[i % this.sprites.scenic.length];
      const imR = this.sprites.scenic[(i + 1) % this.sprites.scenic.length];
      if (imL?.complete && imL.naturalWidth) {
        ctx.drawImage(imL, LOGICAL_W * 0.5 - half - size * 1.05, y - size * 0.9, size, size);
      }
      if (imR?.complete && imR.naturalWidth) {
        ctx.drawImage(imR, LOGICAL_W * 0.5 + half + size * 0.05, y - size * 0.9, size, size);
      }
    }
  }

  _drawGate(ctx, gate) {
    const z = clamp(gate.z, 0.02, 1.05);
    const y = this._zToY(z);
    const scale = 0.25 + z * 0.92;
    const gateH = 88 * scale;
    const totalRoadW = this._roadHalfAt(z) * 1.85;
    const laneW = (totalRoadW / gate.lanes) - 6 * scale;

    for (let i = 0; i < gate.lanes; i++) {
      const opt = gate.options[i];
      const cx = this._laneX(i, gate.lanes, z);
      const x = cx - laneW * 0.5;
      const topY = y - gateH;
      const isSelected = i === this.state.targetLane;

      // 策略门区分蓝紫与橙金；知识门统一鲜亮天空青/果冻蓝（绝不通过颜色泄题！）
      let bodyColor = '#0EA5E9';
      let borderColor = '#0369A1';
      let topCap = '#38BDF8';
      if (gate.isStrategy) {
        const isMult = opt.label.includes('×');
        bodyColor = isMult ? '#8B5CF6' : '#F97316';
        borderColor = isMult ? '#5B21B6' : '#C2410C';
        topCap = isMult ? '#A78BFA' : '#FB923C';
      } else if (isSelected) {
        bodyColor = '#0284C7';
        borderColor = '#FEF08A';
        topCap = '#7DD3FC';
      }

      ctx.save();
      // 门柱阴影与圆角框
      ctx.fillStyle = borderColor;
      this._roundRect(ctx, x - 3, topY - 3, laneW + 6, gateH + 6, 12 * scale);
      ctx.fill();

      ctx.fillStyle = bodyColor;
      this._roundRect(ctx, x, topY, laneW, gateH, 10 * scale);
      ctx.fill();

      ctx.fillStyle = topCap;
      this._roundRect(ctx, x + 3, topY + 3, Math.max(4, laneW - 6), Math.max(4, 14 * scale), 6 * scale);
      ctx.fill();

      // 门内大字自适应缩放与折行
      if (z > 0.14) {
        this._drawFittedGateText(ctx, opt.label, cx, topY + gateH * 0.56, laneW * 0.86, gateH * 0.65, scale);
      }

      // 选中轨道下方发光小箭头指示
      if (isSelected && z > 0.25) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx, y + 6 * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFittedGateText(ctx, rawText, cx, cy, maxW, maxH, scale) {
    const text = String(rawText || '');
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let fontSize = Math.round(25 * scale);
    ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;

    if (ctx.measureText(text).width <= maxW) {
      ctx.lineWidth = Math.max(2, fontSize * 0.16);
      ctx.strokeText(text, cx, cy);
      ctx.fillText(text, cx, cy);
      ctx.restore();
      return;
    }

    // 尝试按空格/长度折成两行
    let lines = [text];
    if (text.includes(' ')) {
      const parts = text.split(' ');
      const mid = Math.ceil(parts.length / 2);
      lines = [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
    } else if (text.length >= 6) {
      const mid = Math.ceil(text.length / 2);
      lines = [text.slice(0, mid), text.slice(mid)];
    }

    fontSize = Math.round(20 * scale);
    while (fontSize > 9) {
      ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      if (widest <= maxW && lines.length * fontSize * 1.15 <= maxH) break;
      fontSize -= 1;
    }

    ctx.lineWidth = Math.max(2, fontSize * 0.16);
    const lineH = fontSize * 1.15;
    const startY = cy - ((lines.length - 1) * lineH) * 0.5;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineH;
      ctx.strokeText(line, cx, ly);
      ctx.fillText(line, cx, ly);
    });
    ctx.restore();
  }

  _drawBossArena(ctx) {
    const s = this.state;
    const bx = LOGICAL_W * 0.5;
    const by = 344 + (s.bossHitPulse * -6);
    const frameIdx = Math.floor(this.animTime * 5) % 4;
    const bossImg = this.sprites.boss[frameIdx];

    // 终点横幅放在天际线以上，与 Boss 血条彻底错开零重叠
    ctx.save();
    ctx.fillStyle = '#EF4444';
    this._roundRect(ctx, 85, 174, 280, 30, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('终点守护兽 · 全军冲锋！', bx, 189);

    // Boss 影子与贴图
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 68, 72, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    if (s.bossHp > 0 || s.phase !== 'won') {
      if (bossImg?.complete && bossImg.naturalWidth) {
        const size = 158 + Math.sin(this.animTime * 4) * 4;
        ctx.drawImage(bossImg, bx - size * 0.5, by - size * 0.5, size, size);
      } else {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(bx, by, 54, 0, Math.PI * 2);
        ctx.fill();
      }
      // Boss 血条与数值
      const ratio = s.bossMaxHp > 0 ? clamp(s.bossHp / s.bossMaxHp, 0, 1) : 0;
      ctx.fillStyle = '#1E293B';
      this._roundRect(ctx, bx - 78, by - 96, 156, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      if (ratio > 0) {
        this._roundRect(ctx, bx - 75, by - 93, Math.max(8, 150 * ratio), 16, 8);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.fillText(`HP ${s.bossHp} / ${s.bossMaxHp}`, bx, by - 85);
    }
    ctx.restore();
  }

  _drawSquad(ctx) {
    const s = this.state;
    const isBoss = s.phase === 'boss' || s.phase === 'won' || s.phase === 'lost';
    const cx = isBoss
      ? LOGICAL_W * 0.5
      : LOGICAL_W * 0.5 + (((s.visualLane + 0.5) / (s.laneCount || 3)) * 2 - 1) * this._roadHalfAt(PLAYER_Z) * 0.9;
    const cy = isBoss ? 500 - Math.min(80, s.bossClock * 38) : this._zToY(PLAYER_Z) - 10;

    const frames = this.sprites.heroes[s.heroId] || this.sprites.heroes.fish_captain;
    const fIdx = Math.floor(this.animTime * 10) % 4;
    const leadImg = frames?.[fIdx];

    // 小队跟随队员（黄金角紧密阵列，最多渲染 squadRenderCap 个）
    const cap = Math.min(s.squad, this.tuning.squadRenderCap || 40);
    for (let i = cap - 1; i >= 1; i--) {
      const ang = i * 2.399963;
      const rad = Math.sqrt(i) * 14.5;
      const fx = clamp(cx + Math.cos(ang) * rad, 48, LOGICAL_W - 48);
      const fy = cy + 18 + Math.sin(ang) * rad * 0.52;
      const bounce = Math.abs(Math.sin(this.animTime * 11 + i)) * 5;
      const sz = 36;
      const fImg = frames?.[(fIdx + i) % 4];
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 8, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (fImg?.complete && fImg.naturalWidth) {
        ctx.drawImage(fImg, fx - sz * 0.5, fy - sz * 0.85 - bounce, sz, sz);
      } else {
        ctx.fillStyle = s.heroObj?.accent || '#0EA5E9';
        ctx.beginPath();
        ctx.arc(fx, fy - 12 - bounce, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 领队主角色（切道轻微倾角 + 护盾光环）
    const tilt = clamp((s.targetLane - s.visualLane) * 0.24, -0.25, 0.25);
    const bounceLead = Math.abs(Math.sin(this.animTime * 11)) * 6;
    ctx.save();
    ctx.translate(cx, cy - bounceLead);
    ctx.rotate(tilt);

    if (s.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -24, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (leadImg?.complete && leadImg.naturalWidth) {
      ctx.drawImage(leadImg, -30, -58, 60, 60);
    } else {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(0, -24, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 头顶人数铭牌
    ctx.save();
    const tagW = 68;
    const tagY = cy - 76;
    ctx.fillStyle = '#0F172A';
    this._roundRect(ctx, cx - tagW * 0.5, tagY, tagW, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`×${s.squad}`, cx, tagY + 12);
    ctx.restore();
  }

  _drawIdlePreview(ctx) {
    // 大厅背后的动态待机画面
    const frames = this.sprites.heroes[this.state.heroId] || this.sprites.heroes.fish_captain;
    const fImg = frames?.[Math.floor(this.animTime * 8) % 4];
    const cx = LOGICAL_W * 0.5 + Math.sin(this.animTime * 1.4) * 60;
    const cy = this._zToY(PLAYER_Z) - 10 - Math.abs(Math.sin(this.animTime * 9)) * 6;
    if (fImg?.complete && fImg.naturalWidth) {
      ctx.drawImage(fImg, cx - 34, cy - 64, 68, 68);
    }
  }

  _drawParticlesAndFloats(ctx) {
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = clamp(r.life / 0.3, 0, 1);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 16 + (1 - r.life / 0.3) * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.size * p.life), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of this.floats) {
      ctx.save();
      ctx.globalAlpha = clamp(f.life * 1.4, 0, 1);
      ctx.font = '900 22px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
  }
}
