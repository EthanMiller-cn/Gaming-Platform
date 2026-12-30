// 应用入口：启动流程 / 顶栏 / 时钟 / 状态恢复 / PWA
import { loadConfig, CFG } from './config.js';
import { DB, persist } from './store.js';
import { t, applyI18n } from './i18n.js';
import { unlockAudio, updateBgm } from './audio.js';
import { initBackground, setBackground } from './background.js';
import { renderTiles, select, selectById, currentGame, refreshHome, keepSelectedVisible, next, prev } from './home.js';
import { showPage, renderHints, applySettings, openSearch, toggleFullscreen, currentPage } from './pages.js';
import { openDetail, openVersions, openMore, toast } from './overlays.js';
import { startGame, handleReturn, cancelLaunch } from './launch.js';
import { initInput } from './input.js';
import { registerSW } from './pwa.js';

function startClock() {
  const el = document.getElementById('clock');
  const tick = () => {
    const d = new Date();
    el.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  tick();
  setInterval(tick, 1000);
}

function wireTopbar() {
  document.querySelectorAll('.nav-tab').forEach(btn =>
    btn.addEventListener('click', () => showPage(btn.dataset.page)));
  document.getElementById('btn-search').addEventListener('click', () => openSearch());
  document.getElementById('btn-settings').addEventListener('click', () => showPage('settings'));
  document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);
  document.querySelectorAll('[data-back]').forEach(btn =>
    btn.addEventListener('click', () => showPage('games')));
  // 不支持全屏 API 的浏览器（如 iPhone Safari）隐藏按钮
  const el = document.documentElement;
  if (!el.requestFullscreen && !el.webkitRequestFullscreen) {
    document.getElementById('btn-fullscreen').style.display = 'none';
  }
}

function wireHomeActions() {
  document.getElementById('btn-play').addEventListener('click', () => startGame(currentGame()));
  document.getElementById('btn-version').addEventListener('click', () => openVersions(currentGame()));
  document.getElementById('btn-more').addEventListener('click', () => openMore(currentGame()));
  document.getElementById('btn-fav').addEventListener('click', () => {
    import('./store.js').then(({ toggleFav }) => {
      const added = toggleFav(currentGame().id);
      refreshHome();
      toast(t(added ? 'toast.favAdded' : 'toast.favRemoved'), { ok: added });
    });
  });
  document.getElementById('library-sort').addEventListener('change', () => showPage('library', { silent: true }));
}

async function boot() {
  try {
    await loadConfig();
  } catch (err) {
    document.getElementById('boot-error').hidden = false;
    document.getElementById('boot-error-detail').textContent = String(err?.message || err);
    return;
  }

  applySettings();
  applyI18n();
  renderTiles();
  initBackground();
  wireTopbar();
  wireHomeActions();
  initInput();
  startClock();
  renderHints();

  // 恢复上次的界面状态与选中游戏
  const savedId = DB.ui.selectedId;
  const idx = Math.max(0, CFG.games.findIndex(g => g.id === savedId));
  select(idx, { instant: true, silent: true });
  const page = ['games', 'library', 'media', 'lab', 'settings'].includes(DB.ui.page) ? DB.ui.page : 'games';
  showPage(page, { silent: true });

  // 从游戏页返回（含 bfcache 恢复）
  handleReturn();
  addEventListener('pageshow', e => {
    if (e.persisted) { handleReturn(); keepSelectedVisible(); }
  });
  addEventListener('resize', () => keepSelectedVisible());
  addEventListener('orientationchange', () => setTimeout(keepSelectedVisible, 250));

  // 首次手势解锁音频
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    addEventListener(ev, unlockAudio, { passive: true }));

  registerSW();
  updateBgm();

  // 调试 / 自测接口
  window.__ps5 = {
    DB, CFG, select, selectById, next, prev, currentGame,
    currentIndex: () => CFG.games.indexOf(currentGame()),
    showPage, currentPage, openSearch, openDetail, openVersions, openMore,
    startGame, cancelLaunch, refreshHome, setBackground, persist
  };
}

boot();