// 轻量 i18n：界面文案字典（游戏内容本身不做翻译）
import { DB } from './store.js';

const zh = {
  'nav.games': '游戏', 'nav.media': '媒体', 'nav.lab': '实验室',
  'top.search': '搜索', 'top.settings': '设置', 'top.fullscreen': '全屏',
  'common.back': '返回', 'common.close': '关闭', 'common.cancel': '取消', 'common.confirm': '确认',
  'home.play': '开始游戏', 'home.more': '更多', 'home.fav': '收藏', 'home.unfav': '取消收藏',
  'home.neverPlayed': '尚未游玩', 'home.lastPlayed': '最近游玩', 'home.estTime': '累计启动时长（估算）',
  'home.dev': '开发中', 'home.library': '游戏库', 'home.versionTBA': '版本待公布',
  'library.title': '游戏库', 'library.sort': '排序', 'library.sortDefault': '默认',
  'library.sortRecent': '最近游玩', 'library.sortName': '名称',
  'media.title': '媒体', 'media.screenshots': '游戏截图', 'media.videos': '视频 / MV',
  'media.creations': '其他数字创作', 'media.noShots': '暂无截图', 'media.noUrl': '尚未配置地址',
  'media.placeholder': '占位内容：请在 data/games.json 中配置真实截图、视频与作品。',
  'media.empty': '暂无内容 · 可在 data/games.json 中配置截图、视频与作品',
  'lab.title': '实验室', 'lab.devGames': '开发中的游戏', 'lab.experiments': '技术实验与原型',
  'lab.empty': '暂无公开的开发中项目',
  'lab.noUrl': '该实验项目尚未配置地址',
  'search.ph': '搜索游戏名称、分类或关键词…', 'search.empty': '没有找到匹配的作品',
  'detail.intro': '介绍', 'detail.screenshots': '截图', 'detail.changelog': '更新日志', 'detail.controls': '操作说明',
  'detail.type': '类型', 'detail.tags': '标签', 'detail.version': '当前版本', 'detail.compat': '设备兼容性',
  'detail.unconfirmed': '待公布', 'detail.compatTBA': '设备兼容性尚未确认，确认后将在此展示。',
  'detail.noControls': '操作说明待补充。', 'detail.noLog': '暂无更新日志。',
  'detail.desktop': '电脑', 'detail.mobileLandscape': '手机横屏', 'detail.mobilePortrait': '手机竖屏', 'detail.gamepad': '手柄',
  'detail.compatNote': '兼容性为配置声明，实际以游戏页面表现为准。',
  'detail.timeNote': '时长统计口径：从点击启动到返回平台的间隔（估算值，含加载时间），并非精确游戏内时长。',
  'detail.noShots': '暂无截图 · 请在配置的 assets.screenshots 中添加',
  'detail.platformKeys': '平台操作：← → 切换游戏 · Enter 开始 · Esc 返回 · 支持触屏滑动与 Xbox 手柄',
  'versions.title': '选择版本', 'versions.pending': '版本信息待公布', 'versions.empty': '暂无可选版本',
  'more.detail': '游戏详情', 'more.changelog': '更新日志', 'more.controls': '操作说明', 'more.screenshots': '实际截图',
  'launch.starting': '正在启动…', 'launch.noUrl': '该游戏尚未配置在线地址（data/games.json → versions / launch.url）',
  'launch.compatTitle': '兼容性提示',
  'launch.compatMsg': '该游戏未适配当前设备形态（{mode}），可能出现布局或操作问题。是否仍要启动？',
  'launch.continue': '仍然启动',
  'launch.mode.desktop': '电脑', 'launch.mode.mobileLandscape': '手机横屏', 'launch.mode.mobilePortrait': '手机竖屏',
  'toast.favAdded': '已加入收藏', 'toast.favRemoved': '已取消收藏',
  'toast.welcomeBack': '欢迎回来', 'toast.gamepad': '手柄已连接',
  'toast.updateReady': '发现新版本', 'toast.refresh': '刷新',
  'toast.exported': '本地数据已导出', 'toast.imported': '本地数据已导入', 'toast.importFail': '导入失败：文件格式不正确',
  'toast.resetDone': '已清除', 'toast.fullscreenFail': '当前浏览器不支持全屏',
  'toast.bgmMissing': '背景音乐文件未配置（data/games.json → platform.bgm.url）',
  'settings.title': '设置',
  'settings.general': '通用', 'settings.audio': '声音', 'settings.display': '画面与动效', 'settings.data': '本地数据', 'settings.about': '关于',
  'settings.lang': '语言', 'settings.langDesc': '界面显示语言',
  'settings.hints': '操作提示', 'settings.hintsDesc': '底部按键提示的显示方式',
  'settings.hints.auto': '自动', 'settings.hints.keyboard': '键盘', 'settings.hints.gamepad': '手柄', 'settings.hints.touch': '触屏',
  'settings.sfx': '界面音效', 'settings.sfxDesc': '切换、确认等操作提示音',
  'settings.bgm': '背景音乐', 'settings.bgmDesc': '需在配置中提供音频文件地址',
  'settings.volume': '音量',
  'settings.motion': '界面动画', 'settings.motionDesc': '关闭后减少过渡与动效',
  'settings.bgMotion': '背景动态效果', 'settings.bgMotionDesc': '背景缓慢缩放与轻微视差',
  'settings.vibration': '手柄振动', 'settings.vibrationDesc': '操作时的手柄反馈（如设备支持）',
  'settings.fullscreen': '全屏模式', 'settings.fullscreenDesc': '进入 / 退出浏览器全屏',
  'settings.fullscreenBtn': '切换全屏',
  'settings.export': '导出本地数据', 'settings.exportDesc': '设置、收藏与游玩记录（JSON）',
  'settings.import': '导入本地数据', 'settings.importDesc': '从导出的 JSON 文件恢复',
  'settings.clearFav': '清除收藏记录', 'settings.clearRecents': '清除游玩记录', 'settings.resetAll': '重置全部本地数据',
  'settings.clearFavMsg': '确定清除全部收藏记录？此操作不可撤销。',
  'settings.clearRecentsMsg': '确定清除全部最近游玩与时长记录？此操作不可撤销。',
  'settings.resetAllMsg': '确定重置全部本地数据（设置、收藏、游玩记录）？此操作不可撤销。',
  'settings.version': '平台版本', 'settings.checkUpdate': '检查更新', 'settings.checking': '正在检查…',
  'settings.upToDate': '当前已是最新版本',
  'settings.dataNote': '所有数据仅保存在本机浏览器 localStorage 中，不会上传。游玩时长为启动间隔估算值，受独立游戏页面技术限制，无法做到精确统计。',
  'hints.keyboard': '选择', 'hints.enter': '开始', 'hints.esc': '返回',
  'hints.gamepad.confirm': '开始 / 确认', 'hints.gamepad.back': '返回', 'hints.gamepad.tabs': '切换栏目',
  'hints.touch': '左右滑动切换游戏 · 点按图标选择'
};

