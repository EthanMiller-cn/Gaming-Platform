// 游戏启动：兼容性提示 → 主机质感过渡动画 → 跳转；返回时记录估算时长
import { DB, recordLaunch, recordReturn } from './store.js';
import { deviceMode } from './config.js';
import { t } from './i18n.js';
import { sfx } from './audio.js';
import { toast, confirmDialog } from './overlays.js';
import { currentChannel, refreshHome } from './home.js';

const screen = document.getElementById('launch-screen');
const logo = document.getElementById('launch-logo');
const title = document.getElementById('launch-title');
let launching = false;

export function startGame(g) {
  if (launching) return;
  const ch = currentChannel(g);
  const ver = g.versions.find(v => v.channel === ch) || g.versions[0];
  const url = (ver && ver.url) || g.launch.url || '';
  const mode = deviceMode();
  // compatibility 为 null（尚未确认）时不弹提示，不做虚假兼容声明
  const compatible = !g.compatibility || g.compatibility[mode] !== false;

  const go = () => {
    if (!url) {
      toast(t('launch.noUrl'), { warn: true });
      sfx('error');
      return;
    }
    doLaunch(g, url);
  };

  if (!compatible) {
    confirmDialog({
      title: t('launch.compatTitle'),
      msg: t('launch.compatMsg', { mode: t('launch.mode.' + mode) }),
      okText: t('launch.continue'),
      onOk: go
    });
  } else go();
}

function doLaunch(g, url) {
  launching = true;
  recordLaunch(g.id);
  try { sessionStorage.setItem('ps5.launch', JSON.stringify({ id: g.id, t: Date.now() })); } catch {}
  sfx('launch');
  logo.hidden = !g.assets.logo;
  if (g.assets.logo) logo.src = g.assets.logo;
  title.textContent = g.title;
  document.body.classList.add('launching');
  screen.classList.add('on');
  setTimeout(() => {
    if (g.launch.target === 'blank') {
      window.open(url, '_blank', 'noopener');
      cancelLaunch();
    } else {
      location.href = url;
      // 若跳转失败（地址无效等），6 秒后恢复界面
      setTimeout(() => { if (launching) cancelLaunch(); }, 6000);
    }
  }, DB.settings.motion ? 1350 : 250);
}

export function cancelLaunch() {
  launching = false;
  screen.classList.remove('on');
  document.body.classList.remove('launching');
}

// 从游戏页返回：结算估算时长并恢复界面
export function handleReturn() {
  let raw = null;
  try { raw = sessionStorage.getItem('ps5.launch'); sessionStorage.removeItem('ps5.launch'); } catch {}
  cancelLaunch();
  if (!raw) return;
  try {
    const { id, t: startTs } = JSON.parse(raw);
    const elapsed = recordReturn(id, startTs);
    refreshHome();
    if (elapsed > 1500) toast(t('toast.welcomeBack'), { ok: true });
  } catch {}
}