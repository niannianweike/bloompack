// 《小鱼岛守卫战 · Word Knight》v4.0 俯视角动作塔防引擎（纯 ESM）
// 涵盖：
// - 真·八方向空手角色动画 + 精确手持武器 Z-Order 锚点 + 4 位守岛干员被动与战术技 [C]
// - 分离式 360° 可动炮塔（底座 + 旋转炮头/风车帆/悬浮冰晶核）+ 第 5 建筑「彩墨迫击炮」
// - 3 套高颜值绘本海岛场景主题（珊瑚阳光港湾 / 樱花枫林岛 / 星辉古堡广场）
// - 8 把差异化手绘武器 + 5 种出题样式（混合进阶/看中找英/看英找中/盲听/音节拼读）+ 双教材 16 册活水词库

import {
  WORLD_CONFIG,
  DIFFICULTIES,
  ARENA_THEMES,
  HERO_ROSTER,
  QUESTION_STYLES,
  HERO_WEAPONS,
  PERK_POOL,
  BUILDINGS,
  BUILD_PADS,
  ENEMY_ARCHETYPES,
} from '../data/catalog.js';

const FALLBACK_WORDS = [
  { id: 'fb-ruler', en: 'ruler', zh: '尺子', tricky: 'u', syllables: ['ru', 'ler'], unitId: 'g3s1-u1' },
  { id: 'fb-pencil', en: 'pencil', zh: '铅笔', tricky: 'ci', syllables: ['pen', 'cil'], unitId: 'g3s1-u1' },
  { id: 'fb-eraser', en: 'eraser', zh: '橡皮', tricky: 'ra', syllables: ['e', 'ra', 'ser'], unitId: 'g3s1-u1' },
  { id: 'fb-crayon', en: 'crayon', zh: '蜡笔', tricky: 'ay', syllables: ['cray', 'on'], unitId: 'g3s1-u1' },
  { id: 'fb-apple', en: 'apple', zh: '苹果', tricky: 'pp', syllables: ['ap', 'ple'], unitId: 'g3s2-u5' },
  { id: 'fb-banana', en: 'banana', zh: '香蕉', tricky: 'na', syllables: ['ba', 'na', 'na'], unitId: 'g3s2-u5' },
  { id: 'fb-tiger', en: 'tiger', zh: '老虎', tricky: 'i', syllables: ['ti', 'ger'], unitId: 'g3s1-u4' },
  { id: 'fb-rabbit', en: 'rabbit', zh: '兔子', tricky: 'bb', syllables: ['rab', 'bit'], unitId: 'g3s1-u4' },
  { id: 'fb-water', en: 'water', zh: '水', tricky: 'wa', syllables: ['wa', 'ter'], unitId: 'g3s1-u5' },
  { id: 'fb-school', en: 'school', zh: '学校', tricky: 'ch', syllables: ['sch', 'ool'], unitId: 'g3s1-u1' },
];

const INK_PALETTE = ['#38BDF8', '#F97316', '#84CC16', '#A78BFA', '#FB7185', '#FACC15'];
const WEAPON_MAP = new Map(HERO_WEAPONS.map((w) => [w.id, w]));
const PERK_MAP = new Map(PERK_POOL.map((p) => [p.id, p]));
const THEME_MAP = new Map(ARENA_THEMES.map((t) => [t.id, t]));
const HERO_MAP = new Map(HERO_ROSTER.map((h) => [h.id, h]));
const QUESTION_STYLE_MAP = new Map(QUESTION_STYLES.map((q) => [q.id, q]));

function get8DirIndex(angle) {
  let a = angle % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  const slice = Math.PI / 4;
  return Math.floor((a + slice * 0.5) / slice) % 8; // 0=E, 1=SE, 2=S, 3=SW, 4=W, 5=NW, 6=N, 7=NE
}

