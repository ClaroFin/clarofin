import { createWorker } from 'tesseract.js'

// Los tres recursos salen del mismo sitio que la app. El documento solo
// se comunica al worker del navegador. El idioma se carga una vez por lectura.
export function startOcr(signal, progress) {
  const base = new URL('/ocr/', window.location.origin).href
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('OCR'))
    createWorker('spa', 1, {
      workerPath: base + 'worker.min.js',
      corePath: base + 'tesseract-core-lstm.wasm.js',
      langPath: base,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: fail,
      logger: ({ status, progress: fraction }) => {
        if (!signal.aborted && status === 'recognizing text') progress(Math.round(fraction * 100))
      },
    }).then(worker => {
      if (signal.aborted) {
        void worker.terminate()
        reject(signal.reason)
      } else resolve(worker)
    }, fail)
  })
}
