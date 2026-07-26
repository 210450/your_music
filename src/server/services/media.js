import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

function isAbortLikeError(error) {
  const code = error?.code || error?.cause?.code
  const message = String(error?.message ?? '').toLowerCase()

  return (
    code === 'ABORT_ERR' ||
    code === 'UND_ERR_SOCKET' ||
    code === 'ERR_STREAM_PREMATURE_CLOSE' ||
    message.includes('aborted') ||
    message.includes('terminated') ||
    message.includes('premature close')
  )
}

export async function pipeUpstreamStream(req, res, options) {
  const {
    url,
    responseHeaders,
    fallbackContentType,
    requestFailedMessage,
  } = options
  const upstreamHeaders = new Headers()

  if (req.headers.range) {
    upstreamHeaders.set('Range', req.headers.range)
  }

  const upstreamResponse = await fetch(url, {
    headers: upstreamHeaders,
    redirect: 'follow',
  })

  if (!upstreamResponse.ok && upstreamResponse.status !== 206) {
    throw new Error(`${requestFailedMessage}: ${upstreamResponse.status}`)
  }

  for (const headerName of responseHeaders) {
    const headerValue = upstreamResponse.headers.get(headerName)

    if (headerValue) {
      res.setHeader(headerName, headerValue)
    }
  }

  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Accept-Ranges', upstreamResponse.headers.get('accept-ranges') ?? 'bytes')

  if (!res.getHeader('content-type') && fallbackContentType) {
    res.setHeader('Content-Type', fallbackContentType)
  }

  res.status(upstreamResponse.status)

  if (!upstreamResponse.body) {
    res.end()
    return
  }

  try {
    await pipeline(Readable.fromWeb(upstreamResponse.body), res)
  } catch (error) {
    if (isAbortLikeError(error) || req.destroyed || res.destroyed || res.closed) {
      return
    }

    throw error
  }
}
