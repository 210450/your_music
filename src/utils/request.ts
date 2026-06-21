import axios, { AxiosHeaders, type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL, IS_STATIC_PREVIEW, STATIC_PREVIEW_API_MESSAGE } from '@/config/runtime'

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions
  extends Omit<
    AxiosRequestConfig,
    'data' | 'params' | 'responseType' | 'transformResponse' | 'url' | 'validateStatus' | 'withCredentials'
  > {
  body?: BodyInit | Record<string, unknown> | null
  credentials?: RequestCredentials
  params?: Record<string, QueryValue>
}

interface ApiEnvelope<T> {
  code?: number
  data?: T
  message?: string | null
}

interface ApiRequestConfig extends AxiosRequestConfig {
  apiPath?: string
  body?: RequestOptions['body']
  credentials?: RequestCredentials
  params?: Record<string, QueryValue>
}

type InterceptedRequestConfig = InternalAxiosRequestConfig & ApiRequestConfig

/**
 * 判断传入值是不是普通对象。
 * 用法：请求体是普通对象时转成 JSON；FormData、Blob、字符串等类型保持原样发送。
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]'
}

/**
 * 根据接口路径和查询参数生成最终请求地址。
 * 用法：request('/api/search', { params }) 会在请求拦截器里调用它，并自动过滤空参数。
 */
function buildUrl(path: string, params?: Record<string, QueryValue>) {
  const url = new URL(path, API_BASE_URL || window.location.origin)

  if (!params) {
    return API_BASE_URL ? url.toString() : `${url.pathname}${url.search}`
  }

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue
    }

    url.searchParams.set(key, String(value))
  }

  return API_BASE_URL ? url.toString() : `${url.pathname}${url.search}`
}

/**
 * 把调用方传入的 headers 统一转换成浏览器 Headers 对象。
 * 用法：兼容普通对象、Headers 实例、数组形式，以及 axios 自己的 AxiosHeaders。
 */
function createHeaders(rawHeaders: RequestOptions['headers']) {
  if (!rawHeaders) {
    return new Headers()
  }

  if (rawHeaders instanceof Headers || Array.isArray(rawHeaders)) {
    return new Headers(rawHeaders)
  }

  const source =
    typeof rawHeaders === 'object' && 'toJSON' in rawHeaders && typeof rawHeaders.toJSON === 'function'
      ? rawHeaders.toJSON()
      : rawHeaders
  const headers = new Headers()

  for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
    if (value !== undefined && value !== null) {
      headers.set(key, String(value))
    }
  }

  return headers
}

/**
 * 把 Headers 对象转换成 axios 更容易接收的普通对象。
 * 用法：请求拦截器设置 config.headers 前调用。
 */
function headersToRecord(headers: Headers) {
  const result: Record<string, string> = {}

  headers.forEach((value, key) => {
    result[key] = value
  })

  return result
}

/**
 * 从响应头里读取指定 header。
 * 用法：响应拦截器读取 content-type，判断返回内容是不是 JSON。
 */
function getHeaderValue(headers: unknown, name: string) {
  const maybeHeaders = headers as { get?: (key: string) => unknown }
  const fromGetter = maybeHeaders.get?.(name)

  if (fromGetter !== undefined && fromGetter !== null) {
    return Array.isArray(fromGetter) ? fromGetter.join(', ') : String(fromGetter)
  }

  const values = headers as Record<string, unknown>
  const directValue = values[name] ?? values[name.toLowerCase()]

  if (directValue === undefined || directValue === null) {
    return ''
  }

  return Array.isArray(directValue) ? directValue.join(', ') : String(directValue)
}

/**
 * 把 request 的 body 转换成 axios 的 data。
 * 用法：普通对象自动 JSON.stringify 并补 Content-Type，其它请求体保持原样。
 */
function resolveData(body: unknown, headers: Headers): BodyInit | Record<string, unknown> | null | undefined {
  if (body == null) {
    return body as null | undefined
  }

  if (!isPlainObject(body)) {
    return body as BodyInit
  }

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  return JSON.stringify(body)
}

