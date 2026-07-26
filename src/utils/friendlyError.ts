export const FRIENDLY_CONTENT_ERROR_TITLE = '暂未寻得相关内容'
export const FRIENDLY_CONTENT_ERROR_DESCRIPTION = '网络似被烟雨遮住了，请稍后重试。'
export const FRIENDLY_CONTENT_RETRY_LABEL = '重新加载'
export const FRIENDLY_CONTENT_DISCOVER_LABEL = '返回发现'
export const FRIENDLY_CONTENT_LOCAL_LABEL = '查看本地音乐'

export function logFriendlyContentError(scope: string, error: unknown) {
  console.warn(`[${scope}]`, error)
}

/**
 * 把未知异常收敛成可以直接展示给用户的友好文案。
 * 原始错误只进控制台,避免 "fetch failed" 这类技术信息直出界面。
 */
export function toFriendlyContentError(
  scope: string,
  error: unknown,
  fallback: string = FRIENDLY_CONTENT_ERROR_DESCRIPTION,
) {
  logFriendlyContentError(scope, error)
  return fallback
}
