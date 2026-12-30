// 背景管理：双层交叉淡入淡出 + 预加载 + 轻微视差（Transform/Opacity，高性能）
import { DB } from './store.js';

const layers = [document.getElementById('bgA'), document.getElementById('bgB')];
const bgRoot = document.getElementById('bg');
let active = 0;
let currentUrl = null;
let seq = 0;
const preloaded = new Map(); // url -> Image，限制数量避免内存膨胀

function preload(url) {
  if (!url || preloaded.has(url)) return;
  const img = new Image();
  img.src = url;
  preloaded.set(url, img);
  if (preloaded.size > 14) {
    const first = preloaded.keys().next().value;
    if (first !== currentUrl) preloaded.delete(first);
  }
}

export function setBackground(url) {
  if (!url || url === currentUrl) return;
  currentUrl = url;
  const mySeq = ++seq;
  const next = 1 - active;
  const imgEl = layers[next].querySelector('.bg-img');
  const apply = () => {
    if (mySeq !== seq) return; // 快速连续切换时，只有最新一次生效
    imgEl.style.backgroundImage = `url("${url}")`;
    layers[next].classList.add('active');
    layers[active].classList.remove('active');
    active = next;
  };
  const cached = preloaded.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) { apply(); return; }
  const probe = cached || new Image();
  if (!cached) { probe.src = url; preloaded.set(url, probe); }
  if (probe.complete) apply();
  else { probe.onload = apply; probe.onerror = apply; }
}

export function preloadUrls(urls) {
  urls.forEach(preload);
}

/* 视差：指针位置驱动背景轻微位移，rAF 平滑 */
let tx = 0, ty = 0, cx = 0, cy = 0, rafId = null;
function parallaxLoop() {
  rafId = requestAnimationFrame(parallaxLoop);
  cx += (tx - cx) * 0.06;
  cy += (ty - cy) * 0.06;
  if (Math.abs(cx) < 0.05 && Math.abs(cy) < 0.05 && tx === 0 && ty === 0) {
    bgRoot.style.transform = '';
    return;
  }
  bgRoot.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
}

export function initBackground() {
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', e => {
      if (!DB.settings.bgMotion || !DB.settings.motion) { tx = ty = 0; return; }
      tx = (e.clientX / innerWidth - 0.5) * -12;
      ty = (e.clientY / innerHeight - 0.5) * -8;
    }, { passive: true });
    parallaxLoop();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(rafId); rafId = null; }
    else if (!rafId && matchMedia('(hover: hover)').matches) parallaxLoop();
  });
}

export function applyBgMotion() {
  document.body.classList.toggle('bg-motion', DB.settings.bgMotion && DB.settings.motion);
  if (!DB.settings.bgMotion || !DB.settings.motion) { tx = ty = 0; }
}