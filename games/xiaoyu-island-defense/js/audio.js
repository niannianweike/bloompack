/**
 * 《小鱼岛守卫战 · Word Knight》音频与离线发音互斥子系统 (纯 ESM)
 * - 12 个 Kenney CC0 .ogg 音效预加载（Web Audio 优先，file:/// 或解码失败自动降级 HTMLAudio / 合成短音）
 * - 离线单词发音 WORD_AUDIO_MAP 正则路径拼接 + en-US speechSynthesis 防吞音降级
 * - 中英文单声道绝对互斥 + 静默开局（不自动读词或播中文旁白）
 * - 连击升调音阶 + 11 种动作塔防 Web Audio 合成音效
 * - 昼夜 / Boss 三变奏轻快马林巴 BGM + 调试状态接口 getDebugState()
 */

import { WORD_AUDIO_MAP } from '../data/word_audio_map.js';

export { WORD_AUDIO_MAP };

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

const COMBO_FREQS = [523.25, 587.33, 659.25, 698.46]; // C5, D5, E5, F5
const SUNNY_CHORD = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

const BGM_PATTERNS = {
  // 白天采集建设：明朗轻快 C 大调五声马林巴 (~107 BPM)
  day: {
    stepDur: 0.28,
    melodyGain: 0.052,
    bassGain: 0.03,
    wave: 'sine',
    melody: [
      523.25, 659.25, 783.99, 659.25,
      587.33, 783.99, 880.0, 783.99,
      659.25, 523.25, 587.33, 659.25,
      523.25, 0, 587.33, 659.25,
      783.99, 659.25, 523.25, 659.25,
      698.46, 587.33, 659.25, 783.99,
      880.0, 783.99, 659.25, 587.33,
      523.25, 659.25, 523.25, 0,
    ],
    bass: [
      261.63, 0, 392.0, 0,
      196.0, 0, 293.66, 0,
      220.0, 0, 329.63, 0,
      174.61, 0, 196.0, 0,
      261.63, 0, 392.0, 0,
      293.66, 0, 349.23, 0,
      196.0, 0, 293.66, 0,
      261.63, 0, 196.0, 0,
    ],
  },
  // 夜晚守卫怪潮：轻灵紧凑 A 小调/多利亚律动马林巴 (~122 BPM)
  night: {
    stepDur: 0.245,
    melodyGain: 0.05,
    bassGain: 0.034,
    wave: 'triangle',
    melody: [
      440.0, 523.25, 659.25, 523.25,
      493.88, 587.33, 659.25, 587.33,
      440.0, 659.25, 783.99, 659.25,
      587.33, 523.25, 493.88, 0,
      440.0, 523.25, 659.25, 880.0,
      783.99, 659.25, 587.33, 523.25,
      392.0, 493.88, 587.33, 659.25,
      523.25, 493.88, 440.0, 0,
    ],
    bass: [
      220.0, 0, 329.63, 220.0,
      196.0, 0, 293.66, 196.0,
      174.61, 0, 261.63, 174.61,
      196.0, 0, 246.94, 0,
      220.0, 0, 329.63, 220.0,
      174.61, 0, 261.63, 174.61,
      196.0, 0, 293.66, 196.0,
      220.0, 0, 164.81, 0,
    ],
  },
  // Boss 决战：活力俏皮进行曲风马林巴 (~136 BPM)
  boss: {
    stepDur: 0.22,
    melodyGain: 0.056,
    bassGain: 0.038,
    wave: 'triangle',
    melody: [
      523.25, 523.25, 659.25, 783.99,
      698.46, 659.25, 587.33, 659.25,
      523.25, 659.25, 880.0, 783.99,
      659.25, 587.33, 523.25, 0,
      587.33, 659.25, 783.99, 880.0,
      987.77, 880.0, 783.99, 659.25,
      587.33, 783.99, 659.25, 587.33,
      523.25, 783.99, 1046.5, 0,
    ],
    bass: [
      261.63, 392.0, 261.63, 392.0,
      293.66, 349.23, 196.0, 293.66,
      220.0, 329.63, 261.63, 392.0,
      196.0, 293.66, 261.63, 0,
      174.61, 261.63, 196.0, 293.66,
      220.0, 329.63, 246.94, 392.0,
      196.0, 293.66, 246.94, 293.66,
      261.63, 196.0, 261.63, 0,
    ],
  },
};

