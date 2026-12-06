/**
 * 《小鱼书包·单词彩墨水枪》音频与语音子系统 (纯 ESM)
 * - 12 个 Kenney CC0 音效（WebAudio buffer 优先，自动降级 HTMLAudio / 合成短音）
 * - Web Audio 钢琴升调连击音阶 + 水枪气泡发射/弹回合成音效 + 8 小节轻快马林巴循环 BGM
 * - 8 条豆包 Seed-TTS 2.0 中文语音（1.2s 防重叠冷却 + zh-CN speechSynthesis 降级）
 * - 英语单词/例句双通道发音（离线 WORD_AUDIO_MAP 优先 + en-US speechSynthesis 超时兜底）
 */

import { WORD_AUDIO_MAP } from '../data/word_audio_map.js';

const SFX_WHITELIST = new Set([
  'click',
  'type',
  'error',
  'reload',
  'impact',
  'hurt',
  'shield',
  'combo',
  'support',
  'success',
  'failure',
  'low_health',
]);

export { WORD_AUDIO_MAP };

const VOICE_FALLBACK_TEXT = {
  praise_1: '太棒啦，一发命中！',
  praise_2: '连击太帅啦，彩墨彩虹大爆发！',
  praise_3: '这都能秒答，你明明早就记住啦！',
  encourage_1: '差一点点就打中啦，再听一遍读音！',
  encourage_2: '别着急，点小喇叭再听一次吧！',
  skill: '文具魔法大招准备好啦！',
  boss: '瞌睡大墨水怪来啦，一起给它放放气！',
  victory: '闯关成功，快领走你的专属贴纸勋章！',
};

const COMBO_FREQS = [523.25, 587.33, 659.25, 698.46]; // C5, D5, E5, F5
const SUNNY_CHORD = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

// 8 小节（每小节 4 个八分音符 = 32 步）轻快温柔 C 大调五声马林巴循环（Hz, 0 表示休止）
const BGM_MELODY_HZ = [
  // Bar 1 (C)
  523.25, 659.25, 783.99, 659.25,
  // Bar 2 (G)
  587.33, 783.99, 880.0, 783.99,
  // Bar 3 (Am)
  659.25, 523.25, 587.33, 659.25,
  // Bar 4 (F -> G)
  523.25, 0, 587.33, 659.25,
  // Bar 5 (C)
  783.99, 659.25, 523.25, 659.25,
  // Bar 6 (Dm7)
  698.46, 587.33, 659.25, 783.99,
  // Bar 7 (G)
  880.0, 783.99, 659.25, 587.33,
  // Bar 8 (C)
  523.25, 659.25, 523.25, 0,
];

const BGM_BASS_HZ = [
  // 每小节第 1、3 拍的温柔低音衬托（按 32 步索引对齐）
  261.63, 0, 392.0, 0,
  196.0, 0, 293.66, 0,
  220.0, 0, 329.63, 0,
  174.61, 0, 196.0, 0,
  261.63, 0, 392.0, 0,
  293.66, 0, 349.23, 0,
  196.0, 0, 293.66, 0,
  261.63, 0, 196.0, 0,
];

const hasWindow = typeof window !== 'undefined';

let ctx = null;
let masterGain = null;
let sfxPreloadPromise = null;
let fetchDecodeBlocked = false;

const sfxBuffers = new Map();
const htmlAudioPool = new Map();

let muted = false;
let bgmOn = false;
let bgmTimer = null;
let bgmStep = 0;
let bgmNextTime = 0;
let bgmGain = null;

let lastVoiceAt = 0;
let currentVoiceAudio = null;
let currentWordAudio = null;

function ensureContext() {
  if (!hasWindow) return null;
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);
    return ctx;
  } catch {
    ctx = null;
    masterGain = null;
    return null;
  }
}

async function resumeContext() {
  const c = ensureContext();
  if (!c) return null;
  try {
    if (c.state === 'suspended') {
      await c.resume();
    }
  } catch {
    return null;
  }
  return c;
}

function getDestination(c) {
  return masterGain || c.destination;
}

async function loadSfxBuffer(name) {
  if (sfxBuffers.has(name)) return sfxBuffers.get(name);
  if (hasWindow && window.location && window.location.protocol === 'file:') {
    fetchDecodeBlocked = true;
    return null;
  }
  if (fetchDecodeBlocked || typeof fetch !== 'function') return null;
  const c = ensureContext();
  if (!c) return null;

  try {
    const res = await fetch(`assets/sfx/${name}.ogg`);
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    const buf = await c.decodeAudioData(arr);
    sfxBuffers.set(name, buf);
    return buf;
  } catch {
    // 在 file:// 或无解码器环境下停止重复 fetch 报错
    if (hasWindow && window.location && window.location.protocol === 'file:') {
      fetchDecodeBlocked = true;
    }
    return null;
  }
}

