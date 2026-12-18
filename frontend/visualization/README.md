# 文澜 · 文学作品数据可视化（独立静态页）

这个页面只读取现有的 `selected.json` 和本地封面，**不重新爬取，不修改原始数据**。使用纯 HTML、CSS、JavaScript 实现，不需要 npm 构建，也不需要启动 Django 后端。

## 文件位置

| 内容 | 位置（相对 `wenlan/`） | 说明 |
|---|---|---|
| 页面 | `frontend/visualization/index.html` | 入口 |
| 样式 | `frontend/visualization/style.css` | 响应式布局 |
| 脚本 | `frontend/visualization/app.js` | 读取 JSON、筛选、图表、详情弹窗 |
| ECharts | `frontend/visualization/vendor/echarts.min.js` | 本地依赖，页面不依赖 CDN |
| PWA 清单 | `frontend/visualization/manifest.webmanifest` | 可安装到主屏幕、独立窗口打开 |
| Service Worker | `frontend/visualization/sw.js` | 缓存页面壳与 selected.json，支持离线打开 |
| 图标 | `frontend/visualization/icon-192.png`、`icon-512.png` | 主屏幕图标 |
| 公网二维码 | `frontend/visualization/qr_visualization.png` | 扫码打开 GitHub Pages 页面 |
| 中国文学页 | `frontend/visualization/chinese.html` | 300 部中国文学作品书目检索 |
| 中国文学二维码 | `frontend/visualization/qr_chinese.png` | 直接打开中国文学检索页 |
| 数据 | `data/raw/selected.json` | 320 条世界文学记录 |
| 中国文学数据 | `data/raw/chinese_works.json` | 300 条中国文学书目元数据（不含全文） |
| 封面 | `data/raw/covers/` | 320 张 JPEG 封面 |

页面中的相对路径为：

- 数据：`../../data/raw/selected.json`
- 封面：`../../data/raw/covers/{id}.jpg`

因此**不要单独移动 `visualization/` 文件夹**：它必须和 `data/raw/` 保持现有的相对位置。

## 启动方式

### 方式一：一键启动（推荐）

- Windows：双击 `start_visualization.bat`
- macOS / Linux：在终端执行 `bash start_visualization.sh`

脚本会把工作目录切到 `wenlan/`，启动 `python -m http.server 8080`，然后打开：

<http://127.0.0.1:8080/frontend/visualization/>

### 方式二：手动命令

在 `wenlan/` 根目录执行：

```bash
python -m http.server 8080 --bind 127.0.0.1
```

然后访问：

<http://127.0.0.1:8080/frontend/visualization/>

按 `Ctrl+C` 停止服务。

### 手机浏览

电脑和手机连接同一 Wi-Fi，在 `wenlan/` 根目录执行：

```bash
python -m http.server 8080 --bind 0.0.0.0
```

假设电脑局域网 IP 是 `192.168.1.10`，手机访问：

`http://192.168.1.10:8080/frontend/visualization/`

如手机打不开，检查 Windows 防火墙是否允许 Python 通过专用网络。

## 小程序式使用（PWA）

这个页面已经加入 PWA 清单与 Service Worker，部署到 HTTPS 或本机 `localhost` 后，可以像小程序一样安装到手机主屏幕：

- Android Chrome：浏览器菜单 →“添加到主屏幕”/“安装应用”
- iPhone Safari：分享 →“添加到主屏幕”
- 安装后从主屏幕图标进入，会以独立窗口显示，不显示浏览器地址栏

> PWA 是“可安装的手机网页”，不是微信小程序。微信小程序二维码必须使用小程序 AppID 在微信公众平台发布后由微信后台生成；普通 HTTPS 地址二维码则可以直接在手机浏览器打开本页面。

## 公网访问与二维码

已部署到 GitHub Pages：

- 页面地址：<https://queen-ling.github.io/ll-love/frontend/visualization/>
- 中国文学检索：<https://queen-ling.github.io/ll-love/frontend/visualization/chinese.html>
- 根地址（自动跳转）：<https://queen-ling.github.io/ll-love/>
- 二维码图片：`qr_visualization.png`（世界文学）、`qr_chinese.png`（中国文学）
- 部署仓库：<https://github.com/queen-ling/ll-love>

手机扫描 `qr_visualization.png` 会直接打开公网页面；页面支持 PWA，可继续“添加到主屏幕”。如果个别网络无法访问 `github.io`，请改用同 Wi-Fi 下的局域网地址，或把整个 `wenlan/` 目录部署到可访问的 HTTPS 服务器后重新生成二维码。

