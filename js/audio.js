// 音频：WebAudio 合成界面音效（无外部音频依赖）+ 可选背景音乐文件
// 遵守浏览器自动播放策略：AudioContext 在首次用户手势时解锁
import { DB } from './store.js';
import { CFG } from './config.js';
import { t } from './i18n.js';

let ctx = null;
let bgmEl = null;
let unlocked = false;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!unlocked && ctx.state === 'running') {
    unlocked = true;
    updateBgm();
  }
}

function tone(freq, dur, type = 'sine', peak = 0.16, sweepTo = null) {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak * DB.settings.sfxVol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfx(name) {
  if (!DB.settings.sfx || !unlocked) return;
  switch (name) {
    case 'move': tone(540, 0.07, 'sine', 0.1); break;
    case 'select': tone(700, 0.1, 'sine', 0.14); break;
    case 'back': tone(420, 0.09, 'sine', 0.1); break;
    case 'fav': tone(880, 0.12, 'triangle', 0.14); break;
    case 'error': tone(220, 0.16, 'square', 0.06); break;
    case 'launch': tone(240, 0.6, 'sine', 0.18, 960); break;
  }
}

export function updateBgm() {
  const url = CFG?.platform?.bgm?.url || '';
  if (DB.settings.bgm && url) {
    if (!bgmEl) {
      bgmEl = new Audio(url);
      bgmEl.loop = true;
    }
    bgmEl.volume = DB.settings.bgmVol;
    if (unlocked) bgmEl.play().catch(() => {});
  } else if (bgmEl) {
    bgmEl.pause();
  }
}

export function bgmConfigured() {
  return Boolean(CFG?.platform?.bgm?.url);
}

export function notifyBgmMissing(toastFn) {
  if (!bgmConfigured()) toastFn(t('toast.bgmMissing'), { warn: true });
}