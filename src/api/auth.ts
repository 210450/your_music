import { request } from '@/utils/request'

export interface AuthQrKey {
  key: string
  unikey: string
}

export interface AuthQrCode {
  key: string
  qrUrl: string
  qrImage: string
  qrurl: string
  qrimg: string
}

export interface AuthQrCheckResult {
  statusCode: number
  statusMessage: string
  authorized: boolean
  expired: boolean
}

export interface AuthUserProfile {
  userId: string
  nickname: string
  avatarUrl: string
  signature: string
  vipType: number
  level: number
}

export interface AuthSession {
  loggedIn: boolean
  profile: AuthUserProfile | null
}

export interface CellphoneLoginPayload extends Record<string, unknown> {
  phone: string
  captcha: string
  countrycode?: string
}

/**
 * 获取二维码登录的临时 key。
 * 用法：打开二维码登录时先调用它，再用返回的 key 生成二维码图片。
 */
export function getLoginQrKey() {
  return request<AuthQrKey>('/api/auth/qr-key', {
    params: {
      timestamp: Date.now(),
    },
  })
}

/**
 * 根据 key 生成登录二维码。
 * 用法：getLoginQrKey() 成功后调用，页面使用 qrImage/qrUrl 展示给用户扫码。
 */
export function createLoginQrCode(key: string, platform = 'web') {
  return request<AuthQrCode>('/api/auth/qr-create', {
    params: {
      key,
      platform,
      qrimg: true,
      timestamp: Date.now(),
    },
  })
}

/**
 * 查询二维码登录状态。
 * 用法：二维码展示后定时轮询；authorized 为 true 表示用户已在手机端确认登录。
 */
export function checkLoginQrStatus(key: string) {
  return request<AuthQrCheckResult>('/api/auth/qr-check', {
    params: {
      key,
      timestamp: Date.now(),
    },
  })
}

/**
 * 获取当前浏览器 Cookie 对应的登录态。
 * 用法：应用初始化、二维码确认后、登录后同步用户资料时调用。
 */
export function getAuthSession() {
  return request<AuthSession>('/api/auth/status', {
    params: {
      timestamp: Date.now(),
    },
  })
}

/**
 * 手机号验证码登录。
 * 用法：用户输入手机号和短信验证码后调用，成功后返回最新登录态和用户资料。
 */
export function cellphoneLoginAuth(payload: CellphoneLoginPayload) {
  return request<AuthSession>('/api/auth/cellphone-login', {
    method: 'POST',
    body: payload,
  })
}

/**
 * 发送手机号登录验证码。
 * 用法：用户点击“获取验证码”时调用，默认使用中国大陆区号 86。
 */
export function sendCellphoneCaptcha(phone: string, ctcode = '86') {
  return request<{ sent: boolean }>('/api/auth/captcha/send', {
    method: 'POST',
    body: {
      phone,
      ctcode,
    },
  })
}

/**
 * 退出当前账号。
 * 用法：用户点击退出登录时调用，后端会清理登录 Cookie，前端再清空本地状态。
 */
export function logoutAuth() {
  return request<AuthSession>('/api/auth/logout', {
    method: 'POST',
  })
}
