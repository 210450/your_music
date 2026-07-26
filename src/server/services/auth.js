import { createRequire } from 'node:module'

import { NCM_RANDOM_CN_IP, NCM_REAL_IP } from '../config.js'
import { HttpError } from '../utils/http.js'

const require = createRequire(import.meta.url)
const ncmEnhanced = require('../../../api-enhanced/main.js')

function withNcmLoginOptions(options = {}) {
  return {
    ...options,
    ...(NCM_REAL_IP ? { realIP: NCM_REAL_IP } : {}),
    ...(NCM_RANDOM_CN_IP ? { randomCNIP: true } : {}),
  }
}

function withMobileLoginOptions(options = {}) {
  return {
    ...options,
    os: options.os || 'iphone',
  }
}

function getUpstreamBody(source) {
  return source?.body ?? source?.response?.body ?? source?.response?.data ?? source?.data ?? null
}

function getUpstreamCode(body, fallbackStatus = 0) {
  return Number(body?.code ?? body?.status ?? fallbackStatus) || 0
}

function getUpstreamMessage(body, fallbackMessage = '') {
  return String(body?.message ?? body?.msg ?? fallbackMessage).trim()
}

function toNcmHttpError(error, fallbackMessage) {
  const body = getUpstreamBody(error)
  const code = getUpstreamCode(body, error?.status)
  const message = getUpstreamMessage(body, error?.message || fallbackMessage) || fallbackMessage
  const redirectUrl = String(body?.redirectUrl ?? '').trim()
  const isRiskMessage = /安全风险|设备异常|环境异常|风险|频繁/.test(message)
  const isCaptchaMessage = /验证码/.test(message)
  const status = code === 10004 || isRiskMessage ? 403 : isCaptchaMessage ? 400 : code >= 400 && code < 500 ? 400 : 502

  return new HttpError(status, message, {
    code: code || undefined,
    loginType: body?.loginType,
    redirectUrl: redirectUrl || undefined,
  })
}

async function callNcm(request, fallbackMessage) {
  try {
    return await request()
  } catch (error) {
    throw toNcmHttpError(error, fallbackMessage)
  }
}

function getRawCookie(result) {
  const bodyCookie = typeof result?.body?.cookie === 'string' ? result.body.cookie.trim() : ''

  if (bodyCookie) {
    return bodyCookie
  }

  if (Array.isArray(result?.cookie)) {
    return result.cookie.filter(Boolean).join(';')
  }

  return ''
}

function normalizeUserProfile(payload) {
  const profileSource = payload?.profile ?? null
  const accountSource = payload?.account ?? null
  const userId = String(profileSource?.userId ?? accountSource?.id ?? '').trim()

  if (!userId) {
    return null
  }

  return {
    userId,
    nickname: String(profileSource?.nickname ?? accountSource?.userName ?? '').trim() || '网易云用户',
    avatarUrl: String(profileSource?.avatarUrl ?? '').trim(),
    signature: String(profileSource?.signature ?? '').trim(),
    vipType: Number(profileSource?.vipType ?? 0),
    level: Number(payload?.level ?? 0) || 0,
  }
}

function getQrStatusMessage(statusCode, fallbackMessage = '') {
  switch (statusCode) {
    case 800:
      return '二维码已过期，请刷新后重试'
    case 801:
      return '请打开网易云音乐 App 扫码登录'
    case 802:
      return '已扫码，请在手机上确认授权'
    case 803:
      return '登录成功，正在同步账号信息'
    default:
      return fallbackMessage || '登录状态更新中'
  }
}

function assertNcmSuccess(result, fallbackMessage) {
  const body = result?.body ?? {}
  const code = getUpstreamCode(body)

  if (code >= 400 || code === 10004) {
    throw toNcmHttpError(result, fallbackMessage)
  }
}

function normalizeCellphone(value) {
  const digits = String(value ?? '').trim().replace(/\D/g, '')

  if (digits.startsWith('0086') && digits.length > 11) {
    return digits.slice(4)
  }

  if (digits.startsWith('86') && digits.length > 11) {
    return digits.slice(2)
  }

  return digits
}

export async function createLoginQrKey(options = {}) {
  const loginOptions = withNcmLoginOptions(options)
  const result = await callNcm(
    () => ncmEnhanced.login_qr_key(loginOptions),
    '登录二维码生成失败，请稍后重试',
  )
  assertNcmSuccess(result, '登录二维码生成失败，请稍后重试')
  const data = result?.body?.data ?? result?.body ?? {}
  const key = String(data.unikey ?? '').trim()

  if (!key) {
    throw new Error('Failed to create login qr key')
  }

  return {
    key,
    unikey: key,
  }
}