## 中国文学检索页

`chinese.html` 是新增的第二页，独立读取 `data/raw/chinese_works.json`：

- 300 部中国文学作品，覆盖余华（30）、鲁迅（61）、史铁生（20）、路遥（3）等 22 位作家；
- 支持按书名/作者搜索、按作者/类型/版本年份筛选；
- 卡片使用页面生成的文字封面，不使用受版权保护的书封图片；
- 仅展示书目元数据（书名、作者、类型、版本年份、出版社、ISBN、来源），**不包含任何作品全文**。

书目元数据来自公开数据集 [`Chinese-BookTitleLibrary`](https://github.com/stellarissss/Chinese-BookTitleLibrary)（Apache-2.0），
采集脚本为 `crawler/fetch_chinese_metadata.py`。如需要阅读全文，应通过正版渠道获取授权。

## 数据字段与图表口径

- 顶部概览：作品总数、作者去重数、类型数、封面数，均来自 `selected.json`。
- **类型**：根据 `bookshelves` 与 `subjects` 的书架/主题词规则映射为小说、诗歌、戏剧、短篇小说、散文随笔、童话寓言、传记、其他/思想。
- **收录年份**：使用 OPDS 的 `release_date`，即 Gutenberg 收录年。源数据没有可靠的“首次出版年”字段，因此页面没有把收录年伪装成出版年。
- **语言**：使用 `languages` 字段，因为源数据没有作者国籍/地区字段。顶部“语言分布”饼图按语言统计，而不是按作者国籍。
- **简介**：由官方 `subjects` 与 `bookshelves` 整理成一句话，**没有使用** `selected.json` 中自动生成的 `summaries`，避免把 AI 生成摘要当作采集数据。
- **图表联动**：搜索、类型、年份、语言筛选会同时刷新 3 张图表和卡片墙。
- **详情弹窗**：点击卡片查看封面大图、作者、收录年、语言、下载量、主题词、书架、LCC、权利与 Gutenberg 来源链接。

当前数据规模：320 部作品、211 位作者、8 种类型（含 19 条其他/思想类）、320 张封面。

## 常见报错

| 现象 | 原因 | 解决 |
|---|---|---|
| 页面提示“Data loading failed”或 fetch 报错 | 直接双击了 `index.html`，浏览器以 `file://` 打开，禁止读取本地 JSON | 使用上面的 `python -m http.server` 启动，不要双击 HTML |
| `selected.json 404` | 启动目录不是 `wenlan/`，或改动了相对路径 | 必须在 `wenlan/` 根目录启动，保持 `frontend/visualization` 与 `data/raw` 的相对位置 |
| 封面 404 | `data/raw/covers/` 被移动，或文件名不是 `{id}.jpg` | 保持 `selected.json` 的 `cover.path` 与封面目录一致；页面会自动显示“封面暂缺”占位 |
| `ECharts 未加载` | `vendor/echarts.min.js` 缺失 | 确认该文件存在；页面不依赖网络 CDN |
| `Address already in use` / 端口占用 | 8080 已被其他程序占用 | 改端口，如 `python -m http.server 8081`，并访问对应端口 |
| 中文乱码 | 编辑器把文件保存成了 GBK | 保持 HTML/JS/CSS 为 UTF-8 |
| `JSON.parse` 或“根节点不是数组” | `selected.json` 被截断或改成了非数组结构 | 不要修改原始数据；从仓库重新获取该文件 |
| 手机打不开 | 只绑定了 `127.0.0.1`，或防火墙拦截 | 用 `--bind 0.0.0.0` 启动，并允许 Python 通过专用网络防火墙 |
| 看不到“安装应用/添加到主屏幕” | 当前是 HTTP 局域网地址，或浏览器不支持 PWA | PWA 安装需要 HTTPS 或 `localhost`；局域网 HTTP 仍可正常浏览页面 |

## 设计说明

- 响应式：桌面为双列图表 + 多列卡片墙；平板/手机自动变为单列图表和 2—3 列卡片。
- 加载态：读取 JSON 时显示 spinner；失败时显示错误面板和“重新加载”按钮。
- 空态：筛选无结果时显示空态提示，不会出现空白页。
- 可访问性：卡片支持键盘 Enter/Space 打开详情，弹窗支持 Esc 关闭，关闭后焦点回到触发卡片。
- 封面懒加载：`loading="lazy"`，320 张封面按滚动加载；封面加载失败时自动切换占位图。
