import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { seo } from './seo/plugin'
import { assetVersions } from './seo/asset-versions'

function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''))
      for (const name of ['github', 'content', 'contact']) {
        server.middlewares.use(`/api/${name}`, async (req, res) => {
          try {
            const handler = (await server.ssrLoadModule(`/api/${name}.ts`))[req.method ?? 'GET']
            if (!handler) {
              res.statusCode = 405
              res.end()
              return
            }
            const chunks: Buffer[] = []
            for await (const chunk of req) chunks.push(chunk)
            const body = chunks.length ? Buffer.concat(chunks) : undefined
            const headers = new Headers(Object.entries(req.headers).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])))
            const out: Response = await handler(new Request(`http://${req.headers.host}${req.originalUrl}`, { method: req.method, headers, body }))
            res.statusCode = out.status
            out.headers.forEach((value, key) => res.setHeader(key, value))
            res.end(await out.text())
          } catch {
            res.statusCode = 500
            res.end()
          }
        })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), assetVersions(), localApi(), seo()],
})
