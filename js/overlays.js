// 弹层管理：详情 / 版本选择 / 更多操作 / 确认框 / Toast（统一 PS5 风格与焦点系统）
import { CFG } from './config.js';
import { DB, persist, isFav, toggleFav, fmtTime, fmtDuration } from './store.js';
import { t, loc, locTags } from './i18n.js';
import { sfx } from './audio.js';
import { currentChannel, refreshHome } from './home.js';

const root = document.getElementById('overlay-root');
const toastRoot = document.getElementById('toast-root');
const stack = [];

export const hasOverlay = () => stack.length > 0;
export const topOverlay = () => stack[stack.length - 1] || null;

function focusables(el) {
  return [...el.querySelectorAll('button, input, select, a[href], [tabindex="0"]')]
    .filter(n => n.offsetParent !== null && !n.disabled);
}

export function openOverlay(html, opts = {}) {
  const el = document.createElement('div');
  el.className = 'overlay' + (opts.pop ? ' pop' : '') + (opts.search ? ' search-overlay' : '');
  el.innerHTML = html;
  root.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  const item = { el, onClose: opts.onClose, onKey: opts.onKey };
  stack.push(item);
  el.addEventListener('pointerdown', e => { if (e.target === el) closeTop(); });
  el._focusIdx = 0;
  const list = focusables(el);
  let initial = opts.initialFocus ? el.querySelector(opts.initialFocus) : null;
  if (initial) el._focusIdx = Math.max(0, list.indexOf(initial));
  markFocus(el);
  return el;
}

function markFocus(el) {
  el.querySelectorAll('.kb-focus').forEach(n => n.classList.remove('kb-focus'));
  const list = focusables(el);
  if (!list.length) return;
  el._focusIdx = Math.min(el._focusIdx, list.length - 1);
  list[el._focusIdx]?.classList.add('kb-focus');
}

export function moveOverlayFocus(delta) {
  const item = topOverlay();
  if (!item) return;
  const list = focusables(item.el);
  if (!list.length) return;
  item.el._focusIdx = (item.el._focusIdx + delta + list.length) % list.length;
  markFocus(item.el);
  list[item.el._focusIdx]?.scrollIntoView({ block: 'nearest' });
  sfx('move');
}

export function activateOverlayFocus() {
  const item = topOverlay();
  if (!item) return;
  const list = focusables(item.el);
  list[item.el._focusIdx]?.click();
}

export function closeTop() {
  const item = stack.pop();
  if (!item) return false;
  item.el.classList.remove('open');
  setTimeout(() => item.el.remove(), 340);
  item.onClose?.();
  sfx('back');
  return true;
}

export function closeAll() { while (stack.length) closeTop(); }

/* ---------- Toast ---------- */
export function toast(msg, opts = {}) {
  const el = document.createElement('div');
  el.className = 'toast' + (opts.warn ? ' warn' : '') + (opts.ok ? ' ok' : '');
  const icon = opts.warn ? 'i-warn' : opts.ok ? 'i-check' : 'i-info';
  el.innerHTML = `<svg class="ic"><use href="#${icon}"/></svg><span></span>`;
  el.querySelector('span').textContent = msg;
  if (opts.action) {
    const b = document.createElement('button');
    b.className = 'toast-action';
    b.textContent = opts.action.label;
    b.addEventListener('click', () => { opts.action.fn(); dismiss(); });
    el.appendChild(b);
  }
  toastRoot.appendChild(el);
  const dismiss = () => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  };
  setTimeout(dismiss, opts.action ? 8000 : 2800);
}

/* ---------- 确认框 ---------- */
export function confirmDialog({ title, msg, okText, danger = false, onOk }) {
  const el = openOverlay(`
    <div class="panel confirm-panel">
      <div class="panel-head"><h3></h3>
        <button class="icon-btn panel-close" data-close aria-label="${t('common.close')}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
      <div class="panel-body">
        <p class="confirm-msg"></p>
        <div class="confirm-actions">
          <button class="btn-ghost" data-close>${t('common.cancel')}</button>
          <button class="btn-ghost ${danger ? 'btn-danger' : ''}" data-ok>${okText || t('common.confirm')}</button>
        </div>
      </div>
    </div>`, { initialFocus: '[data-ok]' });
  el.querySelector('h3').textContent = title;
  el.querySelector('.confirm-msg').textContent = msg;
  el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeTop));
  el.querySelector('[data-ok]').addEventListener('click', () => { closeTop(); onOk?.(); });
}

