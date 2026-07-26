---
name: web-to-wechat-miniprogram
description: 将当前 Vue 3 音乐网页项目转换或规划转换为微信小程序。适用于用户要求迁移到微信小程序、uni-app、Taro、原生小程序，或需要分析网页页面、Vue 组件、Pinia 状态、浏览器 API、音频播放、登录态和接口请求如何适配小程序限制的场景。
---

# 网页端转微信小程序

## 目标

使用这个 skill 指导 AI 将当前 Vue 音乐网页项目迁移为微信小程序，要求少猜测、可分步、可验证。

本项目默认策略：保留 `src/server` 中现有 Express BFF 作为后端网关，只迁移前端体验；除非用户明确要求，否则不要重写后端。

## 推荐技术路线

默认优先使用 `uni-app + Vue 3 + TypeScript + Pinia`。当前项目已经使用 Vue 3、TypeScript 风格 API、Pinia 状态管理和组件化页面，uni-app 能最大程度复用已有思路和部分逻辑。

只有在用户明确要求更接近微信原生、更轻运行时、或者团队已有小程序原生经验时，才选择原生微信小程序。只有团队明确偏 React 跨端生态时，才考虑 Taro。

不要一次性全量迁移。应按页面、按能力逐步迁移，并保持原网页项目可运行。

## AI 第一步必须做什么

当用户要求迁移项目时，AI 不要立刻改代码，必须先阅读项目结构：

1. 阅读 `package.json`、`src/router/index.ts`、`src/api`、`src/stores`、`src/views`、`src/components`、`src/server`。
2. 输出迁移盘点表：网页路由、源文件、小程序页面路径、可复用逻辑、必须重写内容、风险等级。
3. 如果技术路线会影响项目结构，需要先确认：`uni-app`、原生微信小程序，还是 Taro。
4. 推荐第一个纵向切片：先迁移首页、API 请求封装、首页聚合接口调用、基础播放器入口。
5. 只有完成盘点和方案后，再开始编辑文件。

如果用户问“怎么叫 AI 做得好”，直接给下面的提示词，不要只讲抽象原则。

## 给 AI 的提示词模板

```text
请把当前 Vue 3 音乐网页项目迁移成微信小程序。先不要直接全量改代码。

请先完成 4 件事：
1. 阅读 package.json、src/router、src/views、src/components、src/api、src/stores、src/server。
2. 输出一张迁移盘点表：网页页面、对应源码、小程序页面路径、可复用逻辑、必须重写的地方、风险点。
3. 默认采用 uni-app + Vue 3 + Pinia，保留现有 Express BFF 后端，不让小程序直接请求第三方音乐 API。
4. 先实现首页作为第一个纵向切片：小程序页面、请求封装、首页聚合接口调用、基础样式、加载/错误/空状态。

要求：
- 每次只迁移一个页面或一个基础能力。
- 不要使用 window、document、localStorage、HTMLAudioElement、fetch 等浏览器专属 API。
- API 统一走后端 BFF，并说明微信小程序 HTTPS 域名白名单、登录态、Cookie/Token 的处理方案。
- 每一步完成后说明改了什么、如何运行、如何在微信开发者工具中验证。
```

## 当前项目迁移映射

| 网页项目位置 | 小程序目标位置 | 说明 |
| --- | --- | --- |
| `src/router/index.ts` | `pages.json` 或 `app.json` | Vue Router 要转换成小程序页面注册和跳转。 |
| `src/views/home/index.vue` | `pages/home/index.vue` 或 `pages/home/index` | 建议从首页开始，因为它能验证聚合接口和首页卡片组件。 |
| `src/views/Search` | `pages/search` | 搜索输入、聚焦、事件需要适配小程序输入组件。 |
| `src/views/Playlist`、`src/views/Album`、`src/views/Artist` | 详情页 | 路由参数要改成页面 query 参数。 |
| `src/components` | `components` | DOM 标签和 CSS 选择器要改成小程序兼容写法。 |
| `src/api/*.ts` | `services/api/*.ts` | Axios/fetch 思路要替换成 `uni.request` 或 `wx.request` 封装。 |
| `src/stores/*.ts` | `stores/*.ts` | uni-app 可继续用 Pinia；原生小程序则需要轻量 store 或事件机制。 |
| `src/stores/player*` | 播放器 store + 音频适配层 | `HTMLAudioElement` 要换成 `InnerAudioContext` 或 `BackgroundAudioManager`。 |
| `src/server` | 保留为 BFF | 小程序通过 HTTPS 请求后端，后端继续请求网易云、AI 等服务。 |

## 迁移规则

保留后端聚合接口思想。例如首页应调用 `/api/home/page` 这类 BFF 聚合接口；BFF 内部可以继续用 `Promise.all` 并发请求。小程序端不要把页面初始化拆成很多个独立请求。

浏览器专属 API 替换规则：

| 网页端写法 | 小程序替代方案 |
| --- | --- |
| `fetch`、浏览器 Axios adapter | `uni.request` 或 `wx.request` 封装 |
| `localStorage`、`sessionStorage` | `uni.getStorageSync`、`uni.setStorageSync`、`wx.getStorageSync` |
| `window`、`document`、DOM 查询 | 数据绑定、框架 refs、必要时用 selector query |
| `HTMLAudioElement` | `wx.createInnerAudioContext()` 或 `wx.getBackgroundAudioManager()` |
| Vue Router 跳转和 params | `uni.navigateTo`、`uni.switchTab`、页面 query |
| hover、桌面布局 | tap 状态、`rpx` 响应式布局、安全区适配 |
| cookie 作为主要登录态 | App 级 session token，后端代管第三方 cookie |
| SSE/fetch stream | WebSocket、轮询，或非流式接口兜底 |

