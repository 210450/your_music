import { SOURCE_REFRESH_BUFFER_MS } from './constants'
import type { PlayerTrack } from './types'

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function formatTime(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '00:00'
  }

  const seconds = Math.floor(totalSeconds)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

export function cloneTrack(track: PlayerTrack): PlayerTrack {
  return {
    ...track,
    artists: track.artists?.map((artist) => ({ ...artist })),
    sourceMeta: track.sourceMeta ? { ...track.sourceMeta } : undefined,
  }
}

export function getTrackDurationSeconds(track: PlayerTrack | null | undefined) {
  return track?.durationMs ? track.durationMs / 1000 : 0
}

export function isSourceExpired(expiresAt?: number) {
  return typeof expiresAt === 'number' && Date.now() >= expiresAt - SOURCE_REFRESH_BUFFER_MS
}

export function isPreferredAudioUrl(url?: string) {
  return typeof url === 'string' && url.startsWith('/api/player/stream?')
}

export function isPreferredLocalAudioUrl(url?: string) {
  return typeof url === 'string' && url.startsWith('/api/player/local-file?')
}

/**
 * 本地 HTTP 开发环境优先让浏览器直连音乐 CDN，避免 Node 代理受到
 * 系统网络策略限制；HTTPS 页面遇到 HTTP 音源时仍使用同源代理，
 * 防止浏览器的 mixed-content 拦截。
 */
export function selectPlaybackUrl(directUrl?: string, streamUrl?: string) {
  const direct = directUrl?.trim() ?? ''
  const stream = streamUrl?.trim() ?? ''

  if (!direct) {
    return stream
  }

  if (typeof window === 'undefined') {
    return stream || direct
  }

  try {
    const directProtocol = new URL(direct, window.location.href).protocol

    if (window.location.protocol === 'https:' && directProtocol !== 'https:') {
      return stream || direct
    }
  } catch {
    return stream || direct
  }

  return direct
}

export function getPlaybackUrlCandidates(directUrl?: string, streamUrl?: string) {
  const direct = directUrl?.trim() ?? ''
  const stream = streamUrl?.trim() ?? ''
  const preferred = selectPlaybackUrl(direct, stream)
  const candidates = [preferred]

  if (preferred === direct) {
    candidates.push(stream)
  } else {
    candidates.push(direct)
  }

  return [...new Set(candidates.filter(Boolean))]
}

export function sanitizeTrackForPersistence(track: PlayerTrack) {
  const nextTrack = cloneTrack(track)

  if (
    (!isPreferredAudioUrl(nextTrack.audioUrl) && !isPreferredLocalAudioUrl(nextTrack.audioUrl)) ||
    (isPreferredAudioUrl(nextTrack.audioUrl) && isSourceExpired(nextTrack.sourceExpiresAt))
  ) {
    delete nextTrack.audioUrl
    delete nextTrack.sourceExpiresAt
  }

  return nextTrack
}

export function getSafeTrackTime(track: PlayerTrack | null, nextTimeSeconds: number) {
  const totalSeconds = getTrackDurationSeconds(track)

  if (totalSeconds > 0) {
    return clamp(nextTimeSeconds, 0, totalSeconds)
  }

  return Math.max(nextTimeSeconds, 0)
}

export function isAutoplayBlocked(error: unknown) {
  if (!(error instanceof Error)) {
    return false
  }

  return (
    error.name === 'NotAllowedError' ||
    /user (?:didn't|hasn't) interact|play\(\) failed because/i.test(error.message)
  )
}

export function getPlaybackErrorMessage(error: unknown) {
  if (isAutoplayBlocked(error)) {
    return '浏览器已阻止自动播放，请点击播放按钮重试'
  }

  return '获取不到可播放音源，可能受网络或版权限制'
}
