# 江南乐府 · Your Music

江南乐府是一个以江南国风美学为设计语言的在线音乐平台。平台以网易云音乐曲库为内容底座，为用户提供音乐发现、搜索、播放、收藏与账号同步的完整听歌服务，并内置 AI 音乐助手——用户用一句自然语言即可完成找歌、播歌、切歌等操作。产品采用 Vue 3 + Express 前后端一体架构，Web 端支持 GitHub Pages 一键发布，另有独立微信小程序版本（jiangnan-yuefu-miniapp）同步开发中。

## 平台能力

- **音乐消费全场景**：首页推荐、发现页、排行榜、歌单详情、专辑详情、歌手详情、MV 点播，覆盖从发现到收听的完整链路。
- **全域搜索**：歌曲、歌单、MV、专辑、歌手统一搜索入口，支持关键词联想与本地音乐建议。
- **沉浸式播放**：全屏唱片播放页、迷你播放器、歌词同步滚动、播放队列管理、最近播放、本地音乐与下载资源处理。
- **账号与云同步**：网易云账号登录（手机号短信验证码 / App 扫码），收藏内容云端同步，登录态 Cookie 分片安全托管，受保护页面登录后自动回跳。
- **AI 音乐助手**：接入 DashScope 大模型，支持"来一首周杰伦""切下一首""加到稍后播放"等自然语言指令，自动完成搜歌、播歌、排队；模型不可用时自动降级为本地规则引擎，服务不中断。
- **江南国风设计**：自研「绿意琉璃」国风视觉体系——山水意境封面、琉璃质感组件、墨韵排版，贯穿全部页面的东方美学体验。

## 技术栈

- Vue 3 + TypeScript
- Vite
- Pinia
- Vue Router
- Express
- Axios
- Sass
- lucide-vue-next / Iconify
- api-enhanced 网易云接口子模块

## 环境要求

- Node.js 20 或更高版本
- npm
- 可访问网易云音乐相关接口的网络环境

## 安装与启动

首次克隆时请拉取子模块：

```bash
git clone --recurse-submodules https://github.com/songruide/your_music.git
cd your_music
```

如果已经克隆过仓库，但缺少 `api-enhanced` 目录内容：

```bash
git submodule update --init --recursive
```

安装依赖（**根目录和子模块都要装**，缺一不可）：

```bash
npm install
cd api-enhanced && npm install && cd ..
```

启动开发环境需要**同时运行两个服务**：

```bash
# 终端 1：启动网易云接口代理（监听 http://127.0.0.1:3000）
cd api-enhanced
npm start

# 终端 2：启动主应用（前端 + 本地 Express API）
npm run dev
```

默认访问地址：

```text
http://127.0.0.1:5173/
```

Vite 会自动挂载 `src/server` 下的 Express API，中间层接口路径为 `/api/...`。

> 注意：`/api` 里的网易云数据（歌曲、歌单、搜索、播放地址等）由 `api-enhanced` 代理服务提供（对应环境变量 `NCM_API_BASE_URL`，默认 `http://127.0.0.1:3000`）。如果只启动 `npm run dev` 而不启动 `api-enhanced`，页面能打开但加载不出任何音乐数据。

## 环境变量

复制 `.env.example` 为 `.env.local`，按需填写：

```bash
cp .env.example .env.local
```

可用配置：

```env
DASHSCOPE_API_KEY=
AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
AI_MODEL=deepseek-v4-pro
AI_ENABLE_THINKING=false
NCM_API_BASE_URL=http://127.0.0.1:3000
VITE_API_BASE_URL=
APP_BASE_URL=
CORS_ALLOW_ORIGINS=
COOKIE_SECURE=
```

说明：

- `DASHSCOPE_API_KEY`：AI 助手使用的 API Key，留空时 AI 功能会走降级提示。
- `AI_BASE_URL` / `AI_MODEL`：兼容 OpenAI 接口格式的 AI 服务地址和模型名。
- `AI_ENABLE_THINKING`：是否开启模型思考参数。
- `NCM_API_BASE_URL`：部分服务请求的网易云 API 基础地址。
- `VITE_API_BASE_URL`：前端线上环境访问的后端 API 地址，例如 `https://your-api.example.com`。
- `APP_BASE_URL`：当前后端对外访问地址，例如 `https://your-music-api.onrender.com`。
- `CORS_ALLOW_ORIGINS`：允许访问后端的前端域名，多个域名用英文逗号分隔。
- `COOKIE_SECURE`：部署到 HTTPS 域名时建议设为 `true`，用于跨站登录 Cookie。

## GitHub Pages 部署

这个仓库已经支持把前端自动发布到 GitHub Pages。

注意：

