/* Service Worker：版本化缓存 + 更新机制
   发布新版本时：修改下方 VERSION（与 data/games.json 的 platform.version 保持一致），
   旧缓存会在 activate 阶段清理，页面会收到更新提示并可一键刷新。 */
const VERSION = '1.2.0';
const SHELL_CACHE = `gs-shell-${VERSION}`;
const ASSET_CACHE = `gs-assets-${VERSION}`;

const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/home.css',
  './css/overlays.css',
  './css/pages.css',
  './css/responsive.css',
  './js/app.js',
  './js/store.js',
  './js/i18n.js',
  './js/config.js',
  './js/audio.js',
  './js/background.js',
  './js/home.js',
  './js/overlays.js',
  './js/launch.js',
  './js/pages.js',
  './js/input.js',
  './js/pwa.js',
  './data/games.json',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL_CACHE).then(c => c.addAll(CORE)).catch(() => {})
  );
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== ASSET_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, fallbackUrl) {
  try {
    const res = await fetch(request);
    if (res.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, res.clone());
    }
    return res;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fb = await caches.match(fallbackUrl);
      if (fb) return fb;
    }
    throw new Error('offline and no cache');
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  const fetching = fetch(request).then(res => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await fetching) || Response.error();
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 游戏页体积大、独立更新：不经过 SW 缓存，直接走网络
  if (url.pathname.includes('/games/')) return;

  // 导航与配置：网络优先，保证发布后尽快拿到新版本
  if (request.mode === 'navigate') {
    e.respondWith(networkFirst(request, './index.html'));
    return;
  }
  if (url.pathname.endsWith('/data/games.json') || url.pathname.endsWith('games.json')) {
    e.respondWith(networkFirst(request));
    return;
  }
  // 其余静态资源：缓存优先 + 后台更新
  e.respondWith(staleWhileRevalidate(request));
});