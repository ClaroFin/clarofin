import { useEffect, useRef, useState } from 'react'
import { FileSearch, Sparkles, SearchCheck, RotateCcw, CircleAlert, LoaderCircle, ListChecks, Send, Laptop, RefreshCw, X } from 'lucide-react'
import PrivacyConsent from '../components/PrivacyConsent.jsx'
import ClauseAlerts from '../components/ClauseAlerts.jsx'
import LocalExplanation from '../components/LocalExplanation.jsx'
import DocumentImport from '../components/DocumentImport.jsx'
import ModeSelector from '../components/ModeSelector.jsx'
import AiConsent from '../components/AiConsent.jsx'
import AiPreviewDialog from '../components/AiPreviewDialog.jsx'
import AiExplanation from '../components/AiExplanation.jsx'
import { MAX_CHARS, MIN_CHARS, runLocalAnalysis } from '../utils/analysisGate.js'
import { checkAiReadiness } from '../utils/aiGate.js'
import { requestAiExplanation } from '../utils/aiClient.js'

/** Pausa breve para que el indicador de procesamiento sea visible. */
const PROCESSING_DELAY_MS = 350

export default function ContractTranslator() {
  const [importBusy, setImportBusy] = useState(false)
  const [importKey, setImportKey] = useState(0)
  const [text, setText] = useState('')
  const [consent, setConsent] = useState(false)
  const [textError, setTextError] = useState('')
  const [consentError, setConsentError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState(null)

  // Análisis con IA: consentimiento propio, independiente del consentimiento local.
  const [mode, setMode] = useState('local')
  const [aiConsent, setAiConsent] = useState(false)
  const [aiConsentError, setAiConsentError] = useState('')
  const [aiStatus, setAiStatus] = useState('idle') // idle | loading | error
  const [aiResult, setAiResult] = useState(null)
  const [aiError, setAiError] = useState('')
  const [previewKey, setPreviewKey] = useState(0) // 0 = vista previa cerrada
  const timerRef = useRef(null)
  const abortRef = useRef(null)
  const resultRef = useRef(null)
  const textareaRef = useRef(null)
  const consentRef = useRef(null)
  const aiConsentRef = useRef(null)

  // Evita que quede un temporizador o una consulta pendiente al salir de la pantalla.
  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current)
      abortRef.current?.abort()
    },
    [],
  )

  // Al terminar, lleva el foco a los resultados (útil con teclado y lector de pantalla).
  const shownResult = mode === 'ai' ? aiResult : result
  useEffect(() => {
    if (shownResult && resultRef.current) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      resultRef.current.focus({ preventScroll: true })
      resultRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    }
  }, [shownResult])

  const handleTextChange = (event) => {
    setText(event.target.value)
    setTextError('')
    setResult(null)
    setAiResult(null)
    setAiError('')
    if (aiStatus === 'error') setAiStatus('idle')
  }

  const handleConsentChange = (value) => {
    setConsent(value)
    if (value) setConsentError('')
  }

  const handleAiConsentChange = (value) => {
    setAiConsent(value)
    if (value) setAiConsentError('')
  }

  const cancelAiRequest = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setAiStatus('idle')
  }

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return
    if (aiStatus === 'loading') cancelAiRequest()
    window.clearTimeout(timerRef.current)
    setProcessing(false)
    setPreviewKey(0)
    setAiError('')
    if (aiStatus === 'error') setAiStatus('idle')
    setMode(nextMode)
  }

  // Paso 1 del análisis con IA: valida y abre la vista previa. NO envía nada todavía.
  const handleAiPrepare = () => {
    if (importBusy || aiStatus === 'loading') return
    const readiness = checkAiReadiness({ text, aiConsent })
    if (!readiness.ok) {
      if (readiness.code === 'no_ai_consent') {
        setTextError('')
        setAiConsentError(readiness.message)
        aiConsentRef.current?.focus()
      } else {
        setTextError(readiness.message)
        setAiConsentError(aiConsent ? '' : 'Recuerda autorizar el envío a Google para usar el análisis con IA.')
        textareaRef.current?.focus()
      }
      return
    }
    setTextError('')
    setAiConsentError('')
    setAiError('')
    setPreviewKey((value) => value + 1)
  }

  // Paso 2: el usuario revisó la vista previa y confirmó este envío.
  const handleAiConfirm = async (preparedText) => {
    setPreviewKey(0)
    setAiResult(null)
    setAiError('')
    setAiStatus('loading')
    const controller = new AbortController()
    abortRef.current = controller
    const outcome = await requestAiExplanation({
      text: preparedText,
      aiConsent,
      confirmed: true,
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    abortRef.current = null
    if (outcome.ok) {
      setAiResult({ data: outcome.result, model: outcome.model })
      setAiStatus('idle')
    } else {
      setAiError(outcome.message)
      setAiStatus('error')
    }
  }

  // El texto NO se pierde: se conserva en el cuadro y se vuelve a la modalidad local.
  const handleBackToLocal = () => {
    setAiError('')
    setAiStatus('idle')
    setMode('local')
    textareaRef.current?.focus()
  }

  const handleAnalyze = (event) => {
    event.preventDefault()
    if (importBusy) return
    if (mode === 'ai') {
      handleAiPrepare()
      return
    }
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
    setImportKey(value => value + 1)
    setImportBusy(false)
    window.clearTimeout(timerRef.current)
    abortRef.current?.abort()
    abortRef.current = null
    setAiConsent(false)
    setAiConsentError('')
    setAiStatus('idle')
    setAiResult(null)
    setAiError('')
    setPreviewKey(0)
    setText('')
    setConsent(false)
    setTextError('')
    setConsentError('')
    setProcessing(false)
    setResult(null)
    textareaRef.current?.focus()
  }

  const useDocumentText = value => {
    handleClear()
    setText(value)
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const length = text.length
  const overLimit = length > MAX_CHARS
  const counterTone = overLimit ? 'text-bad-ink' : 'text-muted'
  const aiMode = mode === 'ai'
  const aiLoading = aiStatus === 'loading'

  return (
    <div>
      <div className="anim-fade-up mb-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-violet-ink">
          <Sparkles size={14} aria-hidden="true" />
          {aiMode ? 'Análisis con IA · solo con tu autorización' : 'Análisis local · sin enviar tu texto'}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
          Traductor de{' '}
          <span className="bg-gradient-to-r from-violet-600 to-brand bg-clip-text text-transparent">
            Letras Chiquitas
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
          Pega el texto o elige un PDF o una foto. Te explicamos qué revisar y qué preguntar antes de firmar.
        </p>
      </div>

      <ModeSelector disabled={importBusy} mode={mode} onChange={handleModeChange} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* ENTRADA */}
        <form
          onSubmit={handleAnalyze}
          noValidate
          className="anim-fade-up min-w-0 space-y-5 rounded-3xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-7"
          style={{ '--d': '80ms' }}
        >
          <DocumentImport key={importKey} disabled={processing || aiLoading} hasText={!!text}
            onBusy={setImportBusy} onUse={useDocumentText} />
          <div>
            <label htmlFor="contract-text" className="mb-1.5 block text-sm font-semibold text-ink">
              Texto de la cláusula o contrato
            </label>
            <textarea
              id="contract-text"
              ref={textareaRef}
              value={text}
              readOnly={importBusy || aiLoading || processing}
              onChange={handleTextChange}
              rows={8}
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

          {aiMode ? (
            <AiConsent
              checked={aiConsent}
              onChange={handleAiConsentChange}
              error={aiConsentError}
              inputRef={aiConsentRef}
            />
          ) : (
            <PrivacyConsent
              checked={consent}
              onChange={handleConsentChange}
              error={consentError}
              inputRef={consentRef}
            />
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            {aiMode ? (
              <button type="submit" disabled={aiLoading || importBusy} className="btn btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-70">
                {aiLoading ? (
                  <LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <Send size={20} aria-hidden="true" />
                )}
                {aiLoading ? 'Consultando a Gemini…' : 'Revisar y enviar a Gemini'}
              </button>
            ) : (
              <button type="submit" disabled={processing || importBusy} className="btn btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-70">
                {processing ? (
                  <LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <SearchCheck size={20} aria-hidden="true" />
                )}
                {processing ? 'Analizando…' : 'Analizar texto'}
              </button>
            )}
            <button type="button" onClick={handleClear} className="btn btn-secondary">
              <RotateCcw size={18} aria-hidden="true" />
              Limpiar
            </button>
          </div>
        </form>

        {/* RESULTADOS */}
        <div className="min-w-0" aria-live="polite" aria-busy={processing || aiLoading}>
          {aiMode ? (
            <>
              {aiLoading && (
                <div role="status" className="space-y-3 rounded-2xl border border-line bg-white p-5 text-sm font-semibold text-ink shadow-[var(--shadow-card)]">
                  <p className="flex items-center gap-3">
                    <LoaderCircle size={22} className="animate-spin text-violet-ink motion-reduce:animate-none" aria-hidden="true" />
                    Consultando a Gemini… puede tardar unos segundos.
                  </p>
                  <button type="button" onClick={cancelAiRequest} className="btn btn-secondary">
                    <X size={18} aria-hidden="true" />
                    Cancelar consulta
                  </button>
                </div>
              )}

              {!aiLoading && aiStatus === 'error' && (
                <div role="alert" className="anim-fade-up space-y-4 rounded-2xl border border-bad/30 bg-bad/10 p-5">
                  <p className="flex items-start gap-2 text-sm font-semibold text-bad-ink">
                    <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{aiError}</span>
                  </p>
                  <p className="text-sm text-ink">Tu texto sigue en el cuadro: no se perdió nada.</p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={handleBackToLocal} className="btn btn-primary">
                      <Laptop size={18} aria-hidden="true" />
                      Volver al análisis local
                    </button>
                    <button type="button" onClick={handleAiPrepare} className="btn btn-secondary">
                      <RefreshCw size={18} aria-hidden="true" />
                      Reintentar con IA
                    </button>
                  </div>
                </div>
              )}

              {!aiLoading && aiStatus !== 'error' && !aiResult && <EmptyState ai />}

              {!aiLoading && aiResult && (
                <div ref={resultRef} tabIndex={-1} className="anim-fade-up space-y-4 outline-none">
                  <h2 className="text-xl font-extrabold text-navy">Resultado del análisis con IA</h2>
                  <AiExplanation result={aiResult.data} model={aiResult.model} />
                </div>
              )}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>

      {previewKey > 0 && (
        <AiPreviewDialog
          key={previewKey}
          text={text}
          aiConsent={aiConsent}
          onCancel={() => setPreviewKey(0)}
          onConfirm={handleAiConfirm}
        />
      )}
    </div>
  )
}

function EmptyState({ ai = false }) {
  return (
    <div className="anim-fade-up rounded-3xl border border-dashed border-slate-300 bg-white/70 p-6 text-center sm:p-8" style={{ '--d': '160ms' }}>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet/10 text-violet-ink">
        <FileSearch size={28} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-navy">Aquí aparecerá tu análisis</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
        {ai
          ? 'Revisa el texto, autoriza el envío a Google y pulsa «Revisar y enviar a Gemini». Antes de enviar verás el texto y podrás cancelar.'
          : 'Revisa el texto, acepta el aviso de privacidad y pulsa «Analizar texto».'}
      </p>
      <p className="mx-auto mt-4 flex max-w-sm items-start justify-center gap-2 text-left text-sm text-muted">
        <ListChecks size={18} className="mt-0.5 shrink-0 text-violet-ink" aria-hidden="true" />
        <span>Buscamos intereses, comisiones, penalizaciones, garantías, avales, seguros y más.</span>
      </p>
    </div>
  )
}
