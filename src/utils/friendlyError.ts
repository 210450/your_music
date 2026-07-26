export const FRIENDLY_CONTENT_ERROR_TITLE = '暂未寻得相关内容'
export const FRIENDLY_CONTENT_ERROR_DESCRIPTION = '网络似被烟雨遮住了，请稍后重试。'
export const FRIENDLY_CONTENT_RETRY_LABEL = '重新加载'
export const FRIENDLY_CONTENT_DISCOVER_LABEL = '返回发现'
export const FRIENDLY_CONTENT_LOCAL_LABEL = '查看本地音乐'

export function logFriendlyContentError(scope: string, error: unknown) {
  console.warn(`[${scope}]`, error)
}
