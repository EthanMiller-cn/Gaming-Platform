// 功能页面：游戏库 / 媒体 / 实验室 / 设置 / 搜索（统一 PS5 风格）
import { CFG } from './config.js';
import { DB, persist, isFav, resetData, exportData, importData, fmtTime } from './store.js';
import { t, applyI18n, loc, locTags } from './i18n.js';
import { sfx, updateBgm, bgmConfigured } from './audio.js';
import { applyBgMotion } from './background.js';
import { selectById, refreshHome, updateFavBadges } from './home.js';
import { openOverlay, closeTop, toast, confirmDialog, openDetail } from './overlays.js';
import { checkUpdate } from './pwa.js';

let padActive = false;
export function setPadActive(v) { padActive = v; renderHints(); }

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 页面切换 ---------- */
export function showPage(name, opts = {}) {
  DB.ui.page = name;
  persist();
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + name));
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  if (name === 'library') renderLibrary();
  if (name === 'media') renderMedia();
  if (name === 'lab') renderLab();
  if (name === 'settings') renderSettings();
  const page = document.getElementById('page-' + name);
  if (page) page.scrollTop = 0;
  if (!opts.silent) sfx('select');
}

export const currentPage = () => DB.ui.page;

/* ---------- 底部操作提示 ---------- */
export function renderHints() {
  const el = document.getElementById('hints');
  let mode = DB.settings.hints;
  if (mode === 'auto') mode = padActive ? 'gamepad' : matchMedia('(hover: none)').matches ? 'touch' : 'keyboard';
  if (mode === 'keyboard') {
    el.innerHTML = `<span class="hint"><kbd>←</kbd><kbd>→</kbd> ${t('hints.keyboard')}</span>
      <span class="hint"><kbd>Enter</kbd> ${t('hints.enter')}</span>
      <span class="hint"><kbd>Esc</kbd> ${t('hints.esc')}</span>`;
  } else if (mode === 'gamepad') {
    el.innerHTML = `<span class="hint"><kbd>Ⓐ</kbd> ${t('hints.gamepad.confirm')}</span>
      <span class="hint"><kbd>Ⓑ</kbd> ${t('hints.esc')}</span>
      <span class="hint"><kbd>LB</kbd><kbd>RB</kbd> ${t('hints.gamepad.tabs')}</span>`;
  } else {
    el.innerHTML = `<span class="hint">${t('hints.touch')}</span>`;
  }
}

/* ---------- 游戏库 ---------- */
function renderLibrary() {
  const grid = document.getElementById('library-grid');
  const sort = document.getElementById('library-sort').value;
  let games = [...CFG.games];
  if (sort === 'recent') games.sort((a, b) => (DB.recents[b.id]?.lastLaunched || 0) - (DB.recents[a.id]?.lastLaunched || 0));
  if (sort === 'name') games.sort((a, b) => a.title.localeCompare(b.title));
  grid.innerHTML = games.map(g => `
    <button class="game-card" data-id="${esc(g.id)}">
      <span class="gc-thumb">
        <img src="${esc(g.assets.thumbnail || '')}" alt="${esc(g.title)}" loading="lazy">
        <span class="gc-badges">
          ${isFav(g.id) ? '<span class="gc-badge fav"><svg class="ic"><use href="#i-heart-fill"/></svg></span>' : ''}
          ${g.stage === 'dev' ? `<span class="gc-badge dev">${t('home.dev')}</span>` : ''}
        </span>
      </span>
      <span class="gc-name">${esc(g.title)}</span>
      <span class="gc-sub">${esc(DB.settings.lang === 'zh' ? (g.nameZh || loc(g.genre)) : (loc(g.genre) || g.nameZh || ''))}${DB.recents[g.id]?.lastLaunched ? ' · ' + fmtTime(DB.recents[g.id].lastLaunched) : ''}</span>
    </button>`).join('');
  grid.querySelectorAll('.game-card').forEach(card => card.addEventListener('click', () => {
    selectById(card.dataset.id, { user: true });
    showPage('games');
  }));
}

