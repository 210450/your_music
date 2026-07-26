import express from 'express'
import {
  checkLoginQrStatus,
  createLoginQrCode,
  createLoginQrKey,
  getLoginSession,
  loginWithCellphone,
  logoutSession,
  sendCellphoneCaptcha,
} from '../services/auth.js'
import { clearAuthCookie, readAuthCookie, writeAuthCookie } from '../utils/auth-cookie.js'
import { createRouteHandler, getRequiredQueryString, HttpError, sendOk } from '../utils/http.js'

const router = express.Router()

router.get(
  '/api/auth/qr-key',
  createRouteHandler(async (req, res) => {
    const data = await createLoginQrKey({
      timestamp: req.query.timestamp,
    })

    sendOk(res, data)
  }),
)

router.get(
  '/api/auth/qr-create',
  createRouteHandler(async (req, res) => {
    const key = getRequiredQueryString(req, 'key')
    const data = await createLoginQrCode({
      key,
      qrimg: req.query.qrimg !== 'false',
      platform: req.query.platform,
      cookie: readAuthCookie(req),
    })

    sendOk(res, data)
  }),
)

router.get(
  '/api/auth/qr-check',
  createRouteHandler(async (req, res) => {
    const key = getRequiredQueryString(req, 'key')
    const result = await checkLoginQrStatus({
      key,
      timestamp: req.query.timestamp,
      cookie: readAuthCookie(req),
    })

    if (result.authorized && result.cookie) {
      writeAuthCookie(res, result.cookie)
    }

    sendOk(res, {
      statusCode: result.statusCode,
      statusMessage: result.statusMessage,
      authorized: result.authorized,
      expired: result.expired,
    })
  }),
)

router.get(
  '/api/auth/status',
  createRouteHandler(async (req, res) => {
    const cookie = readAuthCookie(req)

    if (!cookie) {
      sendOk(res, {
        loggedIn: false,
        profile: null,
      })
      return
    }

    let session

    try {
      session = await getLoginSession({
        cookie,
        timestamp: req.query.timestamp,
      })
    } catch {
      clearAuthCookie(res)
      sendOk(res, {
        loggedIn: false,
        profile: null,
      })
      return
    }

    if (!session.loggedIn) {
      clearAuthCookie(res)
    }

    sendOk(res, session)
  }),
)

router.post(
  '/api/auth/captcha/send',
  createRouteHandler(async (req, res) => {
    const phone = String(req.body?.phone ?? '').trim()
    const ctcode = String(req.body?.ctcode ?? req.query.ctcode ?? '86').trim() || '86'

    if (!phone) {
      throw new HttpError(400, '手机号不能为空')
    }

    const result = await sendCellphoneCaptcha({
      phone,
      ctcode,
    })

    sendOk(res, result)
  }),
)

router.post(
  '/api/auth/cellphone-login',
  createRouteHandler(async (req, res) => {
    const phone = String(req.body?.phone ?? '').trim()
    const captcha = String(req.body?.captcha ?? '').trim()
    const countrycode = String(req.body?.countrycode ?? req.query.countrycode ?? '86').trim() || '86'

    if (!phone) {
      throw new HttpError(400, '手机号不能为空')
    }

    if (!captcha) {
      throw new HttpError(400, '验证码不能为空')
    }

    const result = await loginWithCellphone({
      phone,
      captcha,
      countrycode,
    })

    writeAuthCookie(res, result.cookie)
    sendOk(res, result.session)
  }),
)

router.post(
  '/api/auth/logout',
  createRouteHandler(async (req, res) => {
    const cookie = readAuthCookie(req)

    if (cookie) {
      await logoutSession({
        cookie,
      })
    }

    clearAuthCookie(res)
    sendOk(res, {
      loggedIn: false,
      profile: null,
    })
  }),
)

export default router
