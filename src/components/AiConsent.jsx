import { Send, Eye, UserX, Scale, TriangleAlert, ShieldCheck } from 'lucide-react'

const TERMS_URL = 'https://ai.google.dev/gemini-api/terms'

const NOTICES = [
  {
    icon: Send,
    text: 'Si decides continuar, el texto que veas en la vista previa se enviará a Google (Gemini) a través del servidor de ClaroFin para generar el análisis. ClaroFin no guarda tu texto.',
  },
  {
    icon: Eye,
    text: 'Las condiciones dependen del tipo de cuota de la API de Gemini. En la cuota gratuita, los términos de Google indican que pueden usar el contenido enviado y las respuestas para mejorar sus productos, y que revisores humanos pueden leerlos. Con cuota de pago, Google indica que no los usa para mejorar sus productos. ClaroFin no controla esas condiciones.',
  },
  {
    icon: UserX,
    text: 'Antes de enviar podrás revisar el texto. Ocultamos automáticamente datos personales evidentes, pero es un apoyo de mejor esfuerzo: no garantiza anonimizar. Nombres, direcciones y otros datos pueden quedar. Si estás probando, usa documentos ficticios o anonimizados.',
  },
  {
    icon: TriangleAlert,
    text: 'La IA puede equivocarse, pasar por alto cláusulas importantes o malinterpretar el texto.',
  },
  {
    icon: Scale,
    text: 'El resultado es orientativo y no sustituye la asesoría de un abogado o de un especialista financiero.',
  },
]

/**
 * Consentimiento INDEPENDIENTE para enviar el texto a Google (Gemini).
 * No reutiliza ni sustituye el consentimiento del análisis local. La casilla nunca viene marcada.
 */
export default function AiConsent({ checked, onChange, error, inputRef, id = 'ai-consent' }) {
  const errorId = `${id}-error`
  const noticeId = `${id}-notice`

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-2xl border border-warn/40 bg-warn/10 p-4 sm:p-5">
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-base font-bold text-navy">
        <ShieldCheck size={20} className="text-warn-ink" aria-hidden="true" />
        Autorización para enviar el texto a Google
      </h2>

      <ul id={noticeId} className="mt-3 space-y-2">
        {NOTICES.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
            <Icon size={16} className="mt-0.5 shrink-0 text-warn-ink" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-ink">
        <a
          href={TERMS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand-700 underline underline-offset-2"
        >
          Términos de la API de Gemini (Google)
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      </p>

      <label
        htmlFor={id}
        className={`mt-4 flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3.5 text-sm font-semibold leading-snug text-ink transition-colors hover:bg-slate-50 ${
          error ? 'border-bad' : 'border-line'
        }`}
      >
        <input
          id={id}
          ref={inputRef}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={error ? `${noticeId} ${errorId}` : noticeId}
          aria-invalid={error ? 'true' : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-violet-600"
        />
        <span>
          He leído este aviso y entiendo que, si decido enviarlo, el texto se enviará a Google (Gemini). Esta
          autorización es independiente del análisis local, y antes de cada envío podré revisar el texto y cancelar.
        </span>
      </label>

      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm font-semibold text-bad-ink">
          {error}
        </p>
      )}
    </section>
  )
}
