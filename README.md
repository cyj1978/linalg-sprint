# 线代速刷 · 线性代数期末刷题与智能组卷

手机优先的静态 Web 应用（SPA，原生 JS，无构建步骤），可一键部署到任意静态托管；附零依赖 Node 服务，用于本地/服务器运行并开启匿名云同步。

> **在线访问（永久，GitHub Pages）：<https://cyj1978.github.io/linalg-sprint/>**
> 仓库：<https://github.com/cyj1978/linalg-sprint> · 只做静态托管（云同步显示“仅本机”，可用 JSON 导出/导入迁移）· 首次打开后自动缓存，断网也能用（PWA）。

## 1. 内容与功能

| 模块 | 说明 |
|---|---|
| 题库 | 183 题：原卷去重 127 + 同考点变式 20 + 名校·教辅 14（期末范围，共 161）+ 考研拓展 22（独立，不计入期末） |
| 章节刷题 | 行列式 / 矩阵 / 向量组 / 线性方程组，按章或按知识点刷；选择即判、填空/计算/证明看答案自评；收藏、同考点变式跳转 |
| 模拟考试 | 期末标准 100 分卷，倒计时；选择自动判分，主观题对照解析自评，逐题回顾并自动收错题 |
| 智能组卷 | 5 个预设 + 自定义：题型配比与分值、知识点权重（0–3）、难度占比、考频权重、变式/名校偏好、考研题优先、题序（题型/章节/知识点/由易到难/随机）、随机种子；无重复题；答案页；打印；导出 MD/JSON；保存试卷 |
| 错题本 | 自动收集，答对自动移出，可筛选章节、展开解析、集中重练 |
| 原序卷 | 140 题按原四模块顺序与原题号展示，7 处【修正】、说明与重复题标记均保留，可原序刷题 |
| 更多 | 公式速查（含 8 条易错点与考研必补）、985 命题风向、搜索、深浅色/字号、JSON 备份导入导出、跨设备云同步 |

### 组卷预设

| 预设 | 满分 | 题型配比 | 说明 |
|---|---|---|---|
| 基础夯实 `basic100` | 100 | 选 8×3 + 填 8×3 + 计 4×8 + 综 2×8 + 证 1×4 | 基础/中档为主，覆盖四章 |
| 期末标准 `final100` | 100 | 选 6×4 + 填 6×4 + 计 4×8 + 综 2×8 + 证 1×4 | 贴合本校黑板范围 |
| 名校拔高 `elite100` | 100 | 选 5×4 + 填 5×4 + 计 3×10 + 综 2×10 + 证 2×5 | 提高证明与变式/名校题权重 |
| 50 分自测 `final50` | 50 | 选 4×4 + 填 4×3 + 计 2×7 + 证 1×8 | 碎片时间限时自测 |
| 考研 34 分 `kaoyan34` | 34 | 选 4×4 + 填 3×4 + 综 1×6 | 独立考研模式，含特征值/二次型 |

组卷算法：`mulberry32(hash(seed))` 种子随机 → 每个题型按难度占比用最大余数法分配名额 → 在名额内做加权无放回抽样，权重 = 知识点权重 × 考频系数 × 来源偏好（原卷/变式/名校/考研）× 考点分散系数（同一考点已抽中则降权）→ 过滤重复 ID 与重复题干 → 按题序排布。题量超出可用题时自动截断并提示。同种子 + 同配置可复现同一套卷。

> 期末模式题池只含 `origin:"final"`，不会抽到特征值、相似对角化、二次型；考研拓展只在考研模式下参与。

## 2. 本地运行

### 方式 A：直接打开（零依赖）

双击 `index.html` 即可使用全部刷题、组卷、打印、导出功能；进度保存在本机 `localStorage`（云同步不可用）。

### 手机离线单文件（推荐给“不管什么情况都要能看”）

`offline.html`（项目根目录同名文件：`线性代数期末刷题_手机离线版.html`，约 405 KB）把样式、183 题题库、原序 140 题和全部脚本打进**一个 HTML**：