/* ---------- 游戏详情 ---------- */
const TABS = ['intro', 'screenshots', 'changelog', 'controls'];

function compatTags(g) {
  const items = [
    ['desktop', 'detail.desktop'], ['mobileLandscape', 'detail.mobileLandscape'],
    ['mobilePortrait', 'detail.mobilePortrait'], ['gamepad', 'detail.gamepad']
  ];
  return items.map(([k, label]) => {
    const ok = g.compatibility[k] !== false;
    return `<span class="compat-tag ${ok ? 'ok' : 'no'}"><svg class="ic"><use href="#${ok ? 'i-check' : 'i-close'}"/></svg>${t(label)}</span>`;
  }).join('');
}

function detailBody(g, tab) {
  const r = DB.recents[g.id];
  const ch = currentChannel(g);
  const ver = g.versions.find(v => v.channel === ch) || g.versions[0];
  if (tab === 'intro') {
    return `<div class="detail-section">
      <p class="detail-desc">${escapeHtml(loc(g.description))}</p>
      <div class="meta-grid">
        <div class="meta-cell"><div class="k">${t('detail.type')}</div><div class="v">${escapeHtml(loc(g.genre)) || '—'}</div></div>
        <div class="meta-cell"><div class="k">${t('detail.tags')}</div><div class="v">${locTags(g).map(escapeHtml).join(' / ') || '—'}</div></div>
        <div class="meta-cell"><div class="k">${t('detail.version')}</div><div class="v">${ver && ver.version ? `v${escapeHtml(ver.version)} · ${escapeHtml(loc(ver.label))}` : t('detail.unconfirmed')}</div></div>
        <div class="meta-cell"><div class="k">${t('home.lastPlayed')}</div><div class="v">${r?.lastLaunched ? fmtTime(r.lastLaunched) : t('home.neverPlayed')}</div></div>
        <div class="meta-cell"><div class="k">${t('home.estTime')}</div><div class="v">${fmtDuration(r?.totalMs || 0)}</div></div>
      </div>
      <h4>${t('detail.compat')}</h4>
      ${g.compatibility
        ? `<div class="compat-row">${compatTags(g)}</div>`
        : `<p class="detail-tba">${t('detail.compatTBA')}</p>`}
      <p style="font-size:11.5px;color:var(--fg-faint);margin-top:10px">${g.compatibility ? t('detail.compatNote') + '<br>' : ''}${t('detail.timeNote')}</p>
    </div>`;
  }
  if (tab === 'screenshots') {
    const shots = g.assets.screenshots || [];
    if (!shots.length) return `<div class="shot-grid"><div class="shot">${t('detail.noShots')}</div></div>`;
    return `<div class="shot-grid">${shots.map(s => `<div class="shot"><img src="${escapeHtml(s)}" alt="${escapeHtml(g.title)}" loading="lazy"></div>`).join('')}</div>`;
  }
  if (tab === 'changelog') {
    if (!g.changelog.length) return `<div class="detail-section"><p class="detail-tba">${t('detail.noLog')}</p></div>`;
    return `<div class="detail-section">${g.changelog.map(e => `
      <div class="log-entry">
        <span class="log-ver">v${escapeHtml(e.version)}</span><span class="log-date">${escapeHtml(e.date || '')}</span>
        <ul>${(e.items || []).map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      </div>`).join('')}</div>`;
  }
  return `<div class="detail-section"><p>${escapeHtml(loc(g.controls) || t('detail.noControls'))}</p><h4>${t('detail.controls')}</h4><p style="font-size:12.5px">${t('detail.platformKeys')}</p></div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function openDetail(g, tab = 'intro') {
  const el = openOverlay(`
    <div class="panel">
      <div class="panel-head">
        ${g.assets.logo ? `<img src="${escapeHtml(g.assets.logo)}" alt="">` : ''}
        <div class="panel-titles"><h3>${escapeHtml(g.title)}</h3><div class="sub">${escapeHtml(g.nameZh || loc(g.genre))}</div></div>
        <button class="icon-btn panel-close" data-close aria-label="${t('common.close')}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
      <div class="tabs">${TABS.map(k => `<button class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${t('detail.' + k)}</button>`).join('')}</div>
      <div class="panel-body detail-body"></div>
    </div>`, { initialFocus: '.tab.active' });
  const body = el.querySelector('.detail-body');
  const render = key => { body.innerHTML = detailBody(g, key); };
  render(tab);
  el.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
    el.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render(btn.dataset.tab);
    sfx('select');
  }));
  el.querySelector('[data-close]').addEventListener('click', closeTop);
  return el;
}

/* ---------- 版本选择 ---------- */
export function openVersions(g) {
  const ch = currentChannel(g);
  const el = openOverlay(`
    <div class="panel">
      <div class="panel-head"><h3>${t('versions.title')}</h3>
        <button class="icon-btn panel-close" data-close aria-label="${t('common.close')}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
      <div class="pop-list">
        ${g.versions.length ? g.versions.map(v => `
          <button class="pop-item ${v.channel === ch ? 'current' : ''}" data-channel="${escapeHtml(v.channel)}">
            <span class="chip ${escapeHtml(v.channel)}">${escapeHtml(loc(v.label) || v.channel)}</span>
            <span class="pi-main"><span class="pi-title">${v.version ? 'v' + escapeHtml(v.version) : t('detail.unconfirmed')}</span>
              <span class="pi-sub">${escapeHtml(v.date || '')}${v.notes ? ' · ' + escapeHtml(v.notes) : ''}${!v.date && !v.notes ? t('versions.pending') : ''}</span></span>
            <svg class="ic pi-check"><use href="#i-check"/></svg>
          </button>`).join('') : `<p class="placeholder-note">${t('versions.empty')}</p>`}
      </div>
    </div>`, { pop: true, initialFocus: '.pop-item.current' });
  el.querySelector('[data-close]').addEventListener('click', closeTop);
  el.querySelectorAll('.pop-item').forEach(btn => btn.addEventListener('click', () => {
    DB.ui.channels[g.id] = btn.dataset.channel;
    persist();
    refreshHome();
    closeTop();
    sfx('select');
  }));
}

/* ---------- 更多操作 ---------- */
export function openMore(g) {
  const fav = isFav(g.id);
  const el = openOverlay(`
    <div class="panel">
      <div class="pop-list">
        <button class="pop-item" data-act="fav">
          <svg class="ic"><use href="#${fav ? 'i-heart-fill' : 'i-heart'}"/></svg>
          <span class="pi-main"><span class="pi-title">${t(fav ? 'home.unfav' : 'home.fav')}</span></span>
        </button>
        <button class="pop-item" data-act="detail"><svg class="ic"><use href="#i-info"/></svg><span class="pi-main"><span class="pi-title">${t('more.detail')}</span></span></button>
        <button class="pop-item" data-act="shots"><svg class="ic"><use href="#i-image"/></svg><span class="pi-main"><span class="pi-title">${t('more.screenshots')}</span></span></button>
        <button class="pop-item" data-act="log"><svg class="ic"><use href="#i-clock"/></svg><span class="pi-main"><span class="pi-title">${t('more.changelog')}</span></span></button>
        <button class="pop-item" data-act="controls"><svg class="ic"><use href="#i-gamepad"/></svg><span class="pi-main"><span class="pi-title">${t('more.controls')}</span></span></button>
      </div>
    </div>`, { pop: true });
  el.querySelectorAll('.pop-item').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.act;
    if (act === 'fav') {
      const added = toggleFav(g.id);
      refreshHome();
      closeTop();
      toast(t(added ? 'toast.favAdded' : 'toast.favRemoved'), { ok: added });
      sfx('fav');
      return;
    }
    closeTop();
    const map = { detail: 'intro', shots: 'screenshots', log: 'changelog', controls: 'controls' };
    setTimeout(() => openDetail(g, map[act]), 120);
  }));
}