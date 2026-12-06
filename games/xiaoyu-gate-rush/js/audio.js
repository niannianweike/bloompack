/**
 * 音频与语音子系统（融合 OpenGame SafeAudioKit 防爆音压限 + 小鱼 1,622 词离线真音）
 * - Web Audio DynamicsCompressorNode (-6dB, ratio 12) + maxVoices=12 硬件防削波
 * - Kenney 12 个 CC0 音效 + C5→D5→E5→F5→C6 升调连击钢琴合成
 * - 离线词音 WORD_AUDIO_MAP 正则路径解析（严禁 includes('/') 误判）
 * - 中英语音单声道严格互斥 + 页面隐藏/失焦自动暂停
 */

import { WORD_AUDIO_MAP } from '../data/word_audio_map.js';

const SFX_FILES = new Set([
  'click', 'type', 'error', 'reload', 'impact', 'hurt',
  'shield', 'combo', 'support', 'success', 'failure', 'low_health',
]);

const COMBO_FREQS = [523.25, 587.33, 659.25, 698.46]; // C5 D5 E5 F5
const SUNNY_CHORD = [523.25, 659.25, 783.99, 1046.5];

let ctx = null;
let compressor = null;
let masterGain = null;
let sfxGain = null;
let muted = false;
let activeVoices = 0;
const maxVoices = 12;

const sfxBuffers = new Map();
let preloadStarted = false;
let fetchBlocked = false;

let activeWordAudio = null;
let currentSpeakToken = 0;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -6;
      compressor.knee.value = 6;
      compressor.ratio.value = 12;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.12;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.78;

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.72;

      sfxGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended' && !document.hidden) {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureCtx();
  if (!c) return false;
  if (!preloadStarted) {
    preloadStarted = true;
    preloadSfx().catch(() => {});
  }
  return true;
}

async function preloadSfx() {
  if (fetchBlocked || (typeof location !== 'undefined' && location.protocol === 'file:')) {
    fetchBlocked = true;
    return;
  }
  const c = ensureCtx();
  if (!c) return;
  for (const name of SFX_FILES) {
    try {
      const resp = await fetch(`./assets/sfx/${name}.ogg`);
      if (!resp.ok) continue;
      const arr = await resp.arrayBuffer();
      const buf = await c.decodeAudioData(arr);
      sfxBuffers.set(name, buf);
    } catch {
      fetchBlocked = true;
      break;
    }
  }
}

export function setMuted(val) {
  muted = !!val;
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, ctx.currentTime, 0.02);
  }
  if (muted) {
    stopAllVoice();
  }
  return muted;
}

export function isMuted() {
  return muted;
}

export function stopAllVoice() {
  currentSpeakToken += 1;
  if (activeWordAudio) {
    try {
      activeWordAudio.pause();
      activeWordAudio.currentTime = 0;
    } catch {}
    activeWordAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function playSynthTone(freq, endFreq, duration = 0.12, type = 'triangle', gainVal = 0.16, delaySec = 0) {
  if (muted || document.hidden) return;
  const c = ensureCtx();
  if (!c || !sfxGain || activeVoices >= maxVoices) return;
  activeVoices += 1;
  const t0 = c.currentTime + delaySec;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(sfxGain);
  osc.onended = () => {
    activeVoices = Math.max(0, activeVoices - 1);
  };
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSfx(name) {
  if (muted || document.hidden) return;
  const c = ensureCtx();
  if (!c || !sfxGain) return;
  const buf = sfxBuffers.get(name);
  if (buf && activeVoices < maxVoices) {
    activeVoices += 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = 0.55;
    src.connect(g);
    g.connect(sfxGain);
    src.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
    };
    src.start();
    return;
  }
  // 合成兜底（确保 file:/// 下同样清脆有质感）
  switch (name) {
    case 'click':
      playSynthTone(540, 720, 0.06, 'triangle', 0.14);
      break;
    case 'combo':
      playSynthTone(660, 1180, 0.14, 'triangle', 0.18);
      break;
    case 'error':
    case 'hurt':
      playSynthTone(240, 110, 0.18, 'sawtooth', 0.14);
      break;
    case 'shield':
      playSynthTone(420, 880, 0.2, 'sine', 0.18);
      break;
    case 'success':
      SUNNY_CHORD.forEach((f, i) => playSynthTone(f, f * 1.02, 0.22, 'triangle', 0.14, i * 0.055));
      break;
    case 'failure':
      playSynthTone(330, 150, 0.3, 'triangle', 0.16);
      break;
    case 'impact':
      playSynthTone(180, 80, 0.09, 'triangle', 0.15);
      break;
    default:
      playSynthTone(520, 660, 0.08, 'sine', 0.13);
  }
}

export function playComboScale(streak = 1) {
  if (muted || document.hidden) return;
  const idx = Math.min(COMBO_FREQS.length - 1, Math.max(0, (streak - 1) % 4));
  const f = COMBO_FREQS[idx];
  playSynthTone(f, f * 1.12, 0.14, 'triangle', 0.2);
  if (streak > 0 && streak % 4 === 0) {
    SUNNY_CHORD.forEach((cf, i) => playSynthTone(cf, cf, 0.2, 'sine', 0.12, 0.06 + i * 0.04));
  }
}

export function resolveWordAudioUrl(wordText) {
  if (!wordText) return null;
  const clean = String(wordText).trim().toLowerCase();
  const mapped = WORD_AUDIO_MAP[clean] || WORD_AUDIO_MAP[clean.replace(/[?!.,]+$/g, '')];
  if (!mapped) return null;
  if (!/^(?:https?:|data:|blob:|\/|\.?\.\/|assets\/)/i.test(mapped)) {
    return `./assets/audio/${mapped}`;
  }
  return mapped.startsWith('./') || mapped.startsWith('http') || mapped.startsWith('data:')
    ? mapped
    : `./${mapped}`;
}

export function speakWord(wordText) {
  if (muted || !wordText || document.hidden) return Promise.resolve(false);
  const token = ++currentSpeakToken;
  if (activeWordAudio) {
    try {
      activeWordAudio.pause();
      activeWordAudio.currentTime = 0;
    } catch {}
    activeWordAudio = null;
  }

  const url = resolveWordAudioUrl(wordText);
  if (url) {
    return new Promise((resolve) => {
      const audio = new Audio(url);
      activeWordAudio = audio;
      audio.volume = 0.92;
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        if (activeWordAudio === audio) activeWordAudio = null;
        resolve(ok);
      };
      audio.onended = () => done(true);
      audio.onerror = () => {
        if (token !== currentSpeakToken) return done(false);
        speakViaTtsFallback(wordText, 'en-US', token).then(done);
      };
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (token !== currentSpeakToken) return done(false);
          speakViaTtsFallback(wordText, 'en-US', token).then(done);
        });
      }
    });
  }
  return speakViaTtsFallback(wordText, 'en-US', token);
}

function speakViaTtsFallback(text, lang, token) {
  if (muted || typeof window === 'undefined' || !window.speechSynthesis) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      u.onend = () => resolve(token === currentSpeakToken);
      u.onerror = () => resolve(false);
      window.speechSynthesis.speak(u);
    } catch {
      resolve(false);
    }
  });
}

export function getAudioTelemetry() {
  return {
    muted,
    hasContext: !!ctx,
    contextState: ctx?.state || 'none',
    activeVoices,
    sfxLoaded: sfxBuffers.size,
    wordAudioTotal: Object.keys(WORD_AUDIO_MAP).length,
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAllVoice();
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (!muted && ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });
  window.addEventListener('blur', () => {
    stopAllVoice();
  });
}