- 不需要网络、不需要电脑开机、不需要服务器、不需要登录，飞机上/地铁里都能用；
- 手机上打开方式：**Android** 下载后从“下载”里用 Chrome/Edge 打开；**iPhone** 下载到“文件”App 后点开（或分享 → 用支持本地网页的 App 打开），也可发送到手机微信/QQ 后用“其他应用打开”；
- 可“添加到主屏幕”当 App 用，进度保存在本机浏览器（与在线版独立，可用 JSON 互导）。
- 在线版“更多”页底部也提供“下载离线单文件 HTML”按钮（下载 `offline.html`）。
- 修改 `index.html`、`assets/*` 后，重跑打包脚本即可重建（脚本见 `README` 第 7 节）。

### PWA：一次访问，之后断网也能打开

在线版内置 `manifest.webmanifest` + `sw.js`：在支持的浏览器（Chrome / Edge / Android / iOS Safari 16.4+）访问一次后，Service Worker 会缓存整个应用壳；断网刷新仍能打开，可“添加到主屏幕”。`/api/` 与 `/data/` 不缓存，云同步不受影响。`file://` 与离线单文件模式自动跳过 SW 注册。

### 方式 B：Node 服务（含云同步，推荐）

需要 Node.js ≥ 18，无任何 npm 依赖：

```powershell
cd D:\OneDrive\文档\默认项目\linalg-web
node server.mjs
# 打开 http://localhost:8787
```

环境变量：`PORT`（默认 8787）、`HOST`（默认 0.0.0.0）、`DATA_DIR`（同步数据目录，默认 `./data/sync`）。

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查，`{ok:true}` |
| GET | `/api/sync/:code` | 读取该同步码的进度（不存在返回 404） |
| PUT/POST | `/api/sync/:code` | 上传 `{data:{...}}`，单次 ≤ 1 MB，原子写入 `DATA_DIR/:code.json` |

同步码规则：4–24 位字母/数字/连字符，大小写不敏感。前端会自动探测 `api/health`：探测失败时静默降级为“仅本机”，不影响任何其他功能。

## 3. 部署

| 平台 | 类型 | 云同步 | 步骤 |
|---|---|---|---|
| GitHub Pages | 静态 | 否 | 新建**公开**仓库（免费账号私有仓库不开 Pages，会 404）→ 把 `linalg-web` **目录里面的内容**（不是再套一层 `linalg-web/` 文件夹）推到 `main` 根目录 → Settings → Pages → Source 选 `Deploy from a branch` → `main / (root)` → 保存后等 30–90 秒构建 → 访问 `https://<用户名>.github.io/<仓库>/`（`.nojekyll` 已包含；构建期间先 404 属正常） |
| Netlify | 静态 | 否 | 登录 Netlify → Add new site → Deploy manually，把整个 `linalg-web` 文件夹拖进去；或 `npx netlify deploy --prod --dir .`（`netlify.toml` 已配置） |
| Vercel | 静态 | 否 | `npm i -g vercel && vercel --prod`（目录选 `linalg-web`，框架选 Other，无构建命令）或网页导入仓库 |
| Cloudflare Pages | 静态 | 否 | 连接仓库，构建命令留空，输出目录 `/`（即 `linalg-web` 根） |
| Render | Node 服务 | 是（临时的） | 把 `linalg-web` 推到 GitHub → Render New → Blueprint 选仓库（`render.yaml`）；免费实例重启后同步文件可能丢失 |
| 任意 VPS / 云服务器 | Node 服务 | 是 | `node server.mjs`，用 Nginx/Caddy 反代到 8787；或 `pm2 start server.mjs --name linalg`；`DATA_DIR` 指向持久目录 |
| Docker | Node 服务 | 是（挂卷持久） | `docker build -t linalg-sprint . && docker run -d -p 8787:8787 -v linalg-sync:/data --name linalg linalg-sprint` |

静态托管的优点是零成本、稳定；缺点是云同步不可用（进度仅保存在各自浏览器，可用“更多 → 导出/导入 JSON”迁移）。若需要跨设备同步且长期在线，用 Docker/VPS 持久化 `DATA_DIR` 最稳。

### 上线前自检

1. 打开首页：应显示“已刷/正确率/错题/连续天数”，四章进度条可点。
2. 组卷器选“期末标准”：应得 100 分、19 题（选 6 + 填 6 + 计 4 + 综 2 + 证 1），无重复、无考研题。
3. 试卷底部应有“参考答案与解析”；点打印，答案页另起一页。
4. Node 服务下进入“更多”：显示“云同步 可用”；生成同步码 → 上传 → 另一浏览器填同一码 → 下载云端进度。

## 4. 目录结构