/* ---------- 媒体 ---------- */
function renderMedia() {
  const body = document.getElementById('media-body');
  const anyShots = CFG.games.some(g => (g.assets.screenshots || []).length);
  const shotCards = CFG.games.map(g => {
    const shots = g.assets.screenshots || [];
    const cover = shots[0] || g.assets.thumbnail;
    return `<button class="media-card" data-game="${esc(g.id)}">
      <span class="media-cover"><img src="${esc(cover || '')}" alt="" loading="lazy"></span>
      <span class="media-info"><span class="mi-title">${esc(g.title)}</span>
      <span class="mi-sub">${shots.length ? shots.length + ' ' + t('media.screenshots') : t('media.noShots')}</span></span>
    </button>`;
  }).join('');
  const videoCards = (CFG.media.videos || []).map(v => `
    <button class="media-card" data-url="${esc(v.url || '')}">
      <span class="media-cover">${v.cover ? `<img src="${esc(v.cover)}" alt="" loading="lazy">` : '<svg class="ic ic-l"><use href="#i-film"/></svg>'}</span>
      <span class="media-info"><span class="mi-title">${esc(v.title)}</span>
      <span class="mi-sub">${v.url ? esc(v.url) : t('media.noUrl')}</span></span>
    </button>`).join('');
  const creationCards = (CFG.media.creations || []).map(v => `
    <button class="media-card" data-url="${esc(v.url || '')}">
      <span class="media-cover">${v.cover ? `<img src="${esc(v.cover)}" alt="" loading="lazy">` : '<svg class="ic ic-l"><use href="#i-image"/></svg>'}</span>
      <span class="media-info"><span class="mi-title">${esc(v.title)}</span>
      <span class="mi-sub">${v.url ? esc(v.url) : t('media.noUrl')}</span></span>
    </button>`).join('');
  body.innerHTML = `
    ${anyShots ? '' : `<p class="placeholder-note">${t('media.empty')}</p>`}
    <div class="section-title">${t('media.screenshots')}</div>
    <div class="media-grid">${shotCards}</div>
    <div class="section-title">${t('media.videos')}</div>
    <div class="media-grid">${videoCards || `<p class="placeholder-note">${t('media.empty')}</p>`}</div>
    <div class="section-title">${t('media.creations')}</div>
    <div class="media-grid">${creationCards || `<p class="placeholder-note">${t('media.empty')}</p>`}</div>`;
  body.querySelectorAll('[data-game]').forEach(c => c.addEventListener('click', () => {
    const g = CFG.games.find(x => x.id === c.dataset.game);
    if (g) openDetail(g, 'screenshots');
  }));
  body.querySelectorAll('[data-url]').forEach(c => c.addEventListener('click', () => {
    if (c.dataset.url) window.open(c.dataset.url, '_blank', 'noopener');
    else toast(t('media.noUrl'), { warn: true });
  }));
}

/* ---------- 实验室 ---------- */
function renderLab() {
  const body = document.getElementById('lab-body');
  const devGames = CFG.games.filter(g => g.stage === 'dev');
  const devCards = devGames.map(g => `
    <button class="lab-card" data-game="${esc(g.id)}">
      <span class="lc-top"><span class="lc-title">${esc(g.title)}</span><span class="chip dev">${t('home.dev')}</span></span>
      <span class="lc-desc">${esc(loc(g.description))}</span>
      <span class="lc-foot">${esc(g.nameZh || loc(g.genre))} → ${t('more.detail')}</span>
    </button>`).join('');
  const expCards = (CFG.experiments || []).map(e => `
    <button class="lab-card" data-url="${esc(e.url || '')}">
      <span class="lc-top"><span class="lc-title">${esc(e.title)}</span><span class="chip">${esc(e.status || '')}</span></span>
      <span class="lc-desc">${esc(e.description || '')}</span>
      <span class="lc-foot">${e.url ? esc(e.url) : t('media.noUrl')}</span>
    </button>`).join('');
  body.innerHTML = `
    <div class="section-title">${t('lab.devGames')}</div>
    <div class="lab-grid">${devCards || `<p class="placeholder-note">${t('lab.empty')}</p>`}</div>
    <div class="section-title">${t('lab.experiments')}</div>
    <div class="lab-grid">${expCards || `<p class="placeholder-note">${t('lab.empty')}</p>`}</div>`;
  body.querySelectorAll('[data-game]').forEach(c => c.addEventListener('click', () => {
    const g = CFG.games.find(x => x.id === c.dataset.game);
    if (g) openDetail(g, 'intro');
  }));
  body.querySelectorAll('[data-url]').forEach(c => c.addEventListener('click', () => {
    if (c.dataset.url) window.open(c.dataset.url, '_blank', 'noopener');
    else toast(t('lab.noUrl'), { warn: true });
  }));
}

/* ---------- 设置 ---------- */
function row(icon, label, desc, control) {
  return `<div class="setting-row">
    <span class="sr-icon"><svg class="ic"><use href="#${icon}"/></svg></span>
    <span class="sr-main"><span class="sr-label">${label}</span>${desc ? `<span class="sr-desc">${desc}</span>` : ''}</span>
    <span class="sr-control">${control}</span>
  </div>`;
}
const sw = (key, val) => `<button class="switch" role="switch" data-key="${key}" aria-checked="${val}"></button>`;
const vol = (key, val) => `<input type="range" min="0" max="100" value="${Math.round(val * 100)}" data-vol="${key}"><span class="vol-value">${Math.round(val * 100)}</span>`;

