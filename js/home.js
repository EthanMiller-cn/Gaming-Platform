// 主界面：游戏选择栏 + 当前游戏信息区
import { CFG } from './config.js';
import { DB, persist, isFav, fmtTime, fmtDuration } from './store.js';
import { t, loc } from './i18n.js';
import { setBackground, preloadUrls } from './background.js';
import { sfx } from './audio.js';
import { showPage } from './pages.js';

const row = document.getElementById('tile-row');
const titleLine = document.getElementById('game-title-line');
const info = document.getElementById('game-info');
const els = {
  title: document.getElementById('game-title'),
  tagline: document.getElementById('game-tagline'),
  logo: document.getElementById('game-logo'),
  wordmark: document.getElementById('game-wordmark'),
  wmTitle: document.querySelector('#game-wordmark .wm-title'),
  wmSub: document.querySelector('#game-wordmark .wm-sub'),
  desc: document.getElementById('game-desc'),
  version: document.getElementById('version-label'),
  fav: document.getElementById('btn-fav'),
  meta: document.getElementById('game-meta')
};

let index = 0;

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 主题色 → 半透明光晕（局部界面氛围，保持平台统一视觉）
function hexToRgba(hex, a) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return `rgba(139, 92, 246, ${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
export function applyAccent(g) {
  const root = document.documentElement.style;
  const a = g.accent || '#8b5cf6';
  const b = g.accent2 || a;
  root.setProperty('--accent', a);
  root.setProperty('--accent2', b);
  root.setProperty('--accent-glow', hexToRgba(a, 0.34));
  root.setProperty('--accent2-glow', hexToRgba(b, 0.22));
}

export const currentIndex = () => index;
export const currentGame = () => CFG.games[index];

export function renderTiles() {
  row.innerHTML = '';
  CFG.games.forEach((g, i) => {
    const b = document.createElement('button');
    b.className = 'tile';
    b.setAttribute('role', 'option');
    b.dataset.id = g.id;
    b.title = g.title;
    const img = document.createElement('img');
    img.src = g.assets.thumbnail || '';
    img.alt = g.title;
    img.loading = i > 3 ? 'lazy' : 'eager';
    img.draggable = false;
    b.appendChild(img);
    const fav = document.createElement('span');
    fav.className = 'tile-fav';
    fav.innerHTML = '<svg class="ic"><use href="#i-heart-fill"/></svg>';
    b.appendChild(fav);
    if (g.stage === 'dev') {
      b.classList.add('is-dev');
      const dev = document.createElement('span');
      dev.className = 'tile-dev';
      dev.textContent = 'DEV';
      b.appendChild(dev);
    }
    b.addEventListener('click', () => {
      if (i === index) return;
      select(i, { user: true });
    });
    row.appendChild(b);
  });
  // 末尾：游戏库入口
  const lib = document.createElement('button');
  lib.className = 'tile tile-library';
  lib.title = t('home.library');
  lib.setAttribute('aria-label', t('home.library'));
  lib.innerHTML = '<svg class="ic"><use href="#i-grid"/></svg>';
  lib.addEventListener('click', () => showPage('library'));
  row.appendChild(lib);
  updateFavBadges();
}

export function updateFavBadges() {
  row.querySelectorAll('.tile[data-id]').forEach(tile => {
    tile.classList.toggle('is-fav', isFav(tile.dataset.id));
  });
}

function scrollRow(behavior) {
  const tile = row.children[index];
  if (!tile) return;
  const rr = row.getBoundingClientRect();
  const tr = tile.getBoundingClientRect();
  const target = row.scrollLeft + (tr.left - rr.left) - row.clientWidth * 0.28;
  row.scrollTo({ left: Math.max(0, target), behavior: behavior || (DB.settings.motion ? 'smooth' : 'auto') });
}

export function select(i, opts = {}) {
  const n = CFG.games.length;
  index = ((i % n) + n) % n;
  const g = CFG.games[index];
  [...row.children].forEach((tile, k) => {
    tile.classList.toggle('selected', k === index);
    tile.setAttribute('aria-selected', k === index ? 'true' : 'false');
  });
  scrollRow(opts.instant ? 'auto' : undefined);
  DB.ui.selectedId = g.id;
  persist();
  applyAccent(g);
  setBackground(g.assets.background);
  // 预加载相邻背景，避免切换白屏
  preloadUrls([
    CFG.games[(index + 1) % n]?.assets.background,
    CFG.games[(index - 1 + n) % n]?.assets.background
  ]);
  updateInfo(g, !opts.silent);
  if (opts.user) sfx('move');
}

export const selectById = (id, opts) => {
  const i = CFG.games.findIndex(g => g.id === id);
  if (i >= 0) select(i, opts);
};

export function next() { select(index + 1, { user: true }); }
export function prev() { select(index - 1, { user: true }); }

export function currentChannel(g) {
  return DB.ui.channels[g.id] || 'latest';
}

export function updateInfo(g, animate = true) {
  // 主视觉标题：英文正式名（或官方 Logo）；中文名称作为副标题
  els.title.textContent = g.title;
  els.tagline.textContent = g.nameZh || loc(g.genre);
  if (g.assets.logo) {
    els.logo.hidden = false;
    els.wordmark.hidden = true;
    els.logo.src = g.assets.logo;
    els.logo.alt = g.title;
  } else {
    els.logo.hidden = true;
    els.wordmark.hidden = false;
    els.wmTitle.textContent = g.title;
    els.wmSub.textContent = g.nameZh || '';
  }
  els.desc.textContent = loc(g.description);
  const ch = currentChannel(g);
  const ver = g.versions.find(v => v.channel === ch) || g.versions[0];
  els.version.innerHTML = ver
    ? `${escapeHtml(loc(ver.label) || ch)}${ver.version ? `<span class="v-num"> · v${escapeHtml(ver.version)}</span>` : ''}`
    : escapeHtml(t('home.versionTBA'));
  const fav = isFav(g.id);
  els.fav.classList.toggle('is-fav', fav);
  els.fav.innerHTML = `<svg class="ic"><use href="#${fav ? 'i-heart-fill' : 'i-heart'}"/></svg>`;
  els.fav.title = t(fav ? 'home.unfav' : 'home.fav');
  const r = DB.recents[g.id];
  const parts = [];
  parts.push(r?.lastLaunched ? `${t('home.lastPlayed')} ${fmtTime(r.lastLaunched)}` : t('home.neverPlayed'));
  if (r?.totalMs) parts.push(`${t('home.estTime')} ${fmtDuration(r.totalMs)}`);
  if (g.stage === 'dev') parts.push(t('home.dev'));
  els.meta.textContent = parts.join('  ·  ');
  if (animate && DB.settings.motion) {
    titleLine.classList.remove('swap');
    info.classList.remove('swap');
    void info.offsetWidth;
    titleLine.classList.add('swap');
    info.classList.add('swap');
  }
}

export function refreshHome() {
  updateInfo(currentGame(), false);
  updateFavBadges();
}

export function keepSelectedVisible() { scrollRow('auto'); }