import { ShieldCheck, Lock, TriangleAlert, Scale, UserX } from 'lucide-react'

const NOTICES = [
  {
    icon: Lock,
    text: 'El texto se analiza localmente, en tu navegador, en esta versión. No se envía a Gemini ni a ningún otro servicio externo.',
  },
  {
    icon: TriangleAlert,
    text: 'El análisis automático puede equivocarse o pasar por alto cláusulas importantes.',
  },
  {
    icon: Scale,
    text: 'No sustituye la revisión de un abogado o de un especialista financiero.',
  },
  {
    icon: UserX,
    text: 'Evita pegar información personal innecesaria (nombre, CURP, RFC, teléfonos, números de cuenta o tarjeta).',
  },
]

/**
 * Aviso de privacidad con consentimiento explícito.
 * La casilla nunca viene marcada: el componente es controlado por el padre.
 */
export default function PrivacyConsent({ checked, onChange, error, inputRef, id = 'privacy-consent' }) {
  const errorId = `${id}-error`
  const noticeId = `${id}-notice`

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-violet/25 bg-violet/5 p-4 sm:p-5"
    >
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-base font-bold text-navy">
        <ShieldCheck size={20} className="text-violet-ink" aria-hidden="true" />
        Privacidad y límites del análisis
      </h2>

      <ul id={noticeId} className="mt-3 space-y-2">
        {NOTICES.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
            <Icon size={16} className="mt-0.5 shrink-0 text-violet-ink" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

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
          He leído el aviso y acepto que el texto se analice localmente. Entiendo que el resultado es
          orientativo y no es asesoría legal ni financiera.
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
