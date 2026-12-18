import { BookOpen, CircleCheck, ListChecks, ShieldAlert } from 'lucide-react'

const OVERALL = {
  high: 'bg-bad-ink text-white',
  medium: 'bg-warn-ink text-white',
  info: 'bg-brand-700 text-white',
}

const GENERAL_QUESTIONS = [
  '¿Cuál es el monto total que pagaré al final y cuál es el CAT?',
  '¿Qué comisiones, seguros u otros cargos existen y cuándo se cobran?',
  '¿Qué pasa si me atraso o dejo de pagar?',
  '¿Puedo pagar antes de tiempo o cancelar, y cuesta algo?',
]

/**
 * Explicación generada por reglas locales (NO es inteligencia artificial).
 * Muestra resumen, términos a entender y limitaciones.
 */
export function SummaryCard({ result }) {
  const { summary, overallLevel, noSignals } = result
  const Icon = noSignals ? ShieldAlert : CircleCheck

  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            overallLevel ? OVERALL[overallLevel] : 'bg-slate-200 text-navy'
          }`}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Resumen general</p>
          <p className="mt-0.5 text-base font-bold text-navy">{summary.headline}</p>
        </div>
      </div>

      {!noSignals && (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-bad/10 p-2.5">
            <dt className="text-[11px] font-bold uppercase text-bad-ink">Alta</dt>
            <dd className="text-xl font-extrabold text-bad-ink">{summary.counts.high}</dd>
          </div>
          <div className="rounded-xl bg-warn/15 p-2.5">
            <dt className="text-[11px] font-bold uppercase text-warn-ink">Media</dt>
            <dd className="text-xl font-extrabold text-warn-ink">{summary.counts.medium}</dd>
          </div>
          <div className="rounded-xl bg-brand/10 p-2.5">
            <dt className="text-[11px] font-bold uppercase text-brand-700">Informativa</dt>
            <dd className="text-xl font-extrabold text-brand-700">{summary.counts.info}</dd>
          </div>
        </dl>
      )}

      {summary.notes.length > 0 && (
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
          {summary.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function NoSignals() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-navy">
        <ListChecks size={20} className="text-violet-ink" aria-hidden="true" />
        Qué revisar de todos modos
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-ink">
        Pega el contrato completo si es posible, o las secciones de costos, pagos, penalizaciones y
        terminación. Estas son preguntas generales que conviene hacer siempre:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink">
        {GENERAL_QUESTIONS.map((question) => (
          <li key={question}>{question}</li>
        ))}
      </ul>
    </div>
  )
}

export function GlossaryList({ terms }) {
  if (terms.length === 0) return null
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-navy">
        <BookOpen size={20} className="text-violet-ink" aria-hidden="true" />
        Términos que conviene entender
      </h3>
      <dl className="mt-3 space-y-3">
        {terms.map((item) => (
          <div key={item.term} className="rounded-xl bg-slate-50 p-3">
            <dt className="text-sm font-bold text-navy">{item.term}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-ink">{item.definition}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function Limitations() {
  return (
    <div role="note" className="rounded-2xl border border-warn/40 bg-warn/10 p-4 text-sm leading-relaxed text-ink sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-warn-ink">
        <ShieldAlert size={20} aria-hidden="true" />
        Limitaciones de este análisis
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Es un análisis local por reglas y palabras clave. No es inteligencia artificial ni lectura jurídica.</li>
        <li>Puede detectar señales que en tu caso no sean un problema, y puede no detectar otras que sí importan.</li>
        <li>No conoce el resto del contrato, sus anexos ni la ley aplicable, que podrían cambiar el significado.</li>
        <li>No determina si una cláusula es legal, ilegal o abusiva, ni sustituye a un abogado o especialista financiero.</li>
      </ul>
    </div>
  )
}

/** Conjunto completo de explicación local. */
export default function LocalExplanation({ result }) {
  return (
    <div className="space-y-4">
      <SummaryCard result={result} />
      {result.noSignals && <NoSignals />}
      <GlossaryList terms={result.glossary} />
      <Limitations />
    </div>
  )
}