function renderSettings() {
  const s = DB.settings;
  const body = document.getElementById('settings-body');
  body.innerHTML = `
    <div class="settings-group">
      <div class="settings-group-title">${t('settings.general')}</div>
      <div class="settings-card">
        ${row('i-info', t('settings.lang'), t('settings.langDesc'),
          `<select data-set="lang"><option value="zh" ${s.lang === 'zh' ? 'selected' : ''}>简体中文</option><option value="en" ${s.lang === 'en' ? 'selected' : ''}>English</option></select>`)}
        ${row('i-gamepad', t('settings.hints'), t('settings.hintsDesc'),
          `<select data-set="hints">${['auto', 'keyboard', 'gamepad', 'touch'].map(v => `<option value="${v}" ${s.hints === v ? 'selected' : ''}>${t('settings.hints.' + v)}</option>`).join('')}</select>`)}
      </div>
    </div>
    <div class="settings-group">
      <div class="settings-group-title">${t('settings.audio')}</div>
      <div class="settings-card">
        ${row('i-volume', t('settings.sfx'), t('settings.sfxDesc'), sw('sfx', s.sfx) + vol('sfxVol', s.sfxVol))}
        ${row('i-music', t('settings.bgm'), t('settings.bgmDesc') + (bgmConfigured() ? '' : ' · ' + t('toast.bgmMissing')), sw('bgm', s.bgm) + vol('bgmVol', s.bgmVol))}
      </div>
    </div>
    <div class="settings-group">
      <div class="settings-group-title">${t('settings.display')}</div>
      <div class="settings-card">
        ${row('i-play', t('settings.motion'), t('settings.motionDesc'), sw('motion', s.motion))}
        ${row('i-image', t('settings.bgMotion'), t('settings.bgMotionDesc'), sw('bgMotion', s.bgMotion))}
        ${row('i-gamepad', t('settings.vibration'), t('settings.vibrationDesc'), sw('vibration', s.vibration))}
        ${row('i-expand', t('settings.fullscreen'), t('settings.fullscreenDesc'), `<button class="btn-ghost" data-act="fullscreen">${t('settings.fullscreenBtn')}</button>`)}
      </div>
    </div>
    <div class="settings-group">
      <div class="settings-group-title">${t('settings.data')}</div>
      <div class="settings-card">
        ${row('i-download', t('settings.export'), t('settings.exportDesc'), `<button class="btn-ghost" data-act="export">${t('common.confirm')}</button>`)}
        ${row('i-upload', t('settings.import'), t('settings.importDesc'), `<button class="btn-ghost" data-act="import">${t('common.confirm')}</button>`)}
        ${row('i-heart', t('settings.clearFav'), '', `<button class="btn-ghost btn-danger" data-act="clearFav">${t('common.confirm')}</button>`)}
        ${row('i-clock', t('settings.clearRecents'), '', `<button class="btn-ghost btn-danger" data-act="clearRecents">${t('common.confirm')}</button>`)}
        ${row('i-trash', t('settings.resetAll'), '', `<button class="btn-ghost btn-danger" data-act="resetAll">${t('common.confirm')}</button>`)}
      </div>
      <p class="settings-note">${t('settings.dataNote')}</p>
    </div>
    <div class="settings-group">
      <div class="settings-group-title">${t('settings.about')}</div>
      <div class="settings-card">
        ${row('i-info', t('settings.version'), esc(CFG.platform.name || ''), `<span class="vol-value">v${esc(CFG.platform.version || '1.0.0')}</span>`)}
        ${row('i-refresh', t('settings.checkUpdate'), '', `<button class="btn-ghost" data-act="update">${t('settings.checkUpdate')}</button>`)}
      </div>
    </div>`;

  body.querySelectorAll('.switch').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.key;
    const val = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(val));
    DB.settings[key] = val;
    persist();
    sfx('select');
    applySettings();
    if (key === 'bgm') {
      if (val && !bgmConfigured()) toast(t('toast.bgmMissing'), { warn: true });
      updateBgm();
    }
  }));
  body.querySelectorAll('[data-vol]').forEach(el => el.addEventListener('input', () => {
    const key = el.dataset.vol;
    DB.settings[key] = el.value / 100;
    el.nextElementSibling.textContent = el.value;
    persist();
    if (key === 'bgmVol') updateBgm();
  }));
  body.querySelectorAll('[data-set]').forEach(el => el.addEventListener('change', () => {
    DB.settings[el.dataset.set] = el.value;
    persist();
    if (el.dataset.set === 'lang') {
      applyI18n();
      refreshHome();
      renderHints();
      // 重新渲染当前二级页面，使游戏简介 / 分类等双语内容同步切换
      showPage(DB.ui.page, { silent: true });
    }
    if (el.dataset.set === 'hints') renderHints();
  }));
  body.querySelectorAll('[data-act]').forEach(el => el.addEventListener('click', () => settingsAction(el.dataset.act)));
}

