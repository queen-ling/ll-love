# 文澜 · 文学作品数据可视化（GitHub Pages 部署）

本仓库是文澜可视化页的公开静态部署版本，页面本身与 `ll-love` 项目中的 `wenlan/frontend/visualization/` 保持一致。

- 页面入口：<https://queen-ling.github.io/ll-love/frontend/visualization/>
- 中国文学检索：<https://queen-ling.github.io/ll-love/frontend/visualization/chinese.html>
- 根地址二维码：<https://queen-ling.github.io/ll-love/>（自动跳转到页面）
- 数据：`data/raw/selected.json`（320 条世界文学）、`data/raw/chinese_works.json`（300 条中国文学书目元数据）
- 封面：`data/raw/covers/`（320 张世界文学封面）；中国文学页使用页面生成的文字封面
- 页面依赖：`vendor/echarts.min.js`（本地，不依赖 CDN）
- 来源项目：<https://gitee.com/liang-Muli/ll-love>

页面只读取现有数据，不重新爬取、不修改原始数据。PWA 清单与 Service Worker 已包含，可添加到手机主屏幕。