```
linalg-web/
├─ index.html              入口
├─ assets/
│  ├─ app.css              样式（手机优先、深色、打印）
│  ├─ data.js              题库 183 + 原序卷 140（window.LINALG_BANK / LINALG_PAPER）
│  └─ js/
│     ├─ 01-core.js        常量、工具、数学排版、存储、图标
│     ├─ 02-views-a.js     外壳、首页、题库
│     ├─ 03-formulas.js    公式速查、命题风向
│     ├─ 04-more-views.js  错题本、更多、原序卷、搜索
│     ├─ 05-practice.js    刷题/模拟考试引擎
│     ├─ 06-generator.js   组卷算法、组卷器页面、试卷渲染与导出
│     └─ 07-main.js        路由、事件、云同步、初始化
├─ manifest.webmanifest    PWA 清单（名称 / 图标 / standalone）
├─ sw.js                   Service Worker（离线壳缓存，/api 不缓存）
├─ offline.html            离线单文件版（自动生成，也可从“更多”页下载）
├─ assets/icon-*.png       应用图标（192 / 512 / maskable / apple-touch）
├─ server.mjs              零依赖静态 + 同步服务
├─ package.json
├─ Dockerfile / .dockerignore / render.yaml / netlify.toml / vercel.json / .nojekyll
└─ data/sync/              运行时生成的同步数据（已 gitignore）
```

### 重建离线单文件

改动前端文件后执行（Python 3，仅用标准库）：

```powershell
cd D:\OneDrive\文档\默认项目\linalg-web
python tools/build_offline.py
# 产出 linalg-web/offline.html 与 ../线性代数期末刷题_手机离线版.html
```

`tools/` 目录不参与部署（`server.mjs` 已拦截 `/tools/`，`.gitignore` / `.dockerignore` 亦已忽略）。

## 5. 数据与公式约定

- 公式用反引号包裹：`[[1,2],[3,4]]` 渲染为矩阵，`|1,2;3,4|` 渲染为行列式，`^` 上标（`A⁻¹`、`A*` 直接用 Unicode），`a₁` 等 Unicode 下标直接显示，`x_1` / `x_{12}` 会转换下标。不依赖 MathJax，离线/弱网可用。
- 题库来源标记：`原卷`、`同考点变式`、`名校·教辅`、`考研`。名校·教辅题均为原创改编，数值题经 sympy 复核。
- 进度存储键：`localStorage["linalg_sprint_v1"]`，包含 `answers / wrong / bookmarks / session / settings / savedPapers / gen / days / syncCode`。
- 回退：重置进度在“更多 → 重置全部进度”；外观可随时切回；部署回退只需回滚静态文件或切换上一版本。

## 6. 常见问题

**Q：GitHub Pages 部署后打开 404？**
A：依次检查：① 仓库必须是 **Public**（免费账号的私有仓库不能开 Pages）；② 仓库根目录要直接看到 `index.html`，不能是 `linalg-web/index.html` 再套一层；③ Settings → Pages 的 Source 选 `Deploy from a branch`，分支 `main`、目录 `/ (root)`；④ 刚开启 Pages 或刚推送后要等 30–90 秒构建，期间先 404 属正常。⑤ 网址必须是 `https://<用户名>.github.io/<仓库名>/`（带仓库名）。

**Q：为什么“更多”里显示“仅本机”？**
A：当前是静态托管或直接双击打开，没有 `/api` 接口。用 `node server.mjs`、Docker 或 VPS 部署后自动出现同步码输入框。

**Q：同步码忘了怎么办？**
A：云同步只是把本机 JSON 按同步码存到服务器；在原来的设备上“更多”里能看到同步码，或重新生成一个并重新上传。服务器 `DATA_DIR` 里的文件可随时备份/删除。

**Q：手机打印出来太宽？**
A：打印样式已按 A4 重排，不依赖屏幕宽度；`@media print` 只输出试卷区，矩阵与选项会按纸张宽度折行。推荐用桌面浏览器打印或“导出 MD/JSON”后再排版。

**Q：想改题或加题？**
A：改 `assets/data.js` 中 `LINALG_BANK.questions`（或回到生成脚本重跑再导出）；题目字段：`id/origin/source/kind/kp/chapter/difficulty/freq/stem/options/answer/analysis/why/note/corr/style`。组卷器和统计会自动识别新题。