function playHtmlAudioSfx(name, volume = 0.7, rate = 1) {
  if (!hasWindow || typeof Audio === 'undefined') return false;
  try {
    let pool = htmlAudioPool.get(name);
    if (!pool) {
      pool = [];
      htmlAudioPool.set(name, pool);
    }
    let el = pool.find((a) => a.paused || a.ended);
    if (!el) {
      el = new Audio(`assets/sfx/${name}.ogg`);
      el.preload = 'auto';
      if (pool.length < 4) pool.push(el);
    }
    el.currentTime = 0;
    el.volume = Math.max(0, Math.min(1, volume));
    el.playbackRate = Math.max(0.5, Math.min(2, rate));
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

function playSynthSfxFallback(name) {
  const c = ensureContext();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime;
  const freqMap = {
    click: [660, 880, 0.05],
    type: [520, 620, 0.04],
    error: [260, 180, 0.14],
    reload: [360, 540, 0.12],
    impact: [320, 140, 0.11],
    hurt: [240, 120, 0.16],
    shield: [440, 660, 0.15],
    combo: [587, 880, 0.14],
    support: [523, 784, 0.16],
    success: [523, 1046, 0.22],
    failure: [330, 196, 0.24],
    low_health: [440, 330, 0.14],
  };
  const [f1, f2, dur] = freqMap[name] || [480, 600, 0.08];
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(getDestination(c));
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // 静默忽略
  }
}

function playPianoTone(c, freq, startTime, duration = 0.28, peakGain = 0.22) {
  const dest = getDestination(c);

  const oscSine = c.createOscillator();
  const oscTri = c.createOscillator();
  const gain = c.createGain();

  oscSine.type = 'sine';
  oscSine.frequency.setValueAtTime(freq, startTime);

  oscTri.type = 'triangle';
  oscTri.frequency.setValueAtTime(freq, startTime);

  const triMix = c.createGain();
  triMix.gain.value = 0.45;

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(peakGain * 0.45, startTime + duration * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscSine.connect(gain);
  oscTri.connect(triMix);
  triMix.connect(gain);
  gain.connect(dest);

  oscSine.start(startTime);
  oscTri.start(startTime);
  oscSine.stop(startTime + duration + 0.02);
  oscTri.stop(startTime + duration + 0.02);
}

function speakViaSynthesis(text, { lang = 'en-US', rate = 0.88, pitch = 1.05, volume = 1, onEnd, timeoutMs, queue = false } = {}) {
  const finishOnce = (() => {
    let done = false;
    return (ok) => {
      if (done) return;
      done = true;
      if (typeof onEnd === 'function') {
        try {
          onEnd(ok);
        } catch {
          // 忽略回调异常
        }
      }
    };
  })();

  const cleanText = String(text || '').trim();
  if (!cleanText || !hasWindow || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
    finishOnce(false);
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    let settled = false;
    let timer = null;

    const done = (ok) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      finishOnce(ok);
      resolve(ok);
    };

    try {
      const synth = window.speechSynthesis;
      const hadPending = Boolean(synth.speaking || synth.pending);
      if (!queue && hadPending) {
        try {
          synth.cancel();
        } catch {
          // 忽略 cancel 异常
        }
      }

      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = lang;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = Math.max(0, Math.min(1, volume));

      try {
        const voices = synth.getVoices ? synth.getVoices() : [];
        if (voices && voices.length > 0) {
          const prefix = lang.toLowerCase().slice(0, 2);
          const exact = voices.find((v) => v.lang && v.lang.toLowerCase() === lang.toLowerCase());
          const fuzzy = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
          if (exact || fuzzy) utter.voice = exact || fuzzy;
        }
      } catch {
        // 忽略语音列表获取异常
      }

      const maxWait = timeoutMs || Math.max(1800, Math.min(6500, cleanText.length * 150 + 1200));
      timer = setTimeout(() => done(false), maxWait);

      utter.onend = () => done(true);
      utter.onerror = () => done(false);

      if (hadPending && !queue) {
        setTimeout(() => {
          if (!settled) {
            try { synth.speak(utter); } catch { done(false); }
          }
        }, 45);
      } else {
        synth.speak(utter);
      }
    } catch {
      done(false);
    }
  });
}

