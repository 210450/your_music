async (page) => {
  const initialUrl = page.url()
  const originMatch = initialUrl.match(/^https?:\/\/[^/]+/)
  const origin = originMatch?.[0] ?? initialUrl
  const consoleMessages = []
  const pageErrors = []
  const failedRequests = []

  let homeData = null
  let homeDataError = ''

  try {
    const response = await page.request.get(
      `${origin}/api/home/page?bannerLimit=3&playlistLimit=6&artistLimit=6&songLimit=8`,
    )
    const payload = await response.json()
    homeData = payload?.data ?? payload

    if (!response.ok()) {
      homeDataError = `首页接口返回 HTTP ${response.status()}`
    }
  } catch (error) {
    homeDataError = error instanceof Error ? error.message : String(error)
  }

  const firstPlaylistId = homeData?.recommendedPlaylists?.find((item) => item?.id)?.id
  const firstArtistId = homeData?.hotArtists?.find((item) => item?.id)?.id
  const firstAlbumId = homeData?.hotSongs?.find((item) => item?.albumId)?.albumId

  const routes = [
    { key: 'entry', label: '入口页', path: '/' },
    { key: 'home', label: '首页', path: '/home' },
    { key: 'search', label: '搜索页', path: '/search?q=周杰伦' },
    { key: 'discover-playlists', label: '发现·歌单', path: '/discover/playlists' },
    { key: 'discover-artists', label: '发现·歌手', path: '/discover/artists' },
    { key: 'discover-songs', label: '发现·单曲', path: '/discover/songs' },
    { key: 'rankings', label: '排行榜', path: '/rankings' },
    { key: 'mv', label: '视频页', path: '/mv' },
    { key: 'mini-player', label: '最近播放', path: '/mini-player' },
    { key: 'local-music', label: '本地音乐', path: '/local-music' },
    { key: 'favorite-music', label: '我的收藏（登录保护）', path: '/favorite-music', allowRedirectTo: '/home' },
    { key: 'settings', label: '设置页', path: '/settings' },
  ]

  if (firstPlaylistId) {
    routes.push({
      key: 'playlist-detail',
      label: '歌单详情',
      path: `/playlist/${encodeURIComponent(firstPlaylistId)}`,
    })
  }

  if (firstArtistId) {
    routes.push({
      key: 'artist-detail',
      label: '歌手详情',
      path: `/artist/${encodeURIComponent(firstArtistId)}`,
    })
  }

  if (firstAlbumId) {
    routes.push({
      key: 'album-detail',
      label: '专辑详情',
      path: `/album/${encodeURIComponent(firstAlbumId)}`,
    })
  }

  const results = []

  for (const route of routes) {
    consoleMessages.length = 0
    pageErrors.length = 0
    failedRequests.length = 0

    const onConsole = (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleMessages.push({
          type: message.type(),
          text: message.text(),
        })
      }
    }
    const onPageError = (error) => {
      pageErrors.push(error instanceof Error ? error.message : String(error))
    }
    const onRequestFailed = (request) => {
      failedRequests.push({
        error: request.failure()?.errorText ?? 'unknown request failure',
        resourceType: request.resourceType(),
        url: request.url(),
      })
    }

    page.on('console', onConsole)
    page.on('pageerror', onPageError)
    page.on('requestfailed', onRequestFailed)

    const startedAt = Date.now()
    let documentStatus = null
    let navigationError = ''

    try {
      const response = await page.goto(`${origin}${route.path}`, {
        waitUntil: 'domcontentloaded',
        timeout: 20_000,
      })
      documentStatus = response?.status() ?? null
      await page.waitForLoadState('networkidle', { timeout: 4_000 }).catch(() => undefined)
      await page.waitForTimeout(450)
    } catch (error) {
      navigationError = error instanceof Error ? error.message : String(error)
    }

    const finalUrl = page.url()
    const finalPath = finalUrl.startsWith(origin) ? finalUrl.slice(origin.length) || '/' : finalUrl

    const metrics = await page.evaluate(() => {
      const app = document.querySelector('#app')
      const bodyText = document.body?.innerText?.trim() ?? ''
      const root = app?.firstElementChild
      const rootRect = root?.getBoundingClientRect()
      const errorPattern = /(加载失败|请求失败|页面不存在|系统异常|无法获取|undefined|cannot read|uncaught)/i
      const errorLines = bodyText
        .split(/\n+/)
        .map((line) => line.trim())
        .filter((line) => line && errorPattern.test(line))
        .slice(0, 8)

      return {
        appChildCount: app?.children.length ?? 0,
        bodyTextLength: bodyText.length,
        documentHeight: document.documentElement.scrollHeight,
        horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        rootHeight: rootRect?.height ?? 0,
        rootWidth: rootRect?.width ?? 0,
        uiErrorLines: errorLines,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
      }
    })

    const expectedPathname = route.path.split('?')[0]
    const finalPathname = finalPath.split('?')[0]
    const redirectAllowed = route.allowRedirectTo === finalPathname
    const unexpectedRedirect = finalPathname !== expectedPathname && !redirectAllowed
    const blankPage = metrics.appChildCount === 0 || metrics.bodyTextLength < 2 || metrics.rootHeight < 2
    const consoleErrors = consoleMessages.filter((item) => item.type === 'error')
    const consoleWarnings = consoleMessages.filter((item) => item.type === 'warning')
    const sameOriginRequestFailures = failedRequests.filter((item) => item.url.startsWith(origin))

    let status = 'pass'
    const issues = []

    if (navigationError) issues.push(`导航失败：${navigationError}`)
    if (documentStatus !== null && documentStatus >= 400) issues.push(`文档 HTTP ${documentStatus}`)
    if (blankPage) issues.push('页面根节点为空或不可见')
    if (unexpectedRedirect) issues.push(`意外跳转到 ${finalPath}`)
    if (pageErrors.length > 0) issues.push(`页面脚本异常 ${pageErrors.length} 条`)
    if (consoleErrors.length > 0) issues.push(`控制台错误 ${consoleErrors.length} 条`)
    if (sameOriginRequestFailures.length > 0) issues.push(`同源请求失败 ${sameOriginRequestFailures.length} 条`)
    if (metrics.horizontalOverflow > 2) issues.push(`横向溢出 ${metrics.horizontalOverflow}px`)
    if (metrics.uiErrorLines.length > 0) issues.push(`页面显示错误文案 ${metrics.uiErrorLines.length} 条`)
    if (consoleWarnings.length > 0) issues.push(`控制台警告 ${consoleWarnings.length} 条`)

    const fatalIssue =
      Boolean(navigationError) ||
      (documentStatus !== null && documentStatus >= 400) ||
      blankPage ||
      unexpectedRedirect ||
      pageErrors.length > 0 ||
      consoleErrors.length > 0

    if (fatalIssue) {
      status = 'fail'
    } else if (issues.length > 0) {
      status = 'warn'
    }

    let screenshot = `screenshots/${route.key}.png`
    try {
      await page.screenshot({
        path: screenshot,
        fullPage: false,
      })
    } catch (error) {
      screenshot = ''
      issues.push(`截图失败：${error instanceof Error ? error.message : String(error)}`)
      if (status === 'pass') status = 'warn'
    }

    results.push({
      ...route,
      status,
      issues,
      documentStatus,
      durationMs: Date.now() - startedAt,
      finalPath,
      redirectAllowed,
      navigationError,
      metrics,
      consoleErrors,
      consoleWarnings,
      pageErrors,
      failedRequests: failedRequests.slice(0, 20),
      screenshot,
      title: await page.title(),
    })

    page.off('console', onConsole)
    page.off('pageerror', onPageError)
    page.off('requestfailed', onRequestFailed)
  }

  return JSON.stringify({
    auditedAt: new Date().toISOString(),
    origin,
    homeDataError,
    detailRouteSeeds: {
      albumId: firstAlbumId ?? null,
      artistId: firstArtistId ?? null,
      playlistId: firstPlaylistId ?? null,
    },
    results,
  })
}
