// PWA / Service Worker 注册与版本更新（避免发布后仍显示旧页面）
import { t } from './i18n.js';
import { toast } from './overlays.js';

let reg = null;
let refreshing = false;
let promptedWorker = null;

export function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then(r => {
    reg = r;
    // 已有等待中的新版本
    if (r.waiting && navigator.serviceWorker.controller) promptUpdate(r.waiting);
    r.addEventListener('updatefound', () => {
      const sw = r.installing;
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(sw);
      });
    });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    location.reload();
  });
}

function promptUpdate(worker) {
  if (promptedWorker === worker) return;
  promptedWorker = worker;
  toast(t('toast.updateReady'), {
    ok: true,
    action: { label: t('toast.refresh'), fn: () => worker.postMessage({ type: 'SKIP_WAITING' }) }
  });
}

export async function checkUpdate() {
  if (!reg) { toast(t('settings.upToDate'), { ok: true }); return; }
  try {
    await reg.update();
    if (reg.waiting) promptUpdate(reg.waiting);
    else toast(t('settings.upToDate'), { ok: true });
  } catch {
    toast(t('settings.upToDate'), { ok: true });
  }
}