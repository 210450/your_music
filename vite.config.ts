import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Connect, type PreviewServer, type ViteDevServer } from 'vite'
import vue from '@vitejs/plugin-vue'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

async function attachApiMiddleware(server: ViteDevServer | PreviewServer) {
  const { default: apiApp } = await import('./src/server/index.js')
  server.middlewares.use(apiApp as Connect.HandleFunction)
}

function resolveGitHubPagesBase() {
  const repository = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'your_music'

  return `/${repository}/`
}

export default defineConfig(({ mode }) => ({
  base: mode === 'github-pages' ? resolveGitHubPagesBase() : '/',
  plugins: [
    vue(),
    {
      name: 'local-api-middleware',
      async configureServer(server) {
        await attachApiMiddleware(server)
      },
      async configurePreviewServer(server) {
        await attachApiMiddleware(server)
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
}))
