import { createReadStream, existsSync } from 'node:fs'
import { basename } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'

/** While developing, serves /packs/ from .packs, as nginx does on the real site */
const packs: Plugin = {
  name: 'packs',
  configureServer(server) {
    server.middlewares.use('/packs/', (req, res) => {
      const file = `.packs/${basename((req.url ?? '').split('?')[0])}`
      if (!file.endsWith('.json') || !existsSync(file)) { res.statusCode = 404; res.end(); return }
      res.setHeader('Content-Type', 'application/json')
      createReadStream(file).pipe(res)
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), packs],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
})