- GitHub Pages 只能托管静态前端，不能运行 `src/server` 里的 Express 服务。
- 所以页面可以上线到 GitHub，但登录、收藏、AI、播放地址、评论等依赖 `/api/...` 的功能，仍然需要单独部署后端。
- 推荐把后端部署到 Vercel、Render、Railway 或你自己的服务器，然后把后端地址配置到仓库变量 `VITE_API_BASE_URL`。

部署步骤：

1. 把仓库推送到 GitHub。
2. 打开仓库 `Settings -> Pages`，把 `Source` 设为 `GitHub Actions`。
3. 打开仓库 `Settings -> Secrets and variables -> Actions -> Variables`，新增变量 `VITE_API_BASE_URL`，值填你的后端地址。
4. 向 `main` 分支推送代码，GitHub Actions 会自动构建并发布 `dist`。
5. 发布地址通常是 `https://<GitHub 用户名>.github.io/<仓库名>/`，当前仓库对应 `https://songruide.github.io/your_music/`。

如果你先不配 `VITE_API_BASE_URL`，GitHub Pages 会进入静态演示模式：首页会自动使用内置示例数据，搜索、登录、评论、播放等依赖 `/api` 的功能会提示你还需要单独部署后端服务。

## 后端部署到 Render / Railway

这个项目的后端是 `src/server` 下的 Express 服务，已经补好了云部署需要的 `PORT`、跨域和跨站 Cookie 配置。

### Render

仓库里已经提供了 [render.yaml](/D:/your-music/render.yaml)。

创建方式：

1. 在 Render 新建 `Blueprint` 或 `Web Service`，连接这个 GitHub 仓库。
2. Build Command 填 `npm ci`。
3. Start Command 填 `node src/server/index.js`。
4. 在环境变量里配置：

```env
APP_BASE_URL=https://你的-render-服务地址.onrender.com
CORS_ALLOW_ORIGINS=https://songruide.github.io
COOKIE_SECURE=true
NCM_API_BASE_URL=https://你的-网易云-api-地址
DASHSCOPE_API_KEY=
AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
AI_MODEL=deepseek-v4-pro
AI_ENABLE_THINKING=false
```

### Railway

仓库里已经提供了 [nixpacks.toml](/D:/your-music/nixpacks.toml)。

创建方式：

1. 在 Railway 里 `New Project -> Deploy from GitHub Repo`。
2. 选这个仓库后，Railway 会按 `nixpacks.toml` 自动安装并启动。
3. 同样配置上面的环境变量。

### 前端接回 API

后端部署成功后，把后端地址填到 GitHub 仓库变量：

1. 打开 `GitHub -> your_music -> Settings -> Secrets and variables -> Actions -> Variables`。
2. 新增或修改 `VITE_API_BASE_URL`，例如：

```env
VITE_API_BASE_URL=https://你的后端地址
```

3. 再次向 `main` 推送一次代码，GitHub Pages 会自动重新构建。

说明：

- `CORS_ALLOW_ORIGINS` 这里建议至少填 `https://songruide.github.io`。
- 如果你的前端只从 `https://songruide.github.io/your_music/` 打开，浏览器传给后端的 Origin 仍然是 `https://songruide.github.io`。
- 登录态依赖 Cookie，线上部署时后端最好是 HTTPS，并把 `COOKIE_SECURE=true`。

## 登录说明

登录弹窗提供两种方式：

- 手机号短信验证码登录：输入 11 位手机号，点击“获取验证码”，收到短信后输入验证码登录。前端和后端都会自动清洗 `+86`、`86`、`0086` 等区号前缀。
- 二维码登录：使用网易云音乐 App 扫码并在手机端确认。

登录成功后，后端会写入当前站点 Cookie，前端通过 `/api/auth/status` 同步用户昵称、头像和登录状态。

## 常用脚本

```bash
npm run dev        # 启动 Vite 开发服务，并挂载本地 API
npm run build      # TypeScript 检查并构建生产产物
npm run build:github-pages # 构建 GitHub Pages 发布产物
npm run preview    # 预览 dist 产物
npm run test       # 构建后运行项目健康检查
npm run dev:server # 单独启动 Express API 服务
```

## 项目结构

```text
api-enhanced/        网易云接口实现，作为子模块维护
docs/                项目补充文档和图表
public/              静态资源
scripts/             测试与辅助脚本
src/api/             前端 API 封装
src/components/      通用组件、登录弹窗、搜索建议、播放器等
src/layout/          主布局
src/router/          路由与鉴权守卫
src/server/          Express 本地 API 服务
src/stores/          Pinia 状态管理
src/views/           页面视图
src/utils/           通用工具
```

## 构建与检查

提交前建议执行：

```bash
npm run build
npm run test
```

`npm run test` 会先执行构建，再运行 `scripts/project-health.test.mjs` 中的服务健康检查、统一错误响应、下载参数校验、分页参数和登录 Cookie 分片测试。