const hasWindow = typeof window !== 'undefined';

let ctx = null;
let masterGain = null;
let noiseBuffer = null;
let sfxPreloadPromise = null;
let fetchDecodeBlocked = false;

const sfxBuffers = new Map();
const htmlAudioPool = new Map();

let muted = false;
let bgmOn = false;
let bgmPhase = 'day';
let bgmTimer = null;
let bgmStep = 0;
let bgmNextTime = 0;
let bgmGain = null;

let lastVoiceAt = 0;
let currentVoiceAudio = null;
let currentWordAudio = null;

// 调试追踪字段（供 Playwright 验证）
let speakCount = 0;
let lastSpokenWord = '';
let lastAudioSrc = '';
let lastSfx = '';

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

function ensureNoiseBuffer(c) {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(c.sampleRate * 0.4);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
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
      p.catch(() => {
        playSynthSfxFallback(name);
      });
    }
    return true;
  } catch {
    return false;
  }
}

function playSynthSfxFallback(name) {
  const c = ensureContext();
  if (!c) return;
  if (c.state === 'suspended') {
    c.resume().catch(() => {});
  }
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

function playPianoTone(c, freq, startTime, duration = 0.28, peakGain = 0.2) {
  const dest = getDestination(c);
  const oscSine = c.createOscillator();
  const oscTri = c.createOscillator();
  const triMix = c.createGain();
  const gain = c.createGain();

  oscSine.type = 'sine';
  oscSine.frequency.setValueAtTime(freq, startTime);

  oscTri.type = 'triangle';
  oscTri.frequency.setValueAtTime(freq, startTime);
  triMix.gain.value = 0.42;

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(peakGain * 0.42, startTime + duration * 0.35);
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

function speakViaSynthesis(
  text,
  { lang = 'en-US', rate = 0.88, pitch = 1.05, volume = 1, onEnd, timeoutMs, queue = false, forceDelayAfterCancel = false } = {},
) {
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

      const needDelay = (!queue && hadPending) || forceDelayAfterCancel;
      if (needDelay) {
        setTimeout(() => {
          if (!settled) {
            try {
              synth.speak(utter);
            } catch {
              done(false);
            }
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

function scheduleMarimbaNote(c, freq, time, duration, volume, wave = 'sine') {
  if (!freq || !bgmGain) return;
  const osc = c.createOscillator();
  const noteGain = c.createGain();
  osc.type = wave;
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
  const pattern = BGM_PATTERNS[bgmPhase] || BGM_PATTERNS.day;
  const stepDur = pattern.stepDur;
  const lookAhead = 0.25;

  while (bgmNextTime < ctx.currentTime + lookAhead) {
    const idx = bgmStep % pattern.melody.length;
    const mel = pattern.melody[idx];
    const bass = pattern.bass[idx];
    if (mel > 0) {
      scheduleMarimbaNote(ctx, mel, bgmNextTime, stepDur * 0.85, pattern.melodyGain, pattern.wave);
    }
    if (bass > 0) {
      scheduleMarimbaNote(ctx, bass, bgmNextTime, stepDur * 1.25, pattern.bassGain, 'sine');
    }
    bgmNextTime += stepDur;
    bgmStep = (bgmStep + 1) % pattern.melody.length;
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
  bgmTimer = setInterval(tickBgmScheduler, 85);
}

function stopBgmLoop() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export const audio = {
  /** 首次用户手势时解锁 AudioContext 并预加载 12 个 Kenney CC0 音效 */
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

  /** 播放白名单内的 Kenney CC0 .ogg 音效（失败自动降级） */
  playSfx(name, opts = {}) {
    if (muted) return;
    const clean = String(name || '').replace(/\.ogg$/i, '').trim();
    if (!SFX_WHITELIST.has(clean)) return;
    lastSfx = clean;

    const volume = typeof opts.volume === 'number' ? opts.volume : 0.7;
    const rate =
      typeof opts.rate === 'number'
        ? opts.rate
        : typeof opts.playbackRate === 'number'
          ? opts.playbackRate
          : 1;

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

  /** 连击升调音阶：C5 -> D5 -> E5 -> F5 -> SunnyChord(C5-E5-G5-C6) */
  playComboTone(combo = 1) {
    if (muted) return;
    lastSfx = `combo:${combo}`;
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
          playPianoTone(c, freq, now + i * 0.032, 0.38, 0.16);
        });
      } else {
        const idx = Math.max(0, Math.min(3, n - 1));
        playPianoTone(c, COMBO_FREQS[idx], now, 0.28, 0.22);
      }
    } catch {
      // 静默忽略
    }
  },

  /** 兼容别名 */
  playComboNote(combo = 1) {
    return this.playComboTone(combo);
  },

  /** 动作塔防专用 Web Audio 合成音效 */
  playActionSfx(type) {
    if (muted) return;
    const kind = String(type || '').trim();
    if (!kind) return;
    lastSfx = `action:${kind}`;

    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }

    try {
      const now = c.currentTime;
      const dest = getDestination(c);

      if (kind === 'chop') {
        // 木头脆响 + 树叶沙沙
        const osc = c.createOscillator();
        const woodGain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
        woodGain.gain.setValueAtTime(0.001, now);
        woodGain.gain.linearRampToValueAtTime(0.24, now + 0.006);
        woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        osc.connect(woodGain);
        woodGain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.085);

        const noise = c.createBufferSource();
        noise.buffer = ensureNoiseBuffer(c);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2600, now + 0.015);
        bp.Q.value = 1.4;
        const rustleGain = c.createGain();
        rustleGain.gain.setValueAtTime(0.001, now + 0.015);
        rustleGain.gain.linearRampToValueAtTime(0.09, now + 0.03);
        rustleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        noise.connect(bp);
        bp.connect(rustleGain);
        rustleGain.connect(dest);
        noise.start(now + 0.015);
        noise.stop(now + 0.15);
        return;
      }

      if (kind === 'shoot') {
        // Q 弹气泡水枪音
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.095);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.115);
        return;
      }

      if (kind === 'dash') {
        // 风声咻
        const noise = c.createBufferSource();
        noise.buffer = ensureNoiseBuffer(c);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 2.0;
        bp.frequency.setValueAtTime(380, now);
        bp.frequency.exponentialRampToValueAtTime(1480, now + 0.07);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.19);
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        noise.connect(bp);
        bp.connect(gain);
        gain.connect(dest);
        noise.start(now);
        noise.stop(now + 0.21);
        return;
      }

      if (kind === 'ult') {
        // 彩虹竖琴滑音
        const harpFreqs = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
        harpFreqs.forEach((freq, idx) => {
          const t0 = now + idx * 0.032;
          playPianoTone(c, freq, t0, 0.34, 0.14);
        });
        return;
      }

      if (kind === 'build') {
        // 木锤敲定音
        const thud = c.createOscillator();
        const thudGain = c.createGain();
        thud.type = 'triangle';
        thud.frequency.setValueAtTime(210, now);
        thud.frequency.exponentialRampToValueAtTime(88, now + 0.11);
        thudGain.gain.setValueAtTime(0.0001, now);
        thudGain.gain.linearRampToValueAtTime(0.26, now + 0.008);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        thud.connect(thudGain);
        thudGain.connect(dest);
        thud.start(now);
        thud.stop(now + 0.13);

        const tap = c.createOscillator();
        const tapGain = c.createGain();
        tap.type = 'sine';
        tap.frequency.setValueAtTime(640, now + 0.025);
        tap.frequency.exponentialRampToValueAtTime(420, now + 0.09);
        tapGain.gain.setValueAtTime(0.0001, now + 0.025);
        tapGain.gain.linearRampToValueAtTime(0.14, now + 0.032);
        tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        tap.connect(tapGain);
        tapGain.connect(dest);
        tap.start(now + 0.025);
        tap.stop(now + 0.11);
        return;
      }

      if (kind === 'upgrade') {
        // 明亮上升三和弦
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.045, 0.28, 0.16);
        });
        return;
      }

      if (kind === 'frost') {
        // 晶莹冰铃叮
        [1567.98, 2349.32, 3135.96].forEach((freq, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          const peak = idx === 0 ? 0.14 : idx === 1 ? 0.08 : 0.04;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26 - idx * 0.04);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.28);
        });
        return;
      }

      if (kind === 'pickup') {
        // 硬币磁吸双音叮铃
        [987.77, 1318.51].forEach((freq, idx) => {
          const t0 = now + idx * 0.055;
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.linearRampToValueAtTime(0.16, t0 + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(t0);
          osc.stop(t0 + 0.17);
        });
        return;
      }

      if (kind === 'night_horn') {
        // 柔和温馨集结号
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);
        filter.connect(dest);

        [261.63, 392.0].forEach((freq, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq * 0.96, now);
          osc.frequency.linearRampToValueAtTime(freq, now + 0.08);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.11, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(now);
          osc.stop(now + 0.57);
        });
        return;
      }

      if (kind === 'day_chime') {
        // 清亮晨钟
        [783.99, 987.77, 1174.66].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.07, 0.42, 0.15);
        });
        return;
      }

      if (kind === 'boss_roar') {
        // 滑稽低沉大鼓咚，不刺耳
        const osc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
        osc.frequency.linearRampToValueAtTime(68, now + 0.32);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(360, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.38);
        return;
      }

      if (kind === 'perk') {
        // 技能三选一升级晶莹琶音
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.045, 0.35, 0.16);
        });
        return;
      }

      if (kind === 'crate') {
        // 击破单词金宝箱脆响 + 惊喜双音
        playPianoTone(c, 880, now, 0.2, 0.18);
        playPianoTone(c, 1318.51, now + 0.06, 0.32, 0.18);
        return;
      }

      if (kind === 'sell') {
        // 拆除退还资源叮铃
        playPianoTone(c, 659.25, now, 0.18, 0.15);
        playPianoTone(c, 523.25, now + 0.06, 0.22, 0.15);
        return;
      }

      if (kind === 'lightning') {
        // 脆电弧滋啦
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.1);
        return;
      }

      if (kind === 'boomerang') {
        // 回旋镖呼呼风声
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.linearRampToValueAtTime(420, now + 0.07);
        osc.frequency.linearRampToValueAtTime(210, now + 0.15);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.17);
        return;
      }

      if (kind === 'windmill') {
        // 阳光风车轻快产金叮
        playPianoTone(c, 783.99, now, 0.18, 0.12);
        playPianoTone(c, 1046.5, now + 0.05, 0.24, 0.12);
        return;
      }

      if (kind === 'reload') {
        // 清脆咔哒装弹音
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.09);
        return;
      }

      if (kind === 'unit_unlock') {
        // 新单元活水扩容凯旋四音阶
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.055, 0.36, 0.16);
        });
        return;
      }

      if (kind === 'shield_break') {
        // 玻璃/词盾碎裂脆响
        [1174.66, 880, 1480].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.025, 0.16, 0.14);
        });
        return;
      }

      if (kind === 'sapper_boom') {
        // 温和低频爆破闷响（不刺耳）
        const osc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.26);
        return;
      }

      if (kind === 'shotgun') {
        // 泡泡霰弹清脆多泡爆音
        [240, 380, 560].forEach((freq, idx) => {
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.014);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.9, now + idx * 0.014 + 0.075);
          gain.gain.setValueAtTime(0.0001, now + idx * 0.014);
          gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.014 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.014 + 0.085);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now + idx * 0.014);
          osc.stop(now + idx * 0.014 + 0.095);
        });
        return;
      }

      if (kind === 'bow') {
        // 星光弓弦轻弹咻
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(1240, now + 0.055);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.17, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.15);
        return;
      }

      if (kind === 'flame') {
        // 烈焰炮暖爆呼响
        const noise = c.createBufferSource();
        noise.buffer = ensureNoiseBuffer(c);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(620, now);
        lp.frequency.exponentialRampToValueAtTime(180, now + 0.18);
        const gain = c.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        noise.connect(lp);
        lp.connect(gain);
        gain.connect(dest);
        noise.start(now);
        noise.stop(now + 0.2);
        return;
      }

      if (kind === 'prism') {
        // 彩虹棱镜折射清音
        [1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.016, 0.14, 0.1);
        });
        return;
      }

      if (kind === 'mortar_launch') {
        // 礼花迫击炮抛射咚咻
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.19, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.16);
        return;
      }

      if (kind === 'mortar_boom') {
        // 礼花彩墨落地脆爆
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.25);
        playPianoTone(c, 880, now + 0.02, 0.16, 0.09);
        return;
      }

      if (kind === 'tactic_skill') {
        // 干员战术技觉醒和弦
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
          playPianoTone(c, freq, now + idx * 0.036, 0.38, 0.15);
        });
      }
    } catch {
      // 静默忽略
    }
  },

  /**
   * 播放英语单词发音（绝对优先，单声道互斥）
   * - 立即停掉任何正在播报的提示语音与残余合成语音
   * - 仅在调用方显式触发时发声，绝不开局自动播报
   */
  speakWord(wordOrText, opts = {}) {
    const text = String(wordOrText || '').trim();
    const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;

    if (!text || (muted && !opts.ignoreMute)) {
      if (onEnd) {
        try {
          onEnd(false);
        } catch {}
      }
      return Promise.resolve(false);
    }

    // 英语朗读绝对优先：停掉提示音与正在排队的语音
    if (currentVoiceAudio) {
      try {
        currentVoiceAudio.pause();
      } catch {}
      currentVoiceAudio = null;
    }
    if (currentWordAudio) {
      try {
        currentWordAudio.pause();
      } catch {}
      currentWordAudio = null;
    }

    let cancelledActiveSynth = false;
    if (hasWindow && window.speechSynthesis) {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        cancelledActiveSynth = true;
        try {
          synth.cancel();
        } catch {}
      }
    }

    speakCount += 1;
    lastSpokenWord = text;

    const mapKey = text.toLowerCase();
    const mappedFile = WORD_AUDIO_MAP[mapKey];

    const synthFallback = () => {
      lastAudioSrc = 'speechSynthesis:en-US';
      return speakViaSynthesis(text, {
        lang: opts.lang || 'en-US',
        rate: opts.rate || 0.88,
        pitch: opts.pitch ?? 1.05,
        volume: opts.volume ?? 1,
        onEnd: (ok) => {
          if (onEnd) {
            try {
              onEnd(ok);
            } catch {}
          }
        },
        timeoutMs: opts.timeoutMs,
        queue: opts.queue,
        forceDelayAfterCancel: cancelledActiveSynth,
      });
    };

    if (mappedFile && hasWindow && typeof Audio !== 'undefined') {
      const src = /^(?:assets\/|\.\/|\/|https?:)/i.test(mappedFile)
        ? mappedFile
        : 'assets/audio/' + mappedFile;
      lastAudioSrc = src;

      return new Promise((resolve) => {
        let settled = false;
        let timer = null;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          if (onEnd) {
            try {
              onEnd(ok);
            } catch {}
          }
          resolve(ok);
        };

        try {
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

  /** 可选中文短语音（若英文正在播放则直接让路；1.2s 防重叠冷却） */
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

    const fbText = String(fallbackText || '').trim();
    const src = `assets/audio/voice_${cleanKey}.mp3`;

    if (!hasWindow || typeof Audio === 'undefined') {
      return fbText ? speakViaSynthesis(fbText, { lang: 'zh-CN', rate: 0.96, pitch: 1.08 }) : Promise.resolve(false);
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
        if (fbText) {
          speakViaSynthesis(fbText, { lang: 'zh-CN', rate: 0.96, pitch: 1.08 }).then(resolve);
        } else {
          resolve(false);
        }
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

  setBgmEnabled(on) {
    bgmOn = Boolean(on);
    if (bgmOn && !muted) {
      startBgmLoop();
    } else {
      stopBgmLoop();
    }
    return bgmOn;
  },

  setBgmPhase(phase = 'day') {
    const next = phase === 'night' || phase === 'boss' ? phase : 'day';
    if (bgmPhase !== next) {
      bgmPhase = next;
      const pattern = BGM_PATTERNS[bgmPhase];
      bgmStep = bgmStep % pattern.melody.length;
    }
    return bgmPhase;
  },

  setMuted(m) {
    muted = Boolean(m);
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
        try {
          currentVoiceAudio.pause();
        } catch {}
      }
      if (currentWordAudio) {
        try {
          currentWordAudio.pause();
        } catch {}
      }
      if (hasWindow && window.speechSynthesis) {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          try {
            synth.cancel();
          } catch {}
        }
      }
    } else if (bgmOn) {
      startBgmLoop();
    }
    return muted;
  },

  toggleMute() {
    return this.setMuted(!muted);
  },

  isMuted() {
    return muted;
  },

  toggleBgm() {
    return this.setBgmEnabled(!bgmOn);
  },

  isBgmOn() {
    return bgmOn;
  },

  getDebugState() {
    return {
      muted,
      bgmOn,
      bgmPhase,
      speakCount,
      lastSpokenWord,
      lastAudioSrc,
      lastSfx,
      sfxLoaded: sfxBuffers.size,
    };
  },
};
