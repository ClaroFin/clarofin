import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const resolve = createRequire(import.meta.url).resolve
// Tesseract necesita nombres de archivo exactos. Vite sirve solo estos recursos
// locales, tanto en desarrollo como en la compilación para Vercel.
function documentAssets() {
  const files = new Map([
    ['ocr/worker.min.js', 'tesseract.js/dist/worker.min.js'],
    ['ocr/tesseract-core-lstm.wasm.js', 'tesseract.js-core/tesseract-core-lstm.wasm.js'],
    ['ocr/spa.traineddata.gz', '@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz'],
  ])
  return {
    name: 'clarofin-document-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url.split('?')[0].slice(1)
        if (!files.has(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
        res.end(readFileSync(resolve(files.get(name))))
      })
    },
    generateBundle() {
      for (const [fileName, source] of files) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(resolve(source)) })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), documentAssets()],
})
