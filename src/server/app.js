import express from 'express'
import { APP_BASE_URL, CORS_ALLOW_ORIGINS } from './config.js'
import albumsRoutes from './routes/albums.js'
import artistsRoutes from './routes/artists.js'
import commentsRoutes from './routes/comments.js'
import healthRoutes from './routes/health.js'
import homeRoutes from './routes/home.js'
import mvsRoutes from './routes/mvs.js'
import playerRoutes from './routes/player.js'
import playlistsRoutes from './routes/playlists.js'
import rankingsRoutes from './routes/rankings.js'
import searchRoutes from './routes/search.js'
import authRoutes from './routes/auth.js'
import aiRoutes from './routes/ai.js'
const app = express()

function isAllowedOrigin(origin) {
  if (!origin) {
    return false
  }

  return CORS_ALLOW_ORIGINS.includes(origin) || origin === APP_BASE_URL
}

app.use((req, res, next) => {
  const origin = String(req.headers.origin ?? '').trim()

  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS')
    res.setHeader('Vary', 'Origin')
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }

  next()
})

app.use(express.json())
app.use(albumsRoutes)
app.use(artistsRoutes)
app.use(commentsRoutes)
app.use(healthRoutes)
app.use(homeRoutes)
app.use(playlistsRoutes)
app.use(searchRoutes)
app.use(mvsRoutes)
app.use(playerRoutes)
app.use(authRoutes)
app.use(aiRoutes)
app.use(rankingsRoutes)

export default app