function scheduleMarimbaNote(c, freq, time, duration, volume) {
  if (!freq || !bgmGain) return;
  const osc = c.createOscillator();
  const noteGain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);

  noteGain.gain.setValueAtTime(0.0001, time);
  noteGain.gain.linearRampToValueAtTime(volume, time + 0.01);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.connect(noteGain);
  noteGain.connect(bgmGain);
  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function tickBgmScheduler() {
  if (!bgmOn || muted || !ctx || ctx.state !== 'running') return;
  const stepDur = 0.28; // ~107 BPM 八分音符，轻快不急躁
  const lookAhead = 0.25;

  while (bgmNextTime < ctx.currentTime + lookAhead) {
    const idx = bgmStep % BGM_MELODY_HZ.length;
    const mel = BGM_MELODY_HZ[idx];
    const bass = BGM_BASS_HZ[idx];
    if (mel > 0) scheduleMarimbaNote(ctx, mel, bgmNextTime, 0.24, 0.055);
    if (bass > 0) scheduleMarimbaNote(ctx, bass, bgmNextTime, 0.36, 0.032);
    bgmNextTime += stepDur;
    bgmStep = (bgmStep + 1) % BGM_MELODY_HZ.length;
  }
}

async function startBgmLoop() {
  if (!bgmOn || muted) return;
  const c = await resumeContext();
  if (!c || !bgmOn || muted) return;

  if (!bgmGain) {
    bgmGain = c.createGain();
    bgmGain.gain.value = 1;
    bgmGain.connect(getDestination(c));
  }
  if (bgmTimer) return;

  bgmStep = 0;
  bgmNextTime = c.currentTime + 0.05;
  tickBgmScheduler();
  bgmTimer = setInterval(tickBgmScheduler, 90);
}

