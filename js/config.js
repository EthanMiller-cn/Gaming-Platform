// 配置加载：所有游戏内容来自 data/games.json，核心代码不硬编码任何游戏
export let CFG = null;

export async function loadConfig() {
  const res = await fetch('data/games.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !Array.isArray(data.games) || data.games.length === 0) {
    throw new Error('games.json 缺少 games 数组');
  }
  for (const g of data.games) {
    if (!g.id || !g.title) throw new Error('游戏条目缺少 id / title');
    g.assets ||= {};
    g.versions ||= [];
    g.changelog ||= [];
    g.tags ||= { zh: [], en: [] };
    g.keywords ||= [];
    // compatibility 为 null 表示"尚未确认"，不做虚假声明，也不弹兼容性提示
    g.compatibility ||= null;
    g.launch ||= { url: '', target: 'self' };
  }
  // hidden: true 的项目保留在配置中但不在任何界面展示（便于后续恢复）
  data.games = data.games.filter(g => !g.hidden);
  if (!data.games.length) throw new Error('games.json 没有可见游戏（检查 hidden 标记）');
  data.experiments ||= [];
  data.media ||= { videos: [], creations: [] };
  data.platform ||= { name: 'GAME STATION', version: '1.0.0', bgm: { url: '' } };
  CFG = data;
  return data;
}

export const gameById = id => CFG?.games.find(g => g.id === id);
export const gameIndex = id => CFG?.games.findIndex(g => g.id === id) ?? -1;

// 当前设备形态（用于兼容性提示）
export function deviceMode() {
  const portrait = matchMedia('(orientation: portrait)').matches;
  const w = innerWidth, h = innerHeight;
  if (portrait && w <= 640) return 'mobilePortrait';
  if (!portrait && (h <= 500 || w <= 900)) return 'mobileLandscape';
  return 'desktop';
}