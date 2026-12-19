import { checkImage, checkPages, checkSize, DocumentError, fileKind, joinPage, pdfText } from './documentRules.js'

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return canvas
}

async function preparePhoto(file, signal) {
  const src = URL.createObjectURL(file)
  const image = new Image()
  const release = () => {
    image.removeAttribute('src')
    URL.revokeObjectURL(src)
  }
  signal.addEventListener('abort', release, { once: true })
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new DocumentError('No pudimos abrir esta foto. Elige otra imagen o pega el texto.'))
      image.src = src
    })
    signal.throwIfAborted()
    checkImage(image.width, image.height)
    const scale = Math.min(2, 2400 / Math.max(image.width, image.height), Math.sqrt(4_000_000 / (image.width * image.height)))
    const canvas = makeCanvas(image.width * scale, image.height * scale)
    const context = canvas.getContext('2d', { alpha: false })
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    signal.removeEventListener('abort', release)
    release()
  }
}

async function scanPage(page, signal) {
  const { width, height } = page.getViewport({ scale: 1 })
  checkImage(width, height)
  const scale = Math.min(3, 2400 / Math.max(width, height), Math.sqrt(4_000_000 / (width * height)))
  const viewport = page.getViewport({ scale })
  const canvas = makeCanvas(viewport.width, viewport.height)
  const render = page.render({ canvas, viewport })
  const stop = () => render.cancel()
  signal.addEventListener('abort', stop, { once: true })
  try {
    await render.promise
    return canvas
  } finally {
    signal.removeEventListener('abort', stop)
  }
}

export async function readDocument(file, { signal, report, forceOcr = false }) {
  checkSize(file.size)
  const kind = fileKind(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  signal.throwIfAborted()
  let loading, worker, pageLabel
  let pages = 1
  let scans = 0
  let text = ''
  const empty = []
  const stop = () => {
    if (worker) void worker.terminate().catch(() => {})
    if (loading) void loading.destroy().catch(() => {})
    worker = loading = null
  }
  signal.addEventListener('abort', stop, { once: true })

  async function recognize(canvas) {
    try {
      signal.throwIfAborted()
      report(pageLabel + ' · Preparando lectura en español…')
      if (!worker) {
        const { startOcr } = await import('./ocrEngine.js')
        signal.throwIfAborted()
        worker = await startOcr(signal, percent => report(pageLabel + ' · Leyendo imagen ' + percent + '%'))
      }
      signal.throwIfAborted()
      scans++
      const { data } = await worker.recognize(canvas)
      return data.text.trim()
    } finally {
      canvas.width = canvas.height = 0
    }
  }

  try {
    if (kind === 'pdf') {
      const { openPdf } = await import('./pdfEngine.js')
      const data = new Uint8Array(await file.arrayBuffer())
      signal.throwIfAborted()
      loading = openPdf(data)
      const pdf = await loading.promise
      pages = pdf.numPages
      checkPages(pages)
      for (let i = 1; i <= pages; i++) {
        signal.throwIfAborted()
        pageLabel = 'Página ' + i + ' de ' + pages
        report(pageLabel)
        const page = await pdf.getPage(i)
        try {
          signal.throwIfAborted()
          let piece = forceOcr ? '' : pdfText((await page.getTextContent()).items)
          if (piece.replace(/\s/g, '').length < 32) {
            signal.throwIfAborted()
            const scanned = await recognize(await scanPage(page, signal))
            if (!piece || scanned.length > piece.length) piece = scanned
          }
          if (!piece.trim()) empty.push(i)
          text = joinPage(text, piece)
        } finally {
          page.cleanup()
        }
      }
    } else {
      pageLabel = 'Foto'
      text = joinPage('', await recognize(await preparePhoto(file, signal)))
    }
    signal.throwIfAborted()
    if (!/[\p{L}\d]/u.test(text)) throw new DocumentError('No encontramos texto legible. Prueba con más luz, sin sombras y con la página de frente.')
    return { text, pages, scans, empty }
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof DocumentError) throw error
    if (error?.name === 'PasswordException') throw new DocumentError('El PDF tiene contraseña. Pega el texto o elige una copia sin protección que puedas compartir.')
    throw new DocumentError('No se pudo leer el archivo. Comprueba que abre correctamente o pega el texto en el cuadro.')
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