export async function createLoginQrCode(options = {}) {
  const { key, qrimg = true, platform = 'web' } = options
  const safeKey = String(key ?? '').trim()

  if (!safeKey) {
    throw new Error('key is required')
  }

  const result = await callNcm(
    () => ncmEnhanced.login_qr_create(withNcmLoginOptions({
      ...options,
      key: safeKey,
      qrimg,
      platform,
    })),
    '登录二维码生成失败，请稍后重试',
  )
  assertNcmSuccess(result, '登录二维码生成失败，请稍后重试')

  const data = result?.body?.data ?? {}
  const qrUrl = String(data.qrurl ?? '').trim()
  const qrImage = String(data.qrimg ?? '').trim()

  if (!qrUrl && !qrImage) {
    throw new Error('Failed to create login qr code')
  }

  return {
    key: safeKey,
    qrUrl,
    qrImage,
    qrurl: qrUrl,
    qrimg: qrImage,
  }
}

export async function checkLoginQrStatus(options = {}) {
  const safeKey = String(options.key ?? '').trim()

  if (!safeKey) {
    throw new Error('key is required')
  }

  const result = await callNcm(
    () => ncmEnhanced.login_qr_check(withNcmLoginOptions({
      ...options,
      key: safeKey,
    })),
    '登录状态检查失败，请稍后重试',
  )

  const body = result?.body ?? {}
  const statusCode = Number(body.code ?? 0) || 0

  return {
    statusCode,
    statusMessage: getQrStatusMessage(statusCode, String(body.message ?? '').trim()),
    authorized: statusCode === 803,
    expired: statusCode === 800,
    cookie: getRawCookie(result),
  }
}

export async function getLoginSession(options = {}) {
  const result = await callNcm(
    () => ncmEnhanced.login_status(withNcmLoginOptions({
      ...options,
      timestamp: options.timestamp ?? Date.now(),
    })),
    '登录态同步失败，请重新登录',
  )
  assertNcmSuccess(result, '登录态同步失败，请重新登录')
  const payload = result?.body?.data ?? result?.body ?? {}
  const profile = normalizeUserProfile(payload)

  return {
    loggedIn: Boolean(profile),
    profile,
  }
}

export async function loginWithCellphone(options = {}) {
  const phone = normalizeCellphone(options.phone)
  const captcha = String(options.captcha ?? '').trim()
  const countrycode = String(options.countrycode ?? '86').trim() || '86'

  if (!phone || !captcha) {
    throw new Error('phone and captcha are required')
  }

  const result = await callNcm(
    () => ncmEnhanced.login_cellphone(withNcmLoginOptions(withMobileLoginOptions({
      ...options,
      phone,
      captcha,
      countrycode,
    }))),
    '登录失败，请稍后再试',
  )

  const code = Number(result?.body?.code ?? 0) || 0

  if (code !== 200) {
    throw toNcmHttpError(result, '登录失败，请检查手机号和验证码')
  }

  const cookie = getRawCookie(result)

  if (!cookie) {
    throw new Error('登录成功，但没有拿到有效登录凭证')
  }

  const session = await getLoginSession({
    cookie,
    timestamp: Date.now(),
    ua: options.ua,
  })

  return {
    cookie,
    session,
  }
}

export async function sendCellphoneCaptcha(options = {}) {
  const phone = normalizeCellphone(options.phone)
  const ctcode = String(options.ctcode ?? '86').trim() || '86'

  if (!phone) {
    throw new Error('phone is required')
  }

  const result = await callNcm(
    () => ncmEnhanced.captcha_sent(withNcmLoginOptions({
      ...options,
      phone,
      ctcode,
    })),
    '验证码发送失败，请稍后再试',
  )
  const code = Number(result?.body?.code ?? 0) || 0

  if (code !== 200) {
    throw toNcmHttpError(result, '验证码发送失败，请稍后再试')
  }

  return {
    sent: true,
  }
}

export async function logoutSession(options = {}) {
  try {
    await ncmEnhanced.logout(withNcmLoginOptions(options))
  } catch {
    // 本地退出时，以清除当前站点 cookie 为主；上游退出失败不阻塞前端流程。
  }

  return {
    loggedIn: false,
    profile: null,
  }
}
