/**
 * 《小鱼书包·单词彩墨水枪》Splatoon 潮玩彩墨竞技场 Canvas 2D 引擎
 * - 干净待机（锁定 idle1 + 自然地面接触阴影）
 * - 真实受击演出：50ms 顿帧 + hit 受击后仰帧(0.34s) + source-atop 白光闪烁 + 晕眩星/汗滴 + hit->deflate/rainbow 状态机
 * - 三大技能特效：全息六边形护盾展开/格挡、激光扫描十字准星、5连发彩虹齐射速度线大招
 * - 水枪皮肤外观联动 + Boss 阶段横幅 & 完美打断波纹爆发
 */

const NEON_INK_COLORS = ['#00E5FF', '#C6FF00', '#FF5E3A', '#B44CFF', '#FFC312'];
const RAINBOW_COLORS = ['#00E5FF', '#C6FF00', '#FFC312', '#FF5E3A', '#B44CFF'];

function loadImgSafe(src, fallbackSrc = null) {
  const entry = { img: null, ready: false, failed: false, src };
  if (typeof Image === 'undefined') return entry;
  const img = new Image();
  img.onload = () => {
    entry.ready = img.naturalWidth > 0;
  };
  img.onerror = () => {
    if (fallbackSrc && entry.src !== fallbackSrc) {
      entry.src = fallbackSrc;
      img.src = fallbackSrc;
      return;
    }
    entry.failed = true;
    entry.ready = false;
  };
  img.src = src;
  entry.img = img;
  return entry;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const a2 = a1 + Math.PI / 5;
    const rx1 = Math.cos(a1) * r;
    const ry1 = Math.sin(a1) * r;
    const rx2 = Math.cos(a2) * (r * 0.44);
    const ry2 = Math.sin(a2) * (r * 0.44);
    if (i === 0) ctx.moveTo(rx1, ry1);
    else ctx.lineTo(rx1, ry1);
    ctx.lineTo(rx2, ry2);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#121826';
  ctx.stroke();
  ctx.restore();
}