function settingsAction(act) {
  if (act === 'fullscreen') return toggleFullscreen();
  if (act === 'update') return checkUpdate();
  if (act === 'export') {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'gamestation-data.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast(t('toast.exported'), { ok: true });
    return;
  }
  if (act === 'import') {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          importData(String(reader.result));
          applySettings();
          applyI18n();
          refreshHome();
          updateFavBadges();
          renderSettings();
          renderHints();
          toast(t('toast.imported'), { ok: true });
        } catch { toast(t('toast.importFail'), { warn: true }); }
      };
      reader.readAsText(file);
    });
    input.click();
    return;
  }
  const map = {
    clearFav: ['settings.clearFavMsg', 'favorites'],
    clearRecents: ['settings.clearRecentsMsg', 'recents'],
    resetAll: ['settings.resetAllMsg', 'all']
  };
  if (map[act]) {
    confirmDialog({
      title: t('settings.data'), msg: t(map[act][0]), danger: true,
      okText: t('common.confirm'),
      onOk: () => {
        resetData(map[act][1]);
        applySettings();
        applyI18n();
        refreshHome();
        updateFavBadges();
        renderSettings();
        toast(t('toast.resetDone'), { ok: true });
      }
    });
  }
}

/* ---------- 全屏 ---------- */
export function toggleFullscreen() {
  const el = document.documentElement;
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (!fs) {
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { toast(t('toast.fullscreenFail'), { warn: true }); return; }
    Promise.resolve(req.call(el)).catch(() => toast(t('toast.fullscreenFail'), { warn: true }));
  } else {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
  }
}

/* ---------- 搜索 ---------- */
export function openSearch() {
  const el = openOverlay(`
    <div class="panel search-panel">
      <div class="search-input-row">
        <svg class="ic"><use href="#i-search"/></svg>
        <input id="search-input" type="text" autocomplete="off" data-i18n-ph="search.ph" placeholder="${t('search.ph')}">
        <button class="icon-btn" data-close aria-label="${t('common.close')}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
      <div class="search-results"></div>
    </div>`, {
    search: true,
    onKey(e) {
      const items = [...el.querySelectorAll('.search-item')];
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return true;
        let idx = items.findIndex(n => n.classList.contains('kb-focus'));
        idx = e.key === 'ArrowDown' ? Math.min(idx + 1, items.length - 1) : Math.max(idx - 1, 0);
        items.forEach(n => n.classList.remove('kb-focus'));
        items[idx].classList.add('kb-focus');
        items[idx].scrollIntoView({ block: 'nearest' });
        sfx('move');
        return true;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        (items.find(n => n.classList.contains('kb-focus')) || items[0])?.click();
        return true;
      }
      return false;
    }
  });
  const input = el.querySelector('#search-input');
  const results = el.querySelector('.search-results');
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const hits = CFG.games.filter(g => {
      if (!q) return true;
      const hay = [
        g.title, g.nameZh, g.id,
        g.genre?.zh, g.genre?.en,
        ...(g.tags?.zh || []), ...(g.tags?.en || []),
        ...(Array.isArray(g.tags) ? g.tags : []),
        ...(g.keywords || [])
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
    results.innerHTML = hits.length ? hits.map(g => `
      <button class="search-item" data-id="${esc(g.id)}">
        <img src="${esc(g.assets.thumbnail || '')}" alt="">
        <span><span class="si-title">${esc(g.title)}</span><br><span class="si-sub">${esc(DB.settings.lang === 'zh' ? (g.nameZh || loc(g.genre)) : (loc(g.genre) || g.nameZh || ''))} · ${locTags(g).map(esc).join(' / ')}</span></span>
      </button>`).join('') : `<div class="search-empty">${t('search.empty')}</div>`;
    results.querySelectorAll('.search-item').forEach(item => item.addEventListener('click', () => {
      selectById(item.dataset.id, { user: true });
      showPage('games');
      closeTop();
    }));
    results.querySelector('.search-item')?.classList.add('kb-focus');
  };
  input.addEventListener('input', render);
  el.querySelector('[data-close]').addEventListener('click', closeTop);
  render();
  setTimeout(() => input.focus(), 80);
}

/* ---------- 设置应用 ---------- */
export function applySettings() {
  document.body.classList.toggle('reduce-motion', !DB.settings.motion);
  document.body.classList.toggle('force-motion', DB.settings.motion);
  applyBgMotion();
}