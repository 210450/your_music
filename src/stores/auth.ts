import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import router from '@/router'
import {
  cellphoneLoginAuth,
  checkLoginQrStatus,
  createLoginQrCode,
  getAuthSession,
  getLoginQrKey,
  logoutAuth,
  sendCellphoneCaptcha,
  type AuthUserProfile,
} from '@/api/auth'

const QR_POLL_INTERVAL_MS = 2500
const QR_SESSION_SYNC_ATTEMPTS = 5
const QR_SESSION_SYNC_RETRY_MS = 700
const QR_RISK_MESSAGE_PATTERN = /设备异常|环境异常|风险|安全|频繁/
const QR_RISK_GUIDANCE = '网易云提示设备异常：请关闭 VPN/代理，切换到常用网络后刷新二维码；仍失败可先用验证码登录。'
const CREDENTIAL_RISK_GUIDANCE = '网易云提示当前登录存在安全风险：请先等 10-30 分钟，关闭 VPN/代理并切换常用网络后再试；也可以改用二维码登录。'

export const useAuthStore = defineStore('auth', () => {
  const profile = ref<AuthUserProfile | null>(null)
  const loggedIn = ref(false)
  const initialized = ref(false)
  const isSessionLoading = ref(false)
  const sessionError = ref('')

  const isLoginDialogOpen = ref(false)
  const loginMethod = ref<'password' | 'qr'>('password')
  const isCredentialLoading = ref(false)
  const credentialError = ref('')

  const isQrLoading = ref(false)
  const qrError = ref('')
  const qrKey = ref('')
  const qrImage = ref('')
  const qrUrl = ref('')
  const qrStatusCode = ref(0)
  const qrStatusText = ref('请打开网易云音乐 App 扫码登录')

  let initializePromise: Promise<void> | null = null
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let pollToken = 0

  const displayName = computed(() => profile.value?.nickname || '未登录')
  const avatarUrl = computed(() => profile.value?.avatarUrl || '')
  const avatarFallback = computed(() => {
    const source = displayName.value.trim()

    return source ? source.slice(0, 1).toUpperCase() : '云'
  })
  const statusTone = computed(() => {
    if (qrError.value || qrStatusCode.value === 800) {
      return 'danger'
    }

    if (qrStatusCode.value === 803) {
      return 'success'
    }

    if (qrStatusCode.value === 802) {
      return 'active'
    }

    return 'default'
  })

  /**
   * 从 unknown 错误里提取展示文案。
   * 用法：catch 分支里统一生成页面可显示的错误提示。
   */
  function getErrorMessage(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback
  }

  /**
   * 识别网易云二维码登录风控提示。
   * 用法：上游返回设备异常等状态时，给用户展示可操作的处理建议。
   */
  function isQrRiskMessage(message: string) {
    return QR_RISK_MESSAGE_PATTERN.test(message)
  }

  /**
   * 格式化二维码登录状态文案。
   * 用法：保留普通扫码状态；将风控类状态改成更明确的处理建议。
   */
  function getQrStatusMessage(message: string) {
    const normalizedMessage = message.trim()

    if (isQrRiskMessage(normalizedMessage)) {
      return QR_RISK_GUIDANCE
    }

    return normalizedMessage || '请打开网易云音乐 App 扫码登录'
  }

  /**
   * 格式化验证码登录错误文案。
   * 用法：网易云返回风控时给出下一步操作，而不是只显示上游原句。
   */
  function getCredentialStatusMessage(message: string, fallback: string) {
    const normalizedMessage = message.trim()

    if (isQrRiskMessage(normalizedMessage)) {
      return CREDENTIAL_RISK_GUIDANCE
    }

    return normalizedMessage || fallback
  }

  /**
   * 等待指定毫秒数。
   * 用法：二维码登录成功后，后端 Cookie 写入和登录态同步之间需要短暂重试等待。
   */
  function wait(ms: number) {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms)
    })
  }

  /**
   * 重置二维码登录相关状态。
   * 用法：登录成功、退出登录、重新打开登录弹窗时清空旧二维码和旧提示。
   */
  function resetQrState() {
    qrKey.value = ''
    qrImage.value = ''
    qrUrl.value = ''
    qrError.value = ''
    qrStatusCode.value = 0
    qrStatusText.value = '请打开网易云音乐 App 扫码登录'
  }

  /**
   * 重置手机号验证码登录状态。
   * 用法：关闭弹窗或退出登录时清空错误提示和 loading。
   */
  function resetCredentialState() {
    credentialError.value = ''
    isCredentialLoading.value = false
  }

  /**
   * 停止二维码状态轮询。
   * 用法：切换登录方式、关闭弹窗、二维码过期或登录成功后调用，避免旧轮询继续更新页面。
   */
  function stopPolling() {
    pollToken += 1

    if (pollTimer !== null) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  /**
   * 登录成功后跳转回受保护页面。
   * 用法：如果当前路由带 redirect=/xxx，就在登录成功后自动回到原目标页。
   */
  function redirectAfterLogin() {
    const redirect = router.currentRoute.value.query.redirect

    if (typeof redirect !== 'string' || !redirect.startsWith('/')) {
      return
    }

    void router.replace(redirect)
  }

  /**
   * 从后端同步当前登录态。
   * 用法：应用初始化、二维码授权完成、手动刷新登录态时调用，成功后更新 profile/loggedIn。
   */
  async function fetchSession() {
    isSessionLoading.value = true
    sessionError.value = ''

    try {
      const session = await getAuthSession()

      loggedIn.value = session.loggedIn
      profile.value = session.profile
    } catch (error) {
      loggedIn.value = false
      profile.value = null
      sessionError.value = getErrorMessage(error, '登录态同步失败')
    } finally {
      initialized.value = true
      isSessionLoading.value = false
    }
  }

  /**
   * 初始化登录态，并避免重复请求。
   * 用法：页面启动时调用；force=true 时强制重新向后端同步。
   */
  async function initialize(force = false) {
    if (initialized.value && !force) {
      return
    }

    if (initializePromise) {
      return initializePromise
    }

    initializePromise = fetchSession().finally(() => {
      initializePromise = null
    })

    return initializePromise
  }

  /**
   * 二维码授权后多次同步登录态。
   * 用法：扫码确认后后端可能还在写 Cookie，所以这里短暂重试几次再判断是否真正登录。
   */
  async function syncAuthorizedQrSession() {
    for (let attempt = 1; attempt <= QR_SESSION_SYNC_ATTEMPTS; attempt += 1) {
      qrStatusText.value = attempt === 1 ? '登录成功，正在同步账号信息' : `登录成功，正在同步账号信息（${attempt}/${QR_SESSION_SYNC_ATTEMPTS}）`

      await initialize(true)

      if (loggedIn.value) {
        return true
      }

      if (attempt < QR_SESSION_SYNC_ATTEMPTS) {
        await wait(QR_SESSION_SYNC_RETRY_MS)
      }
    }

    return false
  }

  /**
   * 轮询二维码扫码状态。
   * 用法：二维码展示后每隔 QR_POLL_INTERVAL_MS 调用一次，直到确认登录、过期、关闭弹窗或切换方式。
   */
  async function pollQrStatus(token: number) {
    if (token !== pollToken || !isLoginDialogOpen.value || loginMethod.value !== 'qr' || !qrKey.value) {
      return
    }

    try {
      const result = await checkLoginQrStatus(qrKey.value)

      if (token !== pollToken) {
        return
      }

      const statusMessage = getQrStatusMessage(result.statusMessage)

      qrStatusCode.value = result.statusCode
      qrStatusText.value = statusMessage
      qrError.value = isQrRiskMessage(result.statusMessage) ? statusMessage : ''

      if (result.authorized) {
        stopPolling()

        if (await syncAuthorizedQrSession()) {
          isLoginDialogOpen.value = false
          resetQrState()
          redirectAfterLogin()
          return
        }

        qrError.value = sessionError.value || '登录成功，但账号信息还没同步出来'
        return
      }

      if (result.expired) {
        stopPolling()
        return
      }
    } catch (error) {
      if (token !== pollToken) {
        return
      }

      qrError.value = getQrStatusMessage(getErrorMessage(error, '登录状态检查失败'))
      qrStatusText.value = '登录状态检查失败，请稍后重试'
    } finally {
      if (
        token !== pollToken ||
        !isLoginDialogOpen.value ||
        loginMethod.value !== 'qr' ||
        !qrKey.value
      ) {
        return
      }

      if (qrStatusCode.value === 800 || qrStatusCode.value === 803) {
        return
      }

      pollTimer = setTimeout(() => {
        void pollQrStatus(token)
      }, QR_POLL_INTERVAL_MS)
    }
  }

  /**
   * 启动二维码状态轮询。
   * 用法：生成二维码后或切回二维码登录时调用，会先停止旧轮询再开启新轮询。
   */
  function startPolling() {
    stopPolling()
    const token = pollToken

    void pollQrStatus(token)
  }

  /**
   * 重新生成二维码。
   * 用法：打开二维码登录、二维码过期或用户手动刷新二维码时调用。
   */
  async function refreshQrCode() {
    stopPolling()
    isQrLoading.value = true
    qrKey.value = ''
    qrImage.value = ''
    qrUrl.value = ''
    qrError.value = ''
    qrStatusCode.value = 0
    qrStatusText.value = '正在生成登录二维码'

    try {
      const keyData = await getLoginQrKey()
      const qrData = await createLoginQrCode(keyData.key)

      qrKey.value = qrData.key
      qrImage.value = qrData.qrImage || qrData.qrimg
      qrUrl.value = qrData.qrUrl || qrData.qrurl
      qrStatusCode.value = 801
      qrStatusText.value = '请打开网易云音乐 App 扫码登录'

      if (isLoginDialogOpen.value && loginMethod.value === 'qr') {
        startPolling()
      }
    } catch (error) {
      qrError.value = getErrorMessage(error, '二维码生成失败')
      qrStatusText.value = '二维码生成失败，请重试'
    } finally {
      isQrLoading.value = false
    }
  }

  /**
   * 切换登录方式。
   * 用法：用户在“验证码登录”和“二维码登录”之间切换时调用，二维码模式会自动生成/继续轮询。
   */
  async function setLoginMethod(nextMethod: 'password' | 'qr') {
    loginMethod.value = nextMethod
    credentialError.value = ''

    if (nextMethod === 'qr') {
      if (!qrKey.value || qrStatusCode.value === 800 || qrError.value) {
        await refreshQrCode()
        return
      }

      startPolling()
      return
    }

    stopPolling()
  }

  /**
   * 打开登录弹窗。
   * 用法：未登录用户点击登录入口时调用，可以指定默认打开验证码或二维码登录。
   */
  function openLoginDialog(method: 'password' | 'qr' = 'password') {
    if (loggedIn.value) {
      return
    }

    isLoginDialogOpen.value = true
    credentialError.value = ''
    sessionError.value = ''
    void setLoginMethod(method)
  }

  /**
   * 关闭登录弹窗。
   * 用法：用户点击关闭按钮时调用，同时停止二维码轮询并清理验证码登录状态。
   */
  function closeLoginDialog() {
    isLoginDialogOpen.value = false
    resetCredentialState()
    stopPolling()
  }

  /**
   * 发送短信验证码。
   * 用法：验证码登录表单点击“获取验证码”时调用，失败时把错误展示到表单上。
   */
  async function sendLoginCaptcha(phone: string) {
    credentialError.value = ''
    sessionError.value = ''

    try {
      await sendCellphoneCaptcha(phone.trim(), '86')
    } catch (error) {
      credentialError.value = getCredentialStatusMessage(
        getErrorMessage(error, '验证码发送失败，请稍后再试'),
        '验证码发送失败，请稍后再试',
      )
      throw error
    }
  }

  /**
   * 使用手机号和验证码登录。
   * 用法：验证码登录表单提交时调用，成功后关闭弹窗、同步用户资料并处理登录后跳转。
   */
  async function loginWithCellphone(phone: string, captcha: string) {
    isCredentialLoading.value = true
    credentialError.value = ''
    sessionError.value = ''

    try {
      const session = await cellphoneLoginAuth({
        phone: phone.trim(),
        captcha,
        countrycode: '86',
      })

      loggedIn.value = session.loggedIn
      profile.value = session.profile
      initialized.value = true
      isLoginDialogOpen.value = false
      resetQrState()
      stopPolling()
      redirectAfterLogin()
    } catch (error) {
      credentialError.value = getCredentialStatusMessage(
        getErrorMessage(error, '登录失败，请稍后再试'),
        '登录失败，请稍后再试',
      )
    } finally {
      isCredentialLoading.value = false
    }
  }

  /**
   * 退出登录。
   * 用法：用户点击退出时调用，后端清 Cookie，前端清空用户资料、弹窗状态和二维码状态。
   */
  async function logout() {
    isSessionLoading.value = true
    sessionError.value = ''

    try {
      await logoutAuth()
    } catch (error) {
      sessionError.value = getErrorMessage(error, '退出登录失败')
    } finally {
      loggedIn.value = false
      profile.value = null
      initialized.value = true
      isSessionLoading.value = false
      isLoginDialogOpen.value = false
      resetCredentialState()
      stopPolling()
      resetQrState()
    }
  }

  return {
    avatarFallback,
    avatarUrl,
    closeLoginDialog,
    credentialError,
    displayName,
    initialize,
    initialized,
    isCredentialLoading,
    isLoginDialogOpen,
    isQrLoading,
    isSessionLoading,
    loggedIn,
    loginMethod,
    loginWithCellphone,
    openLoginDialog,
    profile,
    qrError,
    qrImage,
    qrKey,
    qrStatusCode,
    qrStatusText,
    qrUrl,
    refreshQrCode,
    logout,
    sendLoginCaptcha,
    sessionError,
    setLoginMethod,
    statusTone,
  }
})
