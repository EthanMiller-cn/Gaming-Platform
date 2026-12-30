# GAME STATION · PS5 风格个人游戏平台

纯静态（原生 HTML / CSS / JS，零框架、零构建）的个人游戏主机式平台：全屏动态背景、横向游戏选择栏、主机质感启动过渡、版本管理、收藏与游玩记录、媒体 / 实验室 / 设置 / 搜索页，支持键盘、触屏与 Xbox 手柄，适配桌面 / 平板 / 手机横竖屏，可直接部署到 GitHub Pages。

## 目录结构

```
ps5-platform/
├── index.html              界面骨架 + 线性图标 sprite
├── manifest.webmanifest    PWA 清单
├── sw.js                   Service Worker（版本化缓存与更新）
├── css/                    base / home / overlays / pages / responsive
├── js/                     app(入口) config store i18n audio background
│                           home overlays launch pages input pwa
├── data/games.json         ★ 全部游戏 / 版本 / 媒体 / 实验项目配置
├── games/                  ★ 内置可玩游戏（单文件 HTML，launch.url 直接启动）
│   └── akari / cityfall / neon-apex / last-train（各含 index.html）
├── assets/
│   ├── backgrounds/        全屏背景（真实素材 WebP；隐藏项目仍为占位 SVG）
│   ├── thumbs/             方形缩略图 512²（真实素材 WebP）
│   ├── logos/              官方 Logo（可选；留空时主界面用英文文字标识 + 中文副标题）
│   ├── icons/              PWA 图标 / favicon
│   └── audio/              可选背景音乐文件放置处
├── tools/                  占位素材 / 图标生成脚本（可删）
└── _dev/                   开发工具：多视口预览、自动化自测、模拟游戏页、验证截图
```

## 本地运行

必须通过 HTTP 访问（`fetch` 读取配置，`file://` 会被浏览器拦截）：

```bash
cd ps5-platform
python -m http.server 8080     # 或 npx serve .
# 打开 http://localhost:8080
```

开发期改代码后若看到旧页面：Service Worker 缓存所致。 DevTools → Application → Service Workers 勾选 *Update on reload* / Unregister，或临时 bump `sw.js` 的 `VERSION`。若仍见旧样式，可能是浏览器磁盘缓存，Ctrl+Shift+R 强制刷新一次。

## 部署到 GitHub Pages

1. 将 `ps5-platform/` 内**全部内容**放到仓库根目录（或 `docs/`，二选一）。
2. Settings → Pages → Source 选对应分支与目录（root 或 /docs）。
3. 全部资源使用相对路径，子路径部署（`username.github.io/repo/`）无需改代码。
4. **发布新版本时**：同步修改 `sw.js` 顶部 `VERSION` 与 `data/games.json` 的 `platform.version`。
   用户端会收到"发现新版本"提示，点击刷新即切换；旧缓存在 activate 阶段自动清理。
   导航与 `games.json` 为网络优先，其余资源缓存优先 + 后台更新，兼顾速度与新鲜度。
5. HTTPS 由 GitHub Pages 提供，PWA / Service Worker / 全屏 API 均可用。

## 游戏配置（data/games.json）

增删游戏、排序只需编辑 `games` 数组顺序，无需改界面代码。字段：

| 字段 | 说明 |
| --- | --- |
| `id / title` | 标识 / 英文正式名（主界面主视觉标题） |
| `nameZh` | 中文名称（主界面副标题） |
| `genre / description / tags / controls` | 均支持 `{ "zh": …, "en": … }` 双语对象（也兼容纯字符串）；`tags` 为双语数组 |
| `keywords` | 搜索关键词（中英文皆可） |
| `accent / accent2` | 主题色：局部界面氛围（背景光晕、选中图标光环、副标题装饰线、启动光晕），不改变平台整体视觉 |
| `hidden` | `true` 时保留配置但不在任何界面展示（用于暂藏未完成项目） |
| `stage` | `released` 或 `dev`（dev 会进入实验室并显示 DEV 角标） |
| `assets.background / thumbnail / logo` | 资源相对路径；`logo` 留空则使用文字标识 |
| `assets.screenshots` | 实际截图路径数组（媒体页与详情"截图"页读取） |
| `launch.url / launch.target` | 默认启动地址（内置游戏为 `games/<id>/index.html`）；`self` 同页跳转 / `blank` 新标签 |
| `versions[]` | `channel`: latest / stable / history / experimental；`label`(双语) `version date url notes`。启动优先使用所选版本的 `url`，为空回退 `launch.url`；`version` 留空显示"待公布" |
| `changelog[]` | `{version, date, items[]}`；为空显示空态 |
| `compatibility` | `desktop / mobileLandscape / mobilePortrait / gamepad` 布尔声明；为 false 时启动前弹出兼容性确认；**`null` 表示尚未确认**，不弹提示也不做虚假声明 |

