// 输入系统：键盘（方向键/Enter/Esc）+ 触屏滑动 + Gamepad API（Xbox 手柄）
import { DB } from './store.js';
import { t } from './i18n.js';
import { sfx, unlockAudio } from './audio.js';
import { hasOverlay, topOverlay, closeTop, moveOverlayFocus, activateOverlayFocus, toast } from './overlays.js';
import { next, prev, currentGame, currentIndex } from './home.js';
import { showPage, currentPage, openSearch, setPadActive } from './pages.js';
import { startGame } from './launch.js';
import { toggleFav } from './store.js';
import { refreshHome } from './home.js';

let zone = 'tiles';        // tiles | actions | nav
let actionIdx = 0;
let navIdx = 0;
let focusedEl = null;

const actions = () => ['btn-play', 'btn-version', 'btn-fav', 'btn-more'].map(id => document.getElementById(id));
const navTabs = () => [...document.querySelectorAll('.nav-tab')];

function setKb(el) {
  focusedEl?.classList.remove('kb-focus');
  focusedEl = el || null;
  el?.classList.add('kb-focus');
}
function clearKb() { setKb(null); }

function isTyping() {
  const a = document.activeElement;
  return a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA' || a.tagName === 'BUTTON' || a.tagName === 'A');
}

/* ---------- 键盘 ---------- */
function handleHomeKey(e) {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
    e.preventDefault();
    const dir = k === 'ArrowRight' ? 1 : -1;
    if (zone === 'tiles') { dir > 0 ? next() : prev(); }
    else if (zone === 'actions') {
      const list = actions();
      actionIdx = (actionIdx + dir + list.length) % list.length;
      setKb(list[actionIdx]); sfx('move');
    } else {
      const list = navTabs();
      navIdx = (navIdx + dir + list.length) % list.length;
      setKb(list[navIdx]); sfx('move');
    }
  } else if (k === 'ArrowUp') {
    e.preventDefault();
    if (zone === 'actions') { zone = 'tiles'; clearKb(); }
    else if (zone === 'tiles') { zone = 'nav'; setKb(navTabs()[navIdx]); sfx('move'); }
  } else if (k === 'ArrowDown') {
    e.preventDefault();
    if (zone === 'nav') { zone = 'tiles'; clearKb(); sfx('move'); }
    else if (zone === 'tiles') { zone = 'actions'; actionIdx = 0; setKb(actions()[0]); sfx('move'); }
  } else if (k === 'Enter' || k === ' ') {
    if (isTyping()) return; // 交给原生焦点
    e.preventDefault();
    if (zone === 'tiles') startGame(currentGame());
    else if (zone === 'actions') actions()[actionIdx].click();
    else navTabs()[navIdx].click();
  }
}

/* 二级页面：几何方向焦点导航 */
function pageFocusables() {
  const page = document.getElementById('page-' + currentPage());
  if (!page) return [];
  return [...page.querySelectorAll('button, select, input, a[href]')].filter(n => n.offsetParent !== null);
}

function directionalFocus(list, dir) {
  if (!list.length) return null;
  const cur = focusedEl && list.includes(focusedEl) ? focusedEl : null;
  if (!cur) return list[0];
  const cr = cur.getBoundingClientRect();
  const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  let best = null, bestScore = Infinity;
  for (const el of list) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const dx = x - cx, dy = y - cy;
    const forward = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (forward <= 8) continue;
    const perp = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = forward + perp * 2.2;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  return best || cur;
}

function handlePageKey(e) {
  const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  if (map[e.key]) {
    e.preventDefault();
    const el = directionalFocus(pageFocusables(), map[e.key]);
    if (el) { setKb(el); el.scrollIntoView({ block: 'nearest' }); sfx('move'); }
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (isTyping()) return;
    e.preventDefault();
    (focusedEl || pageFocusables()[0])?.click();
  }
}

function onKeydown(e) {
  unlockAudio();
  if (e.key === 'Escape') {
    if (hasOverlay()) { e.preventDefault(); closeTop(); return; }
    if (currentPage() !== 'games') { showPage('games'); clearKb(); zone = 'tiles'; }
    return;
  }
  if (hasOverlay()) {
    const item = topOverlay();
    if (item.onKey && item.onKey(e)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); moveOverlayFocus(1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); moveOverlayFocus(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); activateOverlayFocus(); }
    return;
  }
  if (isTyping() && (e.key === 'Enter' || e.key === ' ')) return;
  if (currentPage() === 'games') handleHomeKey(e);
  else handlePageKey(e);
}