优先复用这些内容：

- `src/api` 中不依赖浏览器的平台无关数据转换逻辑。
- 不依赖浏览器全局对象的 Pinia store 结构。
- Express BFF 路由和 service 层。
- API 响应类型和 TypeScript 接口。

遇到这些情况应重写，而不是硬改：

- 强依赖 DOM 操作。
- 强依赖 hover、桌面大屏布局。
- 强依赖浏览器 audio/video 对象。
- 把第三方 cookie 直接暴露在前端的登录逻辑。
- 依赖浏览器下载能力的本地文件逻辑。

## API 层写法

uni-app 中应创建和网页端类似的请求封装：

```ts
type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  params?: Record<string, unknown>
  data?: unknown
  header?: Record<string, string>
}

export function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${import.meta.env.VITE_API_BASE_URL}${url}`,
      method: options.method ?? 'GET',
      data: options.method === 'GET' ? options.params : options.data,
      header: {
        ...(options.header ?? {}),
        Authorization: getAppTokenHeader(),
      },
      success: (res) => {
        const body = res.data as { success?: boolean; data?: T; message?: string }
        if (res.statusCode >= 200 && res.statusCode < 300 && body?.success !== false) {
          resolve((body.data ?? body) as T)
          return
        }
        reject(new Error(body?.message || `Request failed: ${res.statusCode}`))
      },
      fail: reject,
    })
  })
}
```

真实迁移时，要根据 `src/server/utils/http.js` 中后端响应格式调整解包逻辑。

## 单页面迁移清单

每迁移一个页面，都按这个顺序做：

1. 确认路由参数、API 请求、store 依赖、组件依赖、浏览器 API。
2. 创建小程序页面壳，并注册页面。
3. 通过小程序请求封装接入 API。
4. 迁移状态依赖，把浏览器存储替换为小程序存储。
5. 转换模板标签：`div` 改 `view`，文字用 `text`，图片用 `image`，滚动用 `scroll-view`，轮播用 `swiper`。
6. 转换事件：点击、输入、change 事件都要按小程序事件模型适配。
7. 转换样式：使用 `rpx`、安全区、兼容小程序选择器。
8. 补齐 loading、error、empty、retry 状态。
9. 在微信开发者工具中验证，并记录平台限制。

## 播放器迁移规则

播放器要作为独立能力迁移，不要顺手塞进页面迁移里。

推荐加一层音频适配层：

- store 只保存播放列表、当前歌曲、播放模式、进度、UI 状态。
- 音频适配层负责 `InnerAudioContext` 或 `BackgroundAudioManager`。
- 页面 UI 不直接操作音频对象。
- 音频适配层把播放状态反向同步回 store。

必须注意：

- 后台播放需要小程序配置，并可能涉及平台审核。
- 音乐 URL 可能过期或防盗链，仍然要由后端兜底。
- 下载、本地文件能力和桌面网页不一样。
- 自动播放表现可能和浏览器不一致。

## 登录态规则

不要把网易云音乐 cookie 或第三方敏感凭据直接暴露给小程序页面。

推荐模型：

1. 小程序先登录项目后端。
2. 后端保存或刷新第三方音乐平台登录态。
3. 小程序只拿到项目自己的 session token。
4. 每次请求通过 header 携带这个 token。
5. 后端请求上游服务时再附加第三方 cookie。

如果临时沿用 cookie 登录，必须标记为迁移风险，并在真机验证，不要只看开发者工具。

## AI 助手迁移规则

如果迁移 AI 助手：

- 先确认当前接口是否使用流式响应。
- 不要默认小程序支持浏览器 fetch stream 或 SSE。
- 流式聊天优先用 WebSocket；否则提供非流式 `POST /api/ai/chat` 兜底。
- Prompt、模型 Key、供应商 Key 必须留在后端。

## 验收标准

每完成一步迁移，都要说明：

- 迁移了哪个页面或能力。
- 改了哪些文件。
- 移除了哪些网页专属 API。
- 使用了哪些后端接口。
- 如何运行小程序构建。
- 微信开发者工具中验证了什么。
- 哪些内容还没有真机验证。

推荐检查：

```text
npm run test
npm run build
npm run dev:mp-weixin
```

必须以 `package.json` 中真实存在的脚本为准；如果还没有小程序脚本，不要编造命令。

## 完成定义

一个迁移切片只有满足这些条件才算完成：

- 小程序页面无控制台错误。
- API 通过后端 BFF 请求，不直接请求第三方音乐服务。
- loading、empty、error、retry 状态完整。
- 页面跳转符合小程序路由规则。
- 持久化状态使用小程序存储。
- 音频相关代码不再依赖浏览器 audio API。
- 除非用户明确要求替换，否则网页端仍然可以正常构建。

## 常见坑

避免这些错误：

- 没验证前端迁移路径，就先大改后端。
- 一次性迁移所有页面。
- 小程序端直接请求网易云或 AI 供应商。
- 默认 cookie、DOM、`window`、`document` 都可用。
- 只保留桌面 hover 交互。
- 把播放器当成普通页面状态处理。
- 忘记微信 HTTPS 域名白名单和音乐播放合规问题。
- 没有在微信开发者工具验证，就声称迁移完成。