另有 `experiments[]`（实验室条目）、`media.videos / media.creations`（媒体页）、`platform.bgm.url`（背景音乐文件，留空则设置中提示未配置）。

**当前展示 4 款游戏**：Akari（雨夜便利店）、CITYFALL（坠城）、NEON APEX（霓虹极速）、LAST TRAIN（末班车）；Ultra Water 与 After Neon 以 `hidden: true` 暂藏。四款游戏的 `launch.url` 指向内置单文件游戏 `games/<id>/index.html`，点击"开始游戏"即可直接启动；启动后用浏览器"返回"回到平台，选中状态与估算时长自动恢复。版本号、发布日期、兼容性仍为空 / null（尚未确认，不编造）。`games/` 目录不经过 SW 缓存（体积大、独立更新）；替换游戏文件后照常 bump `VERSION` 即可。

## 替换美术资源

- 当前背景与缩略图来自作者提供的 PNG，已转 WebP（背景 1672×941 约 200–300KB/张，缩略图 512² 约 40–70KB/张）。替换时保持同名或改配置路径即可。
- 背景：建议 1920×1080 或 2560×1440 的 JPG / WebP（控制单张 < 500KB）；缩略图：512×512 方形。
- 官方 Logo（可选）：透明底 PNG / SVG，宽约 900px，配置 `assets.logo` 后主界面与启动页自动改用 Logo；留空则显示英文文字标识 + 中文副标题。
- 背景按需加载：仅预加载当前 ±1 张，其余懒加载；缩略图 lazy。

## 操作方式

| 输入 | 映射 |
| --- | --- |
| 键盘 | ← → 切换游戏；↑ ↓ 在导航 / 游戏栏 / 操作区间移动；Enter 开始 / 确认；Esc 返回 / 关闭弹层 |
| Xbox 手柄 | Ⓐ 确认 / 开始，Ⓑ 返回，Ⓧ 搜索，Ⓨ 收藏，LB / RB 切换栏目，Start 设置，Select 游戏库，左摇杆 / 十字键选择（含振动反馈） |
| 触屏 | 背景区左右滑动切换游戏；点按图标选中；列表可横滑 |

音效为 WebAudio 实时合成（无音频文件依赖），首次用户手势后解锁，遵守自动播放限制；背景音乐需在配置中提供文件。

## 数据与时长口径

设置、收藏、最近游玩、界面状态存于 localStorage（仅本机）。游玩时长 = "点击启动 → 返回平台"的间隔估算（含加载时间），受独立游戏页面跨页技术限制，**不是精确游戏内时长**，界面与设置中均已注明。

## 验证情况（开发期实测）

- `_dev/selftest.html` 自动化套件：**39 项 PASS / 0 FAIL / 3 SKIP**（共 42 项：含选中图标外框不被裁切、四款游戏启动地址已配置且可访问；以及 4 款可见游戏与隐藏过滤、英文主标题 + 中文副标题、主题色切换、快速连切、背景交叉淡入、收藏持久化、版本"待公布"空态、详情兼容性待确认、更新日志空态、未配置地址提示、兼容性未确认不弹虚假提示、搜索、媒体 / 实验室空态 / 设置渲染、动效开关、中英文切换、触屏滑动、重载恢复、SW 注册、资源 0 报错）。
- 真实 Chromium 截图验证：桌面 1280×720、横屏 844×390、竖屏 390×844，三视口选中图标外框均完整；**四款内置游戏逐一实测启动并渲染成功**（Akari 3D 场景、CITYFALL 战斗 HUD、NEON APEX 标题屏、LAST TRAIN 主菜单），启动后浏览器"返回"回到平台，选中恢复与估算时长记录正常。截图见 `_dev/shots/`（v3-* 为本次游戏接入版本）。
- **未验证（需真机 / 实物）**：物理 Xbox 手柄操作、iOS Safari 安全区域与真实移动设备、背景音乐播放（未提供音频文件）。

## 开发工具

- `_dev/views.html`：桌面 / 横屏 / 竖屏三视口同屏预览。
- `_dev/selftest.html`：上述自动化自测（同源 iframe 驱动）。
- `_dev/launch-target.html`：模拟游戏页，仅用于验证启动 / 返回流程。