/* ---------- 触屏 ---------- */
function initTouch() {
  const stage = document.getElementById('stage');
  let start = null;
  stage.addEventListener('touchstart', e => {
    unlockAudio();
    if (hasOverlay() || currentPage() !== 'games') { start = null; return; }
    if (e.target.closest('#tile-row')) { start = null; return; } // 列表自身可横滑
    const t0 = e.touches[0];
    start = { x: t0.clientX, y: t0.clientY, t: Date.now() };
  }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!start) return;
    const t0 = e.changedTouches[0];
    const dx = t0.clientX - start.x, dy = t0.clientY - start.y;
    const dt = Date.now() - start.t;
    start = null;
    if (dt < 700 && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      dx < 0 ? next() : prev();
    }
  }, { passive: true });
}

/* ---------- Gamepad（Xbox 标准映射） ---------- */
let prevBtns = [];
let axisDir = 0;
let lastRepeat = 0;

function rumble(strong = 0.25, weak = 0.5, ms = 35) {
  if (!DB.settings.vibration) return;
  const pad = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected);
  pad?.vibrationActuator?.playEffect?.('dual-rumble', {
    duration: ms, strongMagnitude: strong, weakMagnitude: weak
  }).catch?.(() => {});
}

function gpConfirm() {
  if (hasOverlay()) activateOverlayFocus();
  else if (currentPage() === 'games') startGame(currentGame());
  else (focusedEl || pageFocusables()[0])?.click();
  rumble(0.3, 0.6, 50);
}
function gpBack() {
  if (hasOverlay()) closeTop();
  else if (currentPage() !== 'games') { showPage('games'); clearKb(); zone = 'tiles'; }
}
function gpCycle(dir) {
  const order = ['games', 'media', 'lab'];
  const cur = order.indexOf(currentPage());
  const nextIdx = cur < 0 ? 0 : (cur + dir + order.length) % order.length;
  showPage(order[nextIdx]);
  rumble(0.15, 0.35, 25);
}
function gpMove(dir) {
  if (hasOverlay()) { moveOverlayFocus(dir); return; }
  if (currentPage() === 'games') {
    if (zone !== 'tiles') { zone = 'tiles'; clearKb(); }
    dir > 0 ? next() : prev();
  } else {
    const el = directionalFocus(pageFocusables(), dir > 0 ? 'right' : 'left');
    if (el) { setKb(el); el.scrollIntoView({ block: 'nearest' }); }
  }
  rumble(0.1, 0.3, 20);
}

function pollGamepads(ts) {
  requestAnimationFrame(pollGamepads);
  const pads = navigator.getGamepads?.() || [];
  const pad = [...pads].find(p => p && p.connected);
  if (!pad) { prevBtns = []; return; }
  const pressed = pad.buttons.map(b => b.pressed);
  const edge = i => pressed[i] && !prevBtns[i];

  if (edge(0)) gpConfirm();
  if (edge(1)) gpBack();
  if (edge(2) && !hasOverlay()) openSearch();
  if (edge(3) && !hasOverlay() && currentPage() === 'games') {
    const added = toggleFav(currentGame().id);
    refreshHome();
    toast(t(added ? 'toast.favAdded' : 'toast.favRemoved'), { ok: added });
    sfx('fav');
  }
  if (edge(4)) gpCycle(-1);
  if (edge(5)) gpCycle(1);
  if (edge(8) && !hasOverlay()) showPage('library');
  if (edge(9) && !hasOverlay()) showPage('settings');
  if (edge(14)) gpMove(-1);
  if (edge(15)) gpMove(1);
  if (edge(12)) { if (hasOverlay()) moveOverlayFocus(-1); }
  if (edge(13)) { if (hasOverlay()) moveOverlayFocus(1); }

  // 左摇杆横向：带重复延迟
  const ax = pad.axes[0] || 0;
  const dir = ax > 0.55 ? 1 : ax < -0.55 ? -1 : 0;
  if (dir !== 0) {
    if (dir !== axisDir) { gpMove(dir); lastRepeat = ts; }
    else if (ts - lastRepeat > 190) { gpMove(dir); lastRepeat = ts; }
  }
  axisDir = dir;
  prevBtns = pressed;
}

export function initInput() {
  addEventListener('keydown', onKeydown);
  addEventListener('pointerdown', () => { unlockAudio(); clearKb(); }, { passive: true });
  initTouch();
  addEventListener('gamepadconnected', e => {
    setPadActive(true);
    toast(`${t('toast.gamepad')}：${e.gamepad.id.slice(0, 42)}`, { ok: true });
    sfx('select');
  });
  addEventListener('gamepaddisconnected', () => setPadActive(false));
  requestAnimationFrame(pollGamepads);
}