function drawHexagon(ctx, cx, cy, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = rot + (i * Math.PI) / 3;
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class VfxStage {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 960;
    this.height = 340;
    this.dpr = 1;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.destroyed = false;

    this._flashCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this._flashCtx = this._flashCanvas ? this._flashCanvas.getContext('2d') : null;

    this.assets = {
      bg: loadImgSafe('assets/bg/stage_arena.jpg', 'assets/bg/stage_desk.jpg'),
      hero: {
        portrait: loadImgSafe('assets/sprites/hero/portrait.png'),
        idle1: loadImgSafe('assets/sprites/hero/idle-1.png'),
        idle2: loadImgSafe('assets/sprites/hero/idle-2.png'),
        shoot1: loadImgSafe('assets/sprites/hero/shoot-1.png'),
        shoot2: loadImgSafe('assets/sprites/hero/shoot-2.png'),
        shoot3: loadImgSafe('assets/sprites/hero/shoot-3.png'),
        shoot4: loadImgSafe('assets/sprites/hero/shoot-4.png'),
        cheer1: loadImgSafe('assets/sprites/hero/cheer-1.png'),
        cheer2: loadImgSafe('assets/sprites/hero/cheer-2.png'),
      },
      slime: {
        idle: loadImgSafe('assets/sprites/slime/idle.png'),
        hit: loadImgSafe('assets/sprites/slime/hit.png'),
        rainbow: loadImgSafe('assets/sprites/slime/rainbow.png'),
        tease: loadImgSafe('assets/sprites/slime/tease.png'),
      },
      enemies: {
        slime: {
          idle: loadImgSafe('assets/sprites/slime/idle.png'),
          hit: loadImgSafe('assets/sprites/slime/hit.png'),
          rainbow: loadImgSafe('assets/sprites/slime/rainbow.png'),
          tease: loadImgSafe('assets/sprites/slime/tease.png'),
        },
        enemy_bot: {
          idle: loadImgSafe('assets/sprites/enemy_bot/idle.png', 'assets/sprites/slime/idle.png'),
          hit: loadImgSafe('assets/sprites/enemy_bot/hit.png', 'assets/sprites/slime/hit.png'),
          rainbow: loadImgSafe('assets/sprites/enemy_bot/rainbow.png', 'assets/sprites/slime/rainbow.png'),
          tease: loadImgSafe('assets/sprites/enemy_bot/tease.png', 'assets/sprites/slime/tease.png'),
        },
        enemy_skate: {
          idle: loadImgSafe('assets/sprites/enemy_skate/idle.png', 'assets/sprites/slime/idle.png'),
          hit: loadImgSafe('assets/sprites/enemy_skate/hit.png', 'assets/sprites/slime/hit.png'),
          rainbow: loadImgSafe('assets/sprites/enemy_skate/rainbow.png', 'assets/sprites/slime/rainbow.png'),
          tease: loadImgSafe('assets/sprites/enemy_skate/tease.png', 'assets/sprites/slime/tease.png'),
        },
        enemy_jelly: {
          idle: loadImgSafe('assets/sprites/enemy_jelly/idle.png', 'assets/sprites/slime/idle.png'),
          hit: loadImgSafe('assets/sprites/enemy_jelly/hit.png', 'assets/sprites/slime/hit.png'),
          rainbow: loadImgSafe('assets/sprites/enemy_jelly/rainbow.png', 'assets/sprites/slime/rainbow.png'),
          tease: loadImgSafe('assets/sprites/enemy_jelly/tease.png', 'assets/sprites/slime/tease.png'),
        },
      },
      boss: {
        charge: loadImgSafe('assets/sprites/boss/charge.png'),
        hit: loadImgSafe('assets/sprites/boss/hit.png'),
        deflate: loadImgSafe('assets/sprites/boss/deflate.png'),
        rainbow: loadImgSafe('assets/sprites/boss/rainbow.png'),
      },
      bosses: {
        boss_dj: {
          charge: loadImgSafe('assets/sprites/boss/charge.png'),
          hit: loadImgSafe('assets/sprites/boss/hit.png'),
          deflate: loadImgSafe('assets/sprites/boss/deflate.png'),
          rainbow: loadImgSafe('assets/sprites/boss/rainbow.png'),
        },
        boss_octo: {
          charge: loadImgSafe('assets/sprites/boss_octo/charge.png', 'assets/sprites/boss/charge.png'),
          hit: loadImgSafe('assets/sprites/boss_octo/hit.png', 'assets/sprites/boss/hit.png'),
          deflate: loadImgSafe('assets/sprites/boss_octo/deflate.png', 'assets/sprites/boss/deflate.png'),
          rainbow: loadImgSafe('assets/sprites/boss_octo/rainbow.png', 'assets/sprites/boss/rainbow.png'),
        },
        boss_dino: {
          charge: loadImgSafe('assets/sprites/boss_dino/charge.png', 'assets/sprites/boss/charge.png'),
          hit: loadImgSafe('assets/sprites/boss_dino/hit.png', 'assets/sprites/boss/hit.png'),
          deflate: loadImgSafe('assets/sprites/boss_dino/deflate.png', 'assets/sprites/boss/deflate.png'),
          rainbow: loadImgSafe('assets/sprites/boss_dino/rainbow.png', 'assets/sprites/boss/rainbow.png'),
        },
      },
    };

    this.state = {
      combo: 0,
      hasShield: false,
      heroHp: 100,
      heroMaxHp: 100,
      heroHurtFlash: 0,
      heroMode: 'idle', // idle | shoot | cheer
      heroTimer: 0,
      heroRecoilX: 0,
      muzzleFlash: 0,

      weaponStyle: {
        id: 'classic',
        colors: ['#00D2FF', '#FF7A00'],
      },

      enemyType: 'slime', // slime | boss
      enemyArchetype: 'normal', // normal | elite | raider | boss
      enemySkin: 'slime', // slime | enemy_bot | enemy_skate | enemy_jelly | boss_dj | boss_octo | boss_dino
      enemyName: '街头涂鸦小恶魔',
      enemyMode: 'idle', // idle | hit | rainbow | tease | charge | deflate
      enemyModeTimer: 0,
      enemyHitFlash: 0,
      hitStopTimer: 0,

      hp: 1,
      maxHp: 1,
      hpTrail: 1,
      hpTrailHold: 0,
      hpTrailSpeed: 0,
      enemyKnockX: 0,
      enemyLungeX: 0,
      enemySquashTime: 0,
      enemyVisible: true,

      enemyRhythm: 6.5,
      enemyRhythmMax: 6.5,
      enemyRhythmPaused: 0,

      bossInflate: 0,
      bossMaxInflate: 10,
      bossPauseRemaining: 0,
      bossActive: false,

      shakeTime: 0,
      shakeMaxTime: 0.16,
      shakeAmp: 0,

      shieldCastTimer: 0,
      shieldBlockTimer: 0,
      scanLockTimer: 0,
      ultBannerTimer: 0,
      rainbowBeamTimer: 0,
      interruptTimer: 0,
      lowHpPulse: 0,
      prismBeam: {
        timer: 0,
        maxTimer: 0.42,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
      },
      phaseBanner: {
        timer: 0,
        maxTimer: 1.1,
        phaseNum: 1,
        title: '',
      },
    };

    this.inkSplatters = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.lightningArcs = [];
    this.confetti = this._initConfetti();

    this._bindResize();
    this.start();
  }

  _initConfetti() {
    const items = [];
    for (let i = 0; i < 28; i++) {
      items.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.16 + Math.random() * 0.24,
        size: 5 + Math.random() * 5,
        color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
    return items;
  }

  _bindResize() {
    this.resize();
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement);
    }
    this._onWinResize = () => this.resize();
    window.addEventListener('resize', this._onWinResize);
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : this.canvas.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    const w = Math.max(120, Math.floor(rect.width));
    const h = Math.max(80, Math.floor(rect.height));
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this._onWinResize) {
      window.removeEventListener('resize', this._onWinResize);
    }
  }

  resetArenaInk() {
    this.inkSplatters = [];
  }

  setWeaponStyle(weapon) {
    if (!weapon || typeof weapon !== 'object') return;
    this.state.weaponStyle = {
      id: weapon.id || 'classic',
      colors: Array.isArray(weapon.colors) && weapon.colors.length > 0 ? [...weapon.colors] : ['#00D2FF', '#FF7A00'],
    };
  }

  setHeroHp(hp, maxHp = 100) {
    const prev = this.state.heroHp;
    this.state.heroMaxHp = Math.max(1, Number(maxHp) || 100);
    this.state.heroHp = Math.max(0, Math.min(this.state.heroMaxHp, Number(hp) || 0));
    if (this.state.heroHp < prev) {
      this.state.heroHurtFlash = 0.28;
    }
  }

  setEnemyRhythm(remaining, maxSeconds = 12, pausedSeconds = 0) {
    this.state.enemyRhythm = Math.max(0, Number(remaining) || 0);
    this.state.enemyRhythmMax = Math.max(1, Number(maxSeconds) || 12);
    this.state.enemyRhythmPaused = Math.max(0, Number(pausedSeconds) || 0);
  }

  setEncounter({
    enemyType = 'slime',
    enemyArchetype = null,
    enemySkin = null,
    enemyName = '街头涂鸦小恶魔',
    maxHp = 1,
    hp = maxHp,
    combo = 0,
    hasShield = false,
  }) {
    this.state.enemyType = enemyType;
    this.state.enemyArchetype = enemyArchetype || (enemyType === 'boss' ? 'boss' : 'normal');
    this.state.enemySkin = enemySkin || (enemyType === 'boss' ? 'boss_dj' : 'slime');
    this.state.enemyName = enemyName;
    this.state.maxHp = maxHp;
    this.state.hp = hp;
    this.state.hpTrail = hp;
    this.state.hpTrailHold = 0;
    this.state.enemyMode = enemyType === 'boss' ? 'charge' : 'idle';
    this.state.enemyModeTimer = 0;
    this.state.enemyHitFlash = 0;
    this.state.hitStopTimer = 0;
    this.state.enemyKnockX = 0;
    this.state.enemyLungeX = 0;
    this.state.enemySquashTime = 0;
    this.state.enemyVisible = true;

    this.state.bossActive = enemyType === 'boss';
    this.state.bossInflate = 0;
    this.state.bossPauseRemaining = 0;

    this.state.combo = combo;
    this.state.hasShield = hasShield;
    this.state.heroMode = 'idle';
    this.state.heroTimer = 0;
    this.state.heroRecoilX = 0;
    this.state.prismBeam.timer = 0;
    this.projectiles = [];
    this.shockwaves = [];
    this.lightningArcs = [];
  }

  setCombo(combo) {
    this.state.combo = combo;
  }

  setShield(hasShield) {
    this.state.hasShield = hasShield;
  }

  getHpState() {
    return {
      hp: this.state.hp,
      maxHp: this.state.maxHp,
      hpTrail: this.state.hpTrail,
    };
  }

  pauseBoss(seconds = 2.0) {
    this.state.enemyRhythmPaused = Math.max(this.state.enemyRhythmPaused, seconds);
    if (this.state.enemyType === 'boss' && this.state.hp > 0) {
      this.state.bossPauseRemaining = Math.max(this.state.bossPauseRemaining, seconds);
    }
    const ex = this.width * 0.76;
    const ey = this.height * 0.30;
    this._spawnFloatingText(ex, ey, `FREEZE +${seconds.toFixed(0)}s`, '#00E5FF', 16);
  }

  playShieldCast() {
    this.state.hasShield = true;
    this.state.shieldCastTimer = 0.72;
    const hx = this.width * 0.22;
    const hy = this.height * 0.50;
    this._spawnFloatingText(hx + 16, hy - 56, 'SHIELD UP! 护盾展开', '#00E5FF', 18);
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      this.particles.push({
        kind: 'star',
        x: hx,
        y: hy,
        vx: Math.cos(ang) * 130,
        vy: Math.sin(ang) * 110 - 20,
        life: 0.42,
        maxLife: 0.42,
        size: 6.5,
        color: i % 2 === 0 ? '#00E5FF' : '#C6FF00',
        rot: ang,
      });
    }
  }

  playShieldBlock() {
    this.state.shieldBlockTimer = 0.55;
    const hx = this.width * 0.24;
    const hy = this.height * 0.46;
    this._spawnFloatingText(hx, hy - 18, 'BLOCKED! 护盾格挡', '#C6FF00', 19);
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14;
      this.particles.push({
        kind: 'star',
        x: hx,
        y: hy + 20,
        vx: Math.cos(ang) * 140,
        vy: Math.sin(ang) * 120 - 15,
        life: 0.38,
        maxLife: 0.38,
        size: 7.5,
        color: i % 2 === 0 ? '#00E5FF' : '#C6FF00',
        rot: ang,
      });
    }
  }

  playScanLock() {
    this.state.scanLockTimer = 0.70;
    const ex = this.width * 0.76;
    const ey = this.height * 0.32;
    this._spawnFloatingText(ex - 10, ey, 'SCAN LOCK! 弱点锁定', '#00E5FF', 18);
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10;
      this.particles.push({
        kind: 'dot',
        x: this.width * 0.76,
        y: this.height * 0.52,
        vx: Math.cos(ang) * 85,
        vy: Math.sin(ang) * 85 - 20,
        life: 0.36,
        maxLife: 0.36,
        size: 4.5,
        color: i % 2 === 0 ? '#00E5FF' : '#FF5E3A',
        rot: 0,
      });
    }
  }

  playBossPhaseBanner(phaseNum = 1, title = '狂暴加速') {
    this.state.phaseBanner = {
      timer: 1.1,
      maxTimer: 1.1,
      phaseNum,
      title,
    };
    this.state.shakeTime = 0.20;
    this.state.shakeMaxTime = 0.20;
    this.state.shakeAmp = 3.2;
  }

  playInterruptBurst() {
    this.state.interruptTimer = 0.85;
    const ex = this.width * 0.75;
    const ey = this.height * 0.44;
    this._spawnFloatingText(ex - 20, Math.max(76, ey - 56), 'INTERRUPT! 完美打断!', '#10B981', 22);
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18;
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'dot',
        x: ex,
        y: ey + 20,
        vx: Math.cos(ang) * 165,
        vy: Math.sin(ang) * 145 - 30,
        life: 0.48,
        maxLife: 0.48,
        size: 7,
        color: i % 2 === 0 ? '#10B981' : '#C6FF00',
        rot: ang,
      });
    }
  }

  playHeroHeal(amount = 15) {
    const hx = this.width * 0.22;
    const hy = this.height * 0.56;
    this._spawnFloatingText(hx + 8, Math.max(46, hy - 54), `+${amount} HP 狂热回血!`, '#22C55E', 19);
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'dot',
        x: hx + (Math.random() - 0.5) * 44,
        y: hy + 24,
        vx: (Math.random() - 0.5) * 60,
        vy: -120 - Math.random() * 90,
        gravity: 40,
        life: 0.55 + Math.random() * 0.2,
        maxLife: 0.72,
        size: 6 + Math.random() * 3,
        color: i % 2 === 0 ? '#22C55E' : '#C6FF00',
        rot: Math.random() * Math.PI,
      });
    }
  }

  playWeaponDemo(weapon) {
    if (weapon) {
      this.setWeaponStyle(weapon);
    }
    this.resetArenaInk();
    this.setEncounter({
      enemyType: 'slime',
      enemyArchetype: 'normal',
      enemyName: '测试靶标',
      maxHp: 99,
      hp: 99,
      combo: 1,
      hasShield: false,
    });
    this.playHitSequence({
      combo: 1,
      newHp: 98,
      damageText: weapon?.fxTag || weapon?.name || 'DEMO',
      label: '实弹特效演示',
    });
  }

  playEnemyAttackPulse(opts = {}, onImpactDone) {
    return this.playEnemyAttackSequence(opts, onImpactDone);
  }

  /**
   * 真实可见的敌方攻击演出：前摇猛扑 -> 从右向左发射敌方弹幕 -> 命中护盾弹反或主角受击击退
   */
  playEnemyAttackSequence({ shielded = false, damage = 15, isBoss = false, enemySkin = null } = {}, onImpactDone) {
    this.state.enemyMode = isBoss || this.state.enemyType === 'boss' ? 'charge' : 'tease';
    this.state.enemyModeTimer = 0.55;
    this.state.enemyLungeX = -46;
    this.state.enemySquashTime = 0.28;

    const startX = this.width * 0.72;
    const startY = this.height * 0.52;
    const targetX = this.width * 0.24;
    const targetY = this.height * 0.54;
    const bossAttack = isBoss || this.state.enemyType === 'boss';
    const skin = enemySkin || this.state.enemySkin || 'slime';
    const isOcto = bossAttack && skin === 'boss_octo';
    const isDino = bossAttack && skin === 'boss_dino';

    this._spawnFloatingText(
      startX - 24,
      Math.max(44, startY - 46),
      isOcto ? '深海三连墨弹!' : isDino ? '积木烈焰陨石!' : bossAttack ? 'BOSS 声波来袭!' : '墨弹偷袭!',
      '#F43F5E',
      17
    );

    for (let i = 0; i < 8; i++) {
      const ang = Math.PI + (Math.random() - 0.5) * 1.1;
      const spd = 90 + Math.random() * 100;
      this.particles.push({
        kind: i % 2 === 0 ? 'star' : 'dot',
        x: startX,
        y: startY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.26,
        maxLife: 0.26,
        size: 5 + Math.random() * 4,
        color: isDino ? '#FF7A00' : i % 2 === 0 ? '#9333EA' : '#F43F5E',
        rot: Math.random() * Math.PI,
      });
    }

    const resolveHeroImpact = () => {
      if (shielded) {
        this.playShieldBlock();
      } else {
        this.state.heroRecoilX = -22;
        this.state.heroHurtFlash = 0.36;
        this.state.shakeTime = 0.22;
        this.state.shakeMaxTime = 0.22;
        this.state.shakeAmp = 4.2;
        this._spawnFloatingText(targetX, Math.max(44, targetY - 44), `-${damage} HP`, '#F43F5E', 22);
        this._spawnInkSplatter(0.24 + (Math.random() - 0.5) * 0.06, 0.88, isDino ? '#FF5E3A' : '#9333EA', 1.05);
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 10,
          maxR: isDino ? 86 : 68,
          life: 0.26,
          maxLife: 0.26,
          color: isDino ? '#FF5E3A' : '#F43F5E',
          lineWidth: 4.5,
          rings: isDino ? 2 : 1,
        });
        for (let i = 0; i < 14; i++) {
          const ang = (Math.PI * 2 * i) / 14;
          const spd = 80 + Math.random() * 130;
          this.particles.push({
            kind: i % 3 === 0 ? 'star' : 'dot',
            x: targetX,
            y: targetY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 35,
            life: 0.38,
            maxLife: 0.38,
            size: 5 + Math.random() * 4,
            color: isDino ? '#FFC312' : i % 2 === 0 ? '#F43F5E' : '#A855F7',
            rot: ang,
          });
        }
      }
      if (typeof onImpactDone === 'function') {
        onImpactDone();
      }
    };

    if (isOcto) {
      [0, 1, 2].forEach((idx) => {
        this.projectiles.push({
          kind: 'enemy_attack',
          style: 'enemy_bomb',
          startX: startX + idx * 6,
          startY: startY + (idx - 1) * 14,
          targetX,
          targetY: targetY + (idx - 1) * 10,
          x: startX,
          y: startY,
          elapsed: 0,
          delay: 0.02 + idx * 0.055,
          flightDuration: 0.26,
          arcHeight: 24 + idx * 14,
          color: idx === 1 ? '#0EA5E9' : '#9333EA',
          isRainbow: false,
          radius: idx === 1 ? 20 : 15,
          trail: [],
          bounced: false,
          onImpact: idx === 0 ? resolveHeroImpact : () => {},
        });
      });
      return;
    }

    if (isDino) {
      this.projectiles.push({
        kind: 'enemy_attack',
        style: 'lava_orb',
        startX,
        startY: startY - 12,
        targetX,
        targetY,
        x: startX,
        y: startY,
        elapsed: 0,
        delay: 0.03,
        flightDuration: 0.31,
        arcHeight: 72,
        color: '#FF5E3A',
        isRainbow: false,
        radius: 26,
        trail: [],
        bounced: false,
        onImpact: resolveHeroImpact,
      });
      return;
    }

    this.projectiles.push({
      kind: 'enemy_attack',
      style: bossAttack ? 'boss_wave' : 'enemy_bomb',
      startX,
      startY,
      targetX,
      targetY,
      x: startX,
      y: startY,
      elapsed: 0,
      delay: 0.03,
      flightDuration: 0.28,
      arcHeight: bossAttack ? 18 : 34,
      color: bossAttack ? '#F43F5E' : '#9333EA',
      isRainbow: false,
      radius: bossAttack ? 25 : 17,
      trail: [],
      bounced: false,
      onImpact: resolveHeroImpact,
    });

    if (bossAttack) {
      this.projectiles.push({
        kind: 'enemy_attack',
        style: 'enemy_bomb',
        startX: startX + 10,
        startY: startY + 14,
        targetX: targetX + 6,
        targetY: targetY + 10,
        x: startX + 10,
        y: startY + 14,
        elapsed: 0,
        delay: 0.08,
        flightDuration: 0.26,
        arcHeight: 42,
        color: '#A855F7',
        isRainbow: false,
        radius: 14,
        trail: [],
        bounced: false,
        onImpact: () => {},
      });
    }
  }

  _spawnInkSplatter(nx, ny, color, scale = 1) {
    const lobeCount = 6 + Math.floor(Math.random() * 3);
    const lobes = [];
    for (let i = 0; i < lobeCount; i++) {
      const ang = (Math.PI * 2 * i) / lobeCount + (Math.random() - 0.5) * 0.4;
      lobes.push({
        angle: ang,
        dist: 0.55 + Math.random() * 0.55,
        r: 0.32 + Math.random() * 0.28,
      });
    }
    const droplets = [];
    const dropCount = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < dropCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 1.15 + Math.random() * 0.75;
      droplets.push({
        dx: Math.cos(ang) * dist,
        dy: Math.sin(ang) * dist * 0.48,
        r: 0.1 + Math.random() * 0.14,
      });
    }
    this.inkSplatters.push({
      nx: Math.max(0.08, Math.min(0.92, nx)),
      ny: Math.max(0.66, Math.min(0.95, ny)),
      baseRadius: (26 + Math.random() * 18) * scale,
      color,
      lobes,
      droplets,
      age: 0,
    });
    if (this.inkSplatters.length > 40) {
      this.inkSplatters.shift();
    }
  }

  _pickWeaponColor(isRainbow) {
    if (isRainbow) {
      return RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
    }
    const palette = this.state.weaponStyle?.colors;
    if (Array.isArray(palette) && palette.length > 0) {
      return palette[Math.floor(Math.random() * palette.length)];
    }
    return NEON_INK_COLORS[Math.floor(Math.random() * NEON_INK_COLORS.length)];
  }

  _spawnLightningBurst(cx, cy, color = '#00E5FF', count = 4) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.65;
      const len = 46 + Math.random() * 44;
      const pts = [{ x: cx, y: cy }];
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const u = s / steps;
        const jitter = s < steps ? (Math.random() - 0.5) * 24 : 0;
        pts.push({
          x: cx + Math.cos(ang) * len * u + Math.cos(ang + Math.PI / 2) * jitter,
          y: cy + Math.sin(ang) * len * u + Math.sin(ang + Math.PI / 2) * jitter,
        });
      }
      this.lightningArcs.push({
        points: pts,
        life: 0.36,
        maxLife: 0.36,
        color,
      });
    }
  }

  _spawnCrossLightning(x1, y1, x2, y2, color = '#FACC15', count = 3) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 0; i < count; i++) {
      const pts = [{ x: x1, y: y1 }];
      const steps = 8;
      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const amp = (1 - Math.abs(u - 0.5) * 1.1) * 26;
        const offset = (Math.random() - 0.5) * 2 * amp;
        pts.push({
          x: x1 + dx * u + nx * offset,
          y: y1 + dy * u + ny * offset,
        });
      }
      pts.push({ x: x2, y: y2 });
      this.lightningArcs.push({
        points: pts,
        life: 0.38,
        maxLife: 0.38,
        color: i % 2 === 0 ? color : '#38BDF8',
      });
    }
  }

  /**
   * 发射彩墨命中演出（按 8 把水枪呈现差异化弹道/激光/连射/闪电/冰晶/星云特效）
   * 命中后强制触发 hit 受击帧 (0.34s) + 顿帧 + 白闪，并在 0.42s 后回调 onImpactDone
   */
  playHitSequence({ combo = 1, newHp = 0, isRainbowUlt = false, isInterrupt = false, label = '', damageText = '' }, onImpactDone) {
    if (isRainbowUlt) {
      this.playUltimateSequence(
        {
          combo,
          newHp,
          isInterrupt,
          damageLabel: damageText || 'RAINBOW BARRAGE!',
        },
        onImpactDone
      );
      return;
    }

    this.state.combo = combo;
    this.state.heroMode = 'shoot';
    this.state.heroTimer = 0;

    const muzzleX = this.width * 0.31;
    const muzzleY = this.height * 0.56;
    const targetX = this.width * 0.74;
    const targetY = this.height * 0.54;
    const sScale = this.height < 160 ? 0.76 : 1;

    const weaponId = this.state.weaponStyle?.id || 'classic';
    const isPrism = weaponId === 'prism_ult';
    const isTwin = weaponId === 'twin_cyan';
    const isFrost = weaponId === 'frost_lance';
    const isLava = weaponId === 'lava_cannon';
    const isGatling = weaponId === 'bubble_gatling';
    const isVolt = weaponId === 'volt_whip';
    const isGalaxy = weaponId === 'galaxy_nova';
    const isRainbow = isPrism || combo >= 3;
    const color = this._pickWeaponColor(isRainbow);

    this.state.heroRecoilX = isLava || isGalaxy ? -15 : isPrism || isVolt ? -12 : -9;
    this.state.muzzleFlash = isLava || isPrism || isVolt || isGalaxy ? 0.2 : 0.14;

    const starCount = isPrism || isGalaxy ? 12 : isLava || isFrost ? 10 : 7;
    for (let i = 0; i < starCount; i++) {
      const ang = -0.65 + (i / Math.max(1, starCount - 1)) * 1.3;
      const spd = (isLava || isFrost ? 115 : 85) + Math.random() * 95;
      this.particles.push({
        kind: 'star',
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.24,
        maxLife: 0.24,
        size: (isLava || isGalaxy ? 7.5 : 6) + Math.random() * 4,
        color: isPrism
          ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
          : isGalaxy
            ? (i % 2 === 0 ? '#A855F7' : '#FDE047')
            : isFrost
              ? (i % 2 === 0 ? '#E0F2FE' : '#38BDF8')
              : isVolt
                ? '#FACC15'
                : isLava
                  ? '#FFC312'
                  : isTwin
                    ? '#00E5FF'
                    : '#C6FF00',
        rot: Math.random() * Math.PI,
      });
    }

    const triggerImpact = () => {
      this._applyHitImpact({
        combo,
        newHp,
        isRainbowUlt: false,
        isInterrupt,
        weaponId,
        label,
        damageText,
        color,
        targetX,
        targetY,
      });
      if (typeof onImpactDone === 'function') {
        setTimeout(onImpactDone, 420);
      }
    };

    if (isPrism) {
      // 星光彩虹终极炮：瞬发全屏彩虹棱镜激光束 + 2 颗螺旋彩虹星芒彗星
      this.state.prismBeam = {
        timer: 0.42,
        maxTimer: 0.42,
        x1: muzzleX,
        y1: muzzleY,
        x2: targetX,
        y2: targetY,
      };
      [0, Math.PI].forEach((phase, idx) => {
        this.projectiles.push({
          kind: 'hit',
          style: 'prism_star',
          startX: muzzleX,
          startY: muzzleY,
          targetX: targetX + (idx === 0 ? -4 : 6),
          targetY: targetY + (idx === 0 ? -8 : 8),
          x: muzzleX,
          y: muzzleY,
          elapsed: 0,
          delay: idx * 0.03,
          flightDuration: 0.18,
          arcHeight: 14 * sScale,
          waveAmp: 18 * sScale,
          waveFreq: 2.6,
          wavePhase: phase,
          color: RAINBOW_COLORS[(idx * 2) % RAINBOW_COLORS.length],
          isRainbow: true,
          radius: Math.max(9, Math.round(15 * sScale)),
          trail: [],
          bounced: false,
          onImpact: idx === 0 ? triggerImpact : () => {
            this._spawnInkSplatter(0.76, 0.86, '#B44CFF', 1.15);
          },
        });
      });
      return;
    }

    if (isFrost) {
      // 极寒冰晶狙击枪：超高速笔直穿透冰晶长矢
      this.projectiles.push({
        kind: 'hit',
        style: 'frost_lance',
        startX: muzzleX,
        startY: muzzleY,
        targetX,
        targetY,
        x: muzzleX,
        y: muzzleY,
        elapsed: 0,
        delay: 0.03,
        flightDuration: 0.12,
        arcHeight: 4,
        color: '#38BDF8',
        isRainbow: false,
        radius: Math.max(10, Math.round(16 * sScale)),
        trail: [],
        bounced: false,
        onImpact: triggerImpact,
      });
      return;
    }

    if (isGatling) {
      // 泡泡加特林连射枪：4 连发五彩泡泡齐射
      const gatColors = ['#EC4899', '#00E5FF', '#FDE047', '#C6FF00'];
      const gatY = [-14, 10, -8, 4];
      const gatArcs = [22, 46, 30, 38];
      for (let i = 0; i < 4; i++) {
        const isLast = i === 3;
        this.projectiles.push({
          kind: 'hit',
          style: 'classic',
          startX: muzzleX,
          startY: muzzleY + (i - 1.5) * 4,
          targetX: targetX + (i - 1.5) * 6,
          targetY: targetY + gatY[i],
          x: muzzleX,
          y: muzzleY,
          elapsed: 0,
          delay: i * 0.045,
          flightDuration: 0.16,
          arcHeight: gatArcs[i] * sScale,
          color: gatColors[i],
          isRainbow: false,
          radius: Math.max(9, Math.round((isLast ? 16 : 12) * sScale)),
          trail: [],
          bounced: false,
          onImpact: isLast ? triggerImpact : () => {
            this.state.enemyHitFlash = 0.1;
            this.state.enemyKnockX = 12;
            this._spawnInkSplatter(0.72 + (Math.random() - 0.5) * 0.1, 0.86, gatColors[i], 0.85);
          },
        });
      }
      return;
    }

    if (isVolt) {
      // 雷霆磁暴电浆炮：瞬发跨场高压锯齿闪电 + 极速电浆球
      this._spawnCrossLightning(muzzleX, muzzleY, targetX, targetY, '#FACC15', 3);
      this.projectiles.push({
        kind: 'hit',
        style: 'twin_bolt',
        startX: muzzleX,
        startY: muzzleY,
        targetX,
        targetY,
        x: muzzleX,
        y: muzzleY,
        elapsed: 0,
        delay: 0.02,
        flightDuration: 0.14,
        arcHeight: 10 * sScale,
        waveAmp: 12 * sScale,
        waveFreq: 4.0,
        wavePhase: 0,
        color: '#FACC15',
        isRainbow: false,
        radius: Math.max(10, Math.round(15 * sScale)),
        trail: [],
        bounced: false,
        onImpact: triggerImpact,
      });
      return;
    }

    if (isGalaxy) {
      // 星云黑洞引力炮：深空紫金旋涡引力弹
      this.projectiles.push({
        kind: 'hit',
        style: 'galaxy_orb',
        startX: muzzleX,
        startY: muzzleY,
        targetX,
        targetY,
        x: muzzleX,
        y: muzzleY,
        elapsed: 0,
        delay: 0.05,
        flightDuration: 0.22,
        arcHeight: 44 * sScale,
        color: '#7C3AED',
        isRainbow: false,
        radius: Math.max(14, Math.round(22 * sScale)),
        trail: [],
        bounced: false,
        onImpact: triggerImpact,
      });
      return;
    }

    if (isTwin) {
      // 极光电青双管炮：2 发相位差 π 的双螺旋电弧弹
      [0, Math.PI].forEach((phase, idx) => {
        this.projectiles.push({
          kind: 'hit',
          style: 'twin_bolt',
          startX: muzzleX,
          startY: muzzleY + (idx === 0 ? -6 : 6),
          targetX: targetX + (idx === 0 ? 0 : 8),
          targetY: targetY + (idx === 0 ? -6 : 6),
          x: muzzleX,
          y: muzzleY,
          elapsed: 0,
          delay: 0.04 + idx * 0.03,
          flightDuration: 0.19,
          arcHeight: 16 * sScale,
          waveAmp: 22 * sScale,
          waveFreq: 3.2,
          wavePhase: phase,
          color: idx === 0 ? '#00E5FF' : '#38BDF8',
          isRainbow: false,
          radius: Math.max(8, Math.round(12 * sScale)),
          trail: [],
          bounced: false,
          onImpact: idx === 0 ? triggerImpact : () => {
            this._spawnInkSplatter(0.72 + (Math.random() - 0.5) * 0.08, 0.85, '#38BDF8', 0.85);
          },
        });
      });
      return;
    }

    if (isLava) {
      // 霓虹烈焰加农炮：超大三层熔岩炮弹 + 上升余烬火星
      this.projectiles.push({
        kind: 'hit',
        style: 'lava_orb',
        startX: muzzleX,
        startY: muzzleY,
        targetX,
        targetY,
        x: muzzleX,
        y: muzzleY,
        elapsed: 0,
        delay: 0.06,
        flightDuration: 0.23,
        arcHeight: 62 * sScale,
        color: '#FF5E3A',
        isRainbow: false,
        radius: Math.max(14, Math.round(23 * sScale)),
        trail: [],
        bounced: false,
        onImpact: triggerImpact,
      });
      return;
    }

    // classic：经典青橙彩墨爆球
    this.projectiles.push({
      kind: 'hit',
      style: 'classic',
      startX: muzzleX,
      startY: muzzleY,
      targetX,
      targetY,
      x: muzzleX,
      y: muzzleY,
      elapsed: 0,
      delay: 0.07,
      flightDuration: 0.19,
      arcHeight: 38 * sScale,
      color,
      isRainbow,
      radius: Math.max(10, Math.round(15 * sScale)),
      trail: [],
      bounced: false,
      onImpact: triggerImpact,
    });
  }

  playUltimateSequence(
    { combo = 1, newHp = 0, isInterrupt = false, damageLabel = 'RAINBOW BARRAGE!' } = {},
    onImpactDone
  ) {
    this.state.combo = combo;
    this.state.heroMode = 'shoot';
    this.state.heroTimer = 0;
    this.state.heroRecoilX = -14;
    this.state.muzzleFlash = 0.22;
    this.state.ultBannerTimer = 1.05;
    this.state.rainbowBeamTimer = 0.72;

    const muzzleX = this.width * 0.31;
    const muzzleY = this.height * 0.56;
    const targetX = this.width * 0.74;
    const targetY = this.height * 0.53;

    for (let i = 0; i < 16; i++) {
      const ang = -0.8 + (i / 15) * 1.6;
      const spd = 110 + Math.random() * 140;
      this.particles.push({
        kind: 'star',
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.34,
        maxLife: 0.34,
        size: 7 + Math.random() * 5,
        color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
        rot: Math.random() * Math.PI,
      });
    }

    const arcPresets = [58, 28, 72, 16, 44];
    const yOffsets = [-18, 12, -28, 22, 0];

    for (let i = 0; i < 5; i++) {
      const pColor = RAINBOW_COLORS[i % RAINBOW_COLORS.length];
      const isLast = i === 4;
      const tx = targetX + (i - 2) * 8;
      const ty = targetY + yOffsets[i];

      this.projectiles.push({
        kind: 'hit',
        startX: muzzleX,
        startY: muzzleY + (i - 2) * 4,
        targetX: tx,
        targetY: ty,
        x: muzzleX,
        y: muzzleY,
        elapsed: 0,
        delay: i * 0.06,
        flightDuration: 0.21,
        arcHeight: arcPresets[i],
        color: pColor,
        isRainbow: true,
        radius: isLast ? 21 : 17,
        trail: [],
        bounced: false,
        onImpact: () => {
          if (i === 0) {
            this.state.enemyMode = 'hit';
            this.state.enemyModeTimer = 0.34;
            this.state.enemyHitFlash = 0.16;
            this.state.enemyKnockX = 16;
            this.state.enemySquashTime = 0.28;
          } else if (isLast) {
            this._applyHitImpact({
              combo,
              newHp,
              isRainbowUlt: true,
              isInterrupt,
              label: damageLabel,
              damageText: isInterrupt ? '-50 CRIT · 打断!' : '-50 RAINBOW CRIT!',
              color: '#B44CFF',
              targetX,
              targetY,
            });
            if (typeof onImpactDone === 'function') {
              setTimeout(onImpactDone, 420);
            }
          } else {
            this.state.enemyHitFlash = 0.12;
            this.state.enemyKnockX = 20;
            this._spawnInkSplatter(0.73 + (Math.random() - 0.5) * 0.1, 0.86, pColor, 1.15);
          }
        },
      });
    }
  }

  _applyHitImpact({
    combo,
    newHp,
    isRainbowUlt,
    isInterrupt = false,
    weaponId = null,
    label,
    damageText,
    color,
    targetX,
    targetY,
  }) {
    const activeWeaponId = weaponId || this.state.weaponStyle?.id || 'classic';
    const prevHp = this.state.hp;
    const nextHp = Math.max(0, newHp);
    if (nextHp < prevHp) {
      this.state.hpTrail = Math.max(this.state.hpTrail, prevHp);
      this.state.hp = nextHp;
      this.state.hpTrailHold = 0.14;
      this.state.hpTrailSpeed = (this.state.hpTrail - nextHp) / 0.55;
    }

    // 强制进入受击后仰帧 0.34s + 白光闪烁 + 打击顿帧
    this.state.enemyMode = 'hit';
    this.state.enemyModeTimer = 0.34;
    this.state.enemyHitFlash = 0.16;
    this.state.hitStopTimer = activeWeaponId === 'lava_cannon' && !isRainbowUlt ? 0.075 : 0.05;
    this.state.enemyKnockX = isRainbowUlt || activeWeaponId === 'lava_cannon' ? 24 : 18;
    this.state.enemySquashTime = 0.28;

    this.state.shakeTime = isRainbowUlt || activeWeaponId === 'lava_cannon' ? 0.25 : 0.18;
    this.state.shakeMaxTime = this.state.shakeTime;
    this.state.shakeAmp = isRainbowUlt ? 4.8 : activeWeaponId === 'lava_cannon' ? 4.8 : 3.0;

    this.state.heroMode = 'cheer';
    this.state.heroTimer = 0;

    if (this.state.enemyType === 'boss') {
      if (nextHp <= 0) {
        this.state.bossActive = false;
      } else {
        this.state.bossInflate = Math.max(0, this.state.bossInflate - 4);
      }
    }

    if (isInterrupt) {
      this.playInterruptBurst();
    }

    // 水枪专属命中爆发特效
    if (!isRainbowUlt) {
      if (activeWeaponId === 'twin_cyan') {
        this._spawnLightningBurst(targetX, targetY, '#00E5FF', 4);
      } else if (activeWeaponId === 'frost_lance') {
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 14,
          maxR: Math.min(108, this.height * 0.44),
          life: 0.34,
          maxLife: 0.34,
          color: '#38BDF8',
          lineWidth: 6,
          rings: 2,
        });
        for (let k = 0; k < 14; k++) {
          const ang = (Math.PI * 2 * k) / 14;
          const spd = 95 + Math.random() * 140;
          this.particles.push({
            kind: 'star',
            x: targetX,
            y: targetY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            life: 0.46,
            maxLife: 0.46,
            size: 7 + Math.random() * 4,
            color: k % 2 === 0 ? '#E0F2FE' : '#38BDF8',
            rot: ang,
          });
        }
      } else if (activeWeaponId === 'volt_whip') {
        this._spawnLightningBurst(targetX, targetY, '#FACC15', 6);
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 12,
          maxR: Math.min(115, this.height * 0.46),
          life: 0.32,
          maxLife: 0.32,
          color: '#FACC15',
          lineWidth: 6,
          rings: 2,
        });
      } else if (activeWeaponId === 'galaxy_nova') {
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 16,
          maxR: Math.min(138, this.height * 0.56),
          life: 0.46,
          maxLife: 0.46,
          color: '#7C3AED',
          lineWidth: 7,
          rings: 3,
        });
        for (let k = 0; k < 16; k++) {
          const ang = (Math.PI * 2 * k) / 16;
          const spd = 120 + Math.random() * 160;
          this.particles.push({
            kind: 'star',
            x: targetX,
            y: targetY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            life: 0.52,
            maxLife: 0.52,
            size: 7 + Math.random() * 5,
            color: k % 3 === 0 ? '#FDE047' : k % 2 === 0 ? '#F472B6' : '#7C3AED',
            rot: ang,
          });
        }
      } else if (activeWeaponId === 'lava_cannon') {
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 16,
          maxR: Math.min(120, this.height * 0.48),
          life: 0.38,
          maxLife: 0.38,
          color: '#FF5E3A',
          lineWidth: 7,
          rings: 2,
        });
      } else if (activeWeaponId === 'prism_ult') {
        this.shockwaves.push({
          x: targetX,
          y: targetY,
          r: 14,
          maxR: Math.min(130, this.height * 0.52),
          life: 0.42,
          maxLife: 0.42,
          color: '#B44CFF',
          lineWidth: 6,
          rings: 3,
          rainbow: true,
        });
      }
    }

    // Splatoon 彩墨涂地喷溅（敌方脚下 + 竞技场周边）
    const splatCount = isRainbowUlt ? 5 : activeWeaponId === 'prism_ult' || combo >= 3 ? 3 : 2;
    for (let i = 0; i < splatCount; i++) {
      const sColor =
        isRainbowUlt || combo >= 3
          ? RAINBOW_COLORS[(i + Math.floor(Math.random() * RAINBOW_COLORS.length)) % RAINBOW_COLORS.length]
          : i === 0
            ? color
            : this._pickWeaponColor(false);
      const nx = i === 0 ? 0.74 + (Math.random() - 0.5) * 0.08 : 0.42 + Math.random() * 0.44;
      const ny = i === 0 ? 0.87 + (Math.random() - 0.5) * 0.04 : 0.74 + Math.random() * 0.18;
      this._spawnInkSplatter(nx, ny, sColor, isRainbowUlt ? 1.4 : 1.0);
    }

    // 命中星爆 + 晕眩星星/汗滴粒子
    const burstCount = isRainbowUlt ? 40 : combo >= 3 ? 24 : 16;
    for (let i = 0; i < burstCount; i++) {
      const ang = (Math.PI * 2 * i) / burstCount + Math.random() * 0.25;
      const spd = (isRainbowUlt ? 135 : 100) + Math.random() * 200;
      const pColor =
        isRainbowUlt || combo >= 3
          ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
          : i % 2 === 0
            ? color
            : '#C6FF00';
      this.particles.push({
        kind: i % 3 === 0 ? 'star' : 'dot',
        x: targetX,
        y: targetY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        life: 0.46 + Math.random() * 0.24,
        maxLife: 0.62,
        size: (isRainbowUlt ? 7 : 6) + Math.random() * 6,
        color: pColor,
        rot: Math.random() * Math.PI,
      });
    }

    // 头顶晕眩星与汗滴飞溅
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.particles.push({
        kind: i < 2 ? 'star' : 'sweat',
        x: targetX + side * (18 + i * 7),
        y: targetY - 58,
        vx: side * (35 + Math.random() * 45),
        vy: -95 - Math.random() * 45,
        life: 0.45,
        maxLife: 0.45,
        size: i < 2 ? 8 : 6,
        color: i < 2 ? '#FFC312' : '#38BDF8',
        rot: Math.random() * Math.PI,
      });
    }

    const dmgLabel =
      damageText ||
      (isRainbowUlt ? '-50 CRIT!' : combo >= 3 ? `-35 CRIT x${combo}!` : combo === 2 ? '-28 COMBO!' : '-25');
    this._spawnFloatingText(
      targetX - 38,
      Math.max(88, targetY - 46),
      dmgLabel,
      isRainbowUlt ? '#B44CFF' : combo >= 3 ? '#C6FF00' : '#00E5FF',
      isRainbowUlt || combo >= 3 ? 24 : 20
    );

    if (label || combo >= 2) {
      const subText =
        label ||
        (isRainbowUlt
          ? 'RAINBOW BARRAGE!'
          : combo >= 3
            ? `FEVER x${combo}!`
            : 'SPLASH HIT!');
      this._spawnFloatingText(targetX - 42, Math.max(66, targetY - 76), subText, '#FF5E3A', 16);
    }
  }

  playBounceSequence({ shielded = false }) {
    this.state.heroMode = 'shoot';
    this.state.heroTimer = 0;
    this.state.heroRecoilX = -5;

    const muzzleX = this.width * 0.31;
    const muzzleY = this.height * 0.56;
    const targetX = this.width * 0.72;
    const targetY = this.height * 0.54;

    this.projectiles.push({
      kind: 'bounce',
      startX: muzzleX,
      startY: muzzleY,
      targetX,
      targetY,
      x: muzzleX,
      y: muzzleY,
      elapsed: 0,
      delay: 0.04,
      flightDuration: 0.18,
      bounceDuration: 0.22,
      arcHeight: 34,
      color: this._pickWeaponColor(false),
      isRainbow: false,
      radius: 11,
      trail: [],
      bounced: false,
      onBounceStart: () => {
        if (this.state.enemyType === 'slime') {
          this.state.enemyMode = 'tease';
          this.state.enemyModeTimer = 0.8;
        } else {
          this.state.enemyMode = 'charge';
        }
        this.state.enemySquashTime = 0.18;
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI + (i / 6) * Math.PI;
          this.particles.push({
            kind: 'dot',
            x: targetX,
            y: targetY,
            vx: Math.cos(ang) * 75,
            vy: Math.sin(ang) * 75 - 20,
            life: 0.32,
            maxLife: 0.32,
            size: 5,
            color: '#94A3B8',
            rot: 0,
          });
        }
        const msg = shielded ? 'SHIELD SAVED!' : 'DEFLECTED!';
        this._spawnFloatingText(targetX, targetY - 54, msg, shielded ? '#C6FF00' : '#FF5E3A', 17);
        if (shielded) {
          this.playShieldBlock();
        }
      },
    });
  }

  _spawnFloatingText(x, y, text, color = '#C6FF00', size = 20) {
    this.floatingTexts.push({
      x,
      y,
      vy: -52,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  update(dt) {
    const s = this.state;

    // 震屏即使在顿帧期间也按真实时间衰减
    if (s.shakeTime > 0) {
      s.shakeTime = Math.max(0, s.shakeTime - dt);
    }

    // 50ms 打击顿帧
    if (s.hitStopTimer > 0) {
      s.hitStopTimer = Math.max(0, s.hitStopTimer - dt);
      return;
    }

    this.elapsed += dt;

    s.heroTimer += dt;
    if (s.heroMode === 'shoot' && s.heroTimer > 0.28) {
      s.heroMode = 'idle';
      s.heroTimer = 0;
    } else if (s.heroMode === 'cheer' && s.heroTimer > 0.85) {
      s.heroMode = 'idle';
      s.heroTimer = 0;
    }
    s.heroRecoilX += (0 - s.heroRecoilX) * Math.min(1, dt * 14);
    s.muzzleFlash = Math.max(0, s.muzzleFlash - dt);
    s.heroHurtFlash = Math.max(0, s.heroHurtFlash - dt);
    s.enemyHitFlash = Math.max(0, s.enemyHitFlash - dt);

    s.shieldCastTimer = Math.max(0, s.shieldCastTimer - dt);
    s.shieldBlockTimer = Math.max(0, s.shieldBlockTimer - dt);
    s.scanLockTimer = Math.max(0, s.scanLockTimer - dt);
    s.ultBannerTimer = Math.max(0, s.ultBannerTimer - dt);
    s.rainbowBeamTimer = Math.max(0, s.rainbowBeamTimer - dt);
    s.interruptTimer = Math.max(0, s.interruptTimer - dt);
    if (s.prismBeam.timer > 0) {
      s.prismBeam.timer = Math.max(0, s.prismBeam.timer - dt);
    }
    if (s.heroHp > 0 && s.heroHp <= s.heroMaxHp * 0.3) {
      s.lowHpPulse += dt * 4.5;
    } else {
      s.lowHpPulse = 0;
    }
    if (s.phaseBanner.timer > 0) {
      s.phaseBanner.timer = Math.max(0, s.phaseBanner.timer - dt);
    }

    // 敌人受击后仰状态机：hit -> deflate (0.42s) -> charge / hit -> rainbow
    if (s.enemyModeTimer > 0) {
      s.enemyModeTimer -= dt;
      if (s.enemyModeTimer <= 0) {
        if (s.enemyMode === 'hit') {
          if (s.hp <= 0) {
            s.enemyMode = 'rainbow';
            s.enemyModeTimer = 1.0;
          } else {
            s.enemyMode = 'deflate';
            s.enemyModeTimer = 0.42;
          }
        } else if (s.enemyType === 'boss') {
          s.enemyMode = s.hp <= 0 ? 'rainbow' : 'charge';
        } else if (s.hp > 0) {
          s.enemyMode = 'idle';
        }
      }
    }

    s.enemyKnockX += (0 - s.enemyKnockX) * Math.min(1, dt * 12);
    s.enemyLungeX += (0 - s.enemyLungeX) * Math.min(1, dt * 10);
    s.enemySquashTime = Math.max(0, s.enemySquashTime - dt);

    // 白色延迟扣血拖影 hp_trail (停留 0.14s 后 0.55s 平滑追上)
    if (s.hpTrail > s.hp) {
      if (s.hpTrailHold > 0) {
        s.hpTrailHold -= dt;
      } else {
        const step = (s.hpTrailSpeed || s.maxHp / 0.55) * dt;
        s.hpTrail = Math.max(s.hp, s.hpTrail - step);
      }
      if (typeof this.callbacks.onHpTrailTick === 'function') {
        this.callbacks.onHpTrailTick(s.hp, s.hpTrail, s.maxHp);
      }
    }

    // 彩墨溅落弹跳动画计时
    for (const sp of this.inkSplatters) {
      sp.age = Math.min(1, sp.age + dt * 4.5);
    }

    // Boss 温柔充气打喷嚏机制
    if (s.bossActive && s.hp > 0) {
      if (s.bossPauseRemaining > 0) {
        s.bossPauseRemaining = Math.max(0, s.bossPauseRemaining - dt);
      } else {
        s.bossInflate += dt;
        if (s.bossInflate >= s.bossMaxInflate) {
          s.bossInflate = 0;
          s.enemySquashTime = 0.24;
          const bx = this.width * 0.76;
          const by = this.height * 0.45;
          this._spawnFloatingText(bx, by - 26, 'INK SNEEZE!', '#FF5E3A', 18);
          for (let i = 0; i < 10; i++) {
            this.particles.push({
              kind: 'dot',
              x: bx - 24,
              y: by,
              vx: -70 - Math.random() * 90,
              vy: -35 + Math.random() * 70,
              life: 0.4,
              maxLife: 0.4,
              size: 5 + Math.random() * 4,
              color: '#B44CFF',
              rot: 0,
            });
          }
          if (typeof this.callbacks.onBossSneeze === 'function') {
            this.callbacks.onBossSneeze();
          }
        }
      }
    }

    // 子弹抛物线 / 双螺旋 / 敌方反击弹幕飞行
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      if (p.elapsed < p.delay) continue;

      const tFlight = p.elapsed - p.delay;
      if (!p.bounced) {
        const u = Math.min(1, tFlight / p.flightDuration);
        const arc = Math.sin(u * Math.PI) * (p.arcHeight || 36);
        let px = p.startX + (p.targetX - p.startX) * u;
        let py = p.startY + (p.targetY - p.startY) * u - arc;

        if (p.waveAmp) {
          const dx = p.targetX - p.startX;
          const dy = p.targetY - p.startY;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const nx = -dy / dist;
          const ny = dx / dist;
          const wave = Math.sin(u * Math.PI * (p.waveFreq || 3) + (p.wavePhase || 0)) * p.waveAmp * Math.sin(u * Math.PI);
          px += nx * wave;
          py += ny * wave;
        }

        p.x = px;
        p.y = py;

        if (p.style === 'lava_orb' && Math.random() < 0.85) {
          this.particles.push({
            kind: 'dot',
            x: p.x + (Math.random() - 0.5) * 10,
            y: p.y + (Math.random() - 0.5) * 10,
            vx: -35 + Math.random() * 50,
            vy: -70 - Math.random() * 60,
            gravity: -30,
            life: 0.25,
            maxLife: 0.25,
            size: 4 + Math.random() * 4,
            color: Math.random() < 0.5 ? '#FFC312' : '#FF5E3A',
            rot: 0,
          });
        }

        p.trail.unshift({
          x: p.x,
          y: p.y,
          color: p.isRainbow
            ? RAINBOW_COLORS[p.trail.length % RAINBOW_COLORS.length]
            : p.color,
        });
        if (p.trail.length > (p.isRainbow || p.style === 'lava_orb' ? 12 : 8)) p.trail.pop();

        if (u >= 1) {
          if (p.kind === 'hit' || p.kind === 'enemy_attack') {
            if (p.onImpact) p.onImpact();
            this.projectiles.splice(i, 1);
          } else {
            p.bounced = true;
            p.bounceStartTime = p.elapsed;
            if (p.onBounceStart) p.onBounceStart();
          }
        }
      } else {
        const bu = Math.min(1, (p.elapsed - p.bounceStartTime) / p.bounceDuration);
        p.x = p.targetX - bu * 95;
        p.y = p.targetY - Math.sin(bu * Math.PI) * 48 + bu * 36;
        if (bu >= 1) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    // 冲击波环更新
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 12 + (sw.maxR - 12) * Math.sin((prog * Math.PI) / 2);
    }

    // 闪电链更新
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.life -= dt;
      if (arc.life <= 0) {
        this.lightningArcs.splice(i, 1);
      }
    }

    // 粒子更新
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.gravity !== undefined ? pt.gravity : 260) * dt;
      pt.rot += dt * 4.5;
    }

    // 飘字更新
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.state.shakeTime > 0) {
      const denom = Math.max(0.05, this.state.shakeMaxTime || 0.16);
      const k = this.state.shakeTime / denom;
      const amp = this.state.shakeAmp * k * k;
      const dx = Math.sin(this.elapsed * 42) * amp;
      const dy = Math.sin(this.elapsed * 53 + 1.1) * amp * 0.72;
      ctx.translate(dx, dy);
    }

    this._drawBackground(ctx, w, h);
    this._drawInkSplatters(ctx, w, h);

    if (this.state.ultBannerTimer > 0) {
      this._drawSpeedLines(ctx, w, h);
    }

    if (this.state.combo >= 3) {
      this._drawRainbowBorderConfetti(ctx, w, h);
    }

    if (this.state.rainbowBeamTimer > 0) {
      this._drawRainbowBeam(ctx, w, h);
    }

    if (this.state.prismBeam.timer > 0) {
      this._drawPrismBeam(ctx);
    }

    const groundY = h * 0.90;
    const heroX = w * 0.22 + this.state.heroRecoilX;
    this._drawHero(ctx, heroX, groundY, h);
    this._drawShieldHex(ctx, heroX, groundY, h);

    const enemyHitJitter =
      this.state.enemyHitFlash > 0
        ? Math.sin(this.elapsed * 85) * 6
        : this.state.enemyMode === 'hit'
          ? Math.sin(this.elapsed * 60) * 3
          : 0;
    const enemyX = w * 0.77 + this.state.enemyKnockX + this.state.enemyLungeX + enemyHitJitter;
    if (this.state.enemyVisible) {
      this._drawEnemy(ctx, enemyX, groundY, h);
    }

    if (this.state.scanLockTimer > 0) {
      this._drawScanLock(ctx, w, h, enemyX, groundY);
    }

    if (this.state.interruptTimer > 0) {
      this._drawInterruptBurst(ctx, enemyX, groundY - h * 0.34);
    }

    this._drawProjectiles(ctx);
    this._drawShockwaves(ctx);
    this._drawLightningArcs(ctx);
    this._drawParticles(ctx);
    this._drawFloatingTexts(ctx);

    if (this.state.lowHpPulse > 0) {
      this._drawLowHpVignette(ctx, w, h);
    }

    if (this.state.ultBannerTimer > 0) {
      this._drawUltBanner(ctx, w, h);
    }
    if (this.state.phaseBanner.timer > 0) {
      this._drawPhaseBanner(ctx, w, h);
    }

    ctx.restore();
  }

  _drawBackground(ctx, w, h) {
    const bg = this.assets.bg;
    if (bg && bg.ready && bg.img) {
      const iw = bg.img.naturalWidth;
      const ih = bg.img.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(bg.img, dx, dy, dw, dh);

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
      grad.addColorStop(0.35, 'rgba(15, 23, 42, 0.0)');
      grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.0)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.14)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#121826');
      grad.addColorStop(0.62, '#1B2740');
      grad.addColorStop(0.64, '#151E30');
      grad.addColorStop(1, '#0E1420');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const beamL = ctx.createLinearGradient(w * 0.22, 0, w * 0.22, h);
      beamL.addColorStop(0, 'rgba(0, 229, 255, 0.16)');
      beamL.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = beamL;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, 0);
      ctx.lineTo(w * 0.30, 0);
      ctx.lineTo(w * 0.42, h);
      ctx.lineTo(w * 0.04, h);
      ctx.closePath();
      ctx.fill();

      const beamR = ctx.createLinearGradient(w * 0.76, 0, w * 0.76, h);
      beamR.addColorStop(0, 'rgba(255, 94, 58, 0.16)');
      beamR.addColorStop(1, 'rgba(255, 94, 58, 0)');
      ctx.fillStyle = beamR;
      ctx.beginPath();
      ctx.moveTo(w * 0.68, 0);
      ctx.lineTo(w * 0.84, 0);
      ctx.lineTo(w * 0.96, h);
      ctx.lineTo(w * 0.56, h);
      ctx.closePath();
      ctx.fill();

      const horizonY = h * 0.64;
      ctx.strokeStyle = 'rgba(44, 61, 94, 0.75)';
      ctx.lineWidth = 1.2;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + i * (w * 0.08), horizonY);
        ctx.lineTo(w * 0.5 + i * (w * 0.18), h);
        ctx.stroke();
      }
      for (let r = 1; r <= 4; r++) {
        const y = horizonY + ((h - horizonY) * (r * r)) / 16;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawInkSplatters(ctx, w, h) {
    if (this.inkSplatters.length === 0) return;
    ctx.save();
    for (const sp of this.inkSplatters) {
      const pop = sp.age < 1 ? 0.4 + 0.6 * Math.sin((sp.age * Math.PI) / 2) : 1;
      const cx = sp.nx * w;
      const cy = sp.ny * h;
      const r = sp.baseRadius * pop;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1.35, 0.46);
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = sp.color;

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();

      for (const lobe of sp.lobes) {
        const lx = Math.cos(lobe.angle) * r * lobe.dist;
        const ly = Math.sin(lobe.angle) * r * lobe.dist;
        ctx.beginPath();
        ctx.arc(lx, ly, r * lobe.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const dr of sp.droplets) {
        ctx.beginPath();
        ctx.arc(dr.dx * r, dr.dy * r * 1.8, r * dr.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, -r * 0.2, r * 0.24, r * 0.12, -0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  _drawSpeedLines(ctx, w, h) {
    const u = Math.min(1, this.state.ultBannerTimer / 1.05);
    ctx.save();
    const cx = w * 0.5;
    const cy = h * 0.5;
    const lineCount = 34;
    for (let i = 0; i < lineCount; i++) {
      const ang = (Math.PI * 2 * i) / lineCount + this.elapsed * 2.2;
      const innerR = Math.min(w, h) * (0.34 + (i % 3) * 0.05);
      const outerR = Math.max(w, h) * 0.85;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(0,229,255,0.62)';
      ctx.lineWidth = (2 + (i % 3) * 1.6) * u;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawRainbowBeam(ctx, w, h) {
    const t = Math.min(1, this.state.rainbowBeamTimer / 0.72);
    const x1 = w * 0.30;
    const y1 = h * 0.55;
    const x2 = w * 0.76;
    const y2 = h * 0.52;

    ctx.save();
    ctx.globalAlpha = 0.48 * t;
    const bandWidth = 42 * (0.5 + 0.5 * t);
    const grad = ctx.createLinearGradient(x1, y1 - bandWidth, x1, y1 + bandWidth);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.25, '#C6FF00');
    grad.addColorStop(0.5, '#FFC312');
    grad.addColorStop(0.75, '#FF5E3A');
    grad.addColorStop(1, '#B44CFF');

    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = bandWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = 0.55 * t;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = bandWidth * 0.28;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawUltBanner(ctx, w, h) {
    const t = this.state.ultBannerTimer;
    const alpha = t < 0.25 ? t / 0.25 : t > 0.9 ? (1.05 - t) / 0.15 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const bw = Math.min(440, w * 0.72);
    const bh = 40;
    const bx = (w - bw) / 2;
    const by = 46;

    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.35, '#C6FF00');
    grad.addColorStop(0.7, '#FF5E3A');
    grad.addColorStop(1, '#B44CFF');

    drawRoundedRectPath(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = grad;
    ctx.stroke();

    ctx.font = '900 17px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('RAINBOW BARRAGE · 彩虹齐射!', w / 2, by + bh / 2);
    ctx.restore();
  }

  _drawPhaseBanner(ctx, w, h) {
    const pb = this.state.phaseBanner;
    const u = pb.timer / Math.max(0.1, pb.maxTimer);
    const alpha = u < 0.25 ? u / 0.25 : u > 0.85 ? (1 - u) / 0.15 : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const bw = Math.min(420, w * 0.76);
    const bh = 54;
    const bx = (w - bw) / 2;
    const by = h * 0.34 - bh / 2;

    drawRoundedRectPath(ctx, bx, by, bw, bh, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = pb.phaseNum >= 3 ? '#F43F5E' : '#F59E0B';
    ctx.stroke();

    ctx.font = '900 18px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pb.phaseNum >= 3 ? '#FDA4AF' : '#FDE047';
    ctx.fillText(`PHASE ${pb.phaseNum} · ${pb.title}`, w / 2, by + bh / 2);
    ctx.restore();
  }

  _drawRainbowBorderConfetti(ctx, w, h) {
    ctx.save();
    drawRoundedRectPath(ctx, 3, 3, w - 6, h - 6, 8);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.3, '#C6FF00');
    grad.addColorStop(0.65, '#FF5E3A');
    grad.addColorStop(1, '#B44CFF');
    ctx.lineWidth = 4;
    ctx.strokeStyle = grad;
    ctx.stroke();

    for (const c of this.confetti) {
      const cy = ((c.y + this.elapsed * c.speed) % 1) * h;
      const cx = c.x * w + Math.sin(this.elapsed * 3.4 + c.phase) * 10;
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(cx, cy, c.size, c.size * 0.65);
    }
    ctx.restore();
  }

  _pickHeroSprite() {
    const h = this.assets.hero;
    if (this.state.heroMode === 'shoot') {
      const t = this.state.heroTimer;
      if (t < 0.08) return h.shoot2 || h.shoot1;
      if (t < 0.22) return h.shoot3 || h.shoot2;
      return h.shoot1;
    }
    if (this.state.heroMode === 'cheer') {
      return h.cheer1 || h.idle1;
    }
    // 锁定干净站姿 + 呼吸缩放，绝不混入 idle2 充能帧
    return h.idle1;
  }

  _drawHero(ctx, x, groundY, stageH) {
    const sprite = this._pickHeroSprite();
    const rawH = stageH < 160 ? stageH * 0.78 : Math.max(105, stageH * 0.72);
    const targetH = Math.min(rawH, this.width * 0.36);
    const breathPhase = Math.sin(this.elapsed * 2.8);
    const scaleY = this.state.heroMode === 'idle' ? 1 + breathPhase * 0.022 : 1;
    const scaleX = this.state.heroMode === 'idle' ? 1 - breathPhase * 0.014 : 1;
    const footPad = targetH * 0.055;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, groundY, targetH * 0.28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite && sprite.ready && sprite.img) {
      const ratio = sprite.img.naturalWidth / Math.max(1, sprite.img.naturalHeight);
      const drawH = targetH;
      const drawW = drawH * ratio;
      if (this.state.heroHurtFlash > 0) {
        ctx.globalAlpha = 0.72 + Math.sin(this.elapsed * 45) * 0.28;
      }
      ctx.save();
      ctx.translate(x, groundY + footPad);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(sprite.img, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      const r = targetH * 0.32;
      const cy = groundY - r * 1.15;
      ctx.fillStyle = '#00E5FF';
      ctx.strokeStyle = '#121826';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F3F6FC';
      ctx.beginPath();
      ctx.arc(x + r * 0.1, cy - r * 0.12, r * 0.24, 0, Math.PI * 2);
      ctx.arc(x + r * 0.45, cy - r * 0.12, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#C6FF00';
      drawRoundedRectPath(ctx, x + r * 0.35, cy + r * 0.1, r * 0.85, r * 0.32, 6);
      ctx.fill();
      ctx.stroke();
    }

    if (this.state.muzzleFlash > 0) {
      const mx = this.width * 0.31;
      const my = this.height * 0.56;
      const sr = 22 * (this.state.muzzleFlash / 0.14);
      drawStar(ctx, mx, my, sr, this.elapsed * 9, '#C6FF00');
    }
    ctx.restore();
  }

  _drawShieldHex(ctx, heroX, groundY, stageH) {
    const rawH = stageH < 160 ? stageH * 0.78 : Math.max(105, stageH * 0.72);
    const targetH = Math.min(rawH, this.width * 0.36);
    const cy = groundY - targetH * 0.46;
    const baseR = targetH * 0.56;

    if (this.state.hasShield) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 229, 255, 0.12)';
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 2.6;
      drawHexagon(ctx, heroX, cy, baseR, this.elapsed * 0.8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(198, 255, 0, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      drawHexagon(ctx, heroX, cy, baseR * 0.86, -this.elapsed * 1.1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (this.state.shieldCastTimer > 0) {
      const u = 1 - this.state.shieldCastTimer / 0.72;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 4 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.arc(heroX, cy, baseR * (0.6 + u * 0.9), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.state.shieldBlockTimer > 0) {
      const u = 1 - this.state.shieldBlockTimer / 0.55;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = '#C6FF00';
      ctx.lineWidth = 5 * (1 - u * 0.4);
      drawHexagon(ctx, heroX, cy, baseR * (1.0 + u * 0.55), this.elapsed * 2.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawScanLock(ctx, w, h, enemyX, groundY) {
    const t = this.state.scanLockTimer / 0.70;
    const muzzleX = w * 0.31;
    const muzzleY = h * 0.56;
    const targetY = groundY - h * 0.34;

    ctx.save();
    // 高速青色激光扫描束
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(muzzleX, muzzleY);
    ctx.lineTo(enemyX, targetY);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(muzzleX, muzzleY);
    ctx.lineTo(enemyX, targetY);
    ctx.stroke();

    // 敌方身上旋转收缩的红/青战术十字准星与雷达环
    const radius = 26 + t * 34;
    const rot = (1 - t) * Math.PI * 2.2;

    ctx.translate(enemyX, targetY);
    ctx.rotate(rot);

    ctx.strokeStyle = '#FF5E3A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const tick = radius * 1.25;
    ctx.strokeStyle = '#FF5E3A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-tick, 0);
    ctx.lineTo(-radius * 0.35, 0);
    ctx.moveTo(radius * 0.35, 0);
    ctx.lineTo(tick, 0);
    ctx.moveTo(0, -tick);
    ctx.lineTo(0, -radius * 0.35);
    ctx.moveTo(0, radius * 0.35);
    ctx.lineTo(0, tick);
    ctx.stroke();

    ctx.restore();
  }

  _drawInterruptBurst(ctx, ex, ey) {
    const u = 1 - this.state.interruptTimer / 0.85;
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const localU = Math.max(0, Math.min(1, u * 1.2 - i * 0.22));
      ctx.globalAlpha = Math.max(0, 1 - localU);
      ctx.strokeStyle = i === 0 ? '#10B981' : '#C6FF00';
      ctx.lineWidth = 5 * (1 - localU * 0.5);
      ctx.beginPath();
      ctx.arc(ex, ey, 24 + localU * 96, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _pickEnemySprite() {
    const skin = this.state.enemySkin;
    if (this.state.enemyType === 'boss') {
      const b = this.assets.bosses?.[skin] || this.assets.boss;
      return b[this.state.enemyMode] || b.charge;
    }
    const sl = this.assets.enemies?.[skin] || this.assets.slime;
    return sl[this.state.enemyMode] || sl.idle;
  }

  _drawEnemy(ctx, x, groundY, stageH) {
    const isBoss = this.state.enemyType === 'boss';
    const arch = this.state.enemyArchetype || (isBoss ? 'boss' : 'normal');
    const isElite = arch === 'elite';
    const isRaider = arch === 'raider';
    const rawBaseH = stageH < 160
      ? stageH * (isBoss ? 0.80 : 0.74)
      : Math.max(100, stageH * (isBoss ? 0.78 : 0.68));
    const clampedBaseH = Math.min(rawBaseH, this.width * (isBoss ? 0.40 : 0.36));
    const baseH = isElite ? clampedBaseH * 1.08 : clampedBaseH;
    const inflateScale = isBoss && this.state.hp > 0 ? 1 + (this.state.bossInflate / this.state.bossMaxInflate) * 0.11 : 1;

    const isRedZone =
      this.state.hp > 0 &&
      this.state.enemyRhythm > 0 &&
      this.state.enemyRhythm < (this.state.enemyRhythmMax || 6.5) * 0.35 &&
      this.state.enemyRhythmPaused <= 0;

    let scaleX = 1;
    let scaleY = 1;
    if (this.state.enemySquashTime > 0) {
      const u = 1 - this.state.enemySquashTime / 0.28;
      if (u < 0.45) {
        const k = Math.sin((u / 0.45) * Math.PI);
        scaleX = 1 + 0.16 * k;
        scaleY = 1 - 0.16 * k;
      } else {
        const k = Math.sin(((u - 0.45) / 0.55) * Math.PI);
        scaleX = 1 - 0.08 * k;
        scaleY = 1 + 0.12 * k;
      }
    } else {
      const bob = Math.sin(this.elapsed * (isRedZone ? 9.5 : 3.2) + 1.2) * (isRedZone ? 0.032 : 0.022);
      scaleX = 1 - bob * 0.7;
      scaleY = 1 + bob;
    }

    const drawX = isRedZone ? x + Math.sin(this.elapsed * 48) * 2.5 : x;
    const drawH = baseH * inflateScale;
    const footPad = drawH * 0.055;
    const sprite = this._pickEnemySprite();

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath();
    ctx.ellipse(drawX, groundY, baseH * 0.32 * scaleX, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 精英双盾金色六边形光环
    if (isElite && this.state.hp > 0) {
      ctx.save();
      const auraY = groundY - drawH * 0.48;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = 3;
      drawHexagon(ctx, drawX, auraY, drawH * 0.50, this.elapsed * 0.9);
      ctx.stroke();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2;
      drawHexagon(ctx, drawX, auraY, drawH * 0.42, -this.elapsed * 1.2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 疾风突袭残影线
    if (isRaider && this.state.hp > 0) {
      ctx.save();
      const cy = groundY - drawH * 0.52;
      for (let i = 0; i < 3; i++) {
        const sy = cy + (i - 1) * 20;
        const offset = ((this.elapsed * 120 + i * 25) % 44);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.75)' : 'rgba(0, 229, 255, 0.75)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(drawX + drawH * 0.18 + offset * 0.4, sy);
        ctx.lineTo(drawX + drawH * 0.48 + offset * 0.5, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    const tiltRad = this.state.enemyMode === 'hit' ? 0.12 : isRaider ? -0.07 : 0;

    if (sprite && sprite.ready && sprite.img) {
      const ratio = sprite.img.naturalWidth / Math.max(1, sprite.img.naturalHeight);
      const drawW = drawH * ratio;
      ctx.save();
      ctx.translate(drawX, groundY + footPad);
      ctx.rotate(tiltRad);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(sprite.img, -drawW / 2, -drawH, drawW, drawH);

      // source-atop 白光闪烁叠加（仅作用于敌人精灵轮廓）
      if (this.state.enemyHitFlash > 0 && this._flashCanvas && this._flashCtx) {
        const fw = Math.max(2, Math.ceil(drawW));
        const fh = Math.max(2, Math.ceil(drawH));
        if (this._flashCanvas.width !== fw || this._flashCanvas.height !== fh) {
          this._flashCanvas.width = fw;
          this._flashCanvas.height = fh;
        }
        const fctx = this._flashCtx;
        fctx.clearRect(0, 0, fw, fh);
        fctx.globalCompositeOperation = 'source-over';
        fctx.drawImage(sprite.img, 0, 0, fw, fh);
        fctx.globalCompositeOperation = 'source-atop';
        const flashAlpha = Math.min(0.88, (this.state.enemyHitFlash / 0.16) * 0.85);
        fctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        fctx.fillRect(0, 0, fw, fh);
        ctx.drawImage(this._flashCanvas, -drawW / 2, -drawH, drawW, drawH);
      }

      ctx.restore();
    } else {
      const r = drawH * 0.38;
      const cy = groundY - r;
      const isRainbow = this.state.enemyMode === 'rainbow';
      const isHit = this.state.enemyMode === 'hit';
      ctx.fillStyle =
        this.state.enemyHitFlash > 0
          ? '#FFFFFF'
          : isHit
            ? '#FB7185'
            : isRainbow
              ? '#B44CFF'
              : isBoss
                ? '#2C1D42'
                : '#242B3D';
      ctx.strokeStyle = isBoss ? '#FF5E3A' : '#00E5FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(drawX, cy, r * scaleX * 1.1, r * 0.95, tiltRad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F3F6FC';
      ctx.beginPath();
      ctx.arc(drawX - r * 0.28, cy - r * 0.1, r * 0.18, 0, Math.PI * 2);
      ctx.arc(drawX + r * 0.25, cy - r * 0.1, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF5E3A';
      ctx.beginPath();
      ctx.arc(drawX - r * 0.28, cy - r * 0.1, r * 0.08, 0, Math.PI * 2);
      ctx.arc(drawX + r * 0.25, cy - r * 0.1, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // 红区蓄力预警：敌人身前脉冲暗红能量球 + 头顶高对比感叹号警告
    if (isRedZone && stageH >= 150) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 16);
      const orbX = drawX - drawH * 0.34;
      const orbY = groundY - drawH * 0.46;
      const orbR = 11 + pulse * 6;
      ctx.save();
      ctx.fillStyle = `rgba(244, 63, 94, ${0.32 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 头顶警告三角 !
      const warnX = drawX;
      const warnY = Math.max(26, groundY - drawH - 10 + pulse * 3);
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(warnX, warnY - 14);
      ctx.lineTo(warnX + 14, warnY + 10);
      ctx.lineTo(warnX - 14, warnY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 13px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', warnX, warnY + 2);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawPrismBeam(ctx) {
    const pb = this.state.prismBeam;
    if (!pb || pb.timer <= 0) return;
    const t = Math.min(1, pb.timer / Math.max(0.05, pb.maxTimer));
    const { x1, y1, x2, y2 } = pb;

    ctx.save();
    const outerW = 28 * (0.45 + 0.55 * t);
    const grad = ctx.createLinearGradient(x1, y1 - outerW, x2, y2 + outerW);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(0.28, '#C6FF00');
    grad.addColorStop(0.55, '#FFC312');
    grad.addColorStop(0.8, '#FF5E3A');
    grad.addColorStop(1, '#B44CFF');

    ctx.globalAlpha = 0.72 * t;
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = outerW;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = 0.92 * t;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(4, outerW * 0.34);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    for (let i = 1; i <= 5; i++) {
      const u = i / 6;
      const sx = x1 + (x2 - x1) * u;
      const sy = y1 + (y2 - y1) * u + Math.sin(this.elapsed * 20 + i) * 6;
      drawStar(ctx, sx, sy, 8 * t, this.elapsed * 8 + i, RAINBOW_COLORS[i % RAINBOW_COLORS.length]);
    }
    ctx.restore();
  }

  _drawShockwaves(ctx) {
    for (const sw of this.shockwaves) {
      const u = Math.max(0, Math.min(1, sw.life / sw.maxLife));
      const rings = sw.rings || 1;
      ctx.save();
      for (let i = 0; i < rings; i++) {
        const rr = Math.max(4, sw.r - i * 16);
        ctx.globalAlpha = u * (1 - i * 0.22);
        ctx.strokeStyle = sw.rainbow
          ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
          : i === 0
            ? sw.color
            : '#FFC312';
        ctx.lineWidth = Math.max(2, (sw.lineWidth || 5) * u);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawLightningArcs(ctx) {
    for (const arc of this.lightningArcs) {
      if (!arc.points || arc.points.length < 2) continue;
      const u = Math.max(0, Math.min(1, arc.life / arc.maxLife));
      ctx.save();
      ctx.globalAlpha = u;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = arc.color || '#00E5FF';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = arc.color || '#00E5FF';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawLowHpVignette(ctx, w, h) {
    const a = 0.14 + 0.12 * Math.sin(this.state.lowHpPulse);
    ctx.save();
    ctx.strokeStyle = `rgba(244, 63, 94, ${a.toFixed(3)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.restore();
  }

  _drawProjectiles(ctx) {
    for (const p of this.projectiles) {
      if (p.elapsed < p.delay) continue;
      for (let i = p.trail.length - 1; i >= 0; i--) {
        const t = p.trail[i];
        const alpha = (1 - i / p.trail.length) * 0.78;
        const r = Math.max(3, p.radius * (1 - i * 0.085));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      if (p.style === 'twin_bolt') {
        const ang = Math.atan2(p.targetY - p.startY, p.targetX - p.startX);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.radius * 1.45, 0);
        ctx.lineTo(-p.radius * 0.85, -p.radius * 0.62);
        ctx.lineTo(-p.radius * 0.45, 0);
        ctx.lineTo(-p.radius * 0.85, p.radius * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.radius * 0.15, 0, p.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.style === 'lava_orb') {
        ctx.shadowColor = '#FF5E3A';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#FF5E3A';
        ctx.strokeStyle = '#121826';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFC312';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.66, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.22, p.y - p.radius * 0.22, p.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.style === 'frost_lance') {
        const ang = Math.atan2(p.targetY - p.startY, p.targetX - p.startX);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.radius * 1.9, 0);
        ctx.lineTo(-p.radius * 0.9, -p.radius * 0.48);
        ctx.lineTo(-p.radius * 0.45, 0);
        ctx.lineTo(-p.radius * 0.9, p.radius * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(p.radius * 1.3, 0);
        ctx.lineTo(-p.radius * 0.35, -p.radius * 0.22);
        ctx.lineTo(-p.radius * 0.35, p.radius * 0.22);
        ctx.closePath();
        ctx.fill();
      } else if (p.style === 'galaxy_orb') {
        ctx.translate(p.x, p.y);
        ctx.shadowColor = '#7C3AED';
        ctx.shadowBlur = 20;
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.35, p.radius * 0.52, this.elapsed * 7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#7C3AED';
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        drawStar(ctx, 0, 0, p.radius * 0.48, -this.elapsed * 10, '#FDE047');
      } else if (p.style === 'prism_star') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 16;
        drawStar(ctx, p.x, p.y, p.radius * 1.15, this.elapsed * 12, p.color);
        ctx.shadowBlur = 0;
        drawStar(ctx, p.x, p.y, p.radius * 0.55, -this.elapsed * 12, '#FFFFFF');
      } else if (p.style === 'boss_wave') {
        ctx.translate(p.x, p.y);
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#F43F5E';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, Math.PI * 0.55, Math.PI * 1.45);
        ctx.quadraticCurveTo(-p.radius * 0.35, 0, Math.cos(Math.PI * 0.55) * p.radius, Math.sin(Math.PI * 0.55) * p.radius);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.style === 'enemy_bomb') {
        ctx.translate(p.x, p.y);
        ctx.rotate(-this.elapsed * 9);
        ctx.shadowColor = '#9333EA';
        ctx.shadowBlur = 12;
        drawStar(ctx, 0, 0, p.radius * 1.05, 0, '#9333EA');
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#121826';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawParticles(ctx) {
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'star') {
        drawStar(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color);
      } else if (pt.kind === 'sweat') {
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -pt.size);
        ctx.quadraticCurveTo(pt.size * 0.8, 0, 0, pt.size);
        ctx.quadraticCurveTo(-pt.size * 0.8, 0, 0, -pt.size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#121826';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const u = 1 - ft.life / ft.maxLife;
      const alpha = u < 0.7 ? 1 : Math.max(0, (1 - u) / 0.3);
      const scale = u < 0.2 ? 0.75 + (u / 0.2) * 0.38 : 1.0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(scale, scale);
      ctx.font = `900 ${ft.size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#121826';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }
}
