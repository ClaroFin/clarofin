import { useEffect, useMemo, useRef, useState } from 'react'
import { Send, X, CircleAlert, LockKeyhole } from 'lucide-react'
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
  const [confirmed, setConfirmed] = useState(false)

  const prepared = useMemo(() => prepareAiPayload(text), [text])
  const gate = canSendToAi({ text: prepared.text, aiConsent, confirmed })
  const blocked = !gate.ok && gate.code !== 'not_confirmed'
  const privacyBlocked = blocked && gate.code === 'privacy_blocked'
  const status = blocked
    ? {
        title: privacyBlocked ? 'Envío bloqueado por privacidad' : 'Revisa el texto antes de enviar',
        style: 'border-bad/30 bg-bad/10 text-bad-ink',
        message: gate.message,
      }
    : prepared.total
      ? {
          title: 'Datos personales ocultados',
          style: 'border-brand/25 bg-brand/10 text-brand-700',
          message: describeRedaction(prepared.found),
        }
      : {
          title: 'Protección de datos activada',
          style: 'border-teal/25 bg-teal/10 text-teal-ink',
          message: 'El filtro no detectó datos personales evidentes.',
        }
  const StatusIcon = blocked ? CircleAlert : LockKeyhole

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
              {blocked ? 'Revisa el texto' : 'Revisa lo que se enviará a Google'}
            </h2>
            <p id="ai-preview-desc" className="mt-1 text-sm leading-relaxed text-muted">
              {blocked ? 'El envío está deshabilitado. El texto sigue en tu dispositivo.' :
                'Solo se enviará el texto que aparece abajo si lo autorizas. Para editarlo, cancela y vuelve al original.'}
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
            {blocked ? 'Vista previa' : 'Texto que se enviará'} ({prepared.text.length.toLocaleString('es-MX')} caracteres)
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

        <div role={blocked ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${status.style}`}>
          <StatusIcon size={19} className="shrink-0" aria-hidden="true" />
          <div>
            <strong>{status.title}</strong>
            <p className="mt-1 text-ink">{status.message}</p>
            {!blocked && (
              <p className="mt-1 text-muted">El filtro puede pasar por alto nombres, domicilios u otros datos. Revisa que el texto no contenga información personal, sensible ni confidencial.</p>
            )}
          </div>
        </div>

        <label
          htmlFor="ai-confirm"
          className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-violet-600/40 bg-violet/5 p-3.5 text-sm font-semibold leading-snug text-ink"
        >
          <input
            id="ai-confirm"
            type="checkbox"
            disabled={blocked}
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-violet-600"
          />
          <span>Revisé el texto, confirmé que no contiene información personal, sensible ni confidencial y autorizo este envío a Google (Gemini).</span>
        </label>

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
