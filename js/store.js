// 本地持久化：设置 / 收藏 / 最近游玩 / 界面状态
const KEY = 'ps5.platform.v1';

const defaults = () => ({
  settings: {
    lang: 'zh',
    sfx: true, sfxVol: 0.7,
    bgm: false, bgmVol: 0.5,
    motion: true, bgMotion: true,
    hints: 'auto',        // auto | keyboard | gamepad | touch
    vibration: true
  },
  favorites: [],
  recents: {},            // id -> { lastLaunched, totalMs, sessions: [{start,end}] }
  ui: { selectedId: null, page: 'games', channels: {} }
});

function load() {
  const d = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const saved = JSON.parse(raw);
    return {
      settings: { ...d.settings, ...(saved.settings || {}) },
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      recents: saved.recents || {},
      ui: { ...d.ui, ...(saved.ui || {}), channels: { ...(saved.ui?.channels || {}) } }
    };
  } catch { return d; }
}

export const DB = load();

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch { /* 隐私模式等场景忽略 */ }
}

export const isFav = id => DB.favorites.includes(id);
export function toggleFav(id) {
  const i = DB.favorites.indexOf(id);
  if (i >= 0) DB.favorites.splice(i, 1); else DB.favorites.push(id);
  persist();
  return i < 0;
}

export function recordLaunch(id) {
  const r = DB.recents[id] || (DB.recents[id] = { lastLaunched: 0, totalMs: 0, sessions: [] });
  r.lastLaunched = Date.now();
  persist();
}

// 估算口径：从“点击启动”到“返回平台”的间隔，含加载与后台时间，仅供参考
export function recordReturn(id, startTs) {
  const elapsed = Date.now() - startTs;
  if (!(elapsed > 1000) || elapsed > 12 * 3600 * 1000) return 0;
  const r = DB.recents[id] || (DB.recents[id] = { lastLaunched: startTs, totalMs: 0, sessions: [] });
  r.sessions.push({ start: startTs, end: Date.now() });
  if (r.sessions.length > 30) r.sessions.shift();
  r.totalMs += elapsed;
  persist();
  return elapsed;
}

export function fmtDuration(ms) {
  if (!ms) return '—';
  const m = Math.round(ms / 60000);
  if (m < 1) return '<1 分钟';
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  return `${h} 小时 ${m % 60} 分`;
}

export function fmtTime(ts) {
  if (!ts) return null;
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function resetData(scope) {
  if (scope === 'favorites') DB.favorites = [];
  else if (scope === 'recents') DB.recents = {};
  else if (scope === 'all') {
    const lang = DB.settings.lang;
    Object.assign(DB, defaults());
    DB.settings.lang = lang;
  }
  persist();
}

export function exportData() {
  return JSON.stringify(DB, null, 2);
}

export function importData(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || !data.settings) throw new Error('invalid');
  const d = defaults();
  DB.settings = { ...d.settings, ...data.settings };
  DB.favorites = Array.isArray(data.favorites) ? data.favorites : [];
  DB.recents = data.recents || {};
  DB.ui = { ...d.ui, ...(data.ui || {}) };
  persist();
}