function shortestAngleDiff(from, to) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function shortZhText(zh, maxLen = 10) {
  const clean = String(zh || '').split(/[；;，,]/)[0].trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen) + '…';
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function dist2(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

function isImgReady(img) {
  return Boolean(img && !img._failed && img.complete && img.naturalWidth > 0);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function applySquash(ent, sx, sy, tilt = 0) {
  if (!ent) return;
  ent.squashX = sx;
  ent.squashY = sy;
  if (typeof tilt === 'number') ent.tilt = tilt;
}

function decaySquash(ent, dt) {
  if (!ent) return;
  const k = Math.min(1, dt * 14);
  ent.squashX = (ent.squashX ?? 1) + (1 - (ent.squashX ?? 1)) * k;
  ent.squashY = (ent.squashY ?? 1) + (1 - (ent.squashY ?? 1)) * k;
  ent.tilt = (ent.tilt ?? 0) + (0 - (ent.tilt ?? 0)) * Math.min(1, dt * 12);
}

export function createGameEngine({ canvas, memory, audio, input, callbacks = {} }) {
  if (!canvas) {
    throw new Error('createGameEngine requires a canvas element');
  }
  const ctx = canvas.getContext('2d');

  // ---------- 0. 离屏画布工具（地形烘焙 & 128×128 暖金光晕） ----------
  function createOffscreenCanvas(w, h) {
    let c = null;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      c = document.createElement('canvas');
    } else if (canvas.ownerDocument && typeof canvas.ownerDocument.createElement === 'function') {
      c = canvas.ownerDocument.createElement('canvas');
    } else if (typeof OffscreenCanvas !== 'undefined') {
      c = new OffscreenCanvas(w, h);
    }
    if (!c) return null;
    c.width = w;
    c.height = h;
    return c;
  }

  let terrainCanvas = null;
  let terrainReady = false;
  let bakedThemeId = '';
  let warmGlowCanvas = null;
  let currentThemeId = 'coral';

  // ---------- 1. 资源预加载与容错 ----------
  const assets = {
    heroes: {},
    heroRun: [],
    heroAction: [],
    heroPortrait: null,
    weapons: [],
    slime: [],
    imp: [],
    boss: [],
    props: [],
    scenicProps: [],
    buildings: [],
    buildingsLv3: [],
    turrets: {},
    themeTiles: {},
    themePatterns: {},
  };
  let totalAssetCount = 0;
  let loadedAssetCount = 0;

  function loadImage(src, onLoaded) {
    totalAssetCount += 1;
    if (typeof Image === 'undefined') {
      return { _failed: true, complete: false, naturalWidth: 0, src };
    }
    const img = new Image();
    img._failed = false;
    img.onload = () => {
      loadedAssetCount += 1;
      if (onLoaded) onLoaded(img);
    };
    img.onerror = () => {
      img._failed = true;
    };
    img.src = src;
    return img;
  }

  for (const hCfg of HERO_ROSTER) {
    const dirs = hCfg.dirMode === 'dir5' ? ['s', 'se', 'e', 'ne', 'n'] : ['s', 'e', 'n'];
    const dirFrames = {};
    for (const d of dirs) {
      dirFrames[d] = [1, 2, 3, 4].map((idx) => loadImage(`${hCfg.spriteDir}/${d}-${idx}.png`));
    }
    assets.heroes[hCfg.id] = {
      portrait: loadImage(hCfg.portrait),
      dirs: dirFrames,
    };
  }

  for (let i = 1; i <= 4; i++) {
    assets.heroRun.push(loadImage(`assets/sprites/hero/run-${i}.png`));
    assets.heroAction.push(loadImage(`assets/sprites/hero/action-${i}.png`));
    assets.slime.push(loadImage(`assets/sprites/enemies/slime-${i}.png`));
    assets.imp.push(loadImage(`assets/sprites/enemies/imp-${i}.png`));
    assets.boss.push(loadImage(`assets/sprites/enemies/boss-${i}.png`));
    assets.props.push(loadImage(`assets/sprites/props/props-${i}.png`));
    assets.scenicProps.push(loadImage(`assets/sprites/props/scenic-${i}.png`));
    assets.buildings.push(loadImage(`assets/sprites/buildings/bld-${i}.png`));
    assets.buildingsLv3.push(loadImage(`assets/sprites/buildings/bld-lv3-${i}.png`));
  }
  for (let i = 0; i < HERO_WEAPONS.length; i++) {
    assets.weapons.push(loadImage(HERO_WEAPONS[i].sprite || `assets/sprites/weapons/wpn-${i + 1}.png`));
  }

  const turretSpriteFiles = {
    baseTurretLv1: 'base-turret-lv1.png',
    baseTurretLv3: 'base-turret-lv3.png',
    baseFrost: 'base-frost.png',
    baseWindmill: 'base-windmill.png',
    baseMortar: 'base-mortar.png',
    headTurretLv1: 'head-turret-lv1.png',
    headTurretSpread: 'head-turret-spread.png',
    headTurretSniper: 'head-turret-sniper.png',
    headMortar: 'head-mortar.png',
    windmillSails: 'windmill-sails.png',
    frostCoreLv1: 'frost-core-lv1.png',
    frostCoreLv3: 'frost-core-lv3.png',
  };
  for (const [k, fname] of Object.entries(turretSpriteFiles)) {
    assets.turrets[k] = loadImage(`assets/sprites/turrets/${fname}`);
  }

  assets.heroPortrait = loadImage('assets/sprites/hero/portrait.png');
  for (const theme of ARENA_THEMES) {
    assets.themeTiles[theme.id] = loadImage(theme.bgTile, (img) => {
      try {
        assets.themePatterns[theme.id] = ctx?.createPattern?.(img, 'repeat') || null;
      } catch {
        assets.themePatterns[theme.id] = null;
      }
      if (currentThemeId === theme.id) {
        bakeIslandTerrain(currentThemeId);
      }
    });
  }

  // ---------- 2. 视口 Resize 与 1:1 相机 ----------
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let camZoom = 1;
  let camX = WORLD_CONFIG.baseX;
  let camY = WORLD_CONFIG.baseY;
  let shakeMag = 0;

  // 当前帧视口世界边界（用于视口外裁剪）
  let vpLeft = 0;
  let vpRight = WORLD_CONFIG.width;
  let vpTop = 0;
  let vpBottom = WORLD_CONFIG.height;

  function isInViewport(wx, wy, margin = 120) {
    return (
      wx >= vpLeft - margin &&
      wx <= vpRight + margin &&
      wy >= vpTop - margin &&
      wy <= vpBottom + margin
    );
  }

  function resize() {
    const host = canvas.parentElement || canvas;
    const cw = host.clientWidth || canvas.clientWidth;
    const ch = host.clientHeight || canvas.clientHeight;
    if (cw <= 0 || ch <= 0) return;

    const rawDpr = (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
    // 大屏桌面封顶 1.25 防 4K 渲染爆炸，中小屏保留 <= 2
    dpr = cw * ch > 900000 ? Math.min(rawDpr, 1.25) : Math.min(rawDpr, 2);
    viewW = cw;
    viewH = ch;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    // 严格 1:1 等比缩放：桌面/iPad 原生 1:1，小屏竖屏适当缩小视野保证看清周围且零压扁
    const minDim = Math.min(viewW, viewH);
    camZoom = minDim >= 680 ? 1 : Math.max(0.58, minDim / 680);
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas.parentElement || canvas);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', resize);
  }
  resize();

  // ---------- 3. 静态海岛地形装饰 + 离屏地形烘焙 + 暖金光晕烘焙 ----------
  const decorFlowers = [];
  const decorProps = [];
  (function initIslandDecor() {
    const margin = WORLD_CONFIG.coastMargin + 70;
    const w = WORLD_CONFIG.width;
    const h = WORLD_CONFIG.height;
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 95; i++) {
      const fx = margin + nextRand() * (w - margin * 2);
      const fy = margin + nextRand() * (h - margin * 2);
      if (dist2(fx, fy, WORLD_CONFIG.baseX, WORLD_CONFIG.baseY) < 180 * 180) continue;
      decorFlowers.push({
        x: fx,
        y: fy,
        kind: i % 3,
        color: i % 4 === 0 ? '#FFFFFF' : i % 4 === 1 ? '#FDE047' : i % 4 === 2 ? '#FB7185' : '#93C5FD',
        size: 4 + nextRand() * 4,
      });
    }

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + 0.15;
      const rx = 740 + (i % 3) * 140;
      const ry = 520 + (i % 2) * 90;
      const px = clamp(WORLD_CONFIG.baseX + Math.cos(angle) * rx, margin + 20, w - margin - 20);
      const py = clamp(WORLD_CONFIG.baseY + Math.sin(angle) * ry, margin + 20, h - margin - 20);
      decorProps.push({
        x: px,
        y: py,
        slotIdx: i % 3,
        scale: 0.92 + (i % 3) * 0.12,
      });
    }
  })();

  function getActiveTheme() {
    return THEME_MAP.get(currentThemeId) || ARENA_THEMES[0];
  }

  function bakeIslandTerrain(themeId = currentThemeId) {
    const theme = THEME_MAP.get(themeId) || ARENA_THEMES[0];
    const w = WORLD_CONFIG.width;
    const h = WORLD_CONFIG.height;
    const m = WORLD_CONFIG.coastMargin;
    if (!terrainCanvas) {
      terrainCanvas = createOffscreenCanvas(w, h);
    }
    if (!terrainCanvas) {
      terrainReady = false;
      return false;
    }
    const tctx = terrainCanvas.getContext?.('2d');
    if (!tctx) {
      terrainReady = false;
      return false;
    }

    let tSeed = 4099;
    const tRand = () => {
      tSeed = (tSeed * 16807) % 2147483647;
      return (tSeed - 1) / 2147483646;
    };

    // 1. 主题晴空海面渐层 + 青绿/粉蓝浅水过渡带
    const seaGrad = tctx.createLinearGradient?.(0, 0, 0, h);
    if (seaGrad) {
      seaGrad.addColorStop(0, theme.seaTop);
      seaGrad.addColorStop(0.5, theme.seaMid);
      seaGrad.addColorStop(1, theme.seaDeep);
      tctx.fillStyle = seaGrad;
    } else {
      tctx.fillStyle = theme.seaMid;
    }
    tctx.fillRect(0, 0, w, h);

    drawRoundedRectPath(tctx, m - 52, m - 52, w - (m - 52) * 2, h - (m - 52) * 2, 224);
    tctx.fillStyle = theme.lagoonOuter;
    tctx.fill();

    drawRoundedRectPath(tctx, m - 28, m - 28, w - (m - 28) * 2, h - (m - 28) * 2, 204);
    tctx.fillStyle = theme.lagoonInner;
    tctx.fill();

    // 2. 海岸浪花底边
    drawRoundedRectPath(tctx, m - 14, m - 14, w - (m - 14) * 2, h - (m - 14) * 2, 190);
    tctx.fillStyle = theme.foamColor;
    tctx.fill();

    // 3. 主题沙滩 + 贝壳/礁石/海星点缀
    drawRoundedRectPath(tctx, m, m, w - m * 2, h - m * 2, 175);
    tctx.fillStyle = theme.beachColor;
    tctx.fill();
    tctx.lineWidth = 4;
    tctx.strokeStyle = theme.beachBorder;
    tctx.stroke();

    const gm = m + 42;
    const beachSpots = [];
    for (let i = 0; i < 52; i++) {
      const side = i % 4;
      let bx = 0;
      let by = 0;
      if (side === 0) {
        bx = m + 85 + tRand() * (w - m * 2 - 170);
        by = m + 10 + tRand() * 24;
      } else if (side === 1) {
        bx = m + 85 + tRand() * (w - m * 2 - 170);
        by = h - m - 10 - tRand() * 24;
      } else if (side === 2) {
        bx = m + 10 + tRand() * 24;
        by = m + 85 + tRand() * (h - m * 2 - 170);
      } else {
        bx = w - m - 10 - tRand() * 24;
        by = m + 85 + tRand() * (h - m * 2 - 170);
      }
      beachSpots.push({ x: bx, y: by, kind: i % 5, angle: tRand() * Math.PI * 2 });
    }
    for (const sp of beachSpots) {
      tctx.save();
      tctx.translate(sp.x, sp.y);
      tctx.rotate(sp.angle);
      if (sp.kind === 0 || sp.kind === 1) {
        tctx.fillStyle = sp.kind === 0 ? '#FFF1F2' : '#FCE7F3';
        tctx.strokeStyle = '#94A3B8';
        tctx.lineWidth = 1.6;
        tctx.beginPath();
        tctx.moveTo(0, 6);
        tctx.arc(0, 2, 7, Math.PI * 1.15, Math.PI * 1.85);
        tctx.closePath();
        tctx.fill();
        tctx.stroke();
      } else if (sp.kind === 2) {
        tctx.fillStyle = '#FB7185';
        tctx.strokeStyle = '#9F1239';
        tctx.lineWidth = 1.5;
        tctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 7.5 : 3.4;
          const a = (k / 10) * Math.PI * 2;
          if (k === 0) tctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else tctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        tctx.closePath();
        tctx.fill();
        tctx.stroke();
      } else {
        tctx.fillStyle = sp.kind === 3 ? '#CBD5E1' : '#94A3B8';
        tctx.strokeStyle = '#475569';
        tctx.lineWidth = 1.8;
        tctx.beginPath();
        tctx.ellipse(0, 0, 8.5, 6, 0, 0, Math.PI * 2);
        tctx.fill();
        tctx.stroke();
        tctx.fillStyle = 'rgba(255,255,255,0.45)';
        tctx.beginPath();
        tctx.ellipse(-2, -2, 3.2, 1.8, 0, 0, Math.PI * 2);
        tctx.fill();
      }
      tctx.restore();
    }

    // 4. 主题无缝手绘草坪/石砖地面
    tctx.save();
    drawRoundedRectPath(tctx, gm, gm, w - gm * 2, h - gm * 2, 145);
    tctx.clip();
    const pattern = assets.themePatterns[theme.id];
    if (pattern) {
      tctx.fillStyle = pattern;
      tctx.fillRect(gm, gm, w - gm * 2, h - gm * 2);
    } else {
      tctx.fillStyle = theme.fallbackBg;
      tctx.fillRect(gm, gm, w - gm * 2, h - gm * 2);
      tctx.fillStyle = theme.fallbackAlt;
      for (let gx = gm; gx < w - gm; gx += 120) {
        for (let gy = gm; gy < h - gm; gy += 120) {
          if (((gx + gy) / 120) % 2 === 0) {
            tctx.fillRect(gx, gy, 120, 120);
          }
        }
      }
    }
    tctx.restore();

    drawRoundedRectPath(tctx, gm, gm, w - gm * 2, h - gm * 2, 145);
    tctx.lineWidth = 3.5;
    tctx.strokeStyle = theme.grassBorder;
    tctx.stroke();

    // 5. 小花静态烘焙
    for (const fl of decorFlowers) {
      tctx.fillStyle = theme.id === 'sakura' && fl.kind === 0 ? '#F9A8D4' : fl.color;
      tctx.beginPath();
      tctx.arc(fl.x, fl.y, fl.size, 0, Math.PI * 2);
      tctx.fill();
      tctx.fillStyle = '#F59E0B';
      tctx.beginPath();
      tctx.arc(fl.x, fl.y, fl.size * 0.38, 0, Math.PI * 2);
      tctx.fill();
    }

    // 6. 8 条放射鹅卵石小路
    const stonePalette = theme.pathStones || ['#FEF3C7', '#FDE68A', '#FED7AA', '#F5E6CA'];
    for (const pad of BUILD_PADS) {
      const dx = pad.x - WORLD_CONFIG.baseX;
      const dy = pad.y - WORLD_CONFIG.baseY;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const px = -uy;
      const py = ux;
      const pathAngle = Math.atan2(dy, dx);

      tctx.save();
      tctx.strokeStyle = theme.pathTint || 'rgba(253, 230, 138, 0.4)';
      tctx.lineWidth = 36;
      tctx.lineCap = 'round';
      tctx.beginPath();
      tctx.moveTo(WORLD_CONFIG.baseX + ux * 150, WORLD_CONFIG.baseY + uy * 150);
      tctx.lineTo(pad.x - ux * 28, pad.y - uy * 28);
      tctx.stroke();
      tctx.restore();

      let stepIdx = 0;
      for (let d = 166; d < len - 34; d += 23) {
        const cx = WORLD_CONFIG.baseX + ux * d;
        const cy = WORLD_CONFIG.baseY + uy * d;
        const latOffset = (stepIdx % 2 === 0 ? -1 : 1) * (5 + tRand() * 5);
        const sx = cx + px * latOffset;
        const sy = cy + py * latOffset;
        const rx = 11 + tRand() * 4;
        const ry = 8 + tRand() * 3;
        const rot = pathAngle + (tRand() - 0.5) * 0.45;

        tctx.save();
        tctx.translate(sx, sy);
        tctx.rotate(rot);
        tctx.fillStyle = stonePalette[(stepIdx + Math.floor(tRand() * 2)) % stonePalette.length];
        tctx.strokeStyle = '#57534E';
        tctx.lineWidth = 2;
        tctx.beginPath();
        tctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        tctx.fill();
        tctx.stroke();

        tctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        tctx.beginPath();
        tctx.ellipse(-rx * 0.26, -ry * 0.28, rx * 0.38, ry * 0.24, 0, 0, Math.PI * 2);
        tctx.fill();
        tctx.restore();

        if (stepIdx % 2 === 1) {
          const side = stepIdx % 4 === 1 ? 1 : -1;
          const gx = cx + px * side * (24 + tRand() * 6);
          const gy = cy + py * side * (24 + tRand() * 6);
          tctx.save();
          tctx.translate(gx, gy);
          tctx.fillStyle = theme.id === 'sakura' ? '#86EFAC' : '#4ADE80';
          tctx.strokeStyle = '#166534';
          tctx.lineWidth = 1.6;
          for (let b = -1; b <= 1; b++) {
            tctx.beginPath();
            tctx.ellipse(b * 4, -Math.abs(b) * 1.5 + 2, 3.2, 6, b * 0.35, 0, Math.PI * 2);
            tctx.fill();
            tctx.stroke();
          }
          tctx.restore();
        }
        stepIdx += 1;
      }
    }

    // 7. 中央基地广场重做：暖蜂蜜木石 / 粉樱和风 / 星辉符文圆台（彻底消除冷惨白罗盘！）
    const bx = WORLD_CONFIG.baseX;
    const by = WORLD_CONFIG.baseY;
    tctx.save();
    tctx.beginPath();
    tctx.arc(bx, by, 170, 0, Math.PI * 2);
    tctx.fillStyle = theme.plazaOuter;
    tctx.fill();
    tctx.lineWidth = 5;
    tctx.strokeStyle = theme.plazaBorder;
    tctx.stroke();

    tctx.beginPath();
    tctx.arc(bx, by, 146, 0, Math.PI * 2);
    tctx.fillStyle = theme.plazaInner;
    tctx.fill();
    tctx.lineWidth = 2.5;
    tctx.strokeStyle = theme.plazaBorder;
    tctx.stroke();

    tctx.strokeStyle = 'rgba(120, 80, 40, 0.22)';
    tctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      tctx.beginPath();
      tctx.moveTo(bx + Math.cos(a) * 146, by + Math.sin(a) * 146);
      tctx.lineTo(bx + Math.cos(a) * 170, by + Math.sin(a) * 170);
      tctx.stroke();
    }

    tctx.beginPath();
    tctx.arc(bx, by, 130, 0, Math.PI * 2);
    tctx.fillStyle = theme.plazaCenter;
    tctx.fill();
    tctx.lineWidth = 3;
    tctx.strokeStyle = theme.plazaAccent;
    tctx.stroke();

    // 主题中心纹饰：温暖木栈道放射扇瓣 + 精致徽记环
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isMain = i % 2 === 0;
      const tipR = isMain ? 120 : 88;
      const sideR = 30;
      tctx.save();
      tctx.translate(bx, by);
      tctx.rotate(a);
      tctx.fillStyle = isMain ? theme.plazaAccent : theme.plazaAccentLight;
      tctx.globalAlpha = 0.28;
      tctx.beginPath();
      tctx.moveTo(0, 0);
      tctx.lineTo(tipR, 0);
      tctx.lineTo(sideR, -13);
      tctx.closePath();
      tctx.fill();
      tctx.fillStyle = theme.plazaOuter;
      tctx.beginPath();
      tctx.moveTo(0, 0);
      tctx.lineTo(tipR, 0);
      tctx.lineTo(sideR, 13);
      tctx.closePath();
      tctx.fill();
      tctx.globalAlpha = 0.55;
      tctx.strokeStyle = theme.plazaAccent;
      tctx.lineWidth = 1.6;
      tctx.beginPath();
      tctx.moveTo(0, 0);
      tctx.lineTo(tipR, 0);
      tctx.stroke();
      tctx.restore();
    }

    tctx.beginPath();
    tctx.arc(bx, by, 86, 0, Math.PI * 2);
    tctx.strokeStyle = theme.plazaBorder;
    tctx.globalAlpha = 0.32;
    tctx.lineWidth = 2.5;
    tctx.stroke();
    tctx.globalAlpha = 1;

    // 4 盏对称暖色小灯柱
    const lampOffsets = [
      [-106, -106],
      [106, -106],
      [-106, 106],
      [106, 106],
    ];
    for (const [lxOff, lyOff] of lampOffsets) {
      const lx = bx + lxOff;
      const ly = by + lyOff;
      tctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      tctx.beginPath();
      tctx.ellipse(lx, ly + 6, 13, 6, 0, 0, Math.PI * 2);
      tctx.fill();

      tctx.fillStyle = '#78716C';
      tctx.strokeStyle = '#1E293B';
      tctx.lineWidth = 2.2;
      tctx.beginPath();
      tctx.arc(lx, ly + 2, 10, 0, Math.PI * 2);
      tctx.fill();
      tctx.stroke();

      tctx.fillStyle = '#44403C';
      drawRoundedRectPath(tctx, lx - 3, ly - 18, 6, 18, 2);
      tctx.fill();
      tctx.stroke();

      tctx.fillStyle = theme.lampGlow || '#FEF08A';
      tctx.beginPath();
      tctx.arc(lx, ly - 21, 9, 0, Math.PI * 2);
      tctx.fill();
      tctx.stroke();

      tctx.fillStyle = '#F59E0B';
      tctx.beginPath();
      tctx.arc(lx, ly - 21, 4.5, 0, Math.PI * 2);
      tctx.fill();
    }
    tctx.restore();

    bakedThemeId = theme.id;
    terrainReady = true;
    return true;
  }

  function bakeWarmGlow() {
    if (warmGlowCanvas) return;
    warmGlowCanvas = createOffscreenCanvas(128, 128);
    const gctx = warmGlowCanvas?.getContext?.('2d');
    if (!gctx) {
      warmGlowCanvas = null;
      return;
    }
    const g = gctx.createRadialGradient?.(64, 64, 6, 64, 64, 64);
    if (g) {
      g.addColorStop(0, 'rgba(255, 224, 130, 1)');
      g.addColorStop(0.55, 'rgba(255, 224, 130, 0.38)');
      g.addColorStop(1, 'rgba(255, 224, 130, 0)');
      gctx.fillStyle = g;
    } else {
      gctx.fillStyle = 'rgba(255, 224, 130, 0.45)';
    }
    gctx.beginPath();
    gctx.arc(64, 64, 64, 0, Math.PI * 2);
    gctx.fill();
  }

  bakeIslandTerrain();
  bakeWarmGlow();

  // ---------- 4. 游戏核心状态 ----------
  let rafId = 0;
  let lastTimestamp = 0;
  let destroyed = false;
  let running = false;
  let paused = false;
  let worldTime = 0;
  let hitstopTimer = 0;
  let hudSyncTimer = 0;
  let nightAlpha = 0;
  let avgFrameMs = 16.67;

  let currentDiff = DIFFICULTIES.standard;
  let currentOpts = {};
  let currentMode = 'classic'; // 'classic' | 'endless' | 'blitz'
  let currentWeaponId = 'blaster';
  let currentHeroId = 'fish_captain';
  let currentQuestionStyle = 'mixed';
  let resolvedQuestionMode = 'choose_word';
  let phonicsState = null; // { steps: string[], stepIdx: number, word }
  let questionCycleCount = 0;
  let nextEntityId = 1;
  let wordDirector = null;
  let notifiedExpandedUnits = new Set();

  const state = {
    day: 1,
    wave: 1,
    phase: 'day', // 'day' | 'night' | 'blitz' | 'victory' | 'defeat'
    phaseTimer: 45,
    wood: 20,
    crystal: 15,
    combo: 0,
    maxCombo: 0,
    ultCharge: 0,
    wordsLearnedCount: 0,
    dayWordsCorrect: 0,
    buildingsBuilt: 0,
    kills: 0,
    blitzScore: 0,
    recentMasteredWord: '',
    bountyWord: null,
    wordProgress: null,
    recentWordIds: [],
    lastPadSignature: '',
    activePerks: {},
    pendingPerkChoices: null,
    perkAnswerCounter: 0,
    vampKillCounter: 0,
    towerOverdriveTimer: 0,
  };

  const base = {
    x: WORLD_CONFIG.baseX,
    y: WORLD_CONFIG.baseY,
    radius: WORLD_CONFIG.baseRadius,
    hp: WORLD_CONFIG.baseMaxHp,
    maxHp: WORLD_CONFIG.baseMaxHp,
    flashTimer: 0,
    squashX: 1,
    squashY: 1,
    tilt: 0,
  };

  const hero = {
    x: WORLD_CONFIG.baseX,
    y: WORLD_CONFIG.baseY + 110,
    radius: WORLD_CONFIG.heroRadius,
    hp: WORLD_CONFIG.heroMaxHp,
    maxHp: WORLD_CONFIG.heroMaxHp,
    shield: 0,
    maxShield: 0,
    facing: 1,
    facingAngle: Math.PI * 0.5,
    dir8: 2,
    aimAngle: 0,
    moving: false,
    animTime: 0,
    fireTimer: 0,
    actionTimer: 0,
    weaponRecoil: 0,
    ammo: 18,
    maxAmmo: 18,
    reloadTimer: 0,
    reloadDuration: 1.1,
    overloadTimer: 0,
    rollTimer: 0,
    rollCooldown: 0,
    rollDirX: 1,
    rollDirY: 0,
    skillCharge: 3, // 找对 3 词满格可放 [C] 战术技，开局默认就绪 1 次
    skillCooldown: 0,
    aegisTimer: 0,
    invulnTimer: 0,
    flashTimer: 0,
    isDead: false,
    respawnTimer: 0,
    afterimages: [],
    squashX: 1,
    squashY: 1,
    tilt: 0,
    dustTimer: 0,
  };

  let pads = BUILD_PADS.map((pad) => ({ pad, building: null }));
  let activePad = null;
  let lockedTarget = null;
  let dayTargets = [];
  let wordCrates = [];
  let enemies = [];
  let fishDrones = [];
  let lootDrops = [];
  let projectiles = [];
  let mortarShells = [];
  let burnZones = [];
  let frostTrails = [];
  let slashArcs = [];
  let shockwaves = [];
  let lightningArcs = [];
  let laserBeams = [];
  let particles = [];
  let popups = [];
  const ambientMotes = Array.from({ length: 18 }, (_, idx) => ({
    u: (idx * 0.271) % 1,
    v: (idx * 0.619) % 1,
    vx: 0.012 + (idx % 3) * 0.006,
    vy: 0.016 + (idx % 4) * 0.005,
    phase: idx * 0.85,
    size: 4.2 + (idx % 3) * 1.6,
    color: idx % 2 === 0 ? '#4ADE80' : '#84CC16',
  }));

  const waveCtrl = {
    spawnTimer: 0,
    spawnInterval: 2.2,
    spawnedCount: 0,
    bossSpawned: false,
    bossDefeated: false,
    crateTimer: 4.5,
  };

  // ---------- 4.5 干员、肉鸽词条、弹药与词能查询工具 ----------
  function getPerkStack(perkId) {
    return state.activePerks[perkId] || 0;
  }

  function getHeroConfig() {
    return HERO_MAP.get(currentHeroId) || HERO_ROSTER[0];
  }

  function getWeaponConfig() {
    return WEAPON_MAP.get(currentWeaponId) || HERO_WEAPONS[0];
  }

  function getHeroMaxAmmo() {
    const weapon = getWeaponConfig();
    return (weapon.magSize || 18) + 6 * getPerkStack('big_mag');
  }

  function getHeroReloadDuration() {
    const weapon = getWeaponConfig();
    const baseSec = weapon.reloadSec || 1.1;
    const fastStack = getPerkStack('fast_reload');
    return Math.max(0.25, baseSec * Math.max(0.25, 1 - 0.25 * fastStack));
  }

  function getTowerMaxEnergy() {
    return Math.round(100 * (1 + 0.45 * getPerkStack('tower_battery')));
  }

  function isEnergyTower(b) {
    return Boolean(b && (b.type === 'turret' || b.type === 'frost' || b.type === 'mortar'));
  }

  function getAvgTowerEnergy() {
    const towers = pads.map((s) => s.building).filter(isEnergyTower);
    if (towers.length === 0) return 100;
    const totalPct = towers.reduce((sum, b) => {
      const maxE = b.maxEnergy || getTowerMaxEnergy();
      const curE = typeof b.energy === 'number' ? b.energy : maxE;
      return sum + clamp((curE / maxE) * 100, 0, 100);
    }, 0);
    return Math.round(totalPct / towers.length);
  }

  function startHeroReload() {
    if (hero.reloadTimer > 0) return;
    hero.maxAmmo = getHeroMaxAmmo();
    if (hero.ammo >= hero.maxAmmo) return;
    hero.reloadDuration = getHeroReloadDuration();
    hero.reloadTimer = hero.reloadDuration;
  }

  function finishHeroReload(withNova = true) {
    hero.maxAmmo = getHeroMaxAmmo();
    hero.ammo = hero.maxAmmo;
    hero.reloadTimer = 0;
    safeActionSfx('reload');

    if (withNova) {
      const fastStack = getPerkStack('fast_reload');
      if (fastStack > 0) {
        const waveR = 135 + 30 * fastStack;
        const waveDmg = 28 * fastStack;
        shockwaves.push({
          x: hero.x,
          y: hero.y,
          radius: 16,
          maxRadius: waveR,
          color: '#14B8A6',
          life: 0.3,
          maxLife: 0.3,
        });
        spawnParticles(hero.x, hero.y, 14, ['#14B8A6', '#5EEAD4', '#FFFFFF'], 70, 210, 4.5);
        spawnPopup(hero.x, hero.y - 48, '💨 换弹震波!', '#14B8A6', 1.05);
        for (const e of [...enemies]) {
          const d = Math.hypot(e.x - hero.x, e.y - hero.y);
          if (d <= waveR + e.radius) {
            damageEnemy(e, waveDmg, true, { fromHero: true });
            if (e.hp > 0 && e.type !== 'boss') {
              const push = clampToIsland(
                e.x + ((e.x - hero.x) / (d || 1)) * 65,
                e.y + ((e.y - hero.y) / (d || 1)) * 65,
                e.radius,
              );
              e.x = push.x;
              e.y = push.y;
            }
          }
        }
      }
    }
  }

  function rechargeAllTowers(fraction = 0.45, full = false) {
    let rechargedCount = 0;
    const maxE = getTowerMaxEnergy();
    for (const slot of pads) {
      const b = slot.building;
      if (!isEnergyTower(b)) continue;
      b.maxEnergy = maxE;
      const curE = typeof b.energy === 'number' ? b.energy : maxE;
      b.energy = full ? maxE : Math.min(maxE, curE + maxE * fraction);
      rechargedCount += 1;
      spawnPopup(slot.pad.x, slot.pad.y - 42, full ? '+⚡满能!' : '+⚡词能!', '#38BDF8', 0.92);
    }
    return rechargedCount;
  }

  function onWordMasteredReward(sourceX, sourceY, isCrate = false) {
    hero.maxAmmo = getHeroMaxAmmo();
    hero.ammo = hero.maxAmmo;
    hero.reloadTimer = 0;
    hero.skillCharge = Math.min(3, (hero.skillCharge || 0) + 1);
    if (currentHeroId === 'bubble_knight' && hero.maxShield > 0) {
      hero.shield = Math.min(hero.maxShield, hero.shield + 15);
      spawnPopup(hero.x, hero.y - 92, '🛡️ +15 护盾!', '#38BDF8', 0.98);
    }
    safeActionSfx('reload');
    spawnPopup(hero.x, hero.y - 72, '🔋 秒满弹!', '#38BDF8', 1.0);

    const overloadStack = getPerkStack('word_overload');
    if (overloadStack > 0) {
      hero.overloadTimer = Math.max(hero.overloadTimer, 4.0 * overloadStack);
      spawnPopup(hero.x, hero.y - 94, `🌟 词能狂热 ${4 * overloadStack}s!`, '#FACC15', 1.12);
    }

    const luckyStack = getPerkStack('lucky_crate');
    const fullEnergy = Boolean(isCrate && luckyStack > 0);
    rechargeAllTowers(0.45, fullEnergy);

    if (isCrate && luckyStack > 0 && !hero.isDead) {
      const healAmt = 15 * luckyStack;
      hero.hp = Math.min(hero.maxHp, hero.hp + healAmt);
      spawnPopup(sourceX, sourceY - 62, `🎁 +${healAmt}HP +满能!`, '#EC4899', 1.05);
    }
  }

  function syncFishDrones() {
    const targetCount = getPerkStack('fish_drone');
    while (fishDrones.length < targetCount) {
      fishDrones.push({
        id: nextEntityId++,
        angleOffset: (fishDrones.length / Math.max(1, targetCount)) * Math.PI * 2,
        x: hero.x + 52,
        y: hero.y,
        cooldown: 0.25 + fishDrones.length * 0.2,
        squashX: 1,
        squashY: 1,
        tilt: 0,
      });
    }
    if (fishDrones.length > targetCount) {
      fishDrones.length = targetCount;
    }
    for (let i = 0; i < fishDrones.length; i++) {
      fishDrones[i].angleOffset = (i / Math.max(1, fishDrones.length)) * Math.PI * 2;
    }
  }

  function recomputeBaseAndWallHp(prevThornStack, newThornStack) {
    const prevMult = 1 + 0.25 * prevThornStack;
    const newMult = 1 + 0.25 * newThornStack;
    const newBaseMax = Math.round(WORLD_CONFIG.baseMaxHp * newMult);
    const baseDelta = Math.max(0, newBaseMax - base.maxHp);
    base.maxHp = newBaseMax;
    base.hp = Math.min(base.maxHp, base.hp + baseDelta);

    for (const slot of pads) {
      const b = slot.building;
      if (!b || b.type !== 'wall') continue;
      const rawLvHp = BUILDINGS.wall.levels[b.level - 1].hp;
      const targetMax = Math.round(rawLvHp * newMult);
      const delta = Math.max(0, targetMax - b.maxHp);
      b.maxHp = targetMax;
      b.hp = Math.min(b.maxHp, b.hp + delta);
    }
    void prevMult;
  }

  function drawPerkChoices() {
    const eligible = PERK_POOL.filter((p) => getPerkStack(p.id) < p.maxStack);
    if (eligible.length === 0) return [];
    const copy = [...eligible];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 3).map((p) => ({
      ...p,
      currentStack: getPerkStack(p.id),
      nextStack: getPerkStack(p.id) + 1,
    }));
  }

  function triggerPerkChoice(reason = 'words') {
    if (!running || state.phase === 'victory' || state.phase === 'defeat') return false;
    if (state.pendingPerkChoices && state.pendingPerkChoices.length > 0) return false;
    const choices = drawPerkChoices();
    if (choices.length === 0) return false;
    state.pendingPerkChoices = choices;
    paused = true;
    callbacks.onPerkChoice?.({ choices, reason });
    emitStateChange(true);
    return true;
  }

  function selectPerk(perkId) {
    const cfg = PERK_MAP.get(perkId);
    if (!cfg) return false;
    const prevStack = getPerkStack(perkId);
    if (prevStack >= cfg.maxStack) {
      state.pendingPerkChoices = null;
      paused = false;
      emitStateChange(true);
      return false;
    }

    const nextStack = prevStack + 1;
    state.activePerks[perkId] = nextStack;
    state.pendingPerkChoices = null;

    if (perkId === 'fish_drone') {
      syncFishDrones();
    } else if (perkId === 'thorn_wall') {
      recomputeBaseAndWallHp(prevStack, nextStack);
    } else if (perkId === 'big_mag') {
      const prevMax = hero.maxAmmo;
      hero.maxAmmo = getHeroMaxAmmo();
      hero.ammo = Math.min(hero.maxAmmo, hero.ammo + Math.max(0, hero.maxAmmo - prevMax));
    } else if (perkId === 'fast_reload') {
      hero.reloadDuration = getHeroReloadDuration();
      if (hero.reloadTimer > 0) {
        hero.reloadTimer = Math.min(hero.reloadTimer, hero.reloadDuration);
      }
    } else if (perkId === 'tower_battery') {
      const newMax = getTowerMaxEnergy();
      for (const slot of pads) {
        const b = slot.building;
        if (!isEnergyTower(b)) continue;
        const oldMax = b.maxEnergy || 100;
        const delta = Math.max(0, newMax - oldMax);
        b.maxEnergy = newMax;
        b.energy = Math.min(newMax, (typeof b.energy === 'number' ? b.energy : oldMax) + delta);
      }
    }

    try {
      audio?.playActionSfx?.('perk');
    } catch {
      safeSfx('success', { volume: 0.75 });
    }
    spawnParticles(hero.x, hero.y - 10, 22, [cfg.color, '#FFC312', '#FFFFFF'], 80, 240, 5.5);
    spawnPopup(hero.x, hero.y - 54, `${cfg.icon} ${cfg.name} Lv.${nextStack}!`, cfg.color || '#FFC312', 1.25);
    applySquash(hero, 0.84, 1.22);

    paused = false;
    updateActivePad(true);
    emitStateChange(true);
    return true;
  }

  function handleUnitExpanded(expandedUnit) {
    if (!expandedUnit || !expandedUnit.id) return;
    if (notifiedExpandedUnits.has(expandedUnit.id)) return;
    notifiedExpandedUnits.add(expandedUnit.id);
    safeActionSfx('unit_unlock');
    spawnParticles(hero.x, hero.y - 16, 28, INK_PALETTE, 90, 260, 6);
    spawnPopup(hero.x, hero.y - 64, `🎉 解锁 ${expandedUnit.unitLabel}!`, '#FFC312', 1.28);
    callbacks.onToast?.(
      `🎉 掌握本单元！活水词库解锁：${expandedUnit.unitLabel} ${expandedUnit.title}`,
      'success',
    );
  }

  function recordWordResult(wordId, isCorrect) {
    if (!wordId) return;
    if (wordDirector && typeof wordDirector.recordSessionResult === 'function') {
      try {
        const res = wordDirector.recordSessionResult(wordId, isCorrect);
        if (res?.progress) state.wordProgress = res.progress;
        if (res?.expandedUnit) handleUnitExpanded(res.expandedUnit);
        return;
      } catch {
        // fallback below
      }
    }
    try {
      memory?.recordReview?.(wordId, isCorrect);
    } catch {
      // ignore
    }
  }

  // ---------- 5. 词库读取与悬赏抽取 ----------
  function getWordPool() {
    if (Array.isArray(currentOpts.words) && currentOpts.words.length >= 4) {
      return currentOpts.words;
    }
    try {
      if (typeof memory?.getAllWords === 'function') {
        const list = memory.getAllWords(currentOpts.packId);
        if (Array.isArray(list) && list.length >= 4) return list;
      }
      if (typeof memory?.getWords === 'function') {
        const list = memory.getWords(currentOpts.packId);
        if (Array.isArray(list) && list.length >= 4) return list;
      }
      if (typeof memory?.selectRoundWords === 'function') {
        const list = memory.selectRoundWords(currentOpts.unitId || null, 45);
        if (Array.isArray(list) && list.length >= 4) return list;
      }
      if (Array.isArray(memory?.words) && memory.words.length >= 4) {
        return memory.words;
      }
    } catch {
      // 忽略外部 memory 读取异常
    }
    return FALLBACK_WORDS;
  }

  function pickBountySet(distractorCount = 2) {
    const count = Math.max(1, distractorCount);
    if (wordDirector && typeof wordDirector.nextBountyWord === 'function') {
      try {
        const dirRes = wordDirector.nextBountyWord(state.recentWordIds);
        if (dirRes?.progress) state.wordProgress = dirRes.progress;
        if (dirRes?.expandedUnit) handleUnitExpanded(dirRes.expandedUnit);
        const chosen = dirRes?.word;
        if (chosen && chosen.id && chosen.en) {
          const distractors = wordDirector.pickDistractors?.(chosen, count) || [];
          if (Array.isArray(distractors) && distractors.length >= count) {
            return {
              bountyWord: chosen,
              distractors: distractors.slice(0, count),
              expandedUnit: dirRes.expandedUnit || null,
              progress: dirRes.progress || wordDirector.getProgress?.() || null,
            };
          }
        }
      } catch {
        // fallback below
      }
    }

    if (typeof memory?.pickBountyWord === 'function' && typeof memory?.pickDistractors === 'function') {
      try {
        const chosen = memory.pickBountyWord(currentOpts.unitScope || 'all', state.recentWordIds);
        if (chosen && chosen.id && chosen.en) {
          const distractors = memory.pickDistractors(chosen, count, currentOpts.unitScope || 'all');
          if (Array.isArray(distractors) && distractors.length >= count) {
            return { bountyWord: chosen, distractors: distractors.slice(0, count) };
          }
        }
      } catch {
        // fallback below
      }
    }

    if (typeof memory?.pickBountySet === 'function') {
      try {
        const res = memory.pickBountySet(state.recentWordIds);
        if (res && res.bountyWord && Array.isArray(res.distractors) && res.distractors.length >= count) {
          return { bountyWord: res.bountyWord, distractors: res.distractors.slice(0, count) };
        }
      } catch {
        // fallback below
      }
    }

    const pool = getWordPool();
    const recentSet = new Set(state.recentWordIds);
    const candidates = pool.filter((w) => w && w.en && !recentSet.has(w.id));
    const usable = candidates.length >= count + 1 ? candidates : pool;

    const scored = usable.map((w) => {
      let priority = Math.random() * 2;
      try {
        const cs = memory?.getCardState?.(w.id);
        if (cs) {
          if (cs.lapses > 0) priority += 4;
          if (cs.due && new Date(cs.due).getTime() <= Date.now()) priority += 3;
          if ((cs.reps || 0) === 0) priority += 1.5;
        }
      } catch {
        // ignore
      }
      return { word: w, priority };
    });
    scored.sort((a, b) => b.priority - a.priority);

    const topN = Math.min(5, scored.length);
    const chosen = scored[Math.floor(Math.random() * topN)].word;

    const others = pool.filter(
      (w) => w && w.en && w.id !== chosen.id && w.en.toLowerCase() !== chosen.en.toLowerCase(),
    );
    others.sort((a, b) => {
      const aSame = a.unitId === chosen.unitId ? -3 : 0;
      const bSame = b.unitId === chosen.unitId ? -3 : 0;
      const aLen = Math.abs(a.en.length - chosen.en.length);
      const bLen = Math.abs(b.en.length - chosen.en.length);
      return (aSame + aLen + Math.random() * 2) - (bSame + bLen + Math.random() * 2);
    });

    const distractors = others.slice(0, count);
    while (distractors.length < count) {
      const fb = FALLBACK_WORDS[(distractors.length + 3) % FALLBACK_WORDS.length];
      distractors.push(fb.id === chosen.id ? FALLBACK_WORDS[0] : fb);
    }

    return { bountyWord: chosen, distractors };
  }

  function clampToIsland(x, y, pad = 28) {
    const m = WORLD_CONFIG.coastMargin + pad;
    return {
      x: clamp(x, m, WORLD_CONFIG.width - m),
      y: clamp(y, m, WORLD_CONFIG.height - m),
    };
  }

  function resolveNextQuestionMode(bountyWord) {
    let mode = currentQuestionStyle;
    if (mode === 'mixed') {
      const cycle = ['choose_word', 'choose_meaning', 'listen', 'phonics'];
      mode = cycle[questionCycleCount % cycle.length];
      questionCycleCount += 1;
    }
    if (mode === 'phonics') {
      const sylLen = bountyWord?.syllables?.length || 0;
      const cleanLen = String(bountyWord?.en || '').replace(/\s+/g, '').length;
      if (sylLen < 2 && cleanLen < 3) {
        mode = 'choose_word';
      }
    }
    return mode;
  }

  function findClearTargetPos(existingList, isBlitz, i, total) {
    const baseAngle = randRange(0, Math.PI * 2);
    let tx = WORLD_CONFIG.baseX;
    let ty = WORLD_CONFIG.baseY;
    for (let attempt = 0; attempt < 28; attempt++) {
      const ang = baseAngle + i * ((Math.PI * 2) / total) + randRange(-0.34, 0.34);
      const dist = isBlitz ? randRange(230, 440) : randRange(300, 540);
      const clamped = clampToIsland(
        WORLD_CONFIG.baseX + Math.cos(ang) * dist,
        WORLD_CONFIG.baseY + Math.sin(ang) * dist,
        65,
      );
      const tooCloseToBase = dist2(clamped.x, clamped.y, WORLD_CONFIG.baseX, WORLD_CONFIG.baseY) < (isBlitz ? 200 * 200 : 255 * 255);
      const tooCloseToHero = dist2(clamped.x, clamped.y, hero.x, hero.y) < 130 * 130;
      const tooCloseToPad = !isBlitz && pads.some((p) => dist2(clamped.x, clamped.y, p.pad.x, p.pad.y) < 92 * 92);
      const tooCloseToOther = existingList.some((t) => dist2(clamped.x, clamped.y, t.x, t.y) < 190 * 190);
      tx = clamped.x;
      ty = clamped.y;
      if (!tooCloseToBase && !tooCloseToHero && !tooCloseToPad && !tooCloseToOther) break;
    }
    return { x: tx, y: ty };
  }

  function spawnDayTargetsForBounty(forcedMode = null) {
    dayTargets = [];
    const isBlitz = currentMode === 'blitz';
    const { bountyWord, distractors } = pickBountySet(3);
    state.bountyWord = bountyWord;
    state.recentWordIds.push(bountyWord.id);
    if (state.recentWordIds.length > 8) state.recentWordIds.shift();

    const qMode = forcedMode || resolveNextQuestionMode(bountyWord);
    resolvedQuestionMode = qMode;

    const kinds = isBlitz
      ? ['word_slime', 'word_slime', 'word_slime', 'word_slime']
      : ['tree', 'crystal', 'word_slime', 'tree'];

    if (qMode === 'phonics') {
      const challenge =
        typeof memory?.buildPhonicsChallenge === 'function'
          ? memory.buildPhonicsChallenge(bountyWord, 2)
          : {
              steps:
                Array.isArray(bountyWord.syllables) && bountyWord.syllables.length >= 2
                  ? bountyWord.syllables
                  : [bountyWord.en.slice(0, Math.ceil(bountyWord.en.length / 2)), bountyWord.en.slice(Math.ceil(bountyWord.en.length / 2))],
              distractors: ['ba', 'mo'],
            };
      phonicsState = {
        word: bountyWord,
        steps: challenge.steps,
        stepIdx: 0,
        stepMisses: 0,
      };

      const entries = [];
      challenge.steps.forEach((syl, idx) => {
        entries.push({ word: bountyWord, label: syl, stepIndex: idx, isCorrect: true });
      });
      challenge.distractors.forEach((ds) => {
        entries.push({ word: bountyWord, label: ds, stepIndex: -1, isCorrect: false });
      });
      for (let i = entries.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [entries[i], entries[j]] = [entries[j], entries[i]];
      }

      const total = entries.length;
      for (let i = 0; i < total; i++) {
        const entry = entries[i];
        const kind = isBlitz ? 'word_slime' : kinds[(i + state.wordsLearnedCount) % kinds.length];
        const pos = findClearTargetPos(dayTargets, isBlitz, i, total);
        const targetHp = isBlitz ? 24 : 28;
        dayTargets.push({
          id: nextEntityId++,
          kind,
          x: pos.x,
          y: pos.y,
          anchorX: pos.x,
          anchorY: pos.y,
          wanderAngle: randRange(0, Math.PI * 2),
          wanderSpeed: isBlitz ? randRange(1.7, 2.3) : 0.95,
          facing: pos.x >= hero.x ? -1 : 1,
          radius: kind === 'word_slime' ? 28 : 34,
          hp: targetHp,
          maxHp: targetHp,
          word: entry.word,
          labelText: entry.label,
          stepIndex: entry.stepIndex,
          isCorrect: entry.isCorrect,
          flashTimer: 0,
          stunTimer: 0,
          wobbleTimer: 0,
          squashX: 1,
          squashY: 1,
          tilt: 0,
        });
      }
    } else {
      phonicsState = null;
      const targetTotal = isBlitz ? 4 : WORLD_CONFIG.dayTargetCount;
      const entries = [{ word: bountyWord, isCorrect: true }];
      for (let i = 0; i < targetTotal - 1; i++) {
        entries.push({ word: distractors[i], isCorrect: false });
      }
      for (let i = entries.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [entries[i], entries[j]] = [entries[j], entries[i]];
      }

      for (let i = 0; i < targetTotal; i++) {
        const entry = entries[i % entries.length];
        const kind = isBlitz ? 'word_slime' : kinds[(i + state.wordsLearnedCount) % kinds.length];
        const pos = findClearTargetPos(dayTargets, isBlitz, i, targetTotal);
        const targetHp = isBlitz ? (entry.isCorrect ? 34 : 28) : entry.isCorrect ? 42 : 34;
        const labelText = qMode === 'choose_meaning' ? shortZhText(entry.word.zh, 9) : entry.word.en;
        dayTargets.push({
          id: nextEntityId++,
          kind,
          x: pos.x,
          y: pos.y,
          anchorX: pos.x,
          anchorY: pos.y,
          wanderAngle: randRange(0, Math.PI * 2),
          wanderSpeed: isBlitz ? randRange(1.8, 2.5) : 1.1,
          facing: pos.x >= hero.x ? -1 : 1,
          radius: kind === 'word_slime' ? 28 : 34,
          hp: targetHp,
          maxHp: targetHp,
          word: entry.word,
          labelText,
          stepIndex: -1,
          isCorrect: entry.isCorrect,
          flashTimer: 0,
          stunTimer: 0,
          wobbleTimer: 0,
          squashX: 1,
          squashY: 1,
          tilt: 0,
        });
      }

      if (qMode === 'listen') {
        try {
          audio?.speakWord?.(bountyWord.en);
        } catch {
          // ignore
        }
      }
    }

    callbacks.onBountyChange?.({
      word: bountyWord,
      mode: resolvedQuestionMode,
      phonics: phonicsState ? { ...phonicsState, steps: [...phonicsState.steps] } : null,
    });
    emitStateChange(true);
  }

  function spawnNightWordCrates() {
    wordCrates = [];
    const { bountyWord, distractors } = pickBountySet(1);
    state.bountyWord = bountyWord;
    state.recentWordIds.push(bountyWord.id);
    if (state.recentWordIds.length > 8) state.recentWordIds.shift();

    let crateMode = currentQuestionStyle;
    if (crateMode === 'mixed' || crateMode === 'phonics') {
      const poolModes = ['choose_word', 'choose_meaning', 'listen'];
      crateMode = poolModes[questionCycleCount % poolModes.length];
      questionCycleCount += 1;
    }
    resolvedQuestionMode = crateMode;
    phonicsState = null;

    const entries = [
      { word: bountyWord, isCorrect: true },
      { word: distractors[0], isCorrect: false },
    ];
    if (Math.random() < 0.5) entries.reverse();

    const baseAngle = randRange(0, Math.PI * 2);
    for (let i = 0; i < 2; i++) {
      let cx = base.x;
      let cy = base.y;
      for (let attempt = 0; attempt < 20; attempt++) {
        const ang = baseAngle + i * Math.PI + randRange(-0.5, 0.5);
        const dist = randRange(235, 420);
        const cl = clampToIsland(base.x + Math.cos(ang) * dist, base.y + Math.sin(ang) * dist, 60);
        const tooCloseToBase = dist2(cl.x, cl.y, base.x, base.y) < 205 * 205;
        const tooCloseToHero = dist2(cl.x, cl.y, hero.x, hero.y) < 120 * 120;
        const tooCloseToPad = pads.some((p) => dist2(cl.x, cl.y, p.pad.x, p.pad.y) < 85 * 85);
        const tooCloseToOther = wordCrates.some((c) => dist2(cl.x, cl.y, c.x, c.y) < 200 * 200);
        cx = cl.x;
        cy = cl.y;
        if (!tooCloseToBase && !tooCloseToHero && !tooCloseToPad && !tooCloseToOther) break;
      }

      const ent = entries[i];
      wordCrates.push({
        id: nextEntityId++,
        x: cx,
        y: cy,
        radius: 30,
        hp: ent.isCorrect ? 36 : 30,
        maxHp: ent.isCorrect ? 36 : 30,
        word: ent.word,
        labelText: crateMode === 'choose_meaning' ? shortZhText(ent.word.zh, 9) : ent.word.en,
        isCorrect: ent.isCorrect,
        flashTimer: 0,
        stunTimer: 0,
        bobPhase: randRange(0, Math.PI * 2),
        squashX: 0.78,
        squashY: 1.28,
        tilt: 0,
      });
    }

    if (crateMode === 'listen') {
      try {
        audio?.speakWord?.(bountyWord.en);
      } catch {
        // ignore
      }
    }

    spawnPopup(base.x, base.y - 108, '🎁 单词金宝箱空投!', '#FFC312', 1.2);
    callbacks.onBountyChange?.({
      word: bountyWord,
      mode: resolvedQuestionMode,
      phonics: null,
    });
    emitStateChange(true);
  }

  // ---------- 6. 特效、飘字与音效助手 ----------
  function spawnParticles(x, y, count, colors = INK_PALETTE, speedMin = 60, speedMax = 210, radius = 5) {
    if (particles.length > 260) {
      particles.splice(0, Math.min(particles.length - 200, count));
    }
    for (let i = 0; i < count; i++) {
      const ang = randRange(0, Math.PI * 2);
      const spd = randRange(speedMin, speedMax);
      const life = randRange(0.28, 0.58);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - randRange(20, 60),
        color: colors[i % colors.length],
        radius: radius * randRange(0.7, 1.35),
        life,
        maxLife: life,
      });
    }
  }

  function spawnPopup(x, y, text, color = '#FFFFFF', scale = 1) {
    if (popups.length > 42) popups.shift();
    popups.push({
      x,
      y,
      vy: -56,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  function addShake(amount) {
    shakeMag = Math.max(shakeMag, amount);
  }

  function playPickupAudio() {
    try {
      if (typeof audio?.playActionSfx === 'function') {
        audio.playActionSfx('pickup');
      } else if (typeof audio?.playPickup === 'function') {
        audio.playPickup();
      } else {
        audio?.playSfx?.('success', { volume: 0.45, rate: 1.35 });
      }
    } catch {
      // ignore
    }
  }

  function playComboAudio(combo) {
    try {
      if (typeof audio?.playComboTone === 'function') {
        audio.playComboTone(combo);
      } else if (typeof audio?.playComboNote === 'function') {
        audio.playComboNote(combo);
      } else {
        audio?.playSfx?.('combo', { volume: 0.7 });
      }
    } catch {
      // ignore
    }
  }

  function safeSfx(name, opts) {
    try {
      audio?.playSfx?.(name, opts);
    } catch {
      // ignore
    }
  }

  function safeActionSfx(kind) {
    try {
      audio?.playActionSfx?.(kind);
    } catch {
      // ignore
    }
  }

  // ---------- 7. 词靶与金宝箱结算 ----------
  function spawnLootBurst(x, y, woodTotal, crystalTotal) {
    if (currentMode === 'blitz') return; // 突袭模式专注割草找词与积分
    const woodOrbs = Math.max(1, Math.min(5, Math.ceil(woodTotal / 3)));
    const crystalOrbs = Math.max(1, Math.min(4, Math.ceil(crystalTotal / 3)));

    const splitAmount = (total, n) => {
      const arr = [];
      let rem = total;
      for (let i = 0; i < n; i++) {
        const val = i === n - 1 ? rem : Math.max(1, Math.floor(total / n));
        rem -= val;
        arr.push(val);
      }
      return arr;
    };

    if (woodTotal > 0) {
      splitAmount(woodTotal, woodOrbs).forEach((val) => {
        const ang = randRange(0, Math.PI * 2);
        const spd = randRange(90, 175);
        lootDrops.push({
          id: nextEntityId++,
          kind: 'wood',
          value: val,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          bobPhase: randRange(0, Math.PI * 2),
          life: 30,
        });
      });
    }

    if (crystalTotal > 0) {
      splitAmount(crystalTotal, crystalOrbs).forEach((val) => {
        const ang = randRange(0, Math.PI * 2);
        const spd = randRange(90, 175);
        lootDrops.push({
          id: nextEntityId++,
          kind: 'crystal',
          value: val,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          bobPhase: randRange(0, Math.PI * 2),
          life: 30,
        });
      });
    }
  }

  function autoCollectAllLoot() {
    if (lootDrops.length === 0) return;
    let gained = false;
    const magnetStack = getPerkStack('giant_magnet');
    for (const d of lootDrops) {
      if (d.kind === 'wood') state.wood += d.value;
      else state.crystal += d.value;
      if (magnetStack > 0 && !hero.isDead) {
        hero.hp = Math.min(hero.maxHp, hero.hp + 2 * magnetStack);
      }
      gained = true;
    }
    lootDrops = [];
    if (gained) {
      playPickupAudio();
      emitStateChange(true);
    }
  }

  function applyVampOnWord() {
    const vampStack = getPerkStack('vamp_combo');
    if (vampStack <= 0) return;
    if (!hero.isDead) {
      hero.hp = Math.min(hero.maxHp, hero.hp + 8 * vampStack);
    }
    base.hp = Math.min(base.maxHp, base.hp + 15 * vampStack);
    spawnPopup(hero.x, hero.y - 72, `💖 +${8 * vampStack}HP`, '#F43F5E', 0.95);
  }

  function handleCorrectTargetBroken(target) {
    // 音节拼读模式：需按顺序击破每个音节块
    if (resolvedQuestionMode === 'phonics' && phonicsState && target.stepIndex >= 0) {
      if (target.stepIndex !== phonicsState.stepIdx) {
        // 点错音节顺序：温柔提示 + 播一遍读音，不直接泄题
        phonicsState.stepMisses = (phonicsState.stepMisses || 0) + 1;
        target.stunTimer = 0.65;
        target.hp = target.maxHp;
        target.flashTimer = 0.25;
        applySquash(target, 0.8, 1.24);
        safeSfx('error', { volume: 0.45 });
        try {
          audio?.speakWord?.(state.bountyWord?.en);
        } catch {
          // ignore
        }
        spawnPopup(hero.x, hero.y - 48, `顺序不对！先拼第 ${phonicsState.stepIdx + 1} 段`, '#F59E0B', 1.05);
        callbacks.onBountyChange?.({
          word: state.bountyWord,
          mode: resolvedQuestionMode,
          phonics: { ...phonicsState, steps: [...phonicsState.steps] },
        });
        return;
      }

      // 命中当前需要音节块
      phonicsState.stepMisses = 0;
      phonicsState.stepIdx += 1;
      const done = phonicsState.stepIdx >= phonicsState.steps.length;
      const idx = dayTargets.indexOf(target);
      if (idx !== -1) dayTargets.splice(idx, 1);
      playComboAudio(phonicsState.stepIdx);
      spawnParticles(target.x, target.y, 12, ['#38BDF8', '#FFC312', '#84CC16'], 70, 200, 4.5);

      if (!done) {
        spawnPopup(target.x, target.y - 32, `🧩 ${target.labelText} ✓`, '#38BDF8', 1.15);
        callbacks.onBountyChange?.({
          word: state.bountyWord,
          mode: resolvedQuestionMode,
          phonics: { ...phonicsState, steps: [...phonicsState.steps] },
        });
        emitStateChange(true);
        return;
      }
      // 全部音节拼成：额外彩墨音爆 + 常规全词奖励！
      shockwaves.push({
        x: target.x,
        y: target.y,
        radius: 20,
        maxRadius: 230,
        color: 'rainbow',
        life: 0.4,
        maxLife: 0.4,
      });
      spawnPopup(target.x, target.y - 58, '🧩 拼读音爆!', '#A855F7', 1.28);
    }

    const mult = currentDiff.rewardMult || 1;
    const wordCritBonus = 1 + 0.3 * getPerkStack('word_crit');
    const heroBonus = currentHeroId === 'star_deer' ? 1.25 : 1.0;
    const modeBonus = resolvedQuestionMode === 'listen' ? 1.35 : resolvedQuestionMode === 'phonics' ? 1.2 : 1.0;
    const totalMult = mult * wordCritBonus * heroBonus * modeBonus;
    const woodGain = Math.round((target.kind === 'tree' ? 12 : 9) * totalMult);
    const crystalGain = Math.round((target.kind === 'crystal' ? 10 : 7) * totalMult);

    if (currentMode !== 'blitz') {
      const instantWood = Math.ceil(woodGain * 0.55);
      const instantCrystal = Math.ceil(crystalGain * 0.55);
      state.wood += instantWood;
      state.crystal += instantCrystal;
      spawnLootBurst(target.x, target.y, Math.max(2, woodGain - instantWood), Math.max(2, crystalGain - instantCrystal));
    }

    spawnParticles(target.x, target.y, currentMode === 'blitz' ? 28 : 18, INK_PALETTE, 85, 270, 6);
    addShake(5);

    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.ultCharge = Math.min(100, state.ultCharge + 28);
    state.wordsLearnedCount += 1;
    state.dayWordsCorrect += 1;
    state.perkAnswerCounter += 1;
    if (state.bountyWord?.en) {
      state.recentMasteredWord = state.bountyWord.en;
    }

    if (currentMode === 'blitz') {
      const scoreAdd = Math.round((120 + state.combo * 38) * wordCritBonus * heroBonus * modeBonus);
      state.blitzScore += scoreAdd;
      shockwaves.push({
        x: target.x,
        y: target.y,
        radius: 18,
        maxRadius: 180,
        color: 'rainbow',
        life: 0.35,
        maxLife: 0.35,
      });
      spawnPopup(target.x, target.y - 58, `+${scoreAdd} 分!`, '#FACC15', 1.2);
    }

    applyVampOnWord();
    onWordMasteredReward(target.x, target.y, false);
    recordWordResult(state.bountyWord?.id, true);

    playComboAudio(state.combo);
    spawnPopup(target.x, target.y - 36, `✨ ${target.word.en}!`, '#FFC312', 1.25);
    if (state.combo >= 2) {
      spawnPopup(hero.x, hero.y - 54, `COMBO ×${state.combo}!`, '#84CC16', 1.15);
    }

    callbacks.onCorrectFeedback?.({
      word: state.bountyWord,
      combo: state.combo,
      woodGain,
      crystalGain,
      blitzScore: state.blitzScore,
    });

    for (const old of dayTargets) {
      if (old.id !== target.id) {
        spawnParticles(old.x, old.y, 6, ['#E2E8F0', '#BAE6FD'], 40, 110, 4);
      }
    }
    spawnDayTargetsForBounty();

    const threshold = currentMode === 'blitz' ? 3 : 4;
    if (state.perkAnswerCounter >= threshold) {
      state.perkAnswerCounter = 0;
      triggerPerkChoice(currentMode === 'blitz' ? 'blitz_words' : 'day_words');
    }
  }

  function handleWrongTargetHit(target) {
    const dx = hero.x - target.x;
    const dy = hero.y - target.y;
    const d = Math.hypot(dx, dy) || 1;
    const clamped = clampToIsland(hero.x + (dx / d) * 46, hero.y + (dy / d) * 46, hero.radius);
    hero.x = clamped.x;
    hero.y = clamped.y;

    if (hero.hp > 1) {
      hero.hp = Math.max(1, hero.hp - 6);
    }
    hero.flashTimer = 0.28;
    applySquash(hero, 0.8, 1.24, -hero.facing * 0.12);
    state.combo = 0;

    target.stunTimer = 1.0;
    target.hp = target.maxHp;
    target.flashTimer = 0.35;
    applySquash(target, 0.78, 1.26);

    recordWordResult(state.bountyWord?.id, false);

    safeSfx('error', { volume: 0.65 });
    try {
      audio?.speakWord?.(state.bountyWord.en);
    } catch {
      // ignore
    }

    if (resolvedQuestionMode === 'phonics' && phonicsState) {
      phonicsState.stepMisses = (phonicsState.stepMisses || 0) + 1;
      callbacks.onBountyChange?.({
        word: state.bountyWord,
        mode: resolvedQuestionMode,
        phonics: { ...phonicsState, steps: [...phonicsState.steps] },
      });
    }

    addShake(4);
    spawnParticles(target.x, target.y, 10, ['#FB7185', '#FDE047', '#CBD5E1'], 60, 180, 5);
    const tipTxt =
      resolvedQuestionMode === 'phonics' && phonicsState
        ? `再听发音拼第 ${phonicsState.stepIdx + 1} 段`
        : resolvedQuestionMode === 'choose_meaning'
          ? `意思是 ${shortZhText(state.bountyWord?.zh, 8)}`
          : `是 ${state.bountyWord?.en || ''}`;
    spawnPopup(hero.x, hero.y - 46, `-6 HP · ${tipTxt}`, '#FB7185', 1.1);

    callbacks.onWrongFeedback?.({
      targetWord: target.word,
      targetLabel: target.labelText || target.word?.en || '',
      expectedWord: state.bountyWord,
      mode: resolvedQuestionMode,
      stepIdx: phonicsState ? phonicsState.stepIdx : -1,
    });
    emitStateChange(true);
  }

  function damageDayTarget(target, dmg) {
    if (!target || target.stunTimer > 0 || target.hp <= 0) return;
    target.hp -= dmg;
    target.flashTimer = 0.12;
    target.wobbleTimer = 0.22;
    applySquash(target, 0.82, 1.22, randRange(-0.1, 0.1));
    spawnParticles(target.x, target.y - 10, 6, INK_PALETTE, 50, 160, 4);
    spawnPopup(target.x + randRange(-14, 14), target.y - 24, `-${Math.round(dmg)}`, '#FFFFFF', 0.9);
    safeSfx('impact', { volume: 0.45, rate: randRange(0.95, 1.15) });

    if (target.hp <= 0) {
      if (target.isCorrect) {
        handleCorrectTargetBroken(target);
      } else {
        handleWrongTargetHit(target);
      }
    }
  }

  function triggerCrateReward(crate) {
    const wordCritBonus = 1 + 0.3 * getPerkStack('word_crit');
    const woodBonus = Math.round(10 * wordCritBonus);
    const crystalBonus = Math.round(10 * wordCritBonus);
    state.wood += woodBonus;
    state.crystal += crystalBonus;
    spawnLootBurst(crate.x, crate.y, 6, 6);

    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.ultCharge = Math.min(100, state.ultCharge + 24);
    state.wordsLearnedCount += 1;
    if (state.bountyWord?.en) state.recentMasteredWord = state.bountyWord.en;
    applyVampOnWord();
    onWordMasteredReward(crate.x, crate.y, true);
    recordWordResult(state.bountyWord?.id, true);

    // 击破单词金宝箱震碎场上词盾护法护盾
    let brokeAnyShield = false;
    for (const e of enemies) {
      if (e.type === 'shield_brute' && !e.shieldBroken && e.hp > 0) {
        e.shieldBroken = true;
        brokeAnyShield = true;
        spawnParticles(e.x, e.y - 6, 14, ['#38BDF8', '#BAE6FD', '#FFFFFF'], 80, 220, 5);
        spawnPopup(e.x, e.y - 42, '🛡️ 护盾震碎!', '#38BDF8', 1.15);
      }
    }
    if (brokeAnyShield) {
      safeActionSfx('shield_break');
    }

    safeActionSfx('crate');
    playComboAudio(state.combo);
    spawnParticles(crate.x, crate.y, 26, ['#FACC15', '#38BDF8', '#F97316', '#FFFFFF'], 90, 270, 6);
    addShake(7);

    // 三大爽爆奖励随机之一（若无可选词条则退化为前两种之一）
    const hasPerksLeft = PERK_POOL.some((p) => getPerkStack(p.id) < p.maxStack);
    const roll = Math.random();
    if (roll < 0.36) {
      // 1) 全屏雷霆清怪
      safeActionSfx('lightning');
      spawnPopup(crate.x, crate.y - 44, '⚡ 全屏雷霆清怪!', '#FACC15', 1.35);
      const thunderDmg = 85 + state.wave * 15;
      const snap = [...enemies];
      for (const e of snap) {
        lightningArcs.push({
          x1: crate.x,
          y1: crate.y - 20,
          x2: e.x,
          y2: e.y - 8,
          color: '#FACC15',
          life: 0.22,
          maxLife: 0.22,
        });
        damageEnemy(e, e.type === 'boss' ? Math.round(thunderDmg * 1.4) : thunderDmg, true, { fromHero: true });
      }
      callbacks.onToast?.('⚡ 金宝箱奖励：全屏雷霆清怪！', 'success');
    } else if (roll < 0.72 || !hasPerksLeft) {
      // 2) 全场炮塔超载 8s
      state.towerOverdriveTimer = 8.0;
      safeActionSfx('upgrade');
      spawnPopup(crate.x, crate.y - 44, '🔥 全场炮塔超载 8s!', '#F97316', 1.35);
      callbacks.onToast?.('🔥 金宝箱奖励：全场炮塔超载 8 秒！', 'success');
    } else {
      // 3) 惊喜技能三选一
      spawnPopup(crate.x, crate.y - 44, '🎁 惊喜技能三选一!', '#A78BFA', 1.35);
      triggerPerkChoice('crate');
    }

    callbacks.onCorrectFeedback?.({
      word: state.bountyWord,
      combo: state.combo,
      woodGain: woodBonus,
      crystalGain: crystalBonus,
    });
  }

  function damageWordCrate(crate, dmg) {
    if (!crate || crate.stunTimer > 0 || crate.hp <= 0) return;
    crate.hp -= dmg;
    crate.flashTimer = 0.14;
    applySquash(crate, 0.8, 1.24);
    spawnParticles(crate.x, crate.y - 8, 6, ['#FACC15', '#F97316'], 50, 150, 4);
    spawnPopup(crate.x, crate.y - 26, `-${Math.round(dmg)}`, '#FACC15', 0.9);
    safeSfx('impact', { volume: 0.45, rate: 1.1 });

    if (crate.hp <= 0) {
      if (crate.isCorrect) {
        wordCrates = [];
        triggerCrateReward(crate);
        emitStateChange(true);
      } else {
        handleWrongTargetHit(crate);
      }
    }
  }

  // ---------- 8. 8 基座建造 / 升级(含 Lv3 双分支) / 修复 / 拆除 ----------
  function computePadInfo(padSlot) {
    if (!padSlot || currentMode === 'blitz') return null;
    const { pad, building } = padSlot;
    if (!building) {
      const recType = pad.hintType || 'turret';
      const cost = BUILDINGS[recType].levels[0];
      return {
        pad,
        building: null,
        recommendedType: recType,
        canBuild: state.wood >= cost.wood && state.crystal >= cost.crystal,
        canUpgrade: false,
        canRepair: false,
        canDemolish: false,
        nextCost: { wood: cost.wood, crystal: cost.crystal },
        repairCost: null,
        costsByType: {
          wall: BUILDINGS.wall.levels[0],
          turret: BUILDINGS.turret.levels[0],
          frost: BUILDINGS.frost.levels[0],
          windmill: BUILDINGS.windmill.levels[0],
          mortar: BUILDINGS.mortar.levels[0],
        },
      };
    }

    const cfg = BUILDINGS[building.type];
    const currLv = cfg.levels[building.level - 1];
    const nextLv = building.level < 3 ? cfg.levels[building.level] : null;
    const needsRepair = building.hp < building.maxHp;
    const repairCost = needsRepair
      ? {
          wood: Math.max(2, Math.round(currLv.wood * 0.25)),
          crystal: currLv.crystal > 0 ? Math.max(1, Math.round(currLv.crystal * 0.2)) : 0,
        }
      : null;

    return {
      pad,
      building: { ...building },
      recommendedType: building.type,
      canBuild: false,
      canUpgrade: Boolean(nextLv && state.wood >= nextLv.wood && state.crystal >= nextLv.crystal),
      canRepair: Boolean(
        repairCost && state.wood >= repairCost.wood && state.crystal >= repairCost.crystal,
      ),
      canDemolish: true,
      refundWood: Math.floor((building.investedWood || currLv.wood) * 0.7),
      refundCrystal: Math.floor((building.investedCrystal || currLv.crystal) * 0.7),
      branches: building.level === 2 && cfg.branches ? cfg.branches : null,
      nextCost: nextLv ? { wood: nextLv.wood, crystal: nextLv.crystal } : null,
      repairCost,
    };
  }

  function updateActivePad(forceEmit = false) {
    if (currentMode === 'blitz') {
      activePad = null;
      if (state.lastPadSignature !== 'none') {
        state.lastPadSignature = 'none';
        callbacks.onPadNear?.(null);
      }
      return;
    }

    let closest = null;
    let bestD2 = 85 * 85;
    for (const slot of pads) {
      const d2 = dist2(hero.x, hero.y, slot.pad.x, slot.pad.y);
      if (d2 <= bestD2) {
        bestD2 = d2;
        closest = slot;
      }
    }
    activePad = closest;
    const info = computePadInfo(activePad);
    const sig = info
      ? `${info.pad.id}:${info.building ? `${info.building.type}-${info.building.level}-${info.building.branchId || ''}-${Math.round(info.building.hp)}` : 'empty'}:${state.wood}:${state.crystal}`
      : 'none';
    if (forceEmit || sig !== state.lastPadSignature) {
      state.lastPadSignature = sig;
      callbacks.onPadNear?.(info);
    }
  }

  function buildAtActivePad(type = 'wall') {
    if (!running || currentMode === 'blitz' || state.phase === 'victory' || state.phase === 'defeat') return false;
    if (!activePad || activePad.building) return false;
    const cfg = BUILDINGS[type];
    if (!cfg) return false;
    const lv1 = cfg.levels[0];
    if (state.wood < lv1.wood || state.crystal < lv1.crystal) {
      spawnPopup(activePad.pad.x, activePad.pad.y - 34, '资源不足!', '#FB7185', 1);
      safeSfx('error', { volume: 0.45 });
      return false;
    }

    state.wood -= lv1.wood;
    state.crystal -= lv1.crystal;
    state.buildingsBuilt += 1;

    const thornStack = getPerkStack('thorn_wall');
    const hpBonus = type === 'wall' ? 1 + 0.25 * thornStack : 1;
    const maxHp = Math.round(lv1.hp * hpBonus);
    const towerMaxE = getTowerMaxEnergy();

    activePad.building = {
      type,
      level: 1,
      hp: maxHp,
      maxHp,
      energy: type === 'turret' || type === 'frost' || type === 'mortar' ? towerMaxE : 100,
      maxEnergy: type === 'turret' || type === 'frost' || type === 'mortar' ? towerMaxE : 100,
      investedWood: lv1.wood,
      investedCrystal: lv1.crystal,
      cooldown: type === 'windmill' ? lv1.rate * 0.4 : 0.15,
      enchantWord: '',
      branchId: null,
      branchName: '',
      aimAngle: 0,
      idlePhase: randRange(0, Math.PI * 2),
      recoil: 0,
      spinAngle: 0,
      muzzleFlashTimer: 0,
      flashTimer: 0,
      squashX: 0.78,
      squashY: 1.28,
      tilt: 0,
    };

    safeActionSfx('build');
    safeSfx('support', { volume: 0.72 });
    spawnParticles(activePad.pad.x, activePad.pad.y, 14, ['#FFC312', cfg.accent, '#FFFFFF'], 60, 190, 5);
    spawnPopup(activePad.pad.x, activePad.pad.y - 36, `建造 ${cfg.name}!`, '#FFC312', 1.1);
    updateActivePad(true);
    emitStateChange(true);
    return true;
  }

  function upgradeActivePad(branchId) {
    if (!running || currentMode === 'blitz' || !activePad || !activePad.building) return false;
    const b = activePad.building;
    if (b.level >= 3) return false;
    const cfg = BUILDINGS[b.type];
    const nextLv = cfg.levels[b.level];
    if (state.wood < nextLv.wood || state.crystal < nextLv.crystal) {
      spawnPopup(activePad.pad.x, activePad.pad.y - 34, '升级资源不足!', '#FB7185', 1);
      safeSfx('error', { volume: 0.45 });
      return false;
    }

    state.wood -= nextLv.wood;
    state.crystal -= nextLv.crystal;
    b.investedWood = (b.investedWood || 0) + nextLv.wood;
    b.investedCrystal = (b.investedCrystal || 0) + nextLv.crystal;
    b.level += 1;

    const thornStack = getPerkStack('thorn_wall');
    const hpBonus = b.type === 'wall' ? 1 + 0.25 * thornStack : 1;
    b.maxHp = Math.round(nextLv.hp * hpBonus);
    b.hp = b.maxHp;
    if (b.type === 'turret' || b.type === 'frost' || b.type === 'mortar') {
      b.maxEnergy = getTowerMaxEnergy();
      b.energy = b.maxEnergy;
    }
    applySquash(b, 0.78, 1.28);

    if (b.level === 3) {
      b.enchantWord = state.recentMasteredWord || state.bountyWord?.en || 'knight';
      if (cfg.branches) {
        const branchKeys = Object.keys(cfg.branches);
        const chosen = branchId && cfg.branches[branchId] ? branchId : branchKeys[0];
        b.branchId = chosen;
        b.branchName = cfg.branches[chosen]?.name || '';
      }
    }

    safeActionSfx('upgrade');
    safeSfx('support', { volume: 0.85, rate: 1.15 });
    spawnParticles(activePad.pad.x, activePad.pad.y, 18, ['#FFC312', '#38BDF8', '#84CC16'], 70, 220, 6);
    const label =
      b.level === 3
        ? b.branchName
          ? `✨ ${b.branchName}!`
          : `✨ Lv.3 ${b.enchantWord}!`
        : `⬆️ Lv.${b.level}!`;
    spawnPopup(activePad.pad.x, activePad.pad.y - 40, label, '#FFC312', 1.15);
    updateActivePad(true);
    emitStateChange(true);
    return true;
  }

  function repairActivePad() {
    if (!running || currentMode === 'blitz' || !activePad || !activePad.building) return false;
    const info = computePadInfo(activePad);
    if (!info?.repairCost) return false;
    if (state.wood < info.repairCost.wood || state.crystal < info.repairCost.crystal) {
      spawnPopup(activePad.pad.x, activePad.pad.y - 34, '修复资源不足!', '#FB7185', 1);
      safeSfx('error', { volume: 0.45 });
      return false;
    }

    state.wood -= info.repairCost.wood;
    state.crystal -= info.repairCost.crystal;
    activePad.building.hp = activePad.building.maxHp;
    applySquash(activePad.building, 0.86, 1.18);

    safeSfx('support', { volume: 0.65, rate: 1.25 });
    spawnParticles(activePad.pad.x, activePad.pad.y, 10, ['#84CC16', '#FFFFFF'], 50, 150, 5);
    spawnPopup(activePad.pad.x, activePad.pad.y - 34, '🛠️ 已修复!', '#84CC16', 1.05);
    updateActivePad(true);
    emitStateChange(true);
    return true;
  }

  function demolishActivePad() {
    if (!running || currentMode === 'blitz' || !activePad || !activePad.building) return false;
    const b = activePad.building;
    const cfg = BUILDINGS[b.type];
    const fallbackLv = cfg?.levels?.[b.level - 1] || { wood: 10, crystal: 0 };
    const investedWood = b.investedWood ?? fallbackLv.wood;
    const investedCrystal = b.investedCrystal ?? fallbackLv.crystal;
    const refundWood = Math.floor(investedWood * 0.7);
    const refundCrystal = Math.floor(investedCrystal * 0.7);

    state.wood += refundWood;
    state.crystal += refundCrystal;
    activePad.building = null;

    safeActionSfx('sell');
    spawnParticles(activePad.pad.x, activePad.pad.y, 18, ['#FACC15', '#F97316', '#FFFFFF'], 70, 210, 5.5);
    spawnPopup(
      activePad.pad.x,
      activePad.pad.y - 38,
      `♻️ 拆除 +${refundWood}木${refundCrystal > 0 ? ` +${refundCrystal}晶` : ''}`,
      '#FACC15',
      1.15,
    );
    updateActivePad(true);
    emitStateChange(true);
    return true;
  }

  function smartInteractActivePad() {
    if (!activePad || currentMode === 'blitz') return false;
    if (!activePad.building) {
      return buildAtActivePad(activePad.pad.hintType || 'turret');
    }
    const b = activePad.building;
    if (b.hp < b.maxHp * 0.7 || b.level >= 3) {
      if (repairActivePad()) return true;
    }
    if (b.level < 3 && upgradeActivePad()) return true;
    return repairActivePad();
  }

  // ---------- 9. 夜晚刷怪、Boss 与 3 模式昼夜流转 ----------
  function spawnEnemy(type, xOverride, yOverride) {
    const arch = ENEMY_ARCHETYPES[type] || ENEMY_ARCHETYPES.slime;
    let sx = xOverride;
    let sy = yOverride;
    if (typeof sx !== 'number' || typeof sy !== 'number') {
      const m = WORLD_CONFIG.coastMargin + 26;
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        sx = randRange(m + 200, WORLD_CONFIG.width - m - 200);
        sy = m;
      } else if (edge === 1) {
        sx = randRange(m + 200, WORLD_CONFIG.width - m - 200);
        sy = WORLD_CONFIG.height - m;
      } else if (edge === 2) {
        sx = m;
        sy = randRange(m + 140, WORLD_CONFIG.height - m - 140);
      } else {
        sx = WORLD_CONFIG.width - m;
        sy = randRange(m + 140, WORLD_CONFIG.height - m - 140);
      }
    }

    const waveScale =
      currentMode === 'endless'
        ? 1 + 0.34 * (state.wave - 1) + 0.055 * (state.wave - 1) * (state.wave - 1)
        : 1 + (state.day - 1) * 0.16;
    const blitzMult = currentMode === 'blitz' ? 0.55 : 1;
    const hpMult = (currentDiff.enemyHpMult || 1) * waveScale * blitzMult;
    const dmgMult =
      (currentDiff.enemyDmgMult || 1) *
      (currentMode === 'endless' ? 1 + (state.wave - 1) * 0.12 : 1);
    const maxHp = Math.max(12, Math.round(arch.hp * hpMult));

    enemies.push({
      id: nextEntityId++,
      type: arch.id,
      name: arch.name,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      facingLeft: sx >= base.x,
      radius: arch.radius,
      hp: maxHp,
      maxHp,
      speed: currentMode === 'blitz' ? arch.speed * 1.15 : arch.speed,
      dmg: Math.round(arch.dmg * dmgMult),
      attackRate: arch.attackRate,
      attackCooldown: randRange(0.2, 0.7),
      range: arch.range,
      woodDrop: arch.woodDrop,
      crystalDrop: arch.crystalDrop,
      shieldBroken: false,
      hitTimer: 0,
      flashTimer: 0,
      slowTimer: 0,
      slowFactor: 0,
      freezeTimer: 0,
      animTime: randRange(0, 3),
      slamTimer: 4.5,
      slamCharge: 0,
      summonTimer: 6.5,
      squashX: 1,
      squashY: 1,
      tilt: 0,
    });
  }

  function enterNightPhase() {
    autoCollectAllLoot();
    dayTargets = [];
    wordCrates = [];
    lockedTarget = null;
    state.phase = 'night';
    state.phaseTimer = currentMode === 'endless' ? 28 : currentDiff.nightSec;
    waveCtrl.spawnTimer = 0.6;
    const waveIdx = currentMode === 'endless' ? state.wave : state.day;
    waveCtrl.spawnInterval = Math.max(0.65, 2.15 - (waveIdx - 1) * 0.25);
    waveCtrl.spawnedCount = 0;
    waveCtrl.bossSpawned = false;
    waveCtrl.bossDefeated = false;
    waveCtrl.crateTimer = 4.5 * Math.pow(0.7, getPerkStack('lucky_crate'));

    for (const slot of pads) {
      if (slot.building) {
        slot.building.hp = Math.min(slot.building.maxHp, slot.building.hp + Math.round(slot.building.maxHp * 0.2));
      }
    }

    const isBossWave =
      (currentMode === 'classic' && state.day === 3) ||
      (currentMode === 'endless' && state.wave % 3 === 0);

    safeActionSfx('night_horn');
    try {
      audio?.setBgmPhase?.(isBossWave ? 'boss' : 'night');
    } catch {
      // ignore
    }

    callbacks.onPhaseBanner?.({
      day: state.day,
      wave: state.wave,
      mode: currentMode,
      phase: 'night',
      title: isBossWave
        ? currentMode === 'endless'
          ? `第 ${state.wave} 波 · 强化大魔王降临！`
          : '第 3 夜 · 墨水大魔王来袭！'
        : currentMode === 'endless'
          ? `第 ${state.wave} 波 · 无尽怪潮来袭！`
          : `第 ${state.day} 夜 · 守护小鱼基地！`,
      subtitle: isBossWave ? '击破大魔王并打爆空投金宝箱！' : '防御塔已自动点亮，打爆单词金宝箱有惊喜！',
    });
    emitStateChange(true);
  }

  function enterDayPhase(dayNum, { triggerPerks = false } = {}) {
    state.day = dayNum;
    state.wave = dayNum;
    state.phase = 'day';
    state.dayWordsCorrect = 0;
    state.phaseTimer = currentMode === 'endless' ? 18 : currentDiff.daySec;
    enemies = [];
    wordCrates = [];
    projectiles = projectiles.filter((p) => p.fromHero);

    // 守夜成功时，完好风车额外产金奖励
    let windmillWood = 0;
    let windmillCrystal = 0;
    const ocBonus = 1 + 0.25 * getPerkStack('tower_overclock');
    for (const slot of pads) {
      const b = slot.building;
      if (b && b.type === 'windmill') {
        const lv = BUILDINGS.windmill.levels[b.level - 1];
        windmillWood += Math.round((lv.incomeWood || 8) * ocBonus);
        windmillCrystal += Math.round((lv.incomeCrystal || 6) * ocBonus);
      }
    }
    if (windmillWood > 0 || windmillCrystal > 0) {
      state.wood += windmillWood;
      state.crystal += windmillCrystal;
      safeActionSfx('windmill');
      spawnPopup(base.x, base.y - 105, `🎡 风车分红 +${windmillWood}木 +${windmillCrystal}晶`, '#84CC16', 1.2);
    }

    if (!hero.isDead) {
      hero.hp = Math.min(hero.maxHp, hero.hp + 25);
    } else {
      hero.isDead = false;
      hero.respawnTimer = 0;
      hero.hp = hero.maxHp;
    }

    spawnDayTargetsForBounty();
    safeActionSfx('day_chime');
    try {
      audio?.setBgmPhase?.('day');
    } catch {
      // ignore
    }
    callbacks.onPhaseBanner?.({
      day: state.day,
      wave: state.wave,
      mode: currentMode,
      phase: 'day',
      title: currentMode === 'endless' ? `第 ${state.wave} 波整备 · 18s` : `第 ${state.day} 天 · 阳光收集时刻`,
      subtitle: '砍对悬赏单词树/矿石攒资源，建造风车或升级炮塔！',
    });
    emitStateChange(true);

    if (triggerPerks) {
      triggerPerkChoice('night_clear');
    }
  }

  function finishGame(victory) {
    state.phase = victory ? 'victory' : 'defeat';
    running = false;
    paused = false;
    safeSfx(victory ? 'success' : 'failure', { volume: 0.85 });
    try {
      audio?.setBgmPhase?.('day');
    } catch {
      // ignore
    }
    callbacks.onGameOver?.({
      victory,
      mode: currentMode,
      weaponId: currentWeaponId,
      day: state.day,
      waveReached: state.wave,
      blitzScore: state.blitzScore,
      kills: state.kills,
      wordsLearnedCount: state.wordsLearnedCount,
      maxCombo: state.maxCombo,
      buildingsBuilt: state.buildingsBuilt,
      baseHp: Math.max(0, Math.round(base.hp)),
    });
    emitStateChange(true);
  }

  // ---------- 10. 4 把差异化主角武器、连击暴击、翻滚新星 / 彩虹大招 ----------
  function findAutoAimTarget() {
    const weapon = getWeaponConfig();
    const maxR = Math.max(WORLD_CONFIG.heroRange, weapon.range || 320);
    const maxD2 = maxR * maxR;
    let best = null;
    let bestD2 = maxD2;

    if (state.phase === 'day' || state.phase === 'blitz') {
      for (const t of dayTargets) {
        if (t.hp <= 0 || t.stunTimer > 0) continue;
        const d2 = dist2(hero.x, hero.y, t.x, t.y);
        if (d2 <= bestD2) {
          bestD2 = d2;
          best = t;
        }
      }
      if (!best && state.phase === 'blitz') {
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          const d2 = dist2(hero.x, hero.y, e.x, e.y);
          if (d2 <= bestD2) {
            bestD2 = d2;
            best = e;
          }
        }
      }
    } else if (state.phase === 'night') {
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const d2 = dist2(hero.x, hero.y, e.x, e.y);
        if (d2 <= bestD2) {
          bestD2 = d2;
          best = e;
        }
      }
      if (!best) {
        for (const c of wordCrates) {
          if (c.hp <= 0 || c.stunTimer > 0) continue;
          const d2 = dist2(hero.x, hero.y, c.x, c.y);
          if (d2 <= bestD2) {
            bestD2 = d2;
            best = c;
          }
        }
      }
    }
    return best;
  }

  function rollHeroDamage(baseDmg) {
    const heroCritBonus = currentHeroId === 'star_deer' ? 0.18 : 0;
    const critChance = heroCritBonus + 0.2 * getPerkStack('word_crit');
    const isCrit = critChance > 0 && Math.random() < critChance;
    return {
      dmg: isCrit ? Math.round(baseDmg * 1.75) : Math.round(baseDmg),
      isCrit,
    };
  }

  function applyHitToGenericEntity(ent, dmg, isCrit = false, opts = {}) {
    if (!ent) return;
    if (wordCrates.includes(ent)) {
      damageWordCrate(ent, dmg);
    } else if (dayTargets.includes(ent)) {
      damageDayTarget(ent, dmg);
    } else if (enemies.includes(ent)) {
      damageEnemy(ent, dmg, isCrit, opts);
    }
  }

  function triggerChainLightningFrom(originX, originY, hitFirstEntity, jumpCount, chainDmg, color = '#38BDF8', opts = {}) {
    if (jumpCount <= 0) return;
    const pool = [
      ...enemies.filter((e) => e.hp > 0 && e !== hitFirstEntity),
      ...(wordCrates.length > 0 ? wordCrates.filter((c) => c.hp > 0 && c !== hitFirstEntity && c.isCorrect) : []),
    ];
    let curX = originX;
    let curY = originY;
    const visited = new Set([hitFirstEntity]);

    for (let j = 0; j < jumpCount; j++) {
      let next = null;
      let bestD2 = 250 * 250;
      for (const cand of pool) {
        if (visited.has(cand) || cand.hp <= 0) continue;
        const d2 = dist2(curX, curY, cand.x, cand.y);
        if (d2 <= bestD2) {
          bestD2 = d2;
          next = cand;
        }
      }
      if (!next) break;
      visited.add(next);
      lightningArcs.push({
        x1: curX,
        y1: curY - 6,
        x2: next.x,
        y2: next.y - 6,
        color,
        impactRing: true,
        life: 0.18,
        maxLife: 0.18,
      });
      applyHitToGenericEntity(next, chainDmg, false, opts);
      if (enemies.includes(next) && next.slowTimer > 0) {
        // 蓝黄超导爆破
        shockwaves.push({
          x: next.x,
          y: next.y,
          radius: 14,
          maxRadius: 92,
          color: 'superconduct',
          life: 0.28,
          maxLife: 0.28,
        });
        const snap = [...enemies];
        for (const o of snap) {
          if (dist2(next.x, next.y, o.x, o.y) <= (92 + o.radius) * (92 + o.radius)) {
            damageEnemy(o, Math.round(chainDmg * 0.6), true, opts);
          }
        }
      }
      curX = next.x;
      curY = next.y;
    }
  }

  function fireHeroAttack() {
    if (hero.isDead || hero.fireTimer > 0 || hero.reloadTimer > 0) return;
    if (hero.ammo <= 0 && hero.overloadTimer <= 0) {
      startHeroReload();
      return;
    }

    const weapon = getWeaponConfig();
    const rapidStack = getPerkStack('rapid_fire');
    const multishotStack = getPerkStack('multishot');
    const homingStack = getPerkStack('homing');
    const overloadFireMult = hero.overloadTimer > 0 ? 1.35 : 1;
    const fishComboFireMult = currentHeroId === 'fish_captain' && state.combo >= 3 ? 1.15 : 1;

    hero.fireTimer = weapon.fireInterval / ((1 + 0.25 * rapidStack) * overloadFireMult * fishComboFireMult);
    hero.actionTimer = 0.22;
    hero.weaponRecoil = 1;
    applySquash(hero, 1.18, 0.84, hero.facing * 0.08);

    const target = findAutoAimTarget();
    lockedTarget = target;
    let angle = hero.aimAngle;
    if (target) {
      angle = Math.atan2(target.y - hero.y, target.x - hero.x);
      hero.facing = target.x >= hero.x ? 1 : -1;
      hero.aimAngle = angle;
      hero.facingAngle = angle;
      hero.dir8 = get8DirIndex(angle);
    }

    const mDist = weapon.muzzleDist || 26;
    const muzzleX = hero.x + Math.cos(angle) * mDist;
    const muzzleY = hero.y - 6 + Math.sin(angle) * mDist;
    const totalShots = 1 + multishotStack;
    const multishotDmgMult = multishotStack > 0 ? 1 / (1 + 0.22 * multishotStack) : 1;
    const scaledBaseDmg = weapon.dmg * multishotDmgMult;
    const spreadStep = 0.16;

    if (currentWeaponId === 'lightning') {
      // 连锁闪电笔：笔尖直劈高亮分叉锯齿闪电链 + 落雷光环
      safeActionSfx('lightning');
      const baseChains = 2 + getPerkStack('chain_bolt') * 2;
      const candidateTargets = [];
      if (target) candidateTargets.push(target);
      else {
        lightningArcs.push({
          x1: muzzleX,
          y1: muzzleY,
          x2: muzzleX + Math.cos(angle) * weapon.range * 0.75,
          y2: muzzleY + Math.sin(angle) * weapon.range * 0.75,
          color: weapon.color,
          impactRing: true,
          life: 0.17,
          maxLife: 0.17,
        });
      }

      if (totalShots > 1) {
        const extras = [...enemies, ...dayTargets, ...wordCrates]
          .filter((x) => x && x.hp > 0 && x !== target && (x.stunTimer || 0) <= 0)
          .filter((x) => dist2(hero.x, hero.y, x.x, x.y) <= weapon.range * weapon.range)
          .slice(0, totalShots - 1);
        candidateTargets.push(...extras);
      }

      for (const mainT of candidateTargets) {
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        lightningArcs.push({
          x1: muzzleX,
          y1: muzzleY,
          x2: mainT.x,
          y2: mainT.y - 6,
          color: '#38BDF8',
          impactRing: true,
          life: 0.2,
          maxLife: 0.2,
        });
        applyHitToGenericEntity(mainT, dmg, isCrit, { fromHero: true });
        if (enemies.includes(mainT) && (mainT.slowTimer > 0 || mainT.freezeTimer > 0)) {
          shockwaves.push({
            x: mainT.x,
            y: mainT.y,
            radius: 16,
            maxRadius: 98,
            color: 'superconduct',
            life: 0.3,
            maxLife: 0.3,
          });
          spawnPopup(mainT.x, mainT.y - 42, '⚡ 超导爆破!', '#FACC15', 1.05);
          for (const o of [...enemies]) {
            if (dist2(mainT.x, mainT.y, o.x, o.y) <= (98 + o.radius) * (98 + o.radius)) {
              damageEnemy(o, Math.round(dmg * 0.65), true, { fromHero: true });
            }
          }
        }
        triggerChainLightningFrom(mainT.x, mainT.y, mainT, baseChains, Math.round(dmg * 0.7), '#FACC15', { fromHero: true });
      }
    } else if (currentWeaponId === 'prism_laser') {
      // 彩虹棱镜枪：瞬发贯穿炫彩激光束 + 折射 2 枚追踪星点
      safeActionSfx('prism');
      const beamLen = weapon.range;
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const bx2 = muzzleX + Math.cos(a) * beamLen;
        const by2 = muzzleY + Math.sin(a) * beamLen;
        laserBeams.push({
          x1: muzzleX,
          y1: muzzleY,
          x2: bx2,
          y2: by2,
          color: '#EC4899',
          rainbow: true,
          life: 0.18,
          maxLife: 0.18,
        });
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        const allCands = [...enemies, ...dayTargets.filter((t) => t.stunTimer <= 0), ...wordCrates.filter((c) => c.stunTimer <= 0)];
        let hitFirst = null;
        for (const ent of allCands) {
          if (!ent || ent.hp <= 0) continue;
          const rx = ent.x - muzzleX;
          const ry = ent.y - muzzleY;
          const proj = rx * ux + ry * uy;
          if (proj >= -10 && proj <= beamLen) {
            const perp = Math.abs(rx * -uy + ry * ux);
            if (perp <= (ent.radius || 24) + 14) {
              const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
              applyHitToGenericEntity(ent, dmg, isCrit, { fromHero: true });
              if (!hitFirst) hitFirst = ent;
            }
          }
        }
        if (hitFirst) {
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const ra = a + (rIdx === 0 ? 0.55 : -0.55);
            projectiles.push({
              id: nextEntityId++,
              fromHero: true,
              kind: 'ink_bubble',
              x: hitFirst.x,
              y: hitFirst.y,
              vx: Math.cos(ra) * 620,
              vy: Math.sin(ra) * 620,
              speed: 620,
              radius: 7,
              dmg: Math.max(6, Math.round(scaledBaseDmg * 0.45)),
              isCrit: false,
              homing: Math.max(1, homingStack),
              splash: 0,
              color: rIdx === 0 ? '#38BDF8' : '#FACC15',
              life: 0.42,
              trail: [],
            });
          }
        }
      }
    } else if (currentWeaponId === 'bubble_shotgun') {
      // 泡泡霰弹筒：5 发扇形彩虹泡泡爆射
      safeActionSfx('shotgun');
      const pellets = (weapon.pellets || 5) + multishotStack * 2;
      const arcSpan = weapon.spreadRad || 0.52;
      slashArcs.push({ kind: 'muzzle', x: muzzleX, y: muzzleY, angle, radius: 30, life: 0.12, maxLife: 0.12 });
      for (let i = 0; i < pellets; i++) {
        const frac = pellets > 1 ? i / (pellets - 1) - 0.5 : 0;
        const a = angle + frac * arcSpan;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'ink_bubble',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          radius: 9,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: 0,
          color: INK_PALETTE[i % INK_PALETTE.length],
          life: 0.46,
          trail: [],
        });
      }
    } else if (currentWeaponId === 'star_bow') {
      // 星光穿透弓：高速直线穿透星光箭
      safeActionSfx('bow');
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'star_arrow',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          pierceLeft: weapon.pierce || 3,
          hitIds: new Set(),
          radius: 11,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: 0,
          color: '#38BDF8',
          life: 0.65,
          trail: [],
        });
      }
    } else if (currentWeaponId === 'flame_cannon') {
      // 烈焰彩墨炮：高爆火焰彩墨球 + 落地灼烧火环
      safeActionSfx('flame');
      slashArcs.push({ kind: 'muzzle', x: muzzleX, y: muzzleY, angle, radius: 32, life: 0.14, maxLife: 0.14 });
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'flame_orb',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          radius: 13,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: weapon.splash || 72,
          burnSec: weapon.burnSec || 2.5,
          color: '#F97316',
          life: 0.68,
          trail: [],
        });
      }
    } else if (currentWeaponId === 'boomerang') {
      // 回旋彩墨镖：去程+回程穿透所有目标
      safeActionSfx('boomerang');
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'boomerang',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          maxDist: weapon.range,
          traveled: 0,
          returning: false,
          spinAngle: 0,
          hitOutIds: new Set(),
          hitBackIds: new Set(),
          radius: 16,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: 0,
          color: weapon.color,
          life: 2.2,
          trail: [],
        });
      }
    } else if (currentWeaponId === 'frost_wand') {
      // 寒冰星辰杖：六角冰晶旋转法球 + 冰霜裂纹环减速
      safeActionSfx('frost');
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'frost_orb',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          spinAngle: 0,
          radius: 13,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: 95,
          slowAmt: 0.45,
          slowDur: 2.4,
          color: '#38BDF8',
          life: 0.72,
          trail: [],
        });
      }
    } else {
      // 默认 blaster：枪口迸发青橙水花小弧光 + 高速彩墨球
      try {
        if (typeof audio?.playBubbleLaunch === 'function') {
          audio.playBubbleLaunch('classic');
        } else {
          safeActionSfx('shoot');
        }
      } catch {
        safeActionSfx('shoot');
      }
      slashArcs.push({
        kind: 'muzzle',
        x: muzzleX,
        y: muzzleY,
        angle,
        radius: 26,
        life: 0.11,
        maxLife: 0.11,
      });
      spawnParticles(muzzleX, muzzleY, 5, ['#38BDF8', '#F97316', '#FFFFFF'], 90, 210, 3.2);
      const color = INK_PALETTE[(state.combo + Math.floor(worldTime * 8)) % INK_PALETTE.length];
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * spreadStep;
        const a = angle + offset;
        const { dmg, isCrit } = rollHeroDamage(scaledBaseDmg);
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'ink_bubble',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          speed: weapon.speed,
          radius: isCrit ? 11 : 9,
          dmg,
          isCrit,
          homing: homingStack > 0 ? homingStack : 0,
          splash: 0,
          color: isCrit ? '#FACC15' : color,
          life: 0.62,
          trail: [],
        });
      }
    }

    // 消耗弹药（词能狂热状态无限弹药）
    if (hero.overloadTimer <= 0) {
      hero.ammo = Math.max(0, hero.ammo - 1);
      if (hero.ammo <= 0) {
        startHeroReload();
      }
    }

    // 近距离 <= 95px 挥出亮青月牙斩击波（近战补刀兜底）
    let slashed = false;
    if (state.phase === 'day' || state.phase === 'blitz') {
      for (const t of dayTargets) {
        if (t.hp <= 0 || t.stunTimer > 0) continue;
        if (dist2(hero.x, hero.y, t.x, t.y) <= 95 * 95) {
          slashed = true;
          damageDayTarget(t, 18);
          break;
        }
      }
      if (state.phase === 'blitz') {
        for (const e of [...enemies]) {
          if (e.hp <= 0) continue;
          if (dist2(hero.x, hero.y, e.x, e.y) <= (95 + e.radius) * (95 + e.radius)) {
            slashed = true;
            damageEnemy(e, 18, true, { fromHero: true });
          }
        }
      }
    } else if (state.phase === 'night') {
      for (const e of [...enemies]) {
        if (e.hp <= 0) continue;
        if (dist2(hero.x, hero.y, e.x, e.y) <= (95 + e.radius) * (95 + e.radius)) {
          slashed = true;
          damageEnemy(e, 18, true, { fromHero: true });
        }
      }
      if (!slashed) {
        for (const c of [...wordCrates]) {
          if (c.hp <= 0 || c.stunTimer > 0) continue;
          if (dist2(hero.x, hero.y, c.x, c.y) <= 95 * 95) {
            slashed = true;
            damageWordCrate(c, 18);
            break;
          }
        }
      }
    }

    if (slashed) {
      slashArcs.push({
        x: hero.x,
        y: hero.y - 4,
        angle,
        radius: 86,
        life: 0.18,
        maxLife: 0.18,
      });
      hitstopTimer = Math.max(hitstopTimer, 0.018);
    }
  }

  function triggerDashNovaBurst(x, y) {
    const stack = getPerkStack('dash_nova');
    if (stack <= 0) return;
    const novaR = 130 + 30 * stack;
    const novaDmg = 34 * stack;
    shockwaves.push({
      x,
      y,
      radius: 18,
      maxRadius: novaR,
      color: 'rainbow',
      life: 0.34,
      maxLife: 0.34,
    });
    spawnParticles(x, y, 16, ['#06B6D4', '#38BDF8', '#FFC312'], 80, 240, 5);
    for (const e of [...enemies]) {
      if (dist2(x, y, e.x, e.y) <= (novaR + e.radius) * (novaR + e.radius)) {
        damageEnemy(e, novaDmg, true, { fromHero: true });
      }
    }
  }

  function triggerRollOrUlt() {
    if (!running || hero.isDead || state.phase === 'victory' || state.phase === 'defeat') return false;

    if (state.ultCharge >= 100) {
      state.ultCharge = 0;
      hero.hp = Math.min(hero.maxHp, hero.hp + 15);
      hero.invulnTimer = Math.max(hero.invulnTimer, 0.85);
      hero.actionTimer = 0.35;
      applySquash(hero, 0.78, 1.28);

      shockwaves.push({
        x: hero.x,
        y: hero.y,
        radius: 24,
        maxRadius: 520,
        color: 'rainbow',
        life: 0.45,
        maxLife: 0.45,
      });

      addShake(11);
      safeActionSfx('ult');
      safeSfx('success', { volume: 0.85, rate: 1.1 });
      spawnParticles(hero.x, hero.y, 32, INK_PALETTE, 120, 380, 7);
      spawnPopup(hero.x, hero.y - 50, '🌈 彩虹潮汐! +15 HP', '#FFC312', 1.3);

      if (state.phase === 'night' || state.phase === 'blitz') {
        const snapshot = [...enemies];
        for (const e of snapshot) {
          const d = Math.hypot(e.x - hero.x, e.y - hero.y);
          if (d <= 520) {
            const dmg = e.type === 'boss' ? 160 : 120;
            damageEnemy(e, dmg, true, { fromHero: true });
            if (e.hp > 0 && e.type !== 'boss') {
              const push = clampToIsland(
                e.x + ((e.x - hero.x) / (d || 1)) * 70,
                e.y + ((e.y - hero.y) / (d || 1)) * 70,
                e.radius,
              );
              e.x = push.x;
              e.y = push.y;
            }
          }
        }
      }
      if (state.phase === 'day' || state.phase === 'blitz') {
        const correct = dayTargets.find((t) => t.isCorrect && dist2(hero.x, hero.y, t.x, t.y) <= 520 * 520);
        if (correct) damageDayTarget(correct, 999);
      } else if (state.phase === 'night') {
        const correctCrate = wordCrates.find((c) => c.isCorrect && dist2(hero.x, hero.y, c.x, c.y) <= 520 * 520);
        if (correctCrate) damageWordCrate(correctCrate, 999);
      }
      emitStateChange(true);
      return true;
    }

    if (hero.rollCooldown <= 0 && hero.rollTimer <= 0) {
      const snap = input?.getSnapshot ? input.getSnapshot(false) : { moveX: 0, moveY: 0 };
      let rx = snap.moveX || 0;
      let ry = snap.moveY || 0;
      const len = Math.hypot(rx, ry);
      if (len > 0.1) {
        rx /= len;
        ry /= len;
      } else {
        rx = Math.cos(hero.aimAngle);
        ry = Math.sin(hero.aimAngle);
      }
      hero.rollDirX = rx;
      hero.rollDirY = ry;
      hero.rollTimer = WORLD_CONFIG.heroRollDuration;
      hero.invulnTimer = WORLD_CONFIG.heroRollDuration;
      hero.rollCooldown = WORLD_CONFIG.heroRollCooldown;
      hero.actionTimer = WORLD_CONFIG.heroRollDuration;
      if (Math.abs(rx) > 0.1) hero.facing = rx >= 0 ? 1 : -1;
      applySquash(hero, 1.24, 0.78, hero.facing * 0.18);

      triggerDashNovaBurst(hero.x, hero.y);

      safeActionSfx('dash');
      spawnParticles(hero.x, hero.y + 8, 8, ['#BAE6FD', '#FFFFFF'], 40, 130, 4);
      emitStateChange(true);
      return true;
    }
    return false;
  }

  function triggerHeroTacticSkill() {
    if (!running || hero.isDead || state.phase === 'victory' || state.phase === 'defeat') return false;
    if ((hero.skillCharge || 0) < 3 || hero.skillCooldown > 0) {
      safeSfx('error', { volume: 0.45 });
      spawnPopup(hero.x, hero.y - 48, `充能中 ${hero.skillCharge || 0}/3词`, '#94A3B8', 0.95);
      return false;
    }

    const heroCfg = getHeroConfig();
    hero.skillCharge = 0;
    hero.skillCooldown = 6.0;
    hero.actionTimer = 0.36;
    applySquash(hero, 0.8, 1.26);
    safeActionSfx('tactic_skill');
    addShake(8);

    if (currentHeroId === 'bubble_knight') {
      hero.aegisTimer = 5.0;
      hero.shield = Math.max(hero.shield, hero.maxShield || 50);
      base.hp = Math.min(base.maxHp, base.hp + Math.round(base.maxHp * 0.12));
      shockwaves.push({ x: hero.x, y: hero.y, radius: 18, maxRadius: 220, color: '#38BDF8', life: 0.42, maxLife: 0.42 });
      spawnParticles(hero.x, hero.y, 24, ['#38BDF8', '#BAE6FD', '#FFFFFF'], 80, 240, 5);
      spawnPopup(hero.x, hero.y - 54, `🫧 ${heroCfg.skillName}! 5s无敌+基地回血`, '#38BDF8', 1.22);
    } else if (currentHeroId === 'spark_cat') {
      rechargeAllTowers(0.65, false);
      state.towerOverdriveTimer = Math.max(state.towerOverdriveTimer, 6.0);
      shockwaves.push({ x: hero.x, y: hero.y, radius: 18, maxRadius: 260, color: '#F97316', life: 0.42, maxLife: 0.42 });
      spawnParticles(hero.x, hero.y, 24, ['#F97316', '#FACC15', '#FFFFFF'], 90, 260, 5);
      spawnPopup(hero.x, hero.y - 54, `⚙️ ${heroCfg.skillName}! 全塔6s双倍暴走`, '#F97316', 1.22);
    } else if (currentHeroId === 'star_deer') {
      shockwaves.push({ x: hero.x, y: hero.y, radius: 22, maxRadius: 320, color: 'frost_crack', life: 0.45, maxLife: 0.45 });
      for (const e of [...enemies]) {
        if (dist2(hero.x, hero.y, e.x, e.y) <= 320 * 320) {
          e.freezeTimer = Math.max(e.freezeTimer || 0, 3.0);
          damageEnemy(e, 75, true, { fromHero: true });
        }
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const sx = hero.x + Math.cos(a) * 140;
        const sy = hero.y + Math.sin(a) * 140;
        lightningArcs.push({ x1: sx, y1: sy - 190, x2: sx, y2: sy, color: '#A855F7', impactRing: true, life: 0.25, maxLife: 0.25 });
      }
      spawnParticles(hero.x, hero.y, 28, ['#A855F7', '#38BDF8', '#FACC15'], 95, 290, 6);
      spawnPopup(hero.x, hero.y - 54, `🌠 ${heroCfg.skillName}! 冻结+星雨`, '#A855F7', 1.22);
    } else {
      // 小鱼队长：彩墨风暴 16 发环绕星弹 + 立即满弹 + 2s 无敌微闪
      hero.ammo = getHeroMaxAmmo();
      hero.reloadTimer = 0;
      hero.invulnTimer = Math.max(hero.invulnTimer, 2.0);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        projectiles.push({
          id: nextEntityId++,
          fromHero: true,
          kind: 'ink_bubble',
          x: hero.x,
          y: hero.y - 6,
          vx: Math.cos(a) * 680,
          vy: Math.sin(a) * 680,
          speed: 680,
          radius: 11,
          dmg: 42,
          isCrit: true,
          homing: 1,
          splash: 0,
          color: INK_PALETTE[k % INK_PALETTE.length],
          life: 0.72,
          trail: [],
        });
      }
      shockwaves.push({ x: hero.x, y: hero.y, radius: 18, maxRadius: 240, color: 'rainbow', life: 0.4, maxLife: 0.4 });
      spawnPopup(hero.x, hero.y - 54, `🌀 ${heroCfg.skillName}! 16星弹+满弹`, '#38BDF8', 1.22);
    }

    emitStateChange(true);
    return true;
  }

  // ---------- 11. 伤害结算（怪物/主角/建筑/基地） ----------
  function damageEnemy(e, dmg, isBig = false, opts = {}) {
    if (!e || e.hp <= 0) return;

    let finalDmg = dmg;
    if (e.type === 'shield_brute' && !e.shieldBroken && opts.fromTower) {
      const mult = ENEMY_ARCHETYPES.shield_brute?.towerDmgMult ?? 0.22;
      finalDmg = Math.max(1, Math.round(finalDmg * mult));
    }
    if (opts.fromHero && (e.type === 'shield_brute' || e.type === 'boss')) {
      const sbStack = getPerkStack('shield_breaker');
      if (sbStack > 0) {
        finalDmg = Math.round(finalDmg * (1 + 0.45 * sbStack));
      }
    }

    // 碎冰爆破词条：击中处于减速/冰冻的敌怪触发溅射
    const shatterStack = opts.fromShatter ? 0 : getPerkStack('shatter');
    const wasSlowed = e.slowTimer > 0 || e.freezeTimer > 0;

    e.hp -= finalDmg;
    e.hitTimer = 0.24;
    e.flashTimer = 0.1;
    applySquash(e, 0.8, 1.24, randRange(-0.14, 0.14));
    spawnParticles(e.x, e.y - 6, isBig ? 10 : 6, ['#38BDF8', '#FFC312', '#FB7185'], 60, 190, 4.5);
    spawnPopup(
      e.x + randRange(-12, 12),
      e.y - e.radius - 10,
      isBig ? `💥-${Math.round(finalDmg)}` : `-${Math.round(finalDmg)}`,
      isBig ? '#FFC312' : '#FFFFFF',
      isBig ? 1.15 : 0.95,
    );
    safeSfx('impact', { volume: 0.45, rate: randRange(0.92, 1.15) });

    if (shatterStack > 0 && wasSlowed) {
      const shatterR = 85 + 20 * shatterStack;
      const shatterDmg = Math.round(finalDmg * 0.6 * shatterStack);
      shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 14,
        maxRadius: shatterR,
        color: '#38BDF8',
        life: 0.26,
        maxLife: 0.26,
      });
      spawnParticles(e.x, e.y, 10, ['#BAE6FD', '#38BDF8', '#FFFFFF'], 70, 200, 4.5);
      for (const other of [...enemies]) {
        if (other !== e && other.hp > 0 && dist2(e.x, e.y, other.x, other.y) <= (shatterR + other.radius) * (shatterR + other.radius)) {
          damageEnemy(other, shatterDmg, false, {
            fromShatter: true,
            fromHero: opts.fromHero,
            fromTower: opts.fromTower,
          });
        }
      }
    }

    if (e.hp <= 0) {
      const idx = enemies.indexOf(e);
      if (idx !== -1) enemies.splice(idx, 1);

      state.kills += 1;
      state.ultCharge = Math.min(100, state.ultCharge + (e.type === 'boss' ? 40 : 10));

      if (currentMode === 'blitz') {
        state.blitzScore += 25 + state.combo * 5;
      } else {
        const woodDrop = e.woodDrop || 3;
        const crystalDrop = e.crystalDrop || 2;
        spawnLootBurst(e.x, e.y, woodDrop, crystalDrop);
      }

      // 战意续航词条：每连击消灭 6 怪回血
      const vampStack = getPerkStack('vamp_combo');
      if (vampStack > 0) {
        state.vampKillCounter += 1;
        if (state.vampKillCounter >= 6) {
          state.vampKillCounter = 0;
          if (!hero.isDead) hero.hp = Math.min(hero.maxHp, hero.hp + 8 * vampStack);
          base.hp = Math.min(base.maxHp, base.hp + 15 * vampStack);
          spawnPopup(hero.x, hero.y - 68, `💖 战意续航 +${8 * vampStack}HP`, '#F43F5E', 1);
        }
      }

      spawnParticles(e.x, e.y, e.type === 'boss' ? 38 : 16, INK_PALETTE, 80, 280, e.type === 'boss' ? 8 : 5.5);
      addShake(e.type === 'boss' ? 14 : 4);
      if (isBig) hitstopTimer = Math.max(hitstopTimer, 0.02);

      if (e.type === 'boss') {
        const otherBossAlive = enemies.some((other) => other.type === 'boss' && other.hp > 0);
        if (!otherBossAlive) {
          waveCtrl.bossDefeated = true;
        }
        spawnPopup(e.x, e.y - 50, '🎉 击败墨水大魔王!', '#FFC312', 1.4);
      }
      if (
        currentMode === 'classic' &&
        state.day >= WORLD_CONFIG.totalDays &&
        state.phase === 'night' &&
        waveCtrl.bossSpawned &&
        waveCtrl.bossDefeated &&
        enemies.length === 0
      ) {
        finishGame(true);
        return;
      }
      emitStateChange(true);
    }
  }

  function damageHero(dmg) {
    if (hero.isDead || hero.invulnTimer > 0 || hero.aegisTimer > 0) return;
    let rem = dmg;
    if (hero.shield > 0) {
      const absorbed = Math.min(hero.shield, rem);
      hero.shield -= absorbed;
      rem -= absorbed;
      if (absorbed > 0) {
        spawnPopup(hero.x, hero.y - 52, `🛡️-${Math.round(absorbed)}`, '#38BDF8', 0.95);
      }
    }
    if (rem > 0) {
      hero.hp = Math.max(0, hero.hp - rem);
      spawnPopup(hero.x, hero.y - 40, `-${Math.round(rem)}`, '#EF4444', 1.05);
    }
    hero.flashTimer = 0.2;
    hero.invulnTimer = 0.35;
    applySquash(hero, 0.8, 1.24, -hero.facing * 0.14);
    addShake(5);
    safeSfx('hurt', { volume: 0.65 });

    if (hero.hp <= 0) {
      hero.isDead = true;
      hero.respawnTimer = WORLD_CONFIG.heroRespawnSec;
      hero.x = base.x;
      hero.y = base.y + 96;
      spawnParticles(hero.x, hero.y, 16, ['#38BDF8', '#FFFFFF', '#FFC312'], 60, 180, 5);
      spawnPopup(hero.x, hero.y - 50, '回泉水复活中...', '#38BDF8', 1.15);
    }
    emitStateChange(true);
  }

  function damageBuildingOrBase(target, dmg, attacker = null) {
    const thornStack = getPerkStack('thorn_wall');
    if (target === base) {
      base.hp = Math.max(0, base.hp - dmg);
      base.flashTimer = 0.14;
      applySquash(base, 0.9, 1.12);
      spawnParticles(base.x + randRange(-30, 30), base.y + randRange(-20, 20), 6, ['#FB7185', '#FDE047'], 50, 140, 4);
      if (thornStack > 0 && attacker && attacker.hp > 0) {
        damageEnemy(attacker, 16 * thornStack, false);
      }
      if (base.hp <= 0 && state.phase !== 'defeat' && state.phase !== 'victory') {
        // 无尽模式下基地被破结算 victory: true + waveReached，经典模式结算 defeat
        finishGame(currentMode === 'endless');
      }
      emitStateChange(true);
      return;
    }

    const slot = pads.find((p) => p.building === target);
    if (!slot) return;
    target.hp -= dmg;
    target.flashTimer = 0.12;
    applySquash(target, 0.84, 1.18);
    spawnParticles(slot.pad.x, slot.pad.y, 5, ['#FDBA74', '#94A3B8'], 40, 130, 4);

    if (thornStack > 0 && target.type === 'wall' && attacker && attacker.hp > 0) {
      damageEnemy(attacker, 16 * thornStack, false);
    }

    if (target.hp <= 0) {
      spawnParticles(slot.pad.x, slot.pad.y, 18, ['#F97316', '#CBD5E1', '#FFFFFF'], 70, 220, 6);
      spawnPopup(slot.pad.x, slot.pad.y - 30, '建筑损毁!', '#FB7185', 1.05);
      slot.building = null;
      updateActivePad(true);
      emitStateChange(true);
    }
  }

  // ---------- 12. 碰撞分离与帧更新 ----------
  function pushOutOfSolid(entityX, entityY, entityR, solidX, solidY, solidR) {
    const dx = entityX - solidX;
    const dy = entityY - solidY;
    const minDist = entityR + solidR;
    const d2 = dx * dx + dy * dy;
    if (d2 < minDist * minDist && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      const push = minDist - d;
      return { x: entityX + (dx / d) * push, y: entityY + (dy / d) * push };
    }
    return { x: entityX, y: entityY };
  }

  function updateWindmillsAndTowers(dt, canAttackEnemies) {
    const ocStack = getPerkStack('tower_overclock');
    const sparkHeroBonus = currentHeroId === 'spark_cat' ? 1.2 : 1.0;
    const sparkEnergyMult = currentHeroId === 'spark_cat' ? 0.75 : 1.0;
    const overdriveMult = state.towerOverdriveTimer > 0 ? 2.0 : 1.0;
    const speedMult = (1 + 0.28 * ocStack) * overdriveMult * sparkHeroBonus;
    const rangeMult = 1 + 0.18 * ocStack;

    for (const slot of pads) {
      const b = slot.building;
      if (!b) continue;
      b.flashTimer = Math.max(0, b.flashTimer - dt);
      b.muzzleFlashTimer = Math.max(0, (b.muzzleFlashTimer || 0) - dt);
      b.recoil = Math.max(0, (b.recoil || 0) - dt * 5);
      decaySquash(b, dt);

      const cfg = BUILDINGS[b.type];
      const lv = cfg.levels[b.level - 1];

      if (b.type === 'windmill') {
        b.spinAngle = (b.spinAngle || 0) + dt * (2.4 + b.level * 0.58) * overdriveMult;
        b.cooldown -= dt * speedMult;
        if (b.cooldown <= 0) {
          b.cooldown = lv.rate || 10;
          const outBonus = 1 + 0.25 * ocStack;
          const wGain = Math.round((lv.incomeWood || 8) * outBonus);
          const cGain = Math.round((lv.incomeCrystal || 6) * outBonus);
          state.wood += wGain;
          state.crystal += cGain;
          applySquash(b, 1.16, 0.86);
          safeActionSfx('windmill');
          spawnParticles(slot.pad.x, slot.pad.y - 24, 10, ['#84CC16', '#FACC15', '#38BDF8'], 50, 140, 4);
          spawnPopup(slot.pad.x, slot.pad.y - 46, `+${wGain}木 +${cGain}晶`, '#84CC16', 1.05);
          emitStateChange(true);
        }
        continue;
      }

      if (b.type === 'frost') {
        b.spinAngle = (b.spinAngle || 0) + dt * 1.9 * overdriveMult;
      }

      if (b.type === 'wall') continue;

      const isTurretOrMortar = b.type === 'turret' || b.type === 'mortar';
      const towerMaxE = getTowerMaxEnergy();
      b.maxEnergy = towerMaxE;
      if (typeof b.energy !== 'number') b.energy = towerMaxE;
      const isDormant = b.energy < 20;
      const dormantRateMult = isDormant ? 0.3 : 1.0;

      const effRange = lv.range * rangeMult;
      let bestE = null;
      if (canAttackEnemies) {
        let bestD2 = effRange * effRange;
        for (const e of enemies) {
          const d2 = dist2(slot.pad.x, slot.pad.y, e.x, e.y);
          if (d2 <= bestD2) {
            bestD2 = d2;
            bestE = e;
          }
        }
      }

      // 炮塔 360° 活体转头：有敌怪时平滑追踪转向，无敌怪或白天时柔顺警戒摆动
      if (isTurretOrMortar) {
        if (bestE) {
          const targetAng = Math.atan2(bestE.y - (slot.pad.y - 16), bestE.x - slot.pad.x);
          const diff = shortestAngleDiff(b.aimAngle || 0, targetAng);
          b.aimAngle = (b.aimAngle || 0) + clamp(diff, -9.5 * dt, 9.5 * dt);
        } else {
          const baseOutAngle = Math.atan2(slot.pad.y - WORLD_CONFIG.baseY, slot.pad.x - WORLD_CONFIG.baseX);
          const sweepTarget = baseOutAngle + Math.sin(worldTime * 1.65 + (b.idlePhase || 0)) * 0.85;
          const diff = shortestAngleDiff(b.aimAngle || 0, sweepTarget);
          b.aimAngle = (b.aimAngle || 0) + clamp(diff, -2.6 * dt, 2.6 * dt);
        }
      }

      if (!canAttackEnemies) continue;

      b.cooldown -= dt * speedMult * dormantRateMult;
      if (b.cooldown <= 0 && bestE) {
        b.cooldown = lv.rate;
        const energyCost = (lv.energyCost || 2.2) * Math.pow(0.75, getPerkStack('tower_battery')) * sparkEnergyMult;
        b.energy = Math.max(0, b.energy - energyCost);
        applySquash(b, 1.16, 0.86);
        if (b.type === 'turret') {
          const ang = Math.atan2(bestE.y - (slot.pad.y - 16), bestE.x - slot.pad.x);
          b.aimAngle = ang;
          b.recoil = 1;
          b.muzzleFlashTimer = 0.09;

          if (b.level >= 3 && b.branchId === 'sniper') {
            const beamLen = effRange * 1.25;
            const ex = slot.pad.x + Math.cos(ang) * beamLen;
            const ey = slot.pad.y - 16 + Math.sin(ang) * beamLen;
            laserBeams.push({
              x1: slot.pad.x + Math.cos(ang) * 18,
              y1: slot.pad.y - 16 + Math.sin(ang) * 18,
              x2: ex,
              y2: ey,
              color: '#38BDF8',
              life: 0.16,
              maxLife: 0.16,
            });
            safeActionSfx('lightning');
            const sniperDmg = Math.round(lv.dmg * 2.1);
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
            for (const e of [...enemies]) {
              const rx = e.x - slot.pad.x;
              const ry = e.y - (slot.pad.y - 16);
              const proj = rx * ux + ry * uy;
              if (proj >= 0 && proj <= beamLen) {
                const perp = Math.abs(rx * -uy + ry * ux);
                if (perp <= e.radius + 16) {
                  damageEnemy(e, sniperDmg, true, { fromTower: true });
                }
              }
            }
          } else if (b.level >= 3 && b.branchId === 'spread') {
            [-0.22, 0, 0.22].forEach((offset) => {
              const a = ang + offset;
              projectiles.push({
                id: nextEntityId++,
                fromHero: false,
                fromBuilding: true,
                kind: 'turret_bolt',
                x: slot.pad.x + Math.cos(a) * 20,
                y: slot.pad.y - 18 + Math.sin(a) * 20,
                vx: Math.cos(a) * 720,
                vy: Math.sin(a) * 720,
                radius: 7,
                dmg: Math.round(lv.dmg * 0.78),
                splash: lv.splash,
                color: '#FACC15',
                life: 0.78,
                trail: [],
              });
            });
          } else {
            projectiles.push({
              id: nextEntityId++,
              fromHero: false,
              fromBuilding: true,
              kind: 'turret_bolt',
              x: slot.pad.x + Math.cos(ang) * 18,
              y: slot.pad.y - 18 + Math.sin(ang) * 18,
              vx: Math.cos(ang) * 700,
              vy: Math.sin(ang) * 700,
              radius: 7,
              dmg: lv.dmg,
              splash: lv.splash,
              color: b.level >= 3 ? '#FFC312' : '#0284C7',
              life: 0.75,
              trail: [],
            });
          }
        } else if (b.type === 'mortar') {
          const ang = Math.atan2(bestE.y - (slot.pad.y - 16), bestE.x - slot.pad.x);
          b.aimAngle = ang;
          b.recoil = 1;
          b.muzzleFlashTimer = 0.12;
          safeActionSfx('mortar_launch');

          const isFirework = b.level >= 3 && b.branchId === 'firework';
          const isBreaker = b.level >= 3 && b.branchId === 'breaker';
          const shellCount = isFirework ? 3 : 1;
          for (let s = 0; s < shellCount; s++) {
            const ox = s === 0 ? 0 : randRange(-58, 58);
            const oy = s === 0 ? 0 : randRange(-58, 58);
            mortarShells.push({
              id: nextEntityId++,
              sx: slot.pad.x + Math.cos(ang) * 14,
              sy: slot.pad.y - 22 + Math.sin(ang) * 14,
              tx: bestE.x + ox,
              ty: bestE.y + oy,
              t: 0,
              dur: 0.56 + s * 0.08,
              arcH: 105,
              dmg: isFirework ? Math.round(lv.dmg * 0.65) : lv.dmg,
              splash: lv.splash || 95,
              breaker: isBreaker,
              color: isBreaker ? '#A855F7' : INK_PALETTE[(s + b.level) % INK_PALETTE.length],
            });
          }
        } else if (b.type === 'frost') {
          const isNova = b.level >= 3 && b.branchId === 'nova';
          const isStorm = b.level >= 3 && b.branchId === 'storm';
          const splashR = isNova ? Math.round(lv.splash * 1.45) : lv.splash;
          const slowAmt = isNova ? 0.72 : lv.slow;

          shockwaves.push({
            x: bestE.x,
            y: bestE.y,
            radius: 16,
            maxRadius: splashR,
            color: isStorm ? '#60A5FA' : '#38BDF8',
            life: 0.34,
            maxLife: 0.34,
          });
          const targets = [...enemies];
          for (const e of targets) {
            if (dist2(bestE.x, bestE.y, e.x, e.y) <= (splashR + e.radius) * (splashR + e.radius)) {
              e.slowTimer = isNova ? 3.0 : 2.4;
              e.slowFactor = slowAmt;
              if (isNova && e.type !== 'boss' && Math.random() < 0.35) {
                e.freezeTimer = Math.max(e.freezeTimer || 0, 1.2);
                spawnPopup(e.x, e.y - 36, '❄️ 冰冻!', '#BAE6FD', 0.9);
              }
              damageEnemy(e, lv.dmg, false, { fromTower: true });
            }
          }
          if (isStorm) {
            safeActionSfx('lightning');
            triggerChainLightningFrom(bestE.x, bestE.y, bestE, 3, Math.round(lv.dmg * 0.9), '#60A5FA', { fromTower: true });
          }
        }
      }
    }
  }

  function updateFishDrones(dt) {
    if (fishDrones.length === 0 || hero.isDead) return;
    for (let i = 0; i < fishDrones.length; i++) {
      const drone = fishDrones[i];
      const ang = worldTime * 2.5 + drone.angleOffset;
      const targetX = hero.x + Math.cos(ang) * 54;
      const targetY = hero.y - 8 + Math.sin(ang) * 42;
      drone.x += (targetX - drone.x) * Math.min(1, dt * 12);
      drone.y += (targetY - drone.y) * Math.min(1, dt * 12);
      decaySquash(drone, dt);
      drone.cooldown -= dt;

      if (drone.cooldown <= 0) {
        // 小鱼无人机智能索敌：优先敌怪，否则只打正确的单词目标/金宝箱，绝不误伤错误选项
        let best = null;
        let bestD2 = 340 * 340;
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          const d2 = dist2(drone.x, drone.y, e.x, e.y);
          if (d2 <= bestD2) {
            bestD2 = d2;
            best = e;
          }
        }
        if (!best && (state.phase === 'day' || state.phase === 'blitz')) {
          for (const t of dayTargets) {
            if (!t.isCorrect || t.hp <= 0) continue;
            const d2 = dist2(drone.x, drone.y, t.x, t.y);
            if (d2 <= bestD2) {
              bestD2 = d2;
              best = t;
            }
          }
        } else if (!best && state.phase === 'night') {
          for (const c of wordCrates) {
            if (!c.isCorrect || c.hp <= 0) continue;
            const d2 = dist2(drone.x, drone.y, c.x, c.y);
            if (d2 <= bestD2) {
              bestD2 = d2;
              best = c;
            }
          }
        }

        if (best) {
          drone.cooldown = 0.72;
          applySquash(drone, 1.24, 0.8);
          const a = Math.atan2(best.y - drone.y, best.x - drone.x);
          projectiles.push({
            id: nextEntityId++,
            fromHero: true,
            kind: 'drone_bolt',
            x: drone.x,
            y: drone.y,
            vx: Math.cos(a) * 660,
            vy: Math.sin(a) * 660,
            speed: 660,
            radius: 6,
            dmg: 14,
            isCrit: false,
            homing: 1,
            splash: 0,
            color: '#F97316',
            life: 0.65,
            trail: [],
          });
        } else {
          drone.cooldown = 0.25;
        }
      }
    }
  }

  function update(dt) {
    worldTime += dt;
    nightAlpha += ((state.phase === 'night' ? 0.45 : 0) - nightAlpha) * Math.min(1, dt * 4);
    shakeMag = Math.max(0, shakeMag - dt * 28);
    state.towerOverdriveTimer = Math.max(0, state.towerOverdriveTimer - dt);

    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      return;
    }

    // 读取双端输入
    const snap = input?.getSnapshot ? input.getSnapshot(true) : { moveX: 0, moveY: 0 };
    if (snap.speakPressed) speakCurrentWord();
    if (currentMode !== 'blitz') {
      if (snap.quickBuildSlot === 1) buildAtActivePad('wall');
      else if (snap.quickBuildSlot === 2) buildAtActivePad('turret');
      else if (snap.quickBuildSlot === 3) buildAtActivePad('frost');
      else if (snap.quickBuildSlot === 4) buildAtActivePad('windmill');
      else if (snap.quickBuildSlot === 5) buildAtActivePad('mortar');
      if (snap.demolishPressed) demolishActivePad();
      if (snap.altUpgradePressed) {
        if (activePad?.building && activePad.building.level === 2 && BUILDINGS[activePad.building.type]?.branches) {
          const keys = Object.keys(BUILDINGS[activePad.building.type].branches);
          upgradeActivePad(keys[1] || keys[0]);
        } else {
          upgradeActivePad();
        }
      }
      if (snap.buildPressed) smartInteractActivePad();
    }
    if (snap.skillPressed) triggerHeroTacticSkill();
    if (snap.rollPressed) triggerRollOrUlt();

    // 主角状态更新
    hero.fireTimer = Math.max(0, hero.fireTimer - dt);
    hero.actionTimer = Math.max(0, hero.actionTimer - dt);
    hero.weaponRecoil = Math.max(0, (hero.weaponRecoil || 0) - dt * 8);
    hero.overloadTimer = Math.max(0, hero.overloadTimer - dt);
    hero.rollCooldown = Math.max(0, hero.rollCooldown - dt);
    hero.skillCooldown = Math.max(0, (hero.skillCooldown || 0) - dt);
    hero.aegisTimer = Math.max(0, (hero.aegisTimer || 0) - dt);
    hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);
    hero.flashTimer = Math.max(0, hero.flashTimer - dt);
    decaySquash(hero, dt);
    decaySquash(base, dt);

    if (!hero.isDead && hero.reloadTimer > 0) {
      hero.reloadTimer = Math.max(0, hero.reloadTimer - dt);
      if (hero.reloadTimer <= 0) {
        finishHeroReload(true);
      }
    }

    for (let i = hero.afterimages.length - 1; i >= 0; i--) {
      hero.afterimages[i].life -= dt;
      if (hero.afterimages[i].life <= 0) hero.afterimages.splice(i, 1);
    }

    const heroCfg = getHeroConfig();
    const fishComboSpd = currentHeroId === 'fish_captain' && state.combo >= 3 ? 1.1 : 1.0;
    const heroMoveSpeed = WORLD_CONFIG.heroSpeed * (heroCfg.speedMult || 1) * (1 + 0.1 * getPerkStack('rapid_fire')) * fishComboSpd;

    if (hero.isDead) {
      hero.respawnTimer -= dt;
      if (hero.respawnTimer <= 0) {
        hero.isDead = false;
        hero.hp = hero.maxHp;
        hero.invulnTimer = 1.6;
        applySquash(hero, 0.78, 1.28);
        spawnParticles(hero.x, hero.y, 18, ['#84CC16', '#38BDF8', '#FFC312'], 70, 210, 5);
        spawnPopup(hero.x, hero.y - 45, '✨ 满血回归!', '#84CC16', 1.2);
      }
    } else {
      if (hero.rollTimer > 0) {
        hero.rollTimer = Math.max(0, hero.rollTimer - dt);
        hero.x += hero.rollDirX * WORLD_CONFIG.heroRollSpeed * dt;
        hero.y += hero.rollDirY * WORLD_CONFIG.heroRollSpeed * dt;
        hero.moving = true;
        hero.afterimages.push({ x: hero.x, y: hero.y, facing: hero.facing, life: 0.16, maxLife: 0.16 });
        const frostTrailStack = getPerkStack('frost_trail');
        if (frostTrailStack > 0 && frostTrails.length < 60) {
          frostTrails.push({
            x: hero.x,
            y: hero.y + 8,
            radius: 34 + 6 * frostTrailStack,
            slowAmt: 0.4 + 0.1 * frostTrailStack,
            life: 3.0,
            maxLife: 3.0,
          });
        }
        if (hero.rollTimer <= 0) {
          triggerDashNovaBurst(hero.x, hero.y);
        }
      } else {
        const moveMag = Math.hypot(snap.moveX, snap.moveY);
        if (moveMag > 0.04) {
          hero.x += snap.moveX * heroMoveSpeed * dt;
          hero.y += snap.moveY * heroMoveSpeed * dt;
          hero.moving = true;
          hero.animTime += dt * (4.5 + moveMag * 5.5);
          if (Math.abs(snap.moveX) > 0.08) hero.facing = snap.moveX >= 0 ? 1 : -1;
          const moveAng = Math.atan2(snap.moveY, snap.moveX);
          hero.facingAngle = moveAng;
          hero.dir8 = get8DirIndex(moveAng);
          if (!snap.firing) hero.aimAngle = moveAng;

          // 跑动脚底主题轻尘/花瓣
          hero.dustTimer -= dt;
          if (hero.dustTimer <= 0) {
            hero.dustTimer = 0.09;
            particles.push({
              x: hero.x + randRange(-8, 8),
              y: hero.y + 16,
              vx: -snap.moveX * 35 + randRange(-14, 14),
              vy: -randRange(10, 28),
              color: currentThemeId === 'sakura' ? '#FBCFE8' : '#F8FAFC',
              radius: randRange(2.6, 4.2),
              life: 0.24,
              maxLife: 0.24,
            });
          }
        } else {
          hero.moving = false;
          hero.animTime += dt * 2;
        }
      }

      // 基地与建筑碰撞推离
      let pos = pushOutOfSolid(hero.x, hero.y, hero.radius, base.x, base.y, base.radius - 6);
      if (currentMode !== 'blitz') {
        for (const slot of pads) {
          if (slot.building) {
            const bRad = BUILDINGS[slot.building.type].radius - 6;
            pos = pushOutOfSolid(pos.x, pos.y, hero.radius, slot.pad.x, slot.pad.y, bRad);
          }
        }
      }
      const clamped = clampToIsland(pos.x, pos.y, hero.radius);
      hero.x = clamped.x;
      hero.y = clamped.y;

      lockedTarget = findAutoAimTarget();
      if (snap.firing) {
        fireHeroAttack();
      }
    }

    updateFishDrones(dt);
    updateActivePad(false);

    // 掉落物磁吸拾取（受全域磁吸词条加成）
    const magnetStack = getPerkStack('giant_magnet');
    const magnetR = 240 + magnetStack * 380;
    const magnetR2 = magnetR * magnetR;
    for (let i = lootDrops.length - 1; i >= 0; i--) {
      const d = lootDrops[i];
      d.bobPhase += dt * 5;
      d.vx *= Math.pow(0.06, dt);
      d.vy *= Math.pow(0.06, dt);
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      const dd2 = dist2(d.x, d.y, hero.x, hero.y);
      if (!hero.isDead && dd2 <= magnetR2) {
        const dist = Math.sqrt(dd2) || 1;
        const pull = (560 + magnetStack * 220) * (1 - dist / (magnetR + 20) + 0.4);
        d.x += ((hero.x - d.x) / dist) * pull * dt;
        d.y += ((hero.y - d.y) / dist) * pull * dt;
        if (dist <= 30) {
          if (d.kind === 'wood') state.wood += d.value;
          else state.crystal += d.value;
          if (magnetStack > 0) {
            hero.hp = Math.min(hero.maxHp, hero.hp + 2 * magnetStack);
          }
          lootDrops.splice(i, 1);
          playPickupAudio();
          emitStateChange(true);
          continue;
        }
      }
      d.life -= dt;
      if (d.life <= 0) lootDrops.splice(i, 1);
    }

    // 白天 & 极速突袭单词靶更新
    if (state.phase === 'day' || state.phase === 'blitz') {
      state.phaseTimer = Math.max(0, state.phaseTimer - dt);
      for (const t of dayTargets) {
        t.flashTimer = Math.max(0, t.flashTimer - dt);
        t.wobbleTimer = Math.max(0, t.wobbleTimer - dt);
        decaySquash(t, dt);
        if (t.stunTimer > 0) {
          t.stunTimer -= dt;
          if (t.stunTimer <= 0) {
            const ang = randRange(0, Math.PI * 2);
            const cl = clampToIsland(t.anchorX + Math.cos(ang) * 90, t.anchorY + Math.sin(ang) * 90, 60);
            if (dist2(cl.x, cl.y, base.x, base.y) > 220 * 220) {
              t.x = cl.x;
              t.y = cl.y;
            }
          }
        } else if (t.kind === 'word_slime') {
          t.wanderAngle += dt * (t.wanderSpeed || 1.1);
          const rx = currentMode === 'blitz' ? 88 : 56;
          const ry = currentMode === 'blitz' ? 66 : 42;
          const nx = t.anchorX + Math.cos(t.wanderAngle) * rx;
          const ny = t.anchorY + Math.sin(t.wanderAngle * 1.3) * ry;
          t.facing = nx >= t.x ? -1 : 1;
          const cl = clampToIsland(nx, ny, 45);
          t.x = cl.x;
          t.y = cl.y;
        }
      }

      if (state.phase === 'day') {
        updateWindmillsAndTowers(dt, false);
        if (state.phaseTimer <= 0) {
          enterNightPhase();
        }
      } else if (state.phase === 'blitz') {
        // 极速突袭：周围不断刷出追击小史莱姆
        waveCtrl.spawnTimer -= dt;
        if (waveCtrl.spawnTimer <= 0 && enemies.length < 14) {
          waveCtrl.spawnTimer = 1.65;
          const ang = randRange(0, Math.PI * 2);
          const sp = clampToIsland(hero.x + Math.cos(ang) * 440, hero.y + Math.sin(ang) * 340, 35);
          spawnEnemy('slime', sp.x, sp.y);
        }
        if (state.phaseTimer <= 0) {
          finishGame(true);
          return;
        }
      }
    }

    // 夜晚塔防逻辑（classic & endless）
    if (state.phase === 'night') {
      state.phaseTimer = Math.max(0, state.phaseTimer - dt);

      // 夜间空投「单词金宝箱」（受空投召唤师 lucky_crate 加速）
      waveCtrl.crateTimer -= dt;
      if (waveCtrl.crateTimer <= 0 && wordCrates.length === 0) {
        waveCtrl.crateTimer = 11.0 * Math.pow(0.7, getPerkStack('lucky_crate'));
        spawnNightWordCrates();
      }
      for (const c of wordCrates) {
        c.flashTimer = Math.max(0, c.flashTimer - dt);
        c.stunTimer = Math.max(0, c.stunTimer - dt);
        c.bobPhase += dt * 4.5;
        decaySquash(c, dt);
      }

      const activeWave = currentMode === 'endless' ? state.wave : state.day;
      const shouldSpawnBoss =
        (currentMode === 'classic' && state.day === 3) ||
        (currentMode === 'endless' && state.wave % 3 === 0);
      const nightDuration = currentMode === 'endless' ? 28 : currentDiff.nightSec;

      if (shouldSpawnBoss && !waveCtrl.bossSpawned && state.phaseTimer <= nightDuration - 2.5) {
        waveCtrl.bossSpawned = true;
        const bossCount = currentMode === 'endless' && state.wave >= 6 && state.wave % 3 === 0 ? 2 : 1;
        if (bossCount === 1) {
          spawnEnemy('boss');
        } else {
          spawnEnemy('boss', WORLD_CONFIG.coastMargin + 60, base.y - 120);
          spawnEnemy('boss', WORLD_CONFIG.width - WORLD_CONFIG.coastMargin - 60, base.y + 120);
        }
        safeActionSfx('boss_roar');
        safeSfx('shield', { volume: 0.85, rate: 0.8 });
        addShake(9);
        spawnPopup(
          base.x,
          base.y - 120,
          bossCount > 1 ? '⚠️ 双重大魔王降临!' : '⚠️ 墨水大魔王登场!',
          '#EF4444',
          1.4,
        );
      }

      if (state.phaseTimer > 3.0) {
        waveCtrl.spawnTimer -= dt;
        if (waveCtrl.spawnTimer <= 0) {
          waveCtrl.spawnTimer = waveCtrl.spawnInterval;
          const batch = activeWave === 1 ? 1 : activeWave === 2 ? (waveCtrl.spawnedCount % 3 === 0 ? 2 : 1) : Math.min(4, 2 + Math.floor((activeWave - 3) / 2));
          for (let i = 0; i < batch; i++) {
            let type = 'slime';
            const r = Math.random();
            if (currentMode === 'endless' && activeWave >= 4) {
              if (r < 0.18) type = 'shield_brute';
              else if (r < 0.36) type = 'sapper';
              else if (r < 0.68) type = 'imp';
              else type = 'slime';
            } else if (currentMode === 'classic' && activeWave >= 3) {
              if (r < 0.14) type = 'shield_brute';
              else if (r < 0.28) type = 'sapper';
              else if (r < 0.64) type = 'imp';
              else type = 'slime';
            } else if (activeWave >= 2) {
              type = r < Math.min(0.55, 0.35 + activeWave * 0.05) ? 'imp' : 'slime';
            }
            spawnEnemy(type);
            waveCtrl.spawnedCount += 1;
          }
        }
      }

      updateWindmillsAndTowers(dt, true);
    }

    // 翻滚冰径减速圈更新
    for (let i = frostTrails.length - 1; i >= 0; i--) {
      const ft = frostTrails[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        frostTrails.splice(i, 1);
        continue;
      }
      for (const e of enemies) {
        if (e.hp > 0 && dist2(ft.x, ft.y, e.x, e.y) <= (ft.radius + e.radius) * (ft.radius + e.radius)) {
          e.slowTimer = Math.max(e.slowTimer, 0.8);
          e.slowFactor = Math.max(e.slowFactor, ft.slowAmt);
        }
      }
    }

    // 怪物寻路、Boids 分离力、障碍切向绕行与攻击（night 与 blitz 共用，blitz 下专注追击主角）
    if (state.phase === 'night' || state.phase === 'blitz') {
      const eSnapshot = [...enemies];
      for (const e of eSnapshot) {
        if (e.hp <= 0) continue;
        e.animTime += dt * (e.type === 'imp' ? 7 : 5);
        e.hitTimer = Math.max(0, e.hitTimer - dt);
        e.flashTimer = Math.max(0, e.flashTimer - dt);
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer <= 0) e.slowFactor = 0;
        e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        decaySquash(e, dt);

        if ((e.freezeTimer || 0) > 0) {
          e.freezeTimer = Math.max(0, e.freezeTimer - dt);
          continue;
        }

        if (e.type === 'boss') {
          e.summonTimer -= dt;
          if (e.summonTimer <= 0 && enemies.length < 18) {
            e.summonTimer = 7.2;
            spawnEnemy('slime', e.x + randRange(-70, 70), e.y + randRange(-60, 60));
            spawnEnemy('imp', e.x + randRange(-70, 70), e.y + randRange(-60, 60));
            spawnPopup(e.x, e.y - 70, '召唤小怪!', '#A78BFA', 1.15);
          }

          if (e.slamCharge > 0) {
            e.slamCharge -= dt;
            if (e.slamCharge <= 0) {
              const slamR = 132;
              shockwaves.push({
                x: e.x,
                y: e.y,
                radius: 20,
                maxRadius: slamR,
                color: '#EF4444',
                life: 0.36,
                maxLife: 0.36,
              });
              addShake(10);
              safeSfx('impact', { volume: 0.8, rate: 0.7 });
              if (!hero.isDead && dist2(hero.x, hero.y, e.x, e.y) <= slamR * slamR) {
                damageHero(Math.round(e.dmg * 1.25));
              }
              if (dist2(base.x, base.y, e.x, e.y) <= (slamR + base.radius) * (slamR + base.radius)) {
                damageBuildingOrBase(base, Math.round(e.dmg * 1.25), e);
              }
              for (const slot of pads) {
                if (slot.building && dist2(slot.pad.x, slot.pad.y, e.x, e.y) <= (slamR + 36) * (slamR + 36)) {
                  damageBuildingOrBase(slot.building, Math.round(e.dmg * 1.25), e);
                }
              }
            }
            continue;
          }

          e.slamTimer -= dt;
          if (e.slamTimer <= 0) {
            e.slamTimer = 5.4;
            e.slamCharge = 1.35;
            spawnPopup(e.x, e.y - 68, '⚠️ 蓄力重击!', '#EF4444', 1.2);
            continue;
          }
        }

        // 目标优先级：blitz 只追主角；sapper 无视主角优先高速冲向有建筑的基座；night 其他怪近身主角 <150px -> 风车 / 城墙 / 建筑 -> 基地
        let targetObj = base;
        let targetX = base.x;
        let targetY = base.y;
        let targetRadius = base.radius;

        if (state.phase === 'blitz') {
          targetObj = hero;
          targetX = hero.x;
          targetY = hero.y;
          targetRadius = hero.radius;
        } else if (e.type === 'sapper') {
          let bestDist = Infinity;
          for (const slot of pads) {
            if (!slot.building) continue;
            const d = Math.hypot(slot.pad.x - e.x, slot.pad.y - e.y);
            if (d < bestDist) {
              bestDist = d;
              targetObj = slot.building;
              targetX = slot.pad.x;
              targetY = slot.pad.y;
              targetRadius = BUILDINGS[slot.building.type].radius;
            }
          }
        } else {
          const heroD2 = !hero.isDead ? dist2(e.x, e.y, hero.x, hero.y) : Infinity;
          if (heroD2 < 150 * 150) {
            targetObj = hero;
            targetX = hero.x;
            targetY = hero.y;
            targetRadius = hero.radius;
          } else {
            let bestScore = Math.hypot(base.x - e.x, base.y - e.y);
            for (const slot of pads) {
              if (!slot.building) continue;
              const d = Math.hypot(slot.pad.x - e.x, slot.pad.y - e.y);
              const bType = slot.building.type;
              // 阳光风车最招怪物眼红(-95优先级)，城墙其次(-70)
              const bias = bType === 'windmill' ? -95 : bType === 'wall' ? -70 : 0;
              const detectRange = bType === 'windmill' ? 380 : 260;
              const score = d + bias;
              if (d < detectRange && score < bestScore) {
                bestScore = score;
                targetObj = slot.building;
                targetX = slot.pad.x;
                targetY = slot.pad.y;
                targetRadius = BUILDINGS[bType].radius;
              }
            }
          }
        }

        const dx = targetX - e.x;
        const dy = targetY - e.y;
        const distToTarget = Math.hypot(dx, dy) || 1;
        e.facingLeft = dx <= 0;

        if (distToTarget <= targetRadius + e.range) {
          if (e.type === 'sapper') {
            const idx = enemies.indexOf(e);
            if (idx !== -1) enemies.splice(idx, 1);
            e.hp = 0;
            safeActionSfx('sapper_boom');
            addShake(7);
            shockwaves.push({
              x: e.x,
              y: e.y,
              radius: 16,
              maxRadius: 96,
              color: '#E11D48',
              life: 0.32,
              maxLife: 0.32,
            });
            spawnParticles(e.x, e.y, 18, ['#EF4444', '#A855F7', '#FACC15'], 80, 240, 5.5);
            spawnPopup(e.x, e.y - 32, '💥 爆破拆塔!', '#F43F5E', 1.15);
            damageBuildingOrBase(targetObj, e.dmg, e);
            continue;
          }
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.attackRate;
            applySquash(e, 1.2, 0.82);
            if (e.type === 'imp') {
              const ang = Math.atan2(dy, dx);
              projectiles.push({
                id: nextEntityId++,
                fromHero: false,
                kind: 'enemy_ink',
                x: e.x,
                y: e.y - 8,
                vx: Math.cos(ang) * 340,
                vy: Math.sin(ang) * 340,
                radius: 7,
                dmg: e.dmg,
                splash: 0,
                color: '#9333EA',
                life: 1.0,
                trail: [],
              });
            } else {
              if (targetObj === hero) damageHero(e.dmg);
              else damageBuildingOrBase(targetObj, e.dmg, e);
            }
          }
        } else {
          let steerX = dx / distToTarget;
          let steerY = dy / distToTarget;

          let sepX = 0;
          let sepY = 0;
          for (const other of enemies) {
            if (other === e) continue;
            const ox = e.x - other.x;
            const oy = e.y - other.y;
            const minSep = e.radius + other.radius + 14;
            const od2 = ox * ox + oy * oy;
            if (od2 > 0.001 && od2 < minSep * minSep) {
              const od = Math.sqrt(od2);
              const weight = (minSep - od) / minSep;
              sepX += (ox / od) * weight * 1.45;
              sepY += (oy / od) * weight * 1.45;
            }
          }

          let avoidX = 0;
          let avoidY = 0;
          if (state.phase === 'night') {
            for (const slot of pads) {
              if (!slot.building || slot.building === targetObj) continue;
              const bRad = BUILDINGS[slot.building.type].radius;
              const ax = e.x - slot.pad.x;
              const ay = e.y - slot.pad.y;
              const safeR = e.radius + bRad + 22;
              const ad2 = ax * ax + ay * ay;
              if (ad2 > 0.001 && ad2 < safeR * safeR) {
                const ad = Math.sqrt(ad2);
                const nx = ax / ad;
                const ny = ay / ad;
                const tx = -ny;
                const ty = nx;
                const side = tx * steerX + ty * steerY >= 0 ? 1 : -1;
                avoidX += nx * 0.9 + tx * side * 1.1;
                avoidY += ny * 0.9 + ty * side * 1.1;
              }
            }
          }

          steerX += sepX + avoidX;
          steerY += sepY + avoidY;
          const sLen = Math.hypot(steerX, steerY) || 1;
          const curSpeed = e.speed * (1 - e.slowFactor);
          e.x += (steerX / sLen) * curSpeed * dt;
          e.y += (steerY / sLen) * curSpeed * dt;

          const clamped = clampToIsland(e.x, e.y, e.radius);
          e.x = clamped.x;
          e.y = clamped.y;
        }
      }

      // 夜晚结束判定
      if (state.phase === 'night') {
        if (currentMode === 'endless') {
          if (state.phaseTimer <= 0 && (!waveCtrl.bossSpawned || waveCtrl.bossDefeated)) {
            for (const straggler of enemies) {
              spawnParticles(straggler.x, straggler.y, 8, ['#BAE6FD', '#FFFFFF'], 40, 120, 4);
            }
            enterDayPhase(state.wave + 1, { triggerPerks: true });
          }
        } else {
          if (state.day < WORLD_CONFIG.totalDays) {
            if (state.phaseTimer <= 0) {
              for (const straggler of enemies) {
                spawnParticles(straggler.x, straggler.y, 8, ['#BAE6FD', '#FFFFFF'], 40, 120, 4);
              }
              enterDayPhase(state.day + 1, { triggerPerks: true });
            }
          } else {
            if (waveCtrl.bossSpawned && waveCtrl.bossDefeated) {
              if (enemies.length === 0 || state.phaseTimer <= 0) {
                enemies = [];
                finishGame(true);
                return;
              }
            }
          }
        }
      }
    }

    // 子弹更新（含追踪弯道、回旋镖往返穿透、冰霜球溅射减速、闪电链附魔）
    const chainPerkStack = getPerkStack('chain_bolt');
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 5) p.trail.shift();

      if (p.kind === 'boomerang') {
        p.spinAngle = (p.spinAngle || 0) + dt * 18;
        if (!p.returning) {
          const stepX = p.vx * dt;
          const stepY = p.vy * dt;
          p.x += stepX;
          p.y += stepY;
          p.traveled += Math.hypot(stepX, stepY);
          if (p.traveled >= p.maxDist) {
            p.returning = true;
          }
        } else {
          const dx = hero.x - p.x;
          const dy = hero.y - p.y;
          const distToHero = Math.hypot(dx, dy) || 1;
          if (distToHero <= 28) {
            projectiles.splice(i, 1);
            continue;
          }
          const spd = p.speed * 1.15;
          p.vx = (dx / distToHero) * spd;
          p.vy = (dy / distToHero) * spd;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      } else {
        if (p.kind === 'frost_orb') {
          p.spinAngle = (p.spinAngle || 0) + dt * 11;
        }
        // 彩虹追踪弹弯道制导
        if (p.fromHero && p.homing > 0) {
          let aim = null;
          let bestD2 = (220 + p.homing * 80) ** 2;
          if (state.phase === 'day' || state.phase === 'blitz') {
            for (const t of dayTargets) {
              if (!t.isCorrect || t.hp <= 0 || t.stunTimer > 0) continue;
              const d2 = dist2(p.x, p.y, t.x, t.y);
              if (d2 < bestD2) {
                bestD2 = d2;
                aim = t;
              }
            }
          }
          if (!aim && (state.phase === 'night' || state.phase === 'blitz')) {
            for (const e of enemies) {
              if (e.hp <= 0) continue;
              const d2 = dist2(p.x, p.y, e.x, e.y);
              if (d2 < bestD2) {
                bestD2 = d2;
                aim = e;
              }
            }
          }
          if (aim) {
            const desired = Math.atan2(aim.y - p.y, aim.x - p.x);
            const cur = Math.atan2(p.vy, p.vx);
            let diff = desired - cur;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = (4.8 + p.homing * 2.2) * dt;
            const nextAng = cur + clamp(diff, -maxTurn, maxTurn);
            const spd = Math.hypot(p.vx, p.vy) || p.speed || 650;
            p.vx = Math.cos(nextAng) * spd;
            p.vy = Math.sin(nextAng) * spd;
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      p.life -= dt;
      if (p.life <= 0) {
        projectiles.splice(i, 1);
        continue;
      }

      if (p.fromHero || p.fromBuilding) {
        let consume = false;

        const handleProjectileImpact = (ent, entType) => {
          const hitOpts = { fromHero: Boolean(p.fromHero), fromTower: Boolean(p.fromBuilding) };
          if (p.kind === 'frost_orb') {
            shockwaves.push({
              x: p.x,
              y: p.y,
              radius: 14,
              maxRadius: p.splash,
              color: 'frost_crack',
              life: 0.34,
              maxLife: 0.34,
            });
            spawnParticles(p.x, p.y, 10, ['#BAE6FD', '#38BDF8', '#FFFFFF'], 70, 190, 4);
            if (entType === 'enemy') {
              for (const other of [...enemies]) {
                if (dist2(p.x, p.y, other.x, other.y) <= (p.splash + other.radius) * (p.splash + other.radius)) {
                  other.slowTimer = Math.max(other.slowTimer, p.slowDur || 2.4);
                  other.slowFactor = Math.max(other.slowFactor, p.slowAmt || 0.45);
                  damageEnemy(other, other === ent ? p.dmg : Math.round(p.dmg * 0.65), other === ent && p.isCrit, hitOpts);
                }
              }
            } else if (entType === 'day') {
              damageDayTarget(ent, p.dmg);
            } else if (entType === 'crate') {
              damageWordCrate(ent, p.dmg);
            }
          } else if (p.kind === 'flame_orb') {
            shockwaves.push({
              x: p.x,
              y: p.y,
              radius: 16,
              maxRadius: p.splash || 72,
              color: '#F97316',
              life: 0.3,
              maxLife: 0.3,
            });
            spawnParticles(p.x, p.y, 12, ['#F97316', '#FACC15', '#EF4444'], 70, 210, 4.5);
            burnZones.push({
              x: p.x,
              y: p.y,
              radius: p.splash || 72,
              dmg: Math.max(4, Math.round(p.dmg * 0.26)),
              tickTimer: 0.25,
              life: p.burnSec || 2.5,
              maxLife: p.burnSec || 2.5,
            });
            if (entType === 'enemy') {
              for (const other of [...enemies]) {
                if (dist2(p.x, p.y, other.x, other.y) <= ((p.splash || 72) + other.radius) ** 2) {
                  damageEnemy(other, other === ent ? p.dmg : Math.round(p.dmg * 0.65), other === ent && p.isCrit, hitOpts);
                }
              }
            } else if (entType === 'day') damageDayTarget(ent, p.dmg);
            else if (entType === 'crate') damageWordCrate(ent, p.dmg);
          } else if (p.splash > 0 && entType === 'enemy') {
            for (const other of [...enemies]) {
              if (dist2(p.x, p.y, other.x, other.y) <= (p.splash + other.radius) * (p.splash + other.radius)) {
                damageEnemy(other, other === ent ? p.dmg : Math.round(p.dmg * 0.55), other === ent && (p.isCrit || false), hitOpts);
              }
            }
          } else {
            if (entType === 'day') damageDayTarget(ent, p.dmg);
            else if (entType === 'crate') damageWordCrate(ent, p.dmg);
            else if (entType === 'enemy') damageEnemy(ent, p.dmg, Boolean(p.isCrit), hitOpts);
          }

          if (p.fromHero && chainPerkStack > 0) {
            triggerChainLightningFrom(ent.x, ent.y, ent, chainPerkStack * 2, Math.round(p.dmg * 0.45), '#FACC15', hitOpts);
          }

          // 彩墨弹跳词条：命中后向附近另一敌人弹射
          const ricochetStack = p.fromHero && p.kind !== 'boomerang' ? getPerkStack('ricochet') : 0;
          const ricochetsLeft = p.ricochetsLeft ?? ricochetStack;
          if (ricochetsLeft > 0 && entType === 'enemy') {
            const hitIds = p.hitIds ? new Set(p.hitIds) : new Set();
            hitIds.add(ent.id);
            let nextTarget = null;
            let bestD2 = 280 * 280;
            for (const cand of enemies) {
              if (cand.hp <= 0 || hitIds.has(cand.id)) continue;
              const d2 = dist2(ent.x, ent.y, cand.x, cand.y);
              if (d2 <= bestD2) {
                bestD2 = d2;
                nextTarget = cand;
              }
            }
            if (nextTarget) {
              const ra = Math.atan2(nextTarget.y - ent.y, nextTarget.x - ent.x);
              const spd = Math.max(580, p.speed || 640);
              projectiles.push({
                id: nextEntityId++,
                fromHero: true,
                kind: 'ricochet_bolt',
                x: ent.x,
                y: ent.y,
                vx: Math.cos(ra) * spd,
                vy: Math.sin(ra) * spd,
                speed: spd,
                radius: 8,
                dmg: Math.max(4, Math.round(p.dmg * 0.72)),
                isCrit: false,
                homing: 0,
                splash: 0,
                ricochetsLeft: ricochetsLeft - 1,
                hitIds,
                color: '#A855F7',
                life: 0.45,
                trail: [],
              });
            }
          }
        };

        if (p.fromHero && (state.phase === 'day' || state.phase === 'blitz')) {
          for (const t of [...dayTargets]) {
            if (t.hp <= 0 || t.stunTimer > 0) continue;
            if (p.kind === 'boomerang') {
              const hitSet = p.returning ? p.hitBackIds : p.hitOutIds;
              if (hitSet.has(t.id)) continue;
              if (dist2(p.x, p.y, t.x, t.y) <= (p.radius + t.radius) * (p.radius + t.radius)) {
                hitSet.add(t.id);
                handleProjectileImpact(t, 'day');
              }
            } else if (p.kind === 'star_arrow') {
              if (p.hitIds.has(t.id)) continue;
              if (dist2(p.x, p.y, t.x, t.y) <= (p.radius + t.radius) * (p.radius + t.radius)) {
                p.hitIds.add(t.id);
                handleProjectileImpact(t, 'day');
                p.pierceLeft -= 1;
                if (p.pierceLeft <= 0) {
                  consume = true;
                  break;
                }
              }
            } else if (dist2(p.x, p.y, t.x, t.y) <= (p.radius + t.radius) * (p.radius + t.radius)) {
              handleProjectileImpact(t, 'day');
              consume = true;
              break;
            }
          }
        }

        if (!consume && (state.phase === 'night' || state.phase === 'blitz')) {
          for (const e of [...enemies]) {
            if (e.hp <= 0) continue;
            if (p.kind === 'boomerang') {
              const hitSet = p.returning ? p.hitBackIds : p.hitOutIds;
              if (hitSet.has(e.id)) continue;
              if (dist2(p.x, p.y, e.x, e.y) <= (p.radius + e.radius) * (p.radius + e.radius)) {
                hitSet.add(e.id);
                handleProjectileImpact(e, 'enemy');
              }
            } else if (p.kind === 'star_arrow') {
              if (p.hitIds.has(e.id)) continue;
              if (dist2(p.x, p.y, e.x, e.y) <= (p.radius + e.radius) * (p.radius + e.radius)) {
                p.hitIds.add(e.id);
                handleProjectileImpact(e, 'enemy');
                p.pierceLeft -= 1;
                if (p.pierceLeft <= 0) {
                  consume = true;
                  break;
                }
              }
            } else if (dist2(p.x, p.y, e.x, e.y) <= (p.radius + e.radius) * (p.radius + e.radius)) {
              handleProjectileImpact(e, 'enemy');
              consume = true;
              break;
            }
          }
        }

        if (!consume && p.fromHero && state.phase === 'night') {
          for (const c of [...wordCrates]) {
            if (c.hp <= 0 || c.stunTimer > 0) continue;
            if (p.kind === 'boomerang') {
              const hitSet = p.returning ? p.hitBackIds : p.hitOutIds;
              if (hitSet.has(c.id)) continue;
              if (dist2(p.x, p.y, c.x, c.y) <= (p.radius + c.radius) * (p.radius + c.radius)) {
                hitSet.add(c.id);
                handleProjectileImpact(c, 'crate');
              }
            } else if (p.kind === 'star_arrow') {
              if (p.hitIds.has(c.id)) continue;
              if (dist2(p.x, p.y, c.x, c.y) <= (p.radius + c.radius) * (p.radius + c.radius)) {
                p.hitIds.add(c.id);
                handleProjectileImpact(c, 'crate');
                p.pierceLeft -= 1;
                if (p.pierceLeft <= 0) {
                  consume = true;
                  break;
                }
              }
            } else if (dist2(p.x, p.y, c.x, c.y) <= (p.radius + c.radius) * (p.radius + c.radius)) {
              handleProjectileImpact(c, 'crate');
              consume = true;
              break;
            }
          }
        }

        if (consume) {
          projectiles.splice(i, 1);
        }
      } else {
        if (!hero.isDead && dist2(p.x, p.y, hero.x, hero.y) <= (p.radius + hero.radius) * (p.radius + hero.radius)) {
          damageHero(p.dmg);
          projectiles.splice(i, 1);
          continue;
        }
        if (state.phase === 'night') {
          if (dist2(p.x, p.y, base.x, base.y) <= (p.radius + base.radius) * (p.radius + base.radius)) {
            damageBuildingOrBase(base, p.dmg);
            projectiles.splice(i, 1);
            continue;
          }
          for (const slot of pads) {
            if (!slot.building) continue;
            const bRad = BUILDINGS[slot.building.type].radius;
            if (dist2(p.x, p.y, slot.pad.x, slot.pad.y) <= (p.radius + bRad) * (p.radius + bRad)) {
              damageBuildingOrBase(slot.building, p.dmg);
              projectiles.splice(i, 1);
              break;
            }
          }
        }
      }
    }

    // 迫击炮抛物礼花弹更新与落地高爆
    for (let i = mortarShells.length - 1; i >= 0; i--) {
      const m = mortarShells[i];
      m.t += dt;
      if (m.t >= m.dur) {
        mortarShells.splice(i, 1);
        safeActionSfx('mortar_boom');
        addShake(5);
        shockwaves.push({
          x: m.tx,
          y: m.ty,
          radius: 16,
          maxRadius: m.splash,
          color: m.color || '#EC4899',
          life: 0.34,
          maxLife: 0.34,
        });
        spawnParticles(m.tx, m.ty, 18, [m.color, '#FACC15', '#38BDF8', '#FFFFFF'], 75, 250, 5.2);
        for (const e of [...enemies]) {
          if (e.hp > 0 && dist2(m.tx, m.ty, e.x, e.y) <= (m.splash + e.radius) ** 2) {
            const extraMult = m.breaker && (e.type === 'shield_brute' || e.type === 'boss') ? 1.8 : 1.0;
            damageEnemy(e, Math.round(m.dmg * extraMult), extraMult > 1, { fromTower: true });
          }
        }
      }
    }

    // 烈焰炮地面灼烧圈持续伤害
    for (let i = burnZones.length - 1; i >= 0; i--) {
      const bz = burnZones[i];
      bz.life -= dt;
      if (bz.life <= 0) {
        burnZones.splice(i, 1);
        continue;
      }
      bz.tickTimer -= dt;
      if (bz.tickTimer <= 0) {
        bz.tickTimer = 0.4;
        for (const e of [...enemies]) {
          if (e.hp > 0 && dist2(bz.x, bz.y, e.x, e.y) <= (bz.radius + e.radius) ** 2) {
            damageEnemy(e, bz.dmg, false, { fromTower: true });
          }
        }
      }
    }

    // 剑气、冲击波、闪电弧、激光束、粒子、飘字衰减
    for (let i = slashArcs.length - 1; i >= 0; i--) {
      slashArcs[i].life -= dt;
      if (slashArcs[i].life <= 0) slashArcs.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.life -= dt;
      const t = 1 - s.life / s.maxLife;
      s.radius = 20 + (s.maxRadius - 20) * t;
      if (s.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      lightningArcs[i].life -= dt;
      if (lightningArcs[i].life <= 0) lightningArcs.splice(i, 1);
    }
    for (let i = laserBeams.length - 1; i >= 0; i--) {
      laserBeams[i].life -= dt;
      if (laserBeams[i].life <= 0) laserBeams.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 240 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.y += pp.vy * dt;
      pp.vy *= Math.pow(0.2, dt);
      pp.life -= dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }
    base.flashTimer = Math.max(0, base.flashTimer - dt);

    // 轻量视口氛围粒子更新
    for (const m of ambientMotes) {
      m.u = (m.u + m.vx * dt) % 1;
      m.v = (m.v + m.vy * dt) % 1;
    }

    // 相机平滑跟随
    const halfWorldW = viewW / (2 * camZoom);
    const halfWorldH = viewH / (2 * camZoom);
    let targetCamX = hero.x;
    let targetCamY = hero.y;
    if (halfWorldW * 2 >= WORLD_CONFIG.width) {
      targetCamX = WORLD_CONFIG.width * 0.5;
    } else {
      targetCamX = clamp(targetCamX, halfWorldW - 30, WORLD_CONFIG.width - halfWorldW + 30);
    }
    if (halfWorldH * 2 >= WORLD_CONFIG.height) {
      targetCamY = WORLD_CONFIG.height * 0.5;
    } else {
      targetCamY = clamp(targetCamY, halfWorldH - 30, WORLD_CONFIG.height - halfWorldH + 30);
    }
    camX += (targetCamX - camX) * Math.min(1, dt * 8);
    camY += (targetCamY - camY) * Math.min(1, dt * 8);

    hudSyncTimer += dt;
    if (hudSyncTimer >= 0.14) {
      hudSyncTimer = 0;
      emitStateChange(false);
    }
  }

  // ---------- 13. Switch 卡通矢量兜底与 60FPS 裁剪渲染管线 ----------
  function drawShadow(x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 零滤镜开销！使用 squash 弹性形变 + 轻量半透明白高亮椭圆叠加表现受击闪白
  function drawSpriteOrFallback(img, x, y, size, flipX, fallbackFn, flash = false, sx = 1, sy = 1, tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);
    ctx.scale((flipX ? -1 : 1) * sx, sy);

    if (isImgReady(img)) {
      ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
      if (flash) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.34, size * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      fallbackFn(flash);
      if (flash) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.3, size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawIslandWorld() {
    const w = WORLD_CONFIG.width;
    const h = WORLD_CONFIG.height;
    const m = WORLD_CONFIG.coastMargin;

    const sx = clamp(Math.floor(vpLeft - 16), 0, w);
    const sy = clamp(Math.floor(vpTop - 16), 0, h);
    const ex = clamp(Math.ceil(vpRight + 16), 0, w);
    const ey = clamp(Math.ceil(vpBottom + 16), 0, h);
    const sw = ex - sx;
    const sh = ey - sy;

    // 1. 离屏地形切片极速绘制（仅拷贝当前视口内像素）
    if (terrainReady && terrainCanvas && sw > 0 && sh > 0) {
      ctx.drawImage(terrainCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    } else {
      const theme = getActiveTheme();
      ctx.fillStyle = theme.seaMid || '#0EA5E9';
      ctx.fillRect(0, 0, w, h);
      drawRoundedRectPath(ctx, m, m, w - m * 2, h - m * 2, 175);
      ctx.fillStyle = theme.beachColor || '#FDE68A';
      ctx.fill();
      const gm = m + 42;
      drawRoundedRectPath(ctx, gm, gm, w - gm * 2, h - gm * 2, 145);
      ctx.fillStyle = theme.fallbackBg || '#8CC978';
      ctx.fill();
    }

    // 2. 仅绘制视口内的动态海浪波纹
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const waveOffset = Math.sin(worldTime * 1.8) * 14;
    const startWy = Math.max(70, Math.floor((sy - 40) / 140) * 140 + 70);
    const startWx = Math.max(70, Math.floor((sx - 40) / 220) * 220 + 70);
    for (let wy = startWy; wy < Math.min(h, ey + 40); wy += 140) {
      for (let wx = startWx; wx < Math.min(w, ex + 40); wx += 220) {
        if (wx > m + 20 && wx < w - m - 20 && wy > m + 20 && wy < h - m - 20) continue;
        ctx.beginPath();
        ctx.arc(wx + waveOffset, wy, 26, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    ctx.restore();

    if (currentMode === 'blitz') return;

    // 3. 8 个基座圆盘（视口外裁剪）
    const padImg = assets.buildingsLv3[3];
    const padImgReady = isImgReady(padImg);
    for (const slot of pads) {
      if (!isInViewport(slot.pad.x, slot.pad.y, 120)) continue;
      const isNear = activePad === slot;
      ctx.save();
      if (slot.building) {
        // 已建防御塔：精巧石砌圆台底座
        ctx.beginPath();
        ctx.arc(slot.pad.x, slot.pad.y + 3, 41, 0, Math.PI * 2);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.lineWidth = isNear ? 4 : 2.8;
        ctx.strokeStyle = isNear ? '#F97316' : '#334155';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(slot.pad.x, slot.pad.y + 2, 31, 0, Math.PI * 2);
        ctx.fillStyle = isNear ? '#FEF08A' : '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#64748B';
        ctx.stroke();

        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(slot.pad.x + Math.cos(a) * 31, slot.pad.y + 2 + Math.sin(a) * 31);
          ctx.lineTo(slot.pad.x + Math.cos(a) * 41, slot.pad.y + 3 + Math.sin(a) * 41);
          ctx.stroke();
        }
      } else if (padImgReady) {
        const s = isNear ? 92 : 82;
        ctx.drawImage(padImg, slot.pad.x - s / 2, slot.pad.y - s / 2, s, s);
        if (isNear) {
          ctx.beginPath();
          ctx.arc(slot.pad.x, slot.pad.y, 44, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#F97316';
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(slot.pad.x, slot.pad.y, 40, 0, Math.PI * 2);
        ctx.fillStyle = isNear ? '#FEF08A' : '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = isNear ? 4.5 : 3;
        ctx.strokeStyle = isNear ? '#F97316' : '#64748B';
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isNear ? '#EA580C' : '#475569';
        ctx.font = '700 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hintIcon = BUILDINGS[slot.pad.hintType]?.icon || '+';
        ctx.fillText(hintIcon, slot.pad.x, slot.pad.y);
      }

      // 靠近基座射程圈预览
      if (isNear) {
        const previewType = slot.building ? slot.building.type : slot.pad.hintType || 'turret';
        const previewLv = slot.building ? slot.building.level : 1;
        const lvCfg = BUILDINGS[previewType]?.levels?.[previewLv - 1];
        const baseRange = lvCfg?.range || 0;
        const range = baseRange > 0 ? baseRange * (1 + 0.18 * getPerkStack('tower_overclock')) : 0;
        if (range > 0) {
          ctx.beginPath();
          ctx.arc(slot.pad.x, slot.pad.y, range, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = 'rgba(2, 132, 199, 0.55)';
          ctx.setLineDash([12, 8]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }
  }

  function drawAimAndLockOn() {
    if (hero.isDead || !lockedTarget) return;
    const tx = lockedTarget.x;
    const ty = lockedTarget.y;
    const isNight = state.phase === 'night';
    const color = isNight ? '#F97316' : '#38BDF8';

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hero.x, hero.y);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = isNight ? 'rgba(249, 115, 22, 0.45)' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = (lockedTarget.radius || 28) + 12 + Math.sin(worldTime * 8) * 3;
    ctx.translate(tx, ty + 8);
    ctx.rotate(worldTime * 2.8);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r, i * (Math.PI / 2) + 0.18, i * (Math.PI / 2) + Math.PI / 2 - 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawThornRing(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(worldTime * 0.8);
    ctx.strokeStyle = '#84CC16';
    ctx.fillStyle = '#BEF264';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    const spikes = 10;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(r - 2, -4);
      ctx.lineTo(r + 9, 0);
      ctx.lineTo(r - 2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBaseEntity() {
    if (!isInViewport(base.x, base.y, 160)) return;
    drawShadow(base.x, base.y + 38, 66, 22);
    if (getPerkStack('thorn_wall') > 0) {
      drawThornRing(base.x, base.y + 8, base.radius + 8);
    }

    const img = assets.buildings[0];
    const breath = 1 + Math.sin(worldTime * 2.6) * 0.015;
    drawSpriteOrFallback(
      img,
      base.x,
      base.y - 12,
      148,
      false,
      (flash) => {
        ctx.fillStyle = flash ? '#FFFFFF' : '#F8FAFC';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 4;
        drawRoundedRectPath(ctx, -50, -34, 100, 74, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0284C7';
        ctx.beginPath();
        ctx.moveTo(-60, -28);
        ctx.lineTo(0, -68);
        ctx.lineTo(60, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFC312';
        ctx.beginPath();
        ctx.arc(0, 4, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      },
      base.flashTimer > 0,
      base.squashX * breath,
      base.squashY / breath,
      base.tilt,
    );

    const bw = 110;
    const ratio = clamp(base.hp / base.maxHp, 0, 1);
    ctx.save();
    drawRoundedRectPath(ctx, base.x - bw / 2, base.y - 96, bw, 12, 6);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    drawRoundedRectPath(ctx, base.x - bw / 2 + 2, base.y - 94, (bw - 4) * ratio, 8, 4);
    ctx.fillStyle = ratio > 0.4 ? '#84CC16' : '#EF4444';
    ctx.fill();
    ctx.restore();
  }

  function drawBuildingEntity(slot) {
    const b = slot.building;
    const { x, y } = slot.pad;
    if (!isInViewport(x, y, 130)) return;
    const cfg = BUILDINGS[b.type];
    drawShadow(x, y + 22, 34, 12);

    // 寒冰减速塔地面旋转冰霜虚线环
    if (b.type === 'frost') {
      ctx.save();
      ctx.translate(x, y + 4);
      ctx.rotate(b.spinAngle || 0);
      ctx.strokeStyle = b.level >= 3 && b.branchId === 'storm' ? 'rgba(96, 165, 250, 0.55)' : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 56 + b.level * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 城墙荆棘光环
    if (b.type === 'wall' && getPerkStack('thorn_wall') > 0) {
      drawThornRing(x, y + 4, 42);
    }

    // 超载金光圈
    if (
      state.towerOverdriveTimer > 0 &&
      (b.type === 'turret' || b.type === 'frost' || b.type === 'windmill' || b.type === 'mortar')
    ) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y + 4, 42 + Math.sin(worldTime * 10) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 分层静态底座（墙体继续沿用 bld 城墙精灵，炮塔/冰塔/风车/迫击炮使用分离底座）
    let baseImg = null;
    let baseSize = b.level >= 3 ? 88 : 78;
    if (b.type === 'wall') {
      baseImg = b.level >= 3 ? assets.buildingsLv3[0] : assets.buildings[1];
    } else if (b.type === 'turret') {
      baseImg = b.level >= 3 ? assets.turrets.baseTurretLv3 : assets.turrets.baseTurretLv1;
      baseSize = 84;
    } else if (b.type === 'frost') {
      baseImg = assets.turrets.baseFrost;
      baseSize = 84;
    } else if (b.type === 'windmill') {
      baseImg = assets.turrets.baseWindmill;
      baseSize = 86;
    } else if (b.type === 'mortar') {
      baseImg = assets.turrets.baseMortar;
      baseSize = 86;
    }

    drawSpriteOrFallback(
      baseImg,
      x,
      y - 8,
      baseSize,
      false,
      (flash) => {
        ctx.fillStyle = flash ? '#FFFFFF' : cfg.accent;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3.5;
        if (b.type === 'wall') {
          drawRoundedRectPath(ctx, -28, -22, 56, 46, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(-18, -12, 36, 10);
        } else if (b.type === 'windmill') {
          ctx.fillStyle = flash ? '#FFFFFF' : '#FEF3C7';
          drawRoundedRectPath(ctx, -24, -12, 48, 38, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#84CC16';
          ctx.beginPath();
          ctx.moveTo(-30, -10);
          ctx.lineTo(0, -34);
          ctx.lineTo(30, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          drawRoundedRectPath(ctx, -24, -16, 48, 40, 12);
          ctx.fill();
          ctx.stroke();
        }
      },
      b.flashTimer > 0,
      b.squashX,
      b.squashY,
      b.tilt,
    );

    // 独立旋转炮头 / 迫击炮管 / 悬浮冰核 / 风车扇叶
    if (b.type === 'turret') {
      const headImg =
        b.level >= 3 && b.branchId === 'spread'
          ? assets.turrets.headTurretSpread
          : b.level >= 3 && b.branchId === 'sniper'
            ? assets.turrets.headTurretSniper
            : assets.turrets.headTurretLv1;
      const headSize = b.level >= 3 ? 78 : 72;
      const recoilOff = -(b.recoil || 0) * 7;

      ctx.save();
      ctx.translate(x, y - 16);
      ctx.rotate(b.aimAngle || 0);
      ctx.translate(recoilOff, 0);
      ctx.scale(b.squashX || 1, b.squashY || 1);
      if (isImgReady(headImg)) {
        ctx.drawImage(headImg, -headSize * 0.5, -headSize * 0.5, headSize, headSize);
      } else {
        ctx.fillStyle = b.level >= 3 ? '#FACC15' : '#38BDF8';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F97316';
        drawRoundedRectPath(ctx, 4, -5, 22, 10, 3.5);
        ctx.fill();
        ctx.stroke();
      }
      if ((b.muzzleFlashTimer || 0) > 0) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(30, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (b.type === 'mortar') {
      const headImg = assets.turrets.headMortar;
      const recoilOff = -(b.recoil || 0) * 6;
      ctx.save();
      ctx.translate(x, y - 18);
      ctx.rotate(b.aimAngle || 0);
      ctx.translate(recoilOff, 0);
      ctx.scale(b.squashX || 1, b.squashY || 1);
      if (isImgReady(headImg)) {
        const mSize = 76;
        ctx.drawImage(headImg, -mSize * 0.5, -mSize * 0.5, mSize, mSize);
      } else {
        ctx.fillStyle = '#EC4899';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        drawRoundedRectPath(ctx, -12, -11, 30, 22, 7);
        ctx.fill();
        ctx.stroke();
      }
      if ((b.muzzleFlashTimer || 0) > 0) {
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(26, 0, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (b.type === 'frost') {
      const bob = Math.sin(worldTime * 4 + x) * 5;
      const coreImg = b.level >= 3 ? assets.turrets.frostCoreLv3 : assets.turrets.frostCoreLv1;
      ctx.save();
      ctx.translate(x, y - 28 + bob);
      ctx.rotate(Math.sin(worldTime * 2.5 + x) * 0.22);
      if (isImgReady(coreImg)) {
        const cSize = 54;
        ctx.drawImage(coreImg, -cSize * 0.5, -cSize * 0.5, cSize, cSize);
      } else {
        ctx.fillStyle = b.level >= 3 && b.branchId === 'storm' ? '#93C5FD' : '#BAE6FD';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (b.type === 'windmill') {
      const sailsImg = assets.turrets.windmillSails;
      ctx.save();
      ctx.translate(x, y - 24);
      ctx.rotate(b.spinAngle || 0);
      if (isImgReady(sailsImg)) {
        const sSize = 82;
        ctx.drawImage(sailsImg, -sSize * 0.5, -sSize * 0.5, sSize, sSize);
      } else {
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 2);
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2.5;
          drawRoundedRectPath(ctx, -5, -36, 10, 30, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 防御塔词能弧形条 & 低能休眠提醒
    if (isEnergyTower(b)) {
      const maxE = b.maxEnergy || getTowerMaxEnergy();
      const curE = typeof b.energy === 'number' ? b.energy : maxE;
      const eRatio = clamp(curE / maxE, 0, 1);
      const isDormant = curE < 20;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y + 3, 35, Math.PI * 0.18, Math.PI * 0.82);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.stroke();

      if (eRatio > 0.01) {
        ctx.beginPath();
        ctx.arc(x, y + 3, 35, Math.PI * 0.18, Math.PI * 0.18 + Math.PI * 0.64 * eRatio);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = isDormant ? '#FACC15' : '#38BDF8';
        ctx.stroke();
      }

      if (isDormant && Math.sin(worldTime * 9) > -0.25) {
        ctx.font = '900 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#1E293B';
        ctx.strokeText('⚡', x, y - 52);
        ctx.fillStyle = '#FACC15';
        ctx.fillText('⚡', x, y - 52);
      }
      ctx.restore();
    }

    // 血条与 Lv3 附魔小绶带
    ctx.save();
    if (b.hp < b.maxHp) {
      const bw = 54;
      const ratio = clamp(b.hp / b.maxHp, 0, 1);
      drawRoundedRectPath(ctx, x - bw / 2, y - 58, bw, 8, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      drawRoundedRectPath(ctx, x - bw / 2 + 1.5, y - 56.5, (bw - 3) * ratio, 5, 2.5);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
    }

    if (b.level >= 3 && (b.branchName || b.enchantWord)) {
      const floatY = y - 68 + Math.sin(worldTime * 3.5 + x) * 3;
      const label = b.branchName ? `✨ ${b.branchName}` : `✨ ${b.enchantWord}`;
      ctx.font = '800 12px sans-serif';
      const tw = ctx.measureText(label).width + 16;
      drawRoundedRectPath(ctx, x - tw / 2, floatY - 11, tw, 20, 10);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, floatY - 1);
    }
    ctx.restore();
  }

  function drawHeroEntity() {
    if (hero.isDead) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, 34, 0, Math.PI * 2);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.ceil(hero.respawnTimer)}s`, hero.x, hero.y);
      ctx.restore();
      return;
    }

    for (const ghost of hero.afterimages) {
      ctx.save();
      ctx.globalAlpha = (ghost.life / ghost.maxLife) * 0.45;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(ghost.x, ghost.y - 6, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawShadow(hero.x, hero.y + 18, 22, 9);

    const heroCfg = getHeroConfig();
    const hSet = assets.heroes[currentHeroId];
    const dirIdx = typeof hero.dir8 === 'number' ? hero.dir8 : 2;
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
    const [dirKey, flipX] = (heroCfg.dirMode === 'dir5' ? dir5Map : dir3Map)[dirIdx] || ['s', false];
    const fIdx = hero.moving ? Math.floor(hero.animTime) % 4 : 0;
    const img = hSet?.dirs?.[dirKey]?.[fIdx] || hSet?.dirs?.s?.[0] || assets.heroRun[fIdx];

    // 迈步呼吸弹性律动
    const strideSx = hero.moving ? 1 + Math.sin(hero.animTime * 2) * 0.055 : 1 + Math.sin(worldTime * 3.5) * 0.025;
    const strideSy = 1 / strideSx;
    const strideTilt = hero.moving ? Math.sin(hero.animTime * 2) * 0.055 : 0;

    const weaponCfg = getWeaponConfig();
    const wpnIdx = Math.max(0, HERO_WEAPONS.findIndex((w) => w.id === currentWeaponId));
    const wpnImg = assets.weapons[wpnIdx];
    const aim = hero.aimAngle || 0;
    const aimBehind = Math.sin(aim) < -0.28;
    const aimLeft = Math.cos(aim) < 0;

    function drawHeldWeapon() {
      if (hero.rollTimer > 0) return;
      const recoilOff = (hero.weaponRecoil || 0) * 7;
      const swing =
        hero.actionTimer > 0
          ? Math.sin((hero.actionTimer / 0.22) * Math.PI) * 0.22
          : Math.sin(worldTime * 4.5) * 0.04;
      const hx = hero.x + Math.cos(aim) * (12 - recoilOff);
      const hy = hero.y - 4 + Math.sin(aim) * (10 - recoilOff);
      const wSize = weaponCfg.drawSize || 42;
      const gx = weaponCfg.gripX ?? 0.3;
      const gy = weaponCfg.gripY ?? 0.52;

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(aim + (aimLeft ? -swing : swing));
      if (aimLeft) ctx.scale(1, -1);
      if (isImgReady(wpnImg)) {
        ctx.drawImage(wpnImg, -wSize * gx, -wSize * gy, wSize, wSize);
      } else {
        ctx.fillStyle = weaponCfg.color || '#FFC312';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        drawRoundedRectPath(ctx, -6, -6, 24, 12, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (aimBehind) {
      drawHeldWeapon();
    }

    ctx.save();
    if (hero.invulnTimer > 0 && Math.floor(worldTime * 20) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }
    drawSpriteOrFallback(
      img,
      hero.x,
      hero.y - 8,
      74,
      flipX,
      (flash) => {
        ctx.fillStyle = flash ? '#FFFFFF' : heroCfg.accent || '#38BDF8';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        drawRoundedRectPath(ctx, -18, -14, 36, 36, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(0, -22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      },
      hero.flashTimer > 0,
      hero.squashX * strideSx,
      hero.squashY * strideSy,
      hero.tilt + strideTilt,
    );
    ctx.restore();

    if (!aimBehind) {
      drawHeldWeapon();
    }

    // 泡泡护盾 / 圣盾光环
    if (hero.shield > 0 || hero.aegisTimer > 0) {
      ctx.save();
      const pulse = Math.sin(worldTime * 8) * 2;
      ctx.strokeStyle = hero.aegisTimer > 0 ? '#FACC15' : '#38BDF8';
      ctx.fillStyle = hero.aegisTimer > 0 ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = hero.aegisTimer > 0 ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y - 6, 34 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 词能狂热状态外圈光环
    if (hero.overloadTimer > 0) {
      ctx.save();
      ctx.strokeStyle = Math.floor(worldTime * 12) % 2 === 0 ? '#FACC15' : '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y - 4, 36 + Math.sin(worldTime * 14) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 换弹读秒明快弧形进度条
    if (hero.reloadTimer > 0 && hero.reloadDuration > 0) {
      const pct = clamp(1 - hero.reloadTimer / hero.reloadDuration, 0, 1);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(hero.x, hero.y + 18, 26, Math.PI * 0.14, Math.PI * 0.86);
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hero.x, hero.y + 18, 26, Math.PI * 0.14, Math.PI * 0.14 + Math.PI * 0.72 * pct);
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();
      ctx.restore();
    }

    // 小鱼无人机绘制
    for (const drone of fishDrones) {
      ctx.save();
      ctx.translate(drone.x, drone.y);
      ctx.scale(drone.squashX, drone.squashY);
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 小尾巴
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-17, -6);
      ctx.lineTo(-17, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 小眼睛
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(5, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(6, -2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDayTargetEntity(t) {
    if (!isInViewport(t.x, t.y, 130)) return;
    drawShadow(t.x, t.y + 20, 28, 10);
    const wobble = t.wobbleTimer > 0 ? Math.sin(worldTime * 45) * 4 : 0;

    let img = null;
    if (t.kind === 'tree') {
      img = t.wobbleTimer > 0 ? assets.props[1] : assets.props[0];
    } else if (t.kind === 'crystal') {
      img = t.wobbleTimer > 0 ? assets.props[3] : assets.props[2];
    } else {
      const fIdx = t.stunTimer > 0 ? 1 : Math.floor(worldTime * 4) % 2 === 0 ? 0 : 2;
      img = assets.slime[fIdx];
    }

    const breathSx = t.kind === 'word_slime' ? 1 + Math.sin(worldTime * 5 + t.id) * 0.06 : 1;
    drawSpriteOrFallback(
      img,
      t.x + wobble,
      t.y - 10,
      t.kind === 'word_slime' ? 68 : 78,
      t.kind === 'word_slime' ? t.facing > 0 : false,
      (flash) => {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        if (t.kind === 'tree') {
          ctx.fillStyle = '#92400E';
          drawRoundedRectPath(ctx, -9, -4, 18, 28, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = flash ? '#FFFFFF' : '#84CC16';
          ctx.beginPath();
          ctx.arc(0, -18, 25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (t.kind === 'crystal') {
          ctx.fillStyle = flash ? '#FFFFFF' : '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(0, -36);
          ctx.lineTo(22, -6);
          ctx.lineTo(14, 20);
          ctx.lineTo(-14, 20);
          ctx.lineTo(-22, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = flash ? '#FFFFFF' : '#A78BFA';
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-8, -4, 5, 0, Math.PI * 2);
          ctx.arc(6, -4, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      t.flashTimer > 0,
      t.squashX * breathSx,
      t.squashY / breathSx,
      t.tilt,
    );

    if (t.stunTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💫', t.x + Math.sin(worldTime * 10) * 14, t.y - 44);
      ctx.restore();
    }
  }

  function drawWordCrateEntity(c) {
    if (!isInViewport(c.x, c.y, 120)) return;
    const bob = Math.sin(c.bobPhase) * 4;
    drawShadow(c.x, c.y + 18, 26, 9);
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.scale(c.squashX, c.squashY);

    // 发光底环
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 34 + Math.sin(worldTime * 6) * 3, 0, Math.PI * 2);
    ctx.fill();

    // 宝箱盒体
    ctx.fillStyle = c.flashTimer > 0 ? '#FFFFFF' : '#F59E0B';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, -22, -14, 44, 30, 8);
    ctx.fill();
    ctx.stroke();

    // 金色盒盖与锁扣
    ctx.fillStyle = '#FACC15';
    drawRoundedRectPath(ctx, -24, -20, 48, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    drawRoundedRectPath(ctx, -6, -11, 12, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemyEntity(e) {
    if (!isInViewport(e.x, e.y, 140)) return;
    drawShadow(e.x, e.y + e.radius * 0.55, e.radius * 0.95, e.radius * 0.35);

    let frameIdx = 0;
    if (e.type === 'boss') {
      if (e.hitTimer > 0) frameIdx = 1;
      else if (e.slamCharge > 0 || e.attackCooldown > e.attackRate - 0.28) frameIdx = 2;
      else frameIdx = 0;
    } else {
      if (e.hitTimer > 0) frameIdx = 1;
      else if (e.attackCooldown > e.attackRate - 0.25) frameIdx = 3;
      else frameIdx = Math.floor(e.animTime) % 2 === 0 ? 0 : 2;
    }

    const isSpecialType = e.type === 'shield_brute' || e.type === 'sapper';
    const list = e.type === 'boss' ? assets.boss : e.type === 'imp' ? assets.imp : assets.slime;
    const img = isSpecialType ? null : list[frameIdx];
    const flipX = !e.facingLeft;
    const drawSize = e.type === 'boss' ? 128 : e.type === 'imp' ? 66 : e.type === 'shield_brute' ? 76 : 64;
    const hopSx = (e.freezeTimer || 0) > 0 ? 1 : 1 + Math.sin(e.animTime * 2.2) * 0.055;

    ctx.save();
    if (e.type === 'boss' && e.slamCharge > 0) {
      const progress = 1 - e.slamCharge / 1.35;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 132, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + progress * 0.25})`;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#EF4444';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(e.x, e.y, 132 * progress, 0, Math.PI * 2);
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 拆塔爆破球：红紫闪烁自爆光环
    if (e.type === 'sapper') {
      const pulse = 0.5 + 0.5 * Math.sin(worldTime * 16 + e.id);
      ctx.beginPath();
      ctx.arc(e.x, e.y - 4, e.radius + 10 + pulse * 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(225, 29, 72, ${(0.14 + pulse * 0.16).toFixed(2)})`;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = pulse > 0.5 ? '#EF4444' : '#A855F7';
      ctx.stroke();
    }

    drawSpriteOrFallback(
      img,
      e.x,
      e.y - 8,
      drawSize,
      flipX,
      (flash) => {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        if (e.type === 'shield_brute') {
          ctx.fillStyle = flash ? '#FFFFFF' : '#1D4ED8';
          drawRoundedRectPath(ctx, -e.radius, -e.radius * 0.9, e.radius * 2, e.radius * 1.85, 14);
          ctx.fill();
          ctx.stroke();
          // 头盔护额与小角
          ctx.fillStyle = '#93C5FD';
          drawRoundedRectPath(ctx, -e.radius * 0.72, -e.radius * 0.65, e.radius * 1.44, e.radius * 0.48, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-8, -2, 4.5, 0, Math.PI * 2);
          ctx.arc(8, -2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.type === 'sapper') {
          ctx.fillStyle = flash ? '#FFFFFF' : '#9333EA';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // 炸弹引信与火花
          ctx.fillStyle = '#334155';
          drawRoundedRectPath(ctx, -5, -e.radius - 6, 10, 8, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = Math.floor(worldTime * 18) % 2 === 0 ? '#FACC15' : '#EF4444';
          ctx.beginPath();
          ctx.arc(0, -e.radius - 10, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(-6, -3, 4, 0, Math.PI * 2);
          ctx.arc(6, -3, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = flash
            ? '#FFFFFF'
            : e.slowTimer > 0 || (e.freezeTimer || 0) > 0
              ? '#38BDF8'
              : e.type === 'boss'
                ? '#7C3AED'
                : e.type === 'imp'
                  ? '#EC4899'
                  : '#4ADE80';
          ctx.beginPath();
          ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-e.radius * 0.35, -e.radius * 0.2, e.radius * 0.22, 0, Math.PI * 2);
          ctx.fill();
          if (e.hitTimer > 0) {
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-e.radius * 0.35, -e.radius * 0.2, e.radius * 0.12, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      },
      e.flashTimer > 0,
      e.squashX * hopSx,
      e.squashY / hopSx,
      e.tilt,
    );

    // 词盾护法：头顶/周身亮蓝六边形词盾光环
    if (e.type === 'shield_brute' && !e.shieldBroken) {
      ctx.save();
      ctx.translate(e.x, e.y - 6);
      ctx.rotate(worldTime * 1.4);
      const hr = e.radius + 11;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        if (k === 0) ctx.moveTo(Math.cos(a) * hr, Math.sin(a) * hr);
        else ctx.lineTo(Math.cos(a) * hr, Math.sin(a) * hr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();
      ctx.restore();
    }

    if (e.slowTimer > 0 || (e.freezeTimer || 0) > 0) {
      ctx.fillStyle = (e.freezeTimer || 0) > 0 ? 'rgba(186, 230, 253, 0.62)' : 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 6, e.radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }
    if (e.hitTimer > 0) {
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⭐', e.x - 10, e.y - e.radius - 14);
      ctx.fillText('⭐', e.x + 12, e.y - e.radius - 10);
    }

    if (e.hp < e.maxHp || e.type === 'boss') {
      const bw = e.type === 'boss' ? 96 : 44;
      const ratio = clamp(e.hp / e.maxHp, 0, 1);
      const by = e.y - e.radius - (e.type === 'boss' ? 28 : 18);
      drawRoundedRectPath(ctx, e.x - bw / 2, by, bw, 8, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      drawRoundedRectPath(ctx, e.x - bw / 2 + 1.5, by + 1.5, (bw - 3) * ratio, 5, 2.5);
      ctx.fillStyle = e.type === 'boss' ? '#F97316' : '#EF4444';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLootEntity(d) {
    if (!isInViewport(d.x, d.y, 80)) return;
    const bobY = d.y + Math.sin(d.bobPhase) * 4;
    drawShadow(d.x, d.y + 10, 11, 5);
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.5;
    if (d.kind === 'wood') {
      ctx.fillStyle = '#D97706';
      drawRoundedRectPath(ctx, d.x - 10, bobY - 8, 20, 14, 5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(d.x, bobY - 11);
      ctx.lineTo(d.x + 10, bobY);
      ctx.lineTo(d.x, bobY + 11);
      ctx.lineTo(d.x - 10, bobY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWordBubbles() {
    const list = state.phase === 'night' ? wordCrates : state.phase === 'day' || state.phase === 'blitz' ? dayTargets : [];
    if (list.length === 0) return;
    for (const t of list) {
      if (!isInViewport(t.x, t.y, 160)) continue;
      const text = t.labelText || t.word?.en || '';
      if (!text) continue;
      ctx.save();
      const fontSize = text.length > 9 ? 15 : 17;
      ctx.font = `800 ${fontSize}px "Nunito", "PingFang SC", sans-serif`;
      const tw = Math.max(66, ctx.measureText(text).width + 26);
      const bx = t.x - tw / 2;
      const by = t.y - 78;

      drawRoundedRectPath(ctx, bx, by + 4, tw, 32, 12);
      ctx.fillStyle = t.stunTimer > 0 ? '#E11D48' : '#1E293B';
      ctx.fill();

      drawRoundedRectPath(ctx, bx, by, tw, 32, 12);
      ctx.fillStyle =
        t.stunTimer > 0
          ? '#FFE4E6'
          : state.phase === 'night'
            ? '#FEF9C3'
            : resolvedQuestionMode === 'phonics'
              ? '#F5F3FF'
              : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = t.stunTimer > 0 ? '#E11D48' : resolvedQuestionMode === 'phonics' ? '#6D28D9' : '#1E293B';
      ctx.stroke();

      ctx.fillStyle = t.stunTimer > 0 ? '#BE123C' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, t.x, by + 16);

      if (t.hp < t.maxHp) {
        const bw = tw - 12;
        const ratio = clamp(t.hp / t.maxHp, 0, 1);
        drawRoundedRectPath(ctx, t.x - bw / 2, by + 35, bw, 6, 3);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        drawRoundedRectPath(ctx, t.x - bw / 2 + 1, by + 36, (bw - 2) * ratio, 4, 2);
        ctx.fillStyle = '#84CC16';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawNightLightingOverlay() {
    if (nightAlpha <= 0.01) return;
    const theme = getActiveTheme();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = clamp(nightAlpha * 1.9, 0, 0.92);
    ctx.fillStyle = theme.nightTint || 'rgba(18, 28, 66, 0.36)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalAlpha = 1;

    // 预烘焙 128×128 暖金光晕零 Gradient 分配极速叠绘
    ctx.globalCompositeOperation = 'lighter';
    const drawWarmGlow = (wx, wy, radiusWorld, alpha = 0.25) => {
      const sx = (wx - camX) * camZoom + viewW * 0.5;
      const sy = (wy - camY) * camZoom + viewH * 0.5;
      const sr = radiusWorld * camZoom;
      if (sx + sr < 0 || sx - sr > viewW || sy + sr < 0 || sy - sr > viewH) return;
      if (warmGlowCanvas) {
        ctx.globalAlpha = alpha;
        ctx.drawImage(warmGlowCanvas, sx - sr, sy - sr, sr * 2, sr * 2);
      } else {
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = '#FFE082';
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawWarmGlow(base.x, base.y, 280, 0.36);
    drawWarmGlow(base.x - 106, base.y - 126, 115, 0.28);
    drawWarmGlow(base.x + 106, base.y - 126, 115, 0.28);
    drawWarmGlow(base.x - 106, base.y + 86, 115, 0.28);
    drawWarmGlow(base.x + 106, base.y + 86, 115, 0.28);
    if (!hero.isDead) drawWarmGlow(hero.x, hero.y, 220, 0.3);
    for (const slot of pads) {
      if (slot.building) drawWarmGlow(slot.pad.x, slot.pad.y, 165, 0.24);
    }
    for (const c of wordCrates) {
      drawWarmGlow(c.x, c.y, 140, 0.28);
    }
    ctx.restore();
  }

  function drawScreenEdgeArrows() {
    const targets = state.phase === 'night' ? wordCrates : state.phase === 'day' || state.phase === 'blitz' ? dayTargets : [];
    if (targets.length === 0) return;
    const padMargin = 38;
    const halfW = viewW * 0.5 - padMargin;
    const halfH = viewH * 0.5 - padMargin;
    if (halfW <= 20 || halfH <= 20) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const t of targets) {
      const sx = (t.x - camX) * camZoom + viewW * 0.5;
      const sy = (t.y - camY) * camZoom + viewH * 0.5;
      if (sx >= 32 && sx <= viewW - 32 && sy >= 56 && sy <= viewH - 32) continue;

      const dx = sx - viewW * 0.5;
      const dy = sy - viewH * 0.5;
      const scale = Math.min(halfW / (Math.abs(dx) || 1), halfH / (Math.abs(dy) || 1));
      const ax = viewW * 0.5 + dx * scale;
      const ay = viewH * 0.5 + dy * scale;
      const ang = Math.atan2(dy, dx);
      const distMeters = Math.max(1, Math.round(Math.hypot(t.x - hero.x, t.y - hero.y) / 30));
      const letter = (t.labelText || t.word?.en || '?')[0].toUpperCase();

      ctx.save();
      ctx.translate(ax, ay);

      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = '#FFC312';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(8, -9);
      ctx.lineTo(8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, 0, -4);
      ctx.fillStyle = '#0284C7';
      ctx.font = '800 9px sans-serif';
      ctx.fillText(`${distMeters}m`, 0, 8);

      ctx.restore();
    }

    ctx.restore();
  }

  function drawVirtualJoystick() {
    if (!input?.getJoystickVisual) return;
    const j = input.getJoystickVisual();
    if (!j || !j.active) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.beginPath();
    ctx.arc(j.ox, j.oy, j.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(j.kx, j.ky, 22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    if (viewW <= 0 || viewH <= 0) return;

    const halfW = viewW / (2 * camZoom);
    const halfH = viewH / (2 * camZoom);
    vpLeft = camX - halfW;
    vpRight = camX + halfW;
    vpTop = camY - halfH;
    vpBottom = camY + halfH;

    const theme = getActiveTheme();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = theme.seaMid || '#0EA5E9';
    ctx.fillRect(0, 0, viewW, viewH);

    const sx = shakeMag > 0.1 ? randRange(-shakeMag, shakeMag) : 0;
    const sy = shakeMag > 0.1 ? randRange(-shakeMag, shakeMag) : 0;
    ctx.save();
    ctx.translate(viewW * 0.5 + sx, viewH * 0.5 + sy);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);

    drawIslandWorld();
    drawAimAndLockOn();

    // 翻滚冰径减速圈（地面层）
    for (const ft of frostTrails) {
      if (!isInViewport(ft.x, ft.y, ft.radius + 20)) continue;
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ft.x, ft.y, ft.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 烈焰炮地面灼烧余烬圈
    for (const bz of burnZones) {
      if (!isInViewport(bz.x, bz.y, bz.radius + 20)) continue;
      const alpha = clamp(bz.life / (bz.maxLife || 2.5), 0, 1);
      const pulse = 1 + Math.sin(worldTime * 10 + bz.x) * 0.06;
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.32)';
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bz.x, bz.y, bz.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.beginPath();
      ctx.arc(bz.x, bz.y, bz.radius * 0.52 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Y-Sorting 地面实体集合（全部带视口裁剪）
    const drawList = [];
    if (currentMode !== 'blitz') {
      if (isInViewport(base.x, base.y, 160)) {
        drawList.push({ sortY: base.y + 30, fn: drawBaseEntity });
      }
      for (const slot of pads) {
        if (slot.building && isInViewport(slot.pad.x, slot.pad.y, 130)) {
          drawList.push({ sortY: slot.pad.y + 20, fn: () => drawBuildingEntity(slot) });
        }
      }
    }

    const propIndices = theme.propIndices || [0, 2, 3];
    for (const dp of decorProps) {
      if (!isInViewport(dp.x, dp.y, 110)) continue;
      drawList.push({
        sortY: dp.y + 18,
        fn: () => {
          drawShadow(dp.x, dp.y + 18, 26, 9);
          const scIdx = propIndices[dp.slotIdx % propIndices.length];
          const img = assets.scenicProps[scIdx] || assets.props[dp.slotIdx % 4];
          drawSpriteOrFallback(img, dp.x, dp.y - 10, 84 * dp.scale, false, () => {
            ctx.fillStyle = '#4ADE80';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        },
      });
    }

    for (const t of dayTargets) {
      if (isInViewport(t.x, t.y, 130)) {
        drawList.push({ sortY: t.y + 18, fn: () => drawDayTargetEntity(t) });
      }
    }
    for (const c of wordCrates) {
      if (isInViewport(c.x, c.y, 120)) {
        drawList.push({ sortY: c.y + 16, fn: () => drawWordCrateEntity(c) });
      }
    }
    for (const d of lootDrops) {
      if (isInViewport(d.x, d.y, 80)) {
        drawList.push({ sortY: d.y + 10, fn: () => drawLootEntity(d) });
      }
    }
    for (const e of enemies) {
      if (isInViewport(e.x, e.y, 140)) {
        drawList.push({ sortY: e.y + e.radius * 0.45, fn: () => drawEnemyEntity(e) });
      }
    }
    drawList.push({ sortY: hero.y + 16, fn: drawHeroEntity });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.fn();

    // 剑气月牙斩 & 枪口青橙水花弧光
    for (const arc of slashArcs) {
      if (!isInViewport(arc.x, arc.y, 120)) continue;
      const alpha = arc.life / arc.maxLife;
      ctx.save();
      ctx.translate(arc.x, arc.y);
      ctx.rotate(arc.angle);
      ctx.globalAlpha = alpha;
      if (arc.kind === 'muzzle') {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, arc.radius * 0.85, -0.7, 0.7);
        ctx.stroke();
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, arc.radius * 0.55, -0.55, 0.55);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, arc.radius * 0.72, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, arc.radius * 0.76, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 冲击波（零 per-frame gradient，支持彩虹 / 蓝黄超导 / 冰霜裂纹环）
    for (const sw of shockwaves) {
      if (!isInViewport(sw.x, sw.y, sw.maxRadius + 30)) continue;
      const alpha = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (sw.color === 'rainbow') {
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#FFC312';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(4, sw.radius * 0.92), 0, Math.PI * 2);
        ctx.stroke();
      } else if (sw.color === 'superconduct') {
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(4, sw.radius * 0.84), 0, Math.PI * 2);
        ctx.stroke();
      } else if (sw.color === 'frost_crack') {
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.3;
          ctx.beginPath();
          ctx.moveTo(sw.x + Math.cos(a) * sw.radius * 0.35, sw.y + Math.sin(a) * sw.radius * 0.35);
          ctx.lineTo(sw.x + Math.cos(a + 0.14) * sw.radius * 0.7, sw.y + Math.sin(a + 0.14) * sw.radius * 0.7);
          ctx.lineTo(sw.x + Math.cos(a) * sw.radius, sw.y + Math.sin(a) * sw.radius);
          ctx.stroke();
        }
      } else {
        ctx.lineWidth = 7;
        ctx.strokeStyle = sw.color;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 高亮分叉锯齿闪电链 + 落雷光环
    for (const bolt of lightningArcs) {
      const alpha = bolt.life / bolt.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      const p1x = bolt.x1 + (bolt.x2 - bolt.x1) * 0.33 + randRange(-14, 14);
      const p1y = bolt.y1 + (bolt.y2 - bolt.y1) * 0.33 + randRange(-14, 14);
      const p2x = bolt.x1 + (bolt.x2 - bolt.x1) * 0.67 + randRange(-14, 14);
      const p2y = bolt.y1 + (bolt.y2 - bolt.y1) * 0.67 + randRange(-14, 14);
      ctx.strokeStyle = bolt.color || '#38BDF8';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bolt.x1, bolt.y1);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(bolt.x2, bolt.y2);
      ctx.stroke();

      // 侧面分叉电弧
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p1x + randRange(-26, 26), p1y + randRange(-26, 26));
      ctx.moveTo(p2x, p2y);
      ctx.lineTo(p2x + randRange(-24, 24), p2y + randRange(-24, 24));
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bolt.x1, bolt.y1);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(bolt.x2, bolt.y2);
      ctx.stroke();

      if (bolt.impactRing) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bolt.x2, bolt.y2, 16 + (1 - alpha) * 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 穿透激光炮光束
    for (const beam of laserBeams) {
      const alpha = beam.life / beam.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = beam.color || '#38BDF8';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // 彩墨子弹 / 回旋镖 / 冰霜法球
    for (const p of projectiles) {
      if (!isInViewport(p.x, p.y, 90)) continue;
      ctx.save();
      for (let t = 0; t < p.trail.length; t++) {
        const pt = p.trail[t];
        ctx.globalAlpha = ((t + 1) / (p.trail.length + 1)) * 0.42;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.radius * ((t + 1) / p.trail.length) * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (p.kind === 'boomerang') {
        // 橙金风刃旋涡拖尾环 + 旋转绘制 wpn-2.png
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(-(p.spinAngle || 0) * 0.7);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 0.75);
        ctx.stroke();
        ctx.strokeStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(0, 0, 22, Math.PI, Math.PI * 1.75);
        ctx.stroke();
        ctx.restore();

        ctx.translate(p.x, p.y);
        ctx.rotate(p.spinAngle || 0);
        const bImg = assets.weapons[1];
        if (isImgReady(bImg)) {
          ctx.drawImage(bImg, -21, -21, 42, 42);
        } else {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-14, -10);
          ctx.quadraticCurveTo(6, -18, 16, 0);
          ctx.quadraticCurveTo(4, -4, -12, 12);
          ctx.quadraticCurveTo(-4, 0, -14, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (p.kind === 'frost_orb') {
        // 六角冰晶旋转法球
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spinAngle || 0);
        ctx.fillStyle = '#BAE6FD';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const r = k % 2 === 0 ? p.radius + 3 : p.radius * 0.52;
          const a = (k / 12) * Math.PI * 2;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.38, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star_arrow') {
        const ang = Math.atan2(p.vy || 0, p.vx || 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, -6);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'flame_orb') {
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#7C2D12';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(p.x - 2, p.y - 2, p.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x - 2.5, p.y - 2.5, p.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 迫击炮抛物礼花弹 + 落点预警红圈
    for (const m of mortarShells) {
      const u = clamp(m.t / (m.dur || 0.6), 0, 1);
      const gx = m.sx + (m.tx - m.sx) * u;
      const gy = m.sy + (m.ty - m.sy) * u;
      const sy = gy - 4 * (m.arcH || 100) * u * (1 - u);
      if (!isInViewport(gx, gy, 180) && !isInViewport(m.tx, m.ty, 180)) continue;

      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(m.tx, m.ty, Math.max(12, (m.splash || 90) * u), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = m.color || '#EC4899';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(gx, sy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(gx - 3, sy - 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 彩墨粒子
    for (const pt of particles) {
      if (!isInViewport(pt.x, pt.y, 60)) continue;
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawWordBubbles();

    // 飘字
    for (const pp of popups) {
      if (!isInViewport(pp.x, pp.y, 120)) continue;
      ctx.save();
      ctx.globalAlpha = clamp(pp.life / pp.maxLife, 0, 1);
      ctx.font = `900 ${Math.round(18 * pp.scale)}px "Nunito", "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1E293B';
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    // 视口内主题氛围粒子（白天按主题飘绿叶/樱花瓣/星尘，夜晚统一闪烁暖金萤火虫）
    const isNightGlow = nightAlpha >= 0.22;
    const moteLimit = isNightGlow ? 14 : 10;
    const vpW = Math.max(1, vpRight - vpLeft);
    const vpH = Math.max(1, vpBottom - vpTop);
    for (let i = 0; i < moteLimit; i++) {
      const m = ambientMotes[i];
      const mx = vpLeft + m.u * vpW;
      const my = vpTop + m.v * vpH;
      ctx.save();
      if (isNightGlow) {
        const tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(worldTime * 3.4 + m.phase));
        ctx.globalAlpha = tw * 0.32;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = tw;
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme.particleType === 'sakura') {
        ctx.translate(mx, my);
        ctx.rotate(Math.sin(worldTime * 2.2 + m.phase) * 0.9 + m.phase);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = i % 2 === 0 ? '#F9A8D4' : '#FBCFE8';
        ctx.strokeStyle = '#BE185D';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * 1.25, m.size * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (theme.particleType === 'stars') {
        const tw = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(worldTime * 3.2 + m.phase));
        ctx.globalAlpha = tw;
        ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#C4B5FD';
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(mx, my);
        ctx.rotate(Math.sin(worldTime * 1.8 + m.phase) * 0.8 + m.phase);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = m.color;
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * 1.35, m.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore(); // 结束世界空间

    drawNightLightingOverlay();
    drawScreenEdgeArrows();
    drawVirtualJoystick();
  }

  // ---------- 14. 主循环 & 状态同步 ----------
  function loop(timestamp) {
    if (destroyed) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDeltaMs = timestamp - lastTimestamp;
    const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
    lastTimestamp = timestamp;

    const frameStart = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    if (running && !paused) {
      update(dt);
    }
    render();
    const frameEnd = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const workMs = Math.max(0.1, frameEnd - frameStart);
    avgFrameMs = avgFrameMs * 0.88 + workMs * 0.12;

    rafId = requestAnimationFrame(loop);
  }

  function checkSpritesReady() {
    const heroSpritesLoaded = HERO_ROSTER.every((h) => {
      const entry = assets.heroes[h.id];
      if (!entry) return false;
      return Object.values(entry.dirs).every((frames) => Array.isArray(frames) && frames.length > 0 && frames.every(isImgReady));
    });
    const turretEntries = Object.values(assets.turrets);
    const turretSpritesLoaded = turretEntries.length > 0 && turretEntries.every(isImgReady);
    const themeTileLoaded = isImgReady(assets.themeTiles[currentThemeId]);
    const allThemeTilesLoaded = Object.values(assets.themeTiles).length > 0 && Object.values(assets.themeTiles).every(isImgReady);
    return { heroSpritesLoaded, turretSpritesLoaded, themeTileLoaded, allThemeTilesLoaded };
  }

  function getDebugSnapshot() {
    const boss = enemies.find((e) => e.type === 'boss') || null;
    const reloading = hero.reloadTimer > 0;
    const reloadPct =
      reloading && hero.reloadDuration > 0
        ? Math.round(clamp(1 - hero.reloadTimer / hero.reloadDuration, 0, 1) * 100)
        : 0;
    const avgTowerEnergy = getAvgTowerEnergy();
    const wordProgress = wordDirector?.getProgress?.() || state.wordProgress || null;
    const weaponsSpriteLoaded = assets.weapons.length > 0 && assets.weapons.every(isImgReady);
    const { heroSpritesLoaded, turretSpritesLoaded, themeTileLoaded, allThemeTilesLoaded } = checkSpritesReady();
    const turretAngles = pads
      .filter((p) => p.building)
      .map((p) => ({
        padId: p.pad.id,
        type: p.building.type,
        aimAngle: Number((p.building.aimAngle || 0).toFixed(3)),
        spinAngle: Number((p.building.spinAngle || 0).toFixed(3)),
      }));

    return {
      running,
      paused,
      mode: currentMode,
      heroId: currentHeroId,
      arenaTheme: currentThemeId,
      questionStyle: currentQuestionStyle,
      resolvedQuestionMode,
      phonicsState: phonicsState ? { ...phonicsState, steps: [...phonicsState.steps] } : null,
      weaponId: currentWeaponId,
      terrainBaked: Boolean(terrainCanvas && terrainReady),
      bakedThemeId,
      avgFrameMs: Number(avgFrameMs.toFixed(2)),
      ammo: hero.ammo,
      maxAmmo: hero.maxAmmo,
      reloading,
      reloadPct,
      overloadTimer: Number(hero.overloadTimer.toFixed(2)),
      avgTowerEnergy,
      wordProgress,
      perkPoolSize: PERK_POOL.length,
      weaponsSpriteLoaded,
      heroSpritesLoaded,
      turretSpritesLoaded,
      themeTileLoaded,
      allThemeTilesLoaded,
      turretAngles,
      mortarShellCount: mortarShells.length,
      burnZoneCount: burnZones.length,
      activePerks: { ...state.activePerks },
      pendingPerkChoices: state.pendingPerkChoices ? state.pendingPerkChoices.map((c) => ({ ...c })) : null,
      wave: state.wave,
      blitzScore: state.blitzScore,
      cratesCount: wordCrates.length,
      projectileCount: projectiles.length,
      boomerangCount: projectiles.filter((p) => p.kind === 'boomerang').length,
      kills: state.kills,
      towerOverdriveTimer: Number(state.towerOverdriveTimer.toFixed(2)),
      day: state.day,
      phase: state.phase,
      phaseTimer: Number(state.phaseTimer.toFixed(2)),
      wood: state.wood,
      crystal: state.crystal,
      combo: state.combo,
      maxCombo: state.maxCombo,
      ultCharge: state.ultCharge,
      wordsLearnedCount: state.wordsLearnedCount,
      bountyWord: state.bountyWord ? { ...state.bountyWord } : null,
      hero: {
        x: Math.round(hero.x),
        y: Math.round(hero.y),
        hp: Math.round(hero.hp),
        maxHp: hero.maxHp,
        shield: Math.round(hero.shield || 0),
        maxShield: hero.maxShield || 0,
        dir8: hero.dir8,
        facingAngle: Number((hero.facingAngle || 0).toFixed(3)),
        aimAngle: Number((hero.aimAngle || 0).toFixed(3)),
        skillCharge: hero.skillCharge || 0,
        skillCooldown: Number((hero.skillCooldown || 0).toFixed(2)),
        aegisTimer: Number((hero.aegisTimer || 0).toFixed(2)),
        ammo: hero.ammo,
        maxAmmo: hero.maxAmmo,
        reloading,
        reloadPct,
        overloadTimer: Number(hero.overloadTimer.toFixed(2)),
        isDead: hero.isDead,
        respawnTimer: Number(hero.respawnTimer.toFixed(2)),
        rollCooldown: Number(hero.rollCooldown.toFixed(2)),
        invulnTimer: Number(hero.invulnTimer.toFixed(2)),
      },
      base: {
        x: base.x,
        y: base.y,
        hp: Math.round(base.hp),
        maxHp: base.maxHp,
      },
      activePadId: activePad?.pad?.id || null,
      buildings: pads
        .filter((p) => p.building)
        .map((p) => ({ padId: p.pad.id, ...p.building })),
      dayTargets: dayTargets.map((t) => ({
        id: t.id,
        kind: t.kind,
        x: Math.round(t.x),
        y: Math.round(t.y),
        hp: Math.round(t.hp),
        isCorrect: t.isCorrect,
        stepIndex: t.stepIndex ?? -1,
        labelText: t.labelText || t.word?.en || '',
        word: t.word?.en || '',
      })),
      enemies: enemies.map((e) => ({
        id: e.id,
        type: e.type,
        x: Math.round(e.x),
        y: Math.round(e.y),
        hp: Math.round(e.hp),
        maxHp: e.maxHp,
        slowed: e.slowTimer > 0,
        shieldBroken: Boolean(e.shieldBroken),
      })),
      boss: boss
        ? {
            x: Math.round(boss.x),
            y: Math.round(boss.y),
            hp: Math.round(boss.hp),
            maxHp: boss.maxHp,
            charging: boss.slamCharge > 0,
          }
        : null,
      canvas: {
        width: canvas.width,
        height: canvas.height,
        viewW,
        viewH,
        dpr,
        camZoom: Number(camZoom.toFixed(3)),
      },
      assetsLoaded: {
        loaded: loadedAssetCount,
        total: totalAssetCount,
      },
    };
  }

  function emitStateChange(immediate = false) {
    if (!callbacks.onStateChange) return;
    if (immediate) hudSyncTimer = 0;
    const boss = enemies.find((e) => e.type === 'boss') || null;
    const reloading = hero.reloadTimer > 0;
    const reloadPct =
      reloading && hero.reloadDuration > 0
        ? Math.round(clamp(1 - hero.reloadTimer / hero.reloadDuration, 0, 1) * 100)
        : 0;
    const avgTowerEnergy = getAvgTowerEnergy();
    const wordProgress = wordDirector?.getProgress?.() || state.wordProgress || null;
    const weaponsSpriteLoaded = assets.weapons.length > 0 && assets.weapons.every(isImgReady);
    const { heroSpritesLoaded, turretSpritesLoaded, themeTileLoaded } = checkSpritesReady();

    callbacks.onStateChange({
      running,
      paused,
      mode: currentMode,
      heroId: currentHeroId,
      arenaTheme: currentThemeId,
      questionStyle: currentQuestionStyle,
      resolvedQuestionMode,
      phonicsState: phonicsState ? { ...phonicsState, steps: [...phonicsState.steps] } : null,
      weaponId: currentWeaponId,
      ammo: hero.ammo,
      maxAmmo: hero.maxAmmo,
      reloading,
      reloadPct,
      overloadTimer: Number(hero.overloadTimer.toFixed(2)),
      avgTowerEnergy,
      wordProgress,
      perkPoolSize: PERK_POOL.length,
      weaponsSpriteLoaded,
      heroSpritesLoaded,
      turretSpritesLoaded,
      themeTileLoaded,
      wave: state.wave,
      blitzScore: state.blitzScore,
      kills: state.kills,
      cratesCount: wordCrates.length,
      towerOverdriveTimer: Number(state.towerOverdriveTimer.toFixed(1)),
      activePerks: { ...state.activePerks },
      pendingPerkChoices: state.pendingPerkChoices ? [...state.pendingPerkChoices] : null,
      day: state.day,
      totalDays: currentMode === 'classic' ? WORLD_CONFIG.totalDays : 0,
      phase: state.phase,
      phaseTimer: Math.max(0, Math.ceil(state.phaseTimer)),
      wood: state.wood,
      crystal: state.crystal,
      combo: state.combo,
      maxCombo: state.maxCombo,
      ultCharge: state.ultCharge,
      skillCharge: hero.skillCharge || 0,
      skillCooldown: Number((hero.skillCooldown || 0).toFixed(2)),
      aegisTimer: Number((hero.aegisTimer || 0).toFixed(2)),
      wordsLearnedCount: state.wordsLearnedCount,
      bountyWord: state.bountyWord,
      heroHp: Math.round(hero.hp),
      heroMaxHp: hero.maxHp,
      heroShield: Math.round(hero.shield || 0),
      heroMaxShield: hero.maxShield || 0,
      heroDead: hero.isDead,
      heroRespawn: Math.ceil(hero.respawnTimer),
      rollCooldown: hero.rollCooldown,
      baseHp: Math.round(base.hp),
      baseMaxHp: base.maxHp,
      enemyCount: enemies.length,
      boss: boss ? { name: boss.name, hp: Math.round(boss.hp), maxHp: boss.maxHp } : null,
    });
  }

  // ---------- 15. 公共接口与测试调试钩子 ----------
  function start(opts = {}) {
    currentOpts = { ...opts };
    currentDiff = DIFFICULTIES[opts.difficulty] || DIFFICULTIES.standard;
    currentMode = opts.mode === 'endless' || opts.mode === 'blitz' ? opts.mode : 'classic';
    currentWeaponId = WEAPON_MAP.has(opts.weaponId) ? opts.weaponId : 'blaster';
    currentHeroId = HERO_MAP.has(opts.heroId) ? opts.heroId : 'fish_captain';
    currentThemeId = THEME_MAP.has(opts.arenaTheme) ? opts.arenaTheme : 'coral';
    const validStyles = ['mixed', 'choose_word', 'choose_meaning', 'listen', 'phonics'];
    currentQuestionStyle = validStyles.includes(opts.questionStyle) ? opts.questionStyle : 'mixed';
    resolvedQuestionMode = 'choose_word';
    phonicsState = null;
    questionCycleCount = 0;

    notifiedExpandedUnits = new Set();
    wordDirector =
      typeof memory?.createSessionWordDirector === 'function'
        ? memory.createSessionWordDirector({
            edition: opts.edition || 'pep',
            semester: opts.semester || 'g3s1',
            unitScope: opts.unitScope || 'all',
            climbTier: opts.climbTier || null,
          })
        : null;

    state.day = 1;
    state.wave = 1;
    state.phase = currentMode === 'blitz' ? 'blitz' : 'day';
    state.phaseTimer =
      currentMode === 'blitz' ? 120 : currentMode === 'endless' ? 18 : currentDiff.daySec;
    state.wood = currentDiff.startWood;
    state.crystal = currentDiff.startCrystal;
    state.combo = 0;
    state.maxCombo = 0;
    state.ultCharge = 0;
    state.wordsLearnedCount = 0;
    state.dayWordsCorrect = 0;
    state.buildingsBuilt = 0;
    state.kills = 0;
    state.blitzScore = 0;
    state.recentMasteredWord = '';
    state.wordProgress = wordDirector?.getProgress?.() || null;
    state.recentWordIds = [];
    state.lastPadSignature = '';
    state.activePerks = {};
    state.pendingPerkChoices = null;
    state.perkAnswerCounter = 0;
    state.vampKillCounter = 0;
    state.towerOverdriveTimer = 0;

    base.hp = WORLD_CONFIG.baseMaxHp;
    base.maxHp = WORLD_CONFIG.baseMaxHp;
    base.flashTimer = 0;
    base.squashX = 1;
    base.squashY = 1;
    base.tilt = 0;

    const heroCfg = getHeroConfig();
    hero.x = WORLD_CONFIG.baseX;
    hero.y = currentMode === 'blitz' ? WORLD_CONFIG.baseY : WORLD_CONFIG.baseY + 115;
    hero.maxHp = heroCfg.hp || WORLD_CONFIG.heroMaxHp;
    hero.hp = hero.maxHp;
    hero.maxShield = heroCfg.shield || 0;
    hero.shield = hero.maxShield;
    hero.facing = 1;
    hero.facingAngle = Math.PI * 0.5;
    hero.dir8 = 2;
    hero.aimAngle = 0;
    hero.fireTimer = 0;
    hero.actionTimer = 0;
    hero.weaponRecoil = 0;
    hero.maxAmmo = getHeroMaxAmmo();
    hero.ammo = hero.maxAmmo;
    hero.reloadTimer = 0;
    hero.reloadDuration = getHeroReloadDuration();
    hero.overloadTimer = 0;
    hero.skillCharge = 3;
    hero.skillCooldown = 0;
    hero.aegisTimer = 0;
    hero.isDead = false;
    hero.respawnTimer = 0;
    hero.rollTimer = 0;
    hero.rollCooldown = 0;
    hero.invulnTimer = 0.5;
    hero.afterimages = [];
    hero.squashX = 1;
    hero.squashY = 1;
    hero.tilt = 0;
    hero.dustTimer = 0;

    pads = BUILD_PADS.map((pad) => ({ pad, building: null }));
    activePad = null;
    enemies = [];
    wordCrates = [];
    fishDrones = [];
    lootDrops = [];
    projectiles = [];
    mortarShells = [];
    burnZones = [];
    frostTrails = [];
    slashArcs = [];
    shockwaves = [];
    lightningArcs = [];
    laserBeams = [];
    particles = [];
    popups = [];
    nightAlpha = 0;

    waveCtrl.spawnTimer = 1.0;
    waveCtrl.spawnInterval = 2.0;
    waveCtrl.spawnedCount = 0;
    waveCtrl.bossSpawned = false;
    waveCtrl.bossDefeated = false;
    waveCtrl.crateTimer = 4.5;

    resize();
    if (!terrainReady || bakedThemeId !== currentThemeId) bakeIslandTerrain(currentThemeId);
    camX = hero.x;
    camY = hero.y;
    spawnDayTargetsForBounty();
    updateActivePad(true);

    running = true;
    paused = false;
    lastTimestamp = 0;
    try {
      audio?.setBgmPhase?.('day');
    } catch {
      // ignore
    }
    if (!rafId && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(loop);
    }

    const bannerTitle =
      currentMode === 'blitz'
        ? '⚡ 极速单词突袭 · 120s!'
        : currentMode === 'endless'
          ? '♾️ 无尽割草 · 第 1 波整备!'
          : '第 1 天 · 阳光海岛启程！';
    const bannerSub =
      currentMode === 'blitz'
        ? '走位砍对 4 个悬赏词怪叠连击高分 + 三选一强化！'
        : '砍对悬赏单词树/矿石收集资源，建造风车与炮塔守夜！';

    callbacks.onPhaseBanner?.({
      day: 1,
      wave: 1,
      mode: currentMode,
      phase: state.phase,
      title: bannerTitle,
      subtitle: bannerSub,
    });
    emitStateChange(true);
  }

  function stop() {
    running = false;
    paused = false;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
    emitStateChange(true);
  }

  function pause(flag) {
    paused = Boolean(flag);
    emitStateChange(true);
  }

  function skipDayToNight() {
    if (!running || state.phase !== 'day') return false;
    const hasLowEnergyTower = pads.some((slot) => {
      const b = slot.building;
      if (!isEnergyTower(b)) return false;
      const maxE = b.maxEnergy || getTowerMaxEnergy();
      const curE = typeof b.energy === 'number' ? b.energy : maxE;
      return curE < maxE * 0.85;
    });
    if (state.dayWordsCorrect < 1 && hasLowEnergyTower) {
      callbacks.onToast?.('先找对 1 个单词给炮塔充满词能再迎战吧！', 'warn');
      safeSfx('error', { volume: 0.45 });
      return false;
    }
    enterNightPhase();
    return true;
  }

  function setArenaTheme(themeId) {
    if (!THEME_MAP.has(themeId)) return false;
    currentThemeId = themeId;
    bakeIslandTerrain(currentThemeId);
    emitStateChange(true);
    return true;
  }

  function speakCurrentWord() {
    if (!state.bountyWord?.en) return false;
    try {
      audio?.speakWord?.(state.bountyWord.en);
    } catch {
      // ignore
    }
    return true;
  }

  function debugForcePhase(day, phase) {
    const maxD = currentMode === 'classic' ? WORLD_CONFIG.totalDays : 99;
    const d = clamp(Number(day) || 1, 1, maxD);
    state.day = d;
    state.wave = d;
    running = true;
    paused = false;
    if (phase === 'night') {
      enterNightPhase();
      nightAlpha = 0.45;
      const isBoss = (currentMode === 'classic' && d === 3) || (currentMode === 'endless' && d % 3 === 0);
      if (isBoss && !waveCtrl.bossSpawned) {
        waveCtrl.bossSpawned = true;
        spawnEnemy('boss', base.x + 340, base.y - 25);
        if (currentMode === 'endless' && d >= 6 && d % 3 === 0) {
          spawnEnemy('boss', base.x - 340, base.y + 25);
        }
        spawnEnemy('slime', base.x + 290, base.y + 85);
        spawnEnemy('imp', base.x - 310, base.y - 70);
        spawnEnemy('slime', base.x - 280, base.y + 95);
      } else if (!isBoss) {
        spawnEnemy('slime', base.x + 320, base.y + 40);
        spawnEnemy('slime', base.x - 320, base.y - 40);
      }
      if (wordCrates.length === 0) spawnNightWordCrates();
    } else if (phase === 'blitz') {
      currentMode = 'blitz';
      state.phase = 'blitz';
      state.phaseTimer = 120;
      spawnDayTargetsForBounty();
    } else {
      enterDayPhase(d);
    }
    if (!rafId && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(loop);
    }
    return getDebugSnapshot();
  }

  function debugTeleport(x, y) {
    const cl = clampToIsland(Number(x) || base.x, Number(y) || base.y, hero.radius);
    hero.x = cl.x;
    hero.y = cl.y;
    camX = hero.x;
    camY = hero.y;
    updateActivePad(true);
    emitStateChange(true);
    return { x: hero.x, y: hero.y, activePadId: activePad?.pad?.id || null };
  }

  function debugHitTarget(kind = 'correct') {
    if (kind === 'correct') {
      let target = null;
      if (resolvedQuestionMode === 'phonics' && phonicsState) {
        target = dayTargets.find((t) => t.stepIndex === phonicsState.stepIdx);
      }
      if (!target) {
        target = dayTargets.find((t) => t.isCorrect);
      }
      if (target) {
        damageDayTarget(target, 999);
        return true;
      }
      const crate = wordCrates.find((c) => c.isCorrect);
      if (crate) {
        damageWordCrate(crate, 999);
        return true;
      }
      return false;
    }
    if (kind === 'wrong') {
      const target = dayTargets.find((t) => !t.isCorrect);
      if (target) {
        damageDayTarget(target, 999);
        return true;
      }
      const crate = wordCrates.find((c) => !c.isCorrect);
      if (crate) {
        damageWordCrate(crate, 999);
        return true;
      }
      return false;
    }
    if (kind === 'crate') {
      const crate = wordCrates.find((c) => c.isCorrect) || wordCrates[0];
      if (crate) {
        damageWordCrate(crate, 999);
        return true;
      }
      return false;
    }
    if (kind === 'boss') {
      const boss = enemies.find((e) => e.type === 'boss');
      if (boss) {
        damageEnemy(boss, Math.ceil(boss.maxHp * 0.55), true);
        return true;
      }
      return false;
    }
    if (kind === 'enemy') {
      const enemy = enemies[0];
      if (enemy) {
        damageEnemy(enemy, 999, true);
        return true;
      }
      return false;
    }
    return false;
  }

  function debugTriggerPerkChoice(reason = 'debug') {
    return triggerPerkChoice(reason);
  }

  function debugStep(dt = 0.016) {
    if (running && !paused) {
      update(dt);
    }
    render();
    return getDebugSnapshot();
  }

  function destroy() {
    destroyed = true;
    stop();
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', resize);
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
  }

  return {
    start,
    stop,
    pause,
    destroy,
    resize,
    skipDayToNight,
    buildAtActivePad,
    upgradeActivePad,
    repairActivePad,
    demolishActivePad,
    selectPerk,
    triggerRollOrUlt,
    triggerHeroTacticSkill,
    setArenaTheme,
    speakCurrentWord,
    getDebugSnapshot,
    debugForcePhase,
    debugTeleport,
    debugHitTarget,
    debugTriggerPerkChoice,
    debugStep,
  };
}