/**
 * 判断接口返回值是不是项目统一响应格式。
 * 用法：响应拦截器根据 code/data/message 解包业务数据或抛业务错误。
 */
function isApiEnvelope<T>(payload: unknown): payload is ApiEnvelope<T> {
  return isPlainObject(payload) && ('code' in payload || 'data' in payload || 'message' in payload)
}

/**
 * 把 axios 拿到的文本响应解析成 JSON。
 * 用法：响应拦截器统一解析接口返回，并在返回 HTML/非 JSON 时给出更明确的错误。
 */
function readJsonPayload<T>(rawPayload: unknown, contentType: string, path: string) {
  const rawText = typeof rawPayload === 'string' ? rawPayload : String(rawPayload ?? '')

  if (!rawText) {
    return undefined as T
  }

  if (!contentType.includes('application/json')) {
    const preview = rawText.slice(0, 80).trim()

    if (preview.startsWith('<')) {
      throw new Error(`接口 ${path} 返回了 HTML，不是 JSON。请检查 API 服务或 Vite 预览环境。`)
    }

    throw new Error(`接口 ${path} 返回了非 JSON 内容：${preview}`)
  }

  try {
    return JSON.parse(rawText) as T
  } catch {
    throw new Error(`接口 ${path} 返回的 JSON 解析失败`)
  }
}

const apiClient = axios.create({
  responseType: 'text',
  transformResponse: [(payload) => payload],
  validateStatus: () => true,
})

/**
 * 请求拦截器：发送请求前统一整理 axios 配置。
 * 用法：业务代码只传 path、params、body、credentials，这里统一转换成 url、data、headers、withCredentials。
 */
apiClient.interceptors.request.use((config) => {
  const requestConfig = config as InterceptedRequestConfig
  const headers = createHeaders(requestConfig.headers)
  const requestBody = requestConfig.body !== undefined ? requestConfig.body : requestConfig.data
  const credentials = requestConfig.credentials ?? 'include'

  requestConfig.apiPath = requestConfig.url ?? ''
  requestConfig.url = buildUrl(requestConfig.apiPath, requestConfig.params)
  requestConfig.params = undefined
  requestConfig.data = resolveData(requestBody, headers)
  requestConfig.headers = AxiosHeaders.from(headersToRecord(headers)) as InterceptedRequestConfig['headers']
  requestConfig.withCredentials = credentials === 'include'

  delete requestConfig.body
  delete requestConfig.credentials

  return requestConfig
})

/**
 * 响应拦截器：收到响应后统一解析和解包。
 * 用法：把 HTTP 错误、业务 code 错误集中处理，成功时让 request() 只拿到真正的 data。
 */
apiClient.interceptors.response.use((response: AxiosResponse<unknown>) => {
  const requestConfig = response.config as ApiRequestConfig
  const path = requestConfig.apiPath || response.config.url || ''

  if (response.status === 204) {
    response.data = undefined
    return response
  }

  const payload = readJsonPayload<unknown>(response.data, getHeaderValue(response.headers, 'content-type'), path)

  if (response.status < 200 || response.status >= 300) {
    if (isApiEnvelope(payload) && payload.message) {
      throw new Error(payload.message)
    }

    throw new Error(`Request failed with status ${response.status}`)
  }

  if (isApiEnvelope<unknown>(payload)) {
    if (payload.code !== undefined && payload.code !== 200) {
      throw new Error(payload.message ?? 'Request failed')
    }

    response.data = payload.data
    return response
  }

  response.data = payload
  return response
})

/**
 * 项目统一请求入口。
 * 用法：页面和 api 文件调用 request<T>(path, options)，不用关心 axios、JSON 解析和错误处理细节。
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (IS_STATIC_PREVIEW && path.startsWith('/api/')) {
    throw new Error(STATIC_PREVIEW_API_MESSAGE)
  }

  const { params, body, credentials = 'include', ...config } = options
  const requestConfig: ApiRequestConfig = {
    ...config,
    body,
    credentials,
    params,
    url: path,
  }

  const response = await apiClient.request<T>(requestConfig)

  return response.data
}