const en = {
  'nav.games': 'Games', 'nav.media': 'Media', 'nav.lab': 'Lab',
  'top.search': 'Search', 'top.settings': 'Settings', 'top.fullscreen': 'Fullscreen',
  'common.back': 'Back', 'common.close': 'Close', 'common.cancel': 'Cancel', 'common.confirm': 'OK',
  'home.play': 'Start Game', 'home.more': 'More', 'home.fav': 'Favorite', 'home.unfav': 'Unfavorite',
  'home.neverPlayed': 'Not played yet', 'home.lastPlayed': 'Last played', 'home.estTime': 'Est. launch time',
  'home.dev': 'In dev', 'home.library': 'Library', 'home.versionTBA': 'Version TBA',
  'library.title': 'Game Library', 'library.sort': 'Sort', 'library.sortDefault': 'Default',
  'library.sortRecent': 'Recent', 'library.sortName': 'Name',
  'media.title': 'Media', 'media.screenshots': 'Screenshots', 'media.videos': 'Videos / MV',
  'media.creations': 'Other Creations', 'media.noShots': 'No screenshots', 'media.noUrl': 'URL not configured',
  'media.placeholder': 'Placeholder content: configure real screenshots, videos and works in data/games.json.',
  'media.empty': 'Nothing here yet · configure screenshots, videos and works in data/games.json',
  'lab.title': 'Lab', 'lab.devGames': 'Games in Development', 'lab.experiments': 'Experiments & Prototypes',
  'lab.empty': 'No public work-in-progress projects',
  'lab.noUrl': 'This experiment has no URL configured',
  'search.ph': 'Search by name, category or keyword…', 'search.empty': 'No matching works found',
  'detail.intro': 'About', 'detail.screenshots': 'Screenshots', 'detail.changelog': 'Changelog', 'detail.controls': 'Controls',
  'detail.type': 'Genre', 'detail.tags': 'Tags', 'detail.version': 'Version', 'detail.compat': 'Compatibility',
  'detail.unconfirmed': 'TBA', 'detail.compatTBA': 'Device compatibility is not confirmed yet; it will be listed here once verified.',
  'detail.noControls': 'Controls guide to be added.', 'detail.noLog': 'No changelog yet.',
  'detail.desktop': 'Desktop', 'detail.mobileLandscape': 'Phone landscape', 'detail.mobilePortrait': 'Phone portrait', 'detail.gamepad': 'Gamepad',
  'detail.compatNote': 'Compatibility is declared in config; actual behavior depends on the game page.',
  'detail.timeNote': 'Playtime is estimated from launch to return (includes loading), not exact in-game time.',
  'detail.noShots': 'No screenshots · add them in assets.screenshots',
  'detail.platformKeys': 'Platform: ← → switch · Enter start · Esc back · touch swipe & Xbox gamepad supported',
  'versions.title': 'Select Version', 'versions.pending': 'Version info to be announced', 'versions.empty': 'No versions available',
  'more.detail': 'Game Details', 'more.changelog': 'Changelog', 'more.controls': 'Controls', 'more.screenshots': 'Screenshots',
  'launch.starting': 'Starting…', 'launch.noUrl': 'No online URL configured (data/games.json → versions / launch.url)',
  'launch.compatTitle': 'Compatibility Notice',
  'launch.compatMsg': 'This game is not adapted for your current form factor ({mode}). Layout or controls may break. Launch anyway?',
  'launch.continue': 'Launch Anyway',
  'launch.mode.desktop': 'Desktop', 'launch.mode.mobileLandscape': 'Phone landscape', 'launch.mode.mobilePortrait': 'Phone portrait',
  'toast.favAdded': 'Added to favorites', 'toast.favRemoved': 'Removed from favorites',
  'toast.welcomeBack': 'Welcome back', 'toast.gamepad': 'Gamepad connected',
  'toast.updateReady': 'New version available', 'toast.refresh': 'Refresh',
  'toast.exported': 'Local data exported', 'toast.imported': 'Local data imported', 'toast.importFail': 'Import failed: invalid file',
  'toast.resetDone': 'Cleared', 'toast.fullscreenFail': 'Fullscreen not supported in this browser',
  'toast.bgmMissing': 'BGM file not configured (data/games.json → platform.bgm.url)',
  'settings.title': 'Settings',
  'settings.general': 'General', 'settings.audio': 'Sound', 'settings.display': 'Display & Motion', 'settings.data': 'Local Data', 'settings.about': 'About',
  'settings.lang': 'Language', 'settings.langDesc': 'Interface language',
  'settings.hints': 'Input Hints', 'settings.hintsDesc': 'How bottom button hints are shown',
  'settings.hints.auto': 'Auto', 'settings.hints.keyboard': 'Keyboard', 'settings.hints.gamepad': 'Gamepad', 'settings.hints.touch': 'Touch',
  'settings.sfx': 'UI Sounds', 'settings.sfxDesc': 'Feedback sounds for navigation',
  'settings.bgm': 'Background Music', 'settings.bgmDesc': 'Requires an audio file URL in config',
  'settings.volume': 'Volume',
  'settings.motion': 'UI Animations', 'settings.motionDesc': 'Reduce transitions when off',
  'settings.bgMotion': 'Background Motion', 'settings.bgMotionDesc': 'Slow zoom & subtle parallax',
  'settings.vibration': 'Gamepad Vibration', 'settings.vibrationDesc': 'Haptic feedback if supported',
  'settings.fullscreen': 'Fullscreen', 'settings.fullscreenDesc': 'Enter / exit browser fullscreen',
  'settings.fullscreenBtn': 'Toggle',
  'settings.export': 'Export Local Data', 'settings.exportDesc': 'Settings, favorites & play history (JSON)',
  'settings.import': 'Import Local Data', 'settings.importDesc': 'Restore from an exported JSON file',
  'settings.clearFav': 'Clear Favorites', 'settings.clearRecents': 'Clear Play History', 'settings.resetAll': 'Reset All Local Data',
  'settings.clearFavMsg': 'Clear all favorites? This cannot be undone.',
  'settings.clearRecentsMsg': 'Clear all play history and time records? This cannot be undone.',
  'settings.resetAllMsg': 'Reset all local data (settings, favorites, history)? This cannot be undone.',
  'settings.version': 'Platform Version', 'settings.checkUpdate': 'Check for Updates', 'settings.checking': 'Checking…',
  'settings.upToDate': 'You are up to date',
  'settings.dataNote': 'All data stays in this browser (localStorage) and is never uploaded. Playtime is an estimate of launch-to-return intervals due to technical limits of separate game pages.',
  'hints.keyboard': 'Select', 'hints.enter': 'Start', 'hints.esc': 'Back',
  'hints.gamepad.confirm': 'Start / OK', 'hints.gamepad.back': 'Back', 'hints.gamepad.tabs': 'Switch tabs',
  'hints.touch': 'Swipe to switch games · tap an icon to select'
};

const dicts = { zh, en };

// 游戏内容的多语言字段取值：支持 { zh, en } 对象或纯字符串（向后兼容）
export function loc(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return v[DB.settings.lang] ?? v.zh ?? '';
}
export const locTags = g => {
  const t = g.tags;
  if (Array.isArray(t)) return t;
  return t?.[DB.settings.lang] ?? t?.zh ?? [];
};

export function t(key, vars) {
  let s = (dicts[DB.settings.lang] || zh)[key] ?? zh[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.documentElement.lang = DB.settings.lang === 'zh' ? 'zh-CN' : 'en';
}