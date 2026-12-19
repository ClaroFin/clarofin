import { useEffect, useRef, useState } from 'react'
import { FileUp, LoaderCircle, ScanText, ShieldCheck, X } from 'lucide-react'
import { ACCEPT, DocumentError } from '../utils/documentRules.js'
import { readDocument } from '../utils/readDocument.js'

export default function DocumentImport({ disabled, hasText, onBusy, onUse }) {
  const picker = useRef(null)
  const job = useRef(null)
  const preview = useRef(null)
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const [forceOcr, setForceOcr] = useState(false)
  const [dragging, setDragging] = useState(false)
  const locked = disabled || !!status || !!pending

  useEffect(() => () => job.current?.abort(), [])

  useEffect(() => {
    if (pending) preview.current?.focus()
  }, [pending])

  function cancel() {
    job.current?.abort()
    job.current = null
    setStatus('')
    setError('')
    setPending(null)
    onBusy(false)
  }

  async function choose(files) {
    if (locked || !files?.length) return
    setError('')
    if (files.length !== 1) {
      setError('Elige un solo archivo a la vez.')
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    job.current = controller
    onBusy(true)
    const report = value => { if (!signal.aborted) setStatus(value) }
    report('Abriendo el archivo…')
    const timeout = window.setTimeout(() => {
      if (signal.aborted) return
      cancel()
      setError('La lectura tardó demasiado. Prueba con menos páginas o una foto más pequeña.')
    }, 180000)
    signal.addEventListener('abort', () => window.clearTimeout(timeout), { once: true })
    try {
      const result = await readDocument(files[0], { signal, report, forceOcr })
      if (!signal.aborted) setPending(result)
    } catch (err) {
      if (signal.aborted) return
      onBusy(false)
      setError(err instanceof DocumentError ? err.message : 'No pudimos abrir el archivo. Puedes pegar el texto manualmente.')
    } finally {
      window.clearTimeout(timeout)
      if (job.current === controller) {
        job.current = null
        setStatus('')
      }
    }
  }

  return (
    <section aria-label="Importar documento" className="min-w-0 space-y-2">
      <input ref={picker} type="file" className="hidden" accept={ACCEPT} disabled={locked}
        onChange={event => { void choose(Array.from(event.target.files)); event.target.value = '' }} />
      {!status && !pending && (
        <>
          <button type="button" disabled={disabled} onClick={() => picker.current?.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); void choose(event.dataTransfer.files) }}
            className={'flex w-full items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-4 text-left transition-colors disabled:opacity-50 ' +
              (dragging ? 'border-violet-600 bg-violet/15' : 'border-violet/40 bg-violet/5 hover:bg-violet/10')}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <FileUp size={21} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold text-violet-ink">Elegir PDF o imagen</span>
              <span className="block text-xs leading-5 text-muted">PDF, JPG, PNG o WebP · 10 MB · hasta 12 páginas</span>
            </span>
          </button>
          <p className="flex items-start gap-1.5 text-xs leading-5 text-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-ink" aria-hidden="true" />
            El archivo se lee en tu dispositivo. Solo se envía texto a Google si lo autorizas.
          </p>
          <label className="flex items-start gap-2 text-xs leading-5 text-muted">
            <input type="checkbox" disabled={disabled} className="mt-0.5 size-4 shrink-0 accent-violet-600"
              checked={forceOcr} onChange={event => setForceOcr(event.target.checked)} />
            Leer todo el PDF como imagen si faltan fragmentos
          </label>
        </>
      )}
      {status && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-violet/5 p-3">
          <p role="status" className="flex items-center gap-2 text-sm font-semibold text-violet-ink">
            <LoaderCircle size={18} className="shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />{status}
          </p>
          <button type="button" onClick={cancel} className="rounded-lg p-2 text-sm font-bold text-ink">Cancelar</button>
        </div>
      )}
      {pending && (
        <div className="space-y-3 rounded-2xl border border-violet/30 bg-violet/5 p-4">
          <p role="status" className="flex items-center gap-2 font-bold text-violet-ink">
            <ScanText size={20} aria-hidden="true" /> Revisa el texto extraído
          </p>
          <p className="text-sm text-muted">
            {pending.pages === 1 ? '1 página' : pending.pages + ' páginas'} · {pending.text.length.toLocaleString('es-MX')} caracteres.
            {pending.scans > 0 && ' Se usó reconocimiento de texto (OCR).'} Compara montos, tasas y fechas con el original. Podrían faltar fragmentos.
          </p>
          {pending.empty.length > 0 && <p role="alert" className="text-sm font-bold text-warn-ink">Páginas sin texto detectado: {pending.empty.join(', ')}.</p>}
          <textarea ref={preview} readOnly rows={6} aria-label="Vista previa del archivo" value={pending.text}
            className="block w-full rounded-xl border border-line bg-white p-3 text-base text-ink" />
          <p className="text-xs leading-5 text-muted">Podrás editar el texto antes de analizarlo.{hasText && ' Si lo reemplazas, se borrará el texto anterior.'}</p>
          <div className="flex scroll-mb-28 flex-wrap items-center gap-2">
            <button type="button" className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white"
              onClick={() => { const value = pending.text; cancel(); onUse(value) }}>
              {hasText ? 'Reemplazar texto' : 'Usar texto'}
            </button>
            <button type="button" onClick={cancel} className="inline-flex items-center gap-1 rounded-xl px-3 py-3 text-sm font-semibold text-ink">
              <X size={16} aria-hidden="true" /> Cancelar
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="rounded-xl bg-bad/10 p-3 text-sm text-bad-ink">{error}</p>}
    </section>
  )
}