function stopBgmLoop() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export const audio = {
  /** 首次用户手势时恢复/初始化 AudioContext 并预加载常用音效 buffer */
  async unlock() {
    try {
      const c = await resumeContext();
      if (c && c.state === 'running') {
        try {
          const silentBuf = c.createBuffer(1, 1, 22050);
          const src = c.createBufferSource();
          src.buffer = silentBuf;
          src.connect(c.destination);
          src.start(0);
        } catch {
          // 忽略静音解锁异常
        }
      }
      if (!sfxPreloadPromise) {
        sfxPreloadPromise = Promise.allSettled(
          Array.from(SFX_WHITELIST).map((name) => loadSfxBuffer(name)),
        );
      }
      await sfxPreloadPromise;
      if (bgmOn && !muted) {
        startBgmLoop();
      }
    } catch {
      // 无音频环境绝不抛错
    }
  },

  /** 播放白名单内的 Kenney CC0 .ogg 音效 */
  playSfx(name, opts = {}) {
    if (muted) return;
    const clean = String(name || '').replace(/\.ogg$/i, '').trim();
    if (!SFX_WHITELIST.has(clean)) return;

    const volume = typeof opts.volume === 'number' ? opts.volume : 0.7;
    const rate = typeof opts.rate === 'number' ? opts.rate : (typeof opts.playbackRate === 'number' ? opts.playbackRate : 1);

    const buf = sfxBuffers.get(clean);
    const c = ensureContext();
    if (buf && c && c.state === 'running') {
      try {
        const src = c.createBufferSource();
        const gain = c.createGain();
        src.buffer = buf;
        src.playbackRate.value = Math.max(0.5, Math.min(2, rate));
        gain.gain.value = Math.max(0, Math.min(1.5, volume));
        src.connect(gain);
        gain.connect(getDestination(c));
        src.start(0);
        return;
      } catch {
        // 降级到 HTMLAudio
      }
    }

    if (c && !buf && !fetchDecodeBlocked) {
      loadSfxBuffer(clean);
    }

    if (!playHtmlAudioSfx(clean, volume, rate)) {
      playSynthSfxFallback(clean);
    }
  },

  /** 钢琴般升调音阶连击反馈（5 连击及以上阳光和弦琶音爆开） */
  playComboNote(combo = 1) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const now = c.currentTime;
      const n = Number(combo) || 1;
      if (n >= 5) {
        SUNNY_CHORD.forEach((freq, i) => {
          playPianoTone(c, freq, now + i * 0.03, 0.38, 0.16);
        });
      } else {
        const idx = Math.max(0, Math.min(3, n - 1));
        playPianoTone(c, COMBO_FREQS[idx], now, 0.28, 0.22);
      }
    } catch {
      // 静默忽略
    }
  },

  /** 水枪发射 Q 弹气泡合成音效（按装备水枪区分：classic / twin_cyan / lava_cannon / prism_ult） */
  playBubbleLaunch(weaponId = 'classic') {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const now = c.currentTime;
      const wid = String(weaponId || 'classic');

      if (wid === 'twin_cyan') {
        [0, 0.055].forEach((offset) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          const t0 = now + offset;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, t0);
          osc.frequency.exponentialRampToValueAtTime(1080, t0 + 0.08);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.18, t0 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
          osc.connect(gain);
          gain.connect(getDestination(c));
          osc.start(t0);
          osc.stop(t0 + 0.1);
        });
        return;
      }

      if (wid === 'lava_cannon') {
        const oscSaw = c.createOscillator();
        const oscSub = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        oscSaw.type = 'sawtooth';
        oscSaw.frequency.setValueAtTime(190, now);
        oscSaw.frequency.exponentialRampToValueAtTime(68, now + 0.17);
        oscSub.type = 'sine';
        oscSub.frequency.setValueAtTime(140, now);
        oscSub.frequency.exponentialRampToValueAtTime(52, now + 0.17);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(780, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + 0.17);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

        oscSaw.connect(filter);
        oscSub.connect(filter);
        filter.connect(gain);
        gain.connect(getDestination(c));
        oscSaw.start(now);
        oscSub.start(now);
        oscSaw.stop(now + 0.18);
        oscSub.stop(now + 0.18);
        return;
      }

      if (wid === 'frost_lance') {
        [1180, 1760].forEach((freq, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.13);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.15, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
          osc.connect(gain);
          gain.connect(getDestination(c));
          osc.start(now);
          osc.stop(now + 0.14);
        });
        return;
      }

      if (wid === 'bubble_gatling') {
        [0, 0.045, 0.09, 0.135].forEach((offset, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          const t0 = now + offset;
          const base = 380 + idx * 75;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, t0);
          osc.frequency.exponentialRampToValueAtTime(base * 1.85, t0 + 0.065);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.15, t0 + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
          osc.connect(gain);
          gain.connect(getDestination(c));
          osc.start(t0);
          osc.stop(t0 + 0.075);
        });
        return;
      }

      if (wid === 'volt_whip') {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(840, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(gain);
        gain.connect(getDestination(c));
        osc.start(now);
        osc.stop(now + 0.17);
        return;
      }

      if (wid === 'galaxy_nova') {
        [180, 360, 720].forEach((freq) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.55, now + 0.21);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
          osc.connect(gain);
          gain.connect(getDestination(c));
          osc.start(now);
          osc.stop(now + 0.22);
        });
        return;
      }

      if (wid === 'prism_ult') {
        [660, 990, 1320].forEach((baseFreq, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = idx === 1 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.18);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.014);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc.connect(gain);
          gain.connect(getDestination(c));
          osc.start(now);
          osc.stop(now + 0.19);
        });
        return;
      }

      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.11);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(gain);
      gain.connect(getDestination(c));
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // 静默忽略
    }
  },

  /** 敌方发射攻击弹幕时的短促警示下扫音效 */
  playEnemyLaunch() {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.14);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(getDestination(c));
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // 静默忽略
    }
  },

  /** 答错弹回 Q 弹泡泡合成音效（420Hz -> 260Hz -> 340Hz，0.16s） */
  playBubbleBounce() {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(gain);
      gain.connect(getDestination(c));
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // 静默忽略
    }
  },

  /** 播放英语单词或例句发音（优先查 WORD_AUDIO_MAP，缺省走 en-US speechSynthesis） */
  speakWord(wordOrText, opts = {}) {
    const text = String(wordOrText || '').trim();
    const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;

    if (!text || (muted && !opts.ignoreMute)) {
      if (onEnd) {
        try { onEnd(false); } catch {}
      }
      return Promise.resolve(false);
    }

    // 英语朗读优先：立即停掉正在播报的中文旁白与残余合成语音，防止双声道撞车
    if (currentVoiceAudio) {
      try { currentVoiceAudio.pause(); } catch {}
      currentVoiceAudio = null;
    }
    if (hasWindow && window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      try { window.speechSynthesis.cancel(); } catch {}
    }

    const mapKey = text.toLowerCase();
    const mappedFile = WORD_AUDIO_MAP[mapKey];
    const synthFallback = () =>
      speakViaSynthesis(text, {
        lang: opts.lang || 'en-US',
        rate: opts.rate || 0.88,
        pitch: opts.pitch ?? 1.05,
        volume: opts.volume ?? 1,
        onEnd: (ok) => {
          if (!ok && !muted) {
            this.playSfx('support', { volume: 0.4 });
          }
          if (onEnd) {
            try { onEnd(ok); } catch {}
          }
        },
        timeoutMs: opts.timeoutMs,
        queue: opts.queue,
      });

    if (mappedFile && hasWindow && typeof Audio !== 'undefined') {
      const src = /^(?:assets\/|\.\/|\/|https?:)/i.test(mappedFile)
        ? mappedFile
        : `assets/audio/${mappedFile}`;
      return new Promise((resolve) => {
        let settled = false;
        let timer = null;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          if (onEnd) {
            try { onEnd(ok); } catch {}
          }
          resolve(ok);
        };

        try {
          if (currentWordAudio) {
            currentWordAudio.pause();
            currentWordAudio = null;
          }
          const el = new Audio(src);
          el.volume = Math.max(0, Math.min(1, opts.volume ?? 1));
          currentWordAudio = el;
          timer = setTimeout(() => finish(false), opts.timeoutMs || 5000);
          el.onended = () => finish(true);
          el.onerror = () => {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            synthFallback().then(resolve);
          };
          const p = el.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              if (!settled && el.onerror) el.onerror();
            });
          }
        } catch {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          synthFallback().then(resolve);
        }
      });
    }

    return synthFallback();
  },

  /** 播放小鱼中文短语音（assets/audio/voice_${key}.mp3，含 1.2s 防重叠冷却与 zh-CN 降级） */
  playVoice(key, fallbackText = '') {
    if (muted) return Promise.resolve(false);
    if (currentWordAudio && !currentWordAudio.paused && !currentWordAudio.ended) {
      return Promise.resolve(false);
    }
    const cleanKey = String(key || '').replace(/^voice_/i, '').replace(/\.mp3$/i, '').trim();
    if (!cleanKey) return Promise.resolve(false);

    const nowMs = Date.now();
    if (nowMs - lastVoiceAt < 1200) {
      return Promise.resolve(false);
    }
    lastVoiceAt = nowMs;

    const fbText = fallbackText || VOICE_FALLBACK_TEXT[cleanKey] || '';
    const src = `assets/audio/voice_${cleanKey}.mp3`;

    if (!hasWindow || typeof Audio === 'undefined') {
      return speakViaSynthesis(fbText, { lang: 'zh-CN', rate: 0.96, pitch: 1.08 });
    }

    return new Promise((resolve) => {
      let settled = false;
      let timer = null;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        resolve(ok);
      };

      const fallback = () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        speakViaSynthesis(fbText, { lang: 'zh-CN', rate: 0.96, pitch: 1.08 }).then(resolve);
      };

      try {
        if (currentVoiceAudio) {
          currentVoiceAudio.pause();
          currentVoiceAudio = null;
        }
        const el = new Audio(src);
        currentVoiceAudio = el;
        timer = setTimeout(() => finish(false), 6000);
        el.onended = () => finish(true);
        el.onerror = fallback;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(fallback);
        }
      } catch {
        fallback();
      }
    });
  },

  /** 切换静音状态，返回最新静音布尔值 */
  toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      try {
        masterGain.gain.setValueAtTime(muted ? 0 : 1, ctx.currentTime);
      } catch {
        // 忽略
      }
    }
    if (muted) {
      stopBgmLoop();
      if (currentVoiceAudio) {
        try { currentVoiceAudio.pause(); } catch {}
      }
      if (currentWordAudio) {
        try { currentWordAudio.pause(); } catch {}
      }
      if (hasWindow && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    } else if (bgmOn) {
      startBgmLoop();
    }
    return muted;
  },

  /** 获取当前是否静音 */
  isMuted() {
    return muted;
  },

  /** 切换 8 小节马林巴轻快背景音（默认关闭），返回最新开关布尔值 */
  toggleBgm() {
    bgmOn = !bgmOn;
    if (bgmOn && !muted) {
      startBgmLoop();
    } else {
      stopBgmLoop();
    }
    return bgmOn;
  },

  /** 获取背景音乐是否开启 */
  isBgmOn() {
    return bgmOn;
  },
};
