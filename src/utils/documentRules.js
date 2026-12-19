import { MAX_CHARS } from './analysisGate.js'

export const MAX_BYTES = 10 * 1024 * 1024
export const MAX_PAGES = 12
export const MAX_PIXELS = 25_000_000
export const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp'
export class DocumentError extends Error {}

export function checkSize(size) {
  if (!Number.isSafeInteger(size) || size < 1) throw new DocumentError('El archivo está vacío o no se puede abrir.')
  if (size > MAX_BYTES) throw new DocumentError('El archivo supera los 10 MB. Usa un archivo más pequeño.')
}

// No se confía solo en la extensión o el tipo indicado por el navegador.
export function fileKind(bytes) {
  const matches = (...start) => start.every((byte, i) => bytes[i] === byte)
  if (matches(37, 80, 68, 70, 45)) return 'pdf'
  if (matches(137, 80, 78, 71, 13, 10, 26, 10)) return 'png'
  if (matches(255, 216, 255)) return 'jpeg'
  if (matches(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'webp'
  throw new DocumentError('Elige un PDF o una imagen JPG, PNG o WebP. Si usas HEIC, conviértela a JPG.')
}

export function checkPages(count) {
  if (!Number.isInteger(count) || count < 1) throw new DocumentError('El PDF no contiene páginas.')
  if (count > MAX_PAGES) throw new DocumentError('El PDF supera las 12 páginas. Divídelo en archivos más pequeños.')
}

export function checkImage(width, height) {
  if (![width, height].every(n => Number.isFinite(n) && n >= 1 && n <= 12000) || width * height > MAX_PIXELS) {
    throw new DocumentError('La imagen es demasiado grande. Reduce su resolución e inténtalo de nuevo.')
  }
}

export function joinPage(previous, page) {
  const result = [previous, page.trim()].filter(Boolean).join('\n\n')
  if (result.length > MAX_CHARS) {
    throw new DocumentError('El texto supera los 30,000 caracteres. Divide el documento para analizarlo por partes.')
  }
  return result
}

// Respeta los saltos de línea y los espacios definidos por el PDF.
export function pdfText(items) {
  let text = ''
  let last = null
  for (const item of items) {
    if (typeof item.str !== 'string') continue
    if (last && item.str && !/\s$/.test(text) && !/^\s/.test(item.str)) {
      const [,,,, x, y] = item.transform
      const [,,,, px, py] = last.transform
      const size = Math.max(1, last.height || item.height || 10)
      if (Math.abs(y - py) > size * 0.65) text += '\n'
      else if (x - px - last.width > size * 0.12) text += ' '
    }
    text += item.str
    if (item.hasEOL) text += '\n'
    last = item.hasEOL ? null : item
    if (text.length > MAX_CHARS * 2) throw new DocumentError('La página es demasiado larga. Usa un fragmento.')
  }
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}
