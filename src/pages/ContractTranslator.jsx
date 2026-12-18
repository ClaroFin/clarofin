import { useEffect, useRef, useState } from 'react'
import { FileSearch, Sparkles, SearchCheck, RotateCcw, CircleAlert, LoaderCircle, ListChecks } from 'lucide-react'
import PrivacyConsent from '../components/PrivacyConsent.jsx'
import ClauseAlerts from '../components/ClauseAlerts.jsx'
import LocalExplanation from '../components/LocalExplanation.jsx'
import { MAX_CHARS, MIN_CHARS, runLocalAnalysis } from '../utils/analysisGate.js'

/** Pausa breve para que el indicador de procesamiento sea visible. */
const PROCESSING_DELAY_MS = 350

export default function ContractTranslator() {
  const [text, setText] = useState('')
  const [consent, setConsent] = useState(false)
  const [textError, setTextError] = useState('')
  const [consentError, setConsentError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState(null)
  const timerRef = useRef(null)
  const resultRef = useRef(null)
  const textareaRef = useRef(null)
  const consentRef = useRef(null)

  // Evita que quede un temporizador pendiente al salir de la pantalla.
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  // Al terminar, lleva el foco a los resultados (útil con teclado y lector de pantalla).
  useEffect(() => {
    if (result && resultRef.current) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      resultRef.current.focus({ preventScroll: true })
      resultRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    }
  }, [result])

  const handleTextChange = (event) => {
    setText(event.target.value)
    setTextError('')
    setResult(null)
  }

  const handleConsentChange = (value) => {
    setConsent(value)
    if (value) setConsentError('')
  }

  const handleAnalyze = (event) => {
    event.preventDefault()
    if (processing) return

    // La compuerta valida el texto y exige consentimiento explícito.
    const outcome = runLocalAnalysis({ text, consent })
    if (!outcome.ok) {
      setResult(null)
      if (outcome.code === 'no_consent') {
        setTextError('')
        setConsentError(outcome.message)
        consentRef.current?.focus()
      } else {
        setTextError(outcome.message)
        setConsentError(consent ? '' : 'Recuerda aceptar el aviso de privacidad para continuar.')
        textareaRef.current?.focus()
      }
      return
    }

    setTextError('')
    setConsentError('')
    setResult(null)
    setProcessing(true)
    timerRef.current = window.setTimeout(() => {
      setResult(outcome.result)
      setProcessing(false)
    }, PROCESSING_DELAY_MS)
  }

  const handleClear = () => {
    window.clearTimeout(timerRef.current)
    setText('')
    setConsent(false)
    setTextError('')
    setConsentError('')
    setProcessing(false)
    setResult(null)
    textareaRef.current?.focus()
  }

  const length = text.length
  const overLimit = length > MAX_CHARS
  const counterTone = overLimit ? 'text-bad-ink' : 'text-muted'

  return (
    <div>
      <div className="anim-fade-up mb-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-violet-ink">
          <Sparkles size={14} aria-hidden="true" />
          Análisis local · sin enviar tu texto
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
          Traductor de{' '}
          <span className="bg-gradient-to-r from-violet-600 to-brand bg-clip-text text-transparent">
            Letras Chiquitas
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
          Pega una cláusula o un contrato y te señalamos, en palabras sencillas, qué puntos conviene
          revisar y qué preguntar antes de firmar.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* ENTRADA */}
        <form
          onSubmit={handleAnalyze}
          noValidate
          className="anim-fade-up min-w-0 space-y-5 rounded-3xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-7"
          style={{ '--d': '80ms' }}
        >
          <div>
            <label htmlFor="contract-text" className="mb-1.5 block text-sm font-semibold text-ink">
              Texto de la cláusula o contrato
            </label>
            <textarea
              id="contract-text"
              ref={textareaRef}
              value={text}
              onChange={handleTextChange}
              rows={12}
              spellCheck={false}
              autoComplete="off"
              placeholder="Pega aquí el texto. Ejemplo: «El acreditado pagará intereses moratorios por cada día de atraso…»"
              aria-describedby={`contract-counter${textError ? ' contract-text-error' : ''}`}
              aria-invalid={textError ? 'true' : undefined}
              className={`block min-h-56 w-full resize-y rounded-2xl border bg-white p-3.5 text-base leading-relaxed text-ink placeholder:text-slate-500 focus:border-violet-600 ${
                textError ? 'border-bad' : 'border-slate-300'
              }`}
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span id="contract-counter" className={`font-semibold ${counterTone}`}>
                {length.toLocaleString('es-MX')} / {MAX_CHARS.toLocaleString('es-MX')} caracteres
                {length > 0 && length < MIN_CHARS && ` · mínimo ${MIN_CHARS}`}
              </span>
            </div>
            {textError && (
              <p id="contract-text-error" role="alert" className="mt-2 flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-sm text-bad-ink">
                <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{textError}</span>
              </p>
            )}
          </div>

          <PrivacyConsent
            checked={consent}
            onChange={handleConsentChange}
            error={consentError}
            inputRef={consentRef}
          />

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" disabled={processing} className="btn btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-70">
              {processing ? (
                <LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <SearchCheck size={20} aria-hidden="true" />
              )}
              {processing ? 'Analizando…' : 'Analizar texto'}
            </button>
            <button type="button" onClick={handleClear} className="btn btn-secondary">
              <RotateCcw size={18} aria-hidden="true" />
              Limpiar
            </button>
          </div>
        </form>

        {/* RESULTADOS */}
        <div className="min-w-0" aria-live="polite" aria-busy={processing}>
          {processing && (
            <div role="status" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-5 text-sm font-semibold text-ink shadow-[var(--shadow-card)]">
              <LoaderCircle size={22} className="animate-spin text-violet-ink motion-reduce:animate-none" aria-hidden="true" />
              Analizando el texto en tu navegador…
            </div>
          )}

          {!processing && !result && <EmptyState />}

          {!processing && result && (
            <div ref={resultRef} tabIndex={-1} className="anim-fade-up space-y-4 outline-none">
              <h2 className="text-xl font-extrabold text-navy">Resultado del análisis</h2>
              <LocalExplanation result={result} />
              {result.alerts.length > 0 && (
                <>
                  <h2 className="pt-2 text-xl font-extrabold text-navy">Señales detectadas</h2>
                  <ClauseAlerts alerts={result.alerts} />
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="anim-fade-up rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 text-center sm:p-8" style={{ '--d': '160ms' }}>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet/10 text-violet-ink">
        <FileSearch size={28} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-navy">Aquí aparecerá tu análisis</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
        Pega el texto, acepta el aviso de privacidad y pulsa «Analizar texto».
      </p>
      <p className="mx-auto mt-4 flex max-w-sm items-start justify-center gap-2 text-left text-sm text-muted">
        <ListChecks size={18} className="mt-0.5 shrink-0 text-violet-ink" aria-hidden="true" />
        <span>Buscamos intereses, comisiones, penalizaciones, garantías, avales, seguros y más.</span>
      </p>
    </div>
  )
}
