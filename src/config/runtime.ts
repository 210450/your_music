export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() ?? ''

export const IS_GITHUB_PAGES_BUILD = import.meta.env.MODE === 'github-pages'

export const IS_STATIC_PREVIEW = IS_GITHUB_PAGES_BUILD && !API_BASE_URL

export const STATIC_PREVIEW_API_MESSAGE =
  '当前站点运行在 GitHub Pages 静态预览模式，相关功能需要单独部署 API 服务并配置 VITE_API_BASE_URL。'
