import { useEffect, useMemo, useRef, useState } from 'react'
import { Send, X, CircleAlert } from 'lucide-react'
import { canSendToAi, describeRedaction, prepareAiPayload } from '../utils/aiGate.js'

/**
 * Vista previa y confirmación explícita ANTES de cada envío a Google.
 * Se monta solo cuando se abre (con una `key` nueva cada vez), así que la confirmación
 * siempre empieza sin marcar. Usa <dialog> nativo: foco atrapado, Esc para cancelar y
 * el foco regresa al botón que lo abrió.
 */
export default function AiPreviewDialog({ text, aiConsent, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  const [redact, setRedact] = useState(true)
  const [confirmed, setConfirmed] = useState(false)

  const prepared = useMemo(() => prepareAiPayload(text, { redact }), [text, redact])
  const gate = canSendToAi({ text: prepared.text, aiConsent, confirmed })
  const redactionSummary = describeRedaction(prepared.found)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // Foco inicial en el título: el diálogo empieza arriba y el lector de pantalla lo anuncia completo.
    titleRef.current?.focus()
  }, [])

  const close = () => {
    const dialog = dialogRef.current
    if (dialog?.open) dialog.close() // devuelve el foco al elemento que abrió el diálogo
  }

  const handleCancel = () => {
    close()
    onCancel()
  }

  const handleConfirm = () => {
    if (!gate.ok) return
    close()
    onConfirm(prepared.text)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-preview-title"
      aria-describedby="ai-preview-desc"
      onCancel={(event) => {
        event.preventDefault()
        handleCancel()
      }}
      className="m-auto max-h-[92vh] w-[min(94vw,44rem)] overflow-y-auto rounded-3xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-navy/60"
    >
      <div className="space-y-4 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="ai-preview-title" ref={titleRef} tabIndex={-1} className="text-xl font-extrabold text-navy outline-none">
              Revisa lo que se enviará a Google
            </h2>
            <p id="ai-preview-desc" className="mt-1 text-sm leading-relaxed text-muted">
              Se enviará únicamente el texto de abajo, tal como aparece. Si algo no debe salir de tu dispositivo,
              cancela, edítalo y vuelve a intentarlo.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Cancelar y cerrar"
            className="rounded-full p-2 text-muted hover:bg-slate-100"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div>
          <label htmlFor="ai-preview-text" className="mb-1.5 block text-sm font-semibold text-ink">
            Texto que se enviará ({prepared.text.length.toLocaleString('es-MX')} caracteres)
          </label>
          <textarea
            id="ai-preview-text"
            readOnly
            value={prepared.text}
            rows={10}
            spellCheck={false}
            className="block max-h-72 min-h-40 w-full resize-y rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm leading-relaxed text-ink"
          />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3.5 text-sm font-semibold leading-snug text-ink hover:bg-slate-50">
          <input
            type="checkbox"
            checked={redact}
            onChange={(event) => {
              setRedact(event.target.checked)
              setConfirmed(false)
            }}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-violet-600"
          />
          <span>
            Ocultar datos personales evidentes (CURP, RFC, correos, teléfonos, números largos)
            <span className="mt-1 block text-xs font-normal text-muted">
              {redact
                ? prepared.total > 0
                  ? `Se ocultaron: ${redactionSummary}. No garantiza anonimizar: revisa el texto.`
                  : 'No encontramos datos evidentes. Aun así, revisa el texto: nombres y direcciones no se ocultan.'
                : 'Desactivado: el texto se enviará sin ocultar datos.'}
            </span>
          </span>
        </label>

        <label
          htmlFor="ai-confirm"
          className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-violet-600/40 bg-violet/5 p-3.5 text-sm font-semibold leading-snug text-ink"
        >
          <input
            id="ai-confirm"
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-violet-600"
          />
          <span>Revisé el texto y autorizo enviarlo ahora a Google (Gemini) para este análisis.</span>
        </label>

        {confirmed && !gate.ok && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-sm text-bad-ink">
            <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{gate.message}</span>
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={handleCancel} className="btn btn-secondary">
            <X size={18} aria-hidden="true" />
            Cancelar, no enviar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!gate.ok}
            className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={18} aria-hidden="true" />
            Enviar a Gemini
          </button>
        </div>
      </div>
    </dialog>
  )
}
