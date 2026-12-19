import { BookOpen, CircleHelp, ClipboardList, FileQuestion, ListChecks, Quote, ShieldAlert, Sparkles, TriangleAlert } from 'lucide-react'

const LEVELS = {
  alto: { label: 'Atención alta', badge: 'bg-bad-ink text-white', border: 'border-bad/30' },
  medio: { label: 'Atención media', badge: 'bg-warn-ink text-white', border: 'border-warn/40' },
  bajo: { label: 'Atención baja', badge: 'bg-good-ink text-white', border: 'border-good/30' },
  informativo: { label: 'Informativo', badge: 'bg-brand-700 text-white', border: 'border-brand/20' },
  indeterminado: { label: 'Sin información suficiente', badge: 'bg-slate-600 text-white', border: 'border-line' },
}

const levelOf = (level) => LEVELS[level] ?? LEVELS.informativo

function Card({ icon: Icon, title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-navy">
        <Icon size={20} className="text-violet-ink" aria-hidden="true" />
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Bullets({ items }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>{item}</li>
      ))}
    </ul>
  )
}

function LevelBadge({ level }) {
  const style = levelOf(level)
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${style.badge}`}>
      {style.label}
    </span>
  )
}

/**
 * Resultado del análisis con IA (Gemini). Todo el contenido se muestra como texto plano
 * (React lo escapa): nada de HTML crudo.
 */
export default function AiExplanation({ result, model }) {
  return (
    <div className="space-y-4">
      <div role="note" className="flex items-start gap-2.5 rounded-2xl border border-violet/25 bg-violet/5 p-4 text-sm leading-relaxed text-ink">
        <Sparkles size={18} className="mt-0.5 shrink-0 text-violet-ink" aria-hidden="true" />
        <span>
          Análisis generado por inteligencia artificial{model ? ` (${model})` : ''}. Puede equivocarse o pasar por alto
          cláusulas importantes. Contrasta siempre con el documento original.
        </span>
      </div>

      <section className="rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Resumen sencillo</p>
          <LevelBadge level={result.overallRisk} />
        </div>
        <p className="mt-2 text-base leading-relaxed text-ink">{result.summary}</p>
      </section>

      {result.clauses.length > 0 && (
        <Card icon={ListChecks} title="Explicación de cláusulas">
          <ul className="space-y-3">
            {result.clauses.map((clause, index) => (
              <li key={`${index}-${clause.title}`} className={`rounded-xl border bg-slate-50 p-3.5 ${levelOf(clause.level).border}`}>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <LevelBadge level={clause.level} />
                  {clause.category && <span className="text-sm font-semibold text-muted">{clause.category}</span>}
                </p>
                <h4 className="mt-1.5 text-base font-bold text-navy">{clause.title}</h4>
                {clause.quote && (
                  <blockquote className="mt-2 flex items-start gap-2 border-l-4 border-violet/30 pl-3 text-sm italic text-muted">
                    <Quote size={14} className="mt-1 shrink-0" aria-hidden="true" />
                    <span>{clause.quote}</span>
                  </blockquote>
                )}
                <p className="mt-2 text-sm leading-relaxed text-ink">{clause.explanation}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {result.risks.length > 0 && (
        <Card icon={TriangleAlert} title="Posibles riesgos">
          <ul className="space-y-3">
            {result.risks.map((risk, index) => (
              <li key={`${index}-${risk.title}`} className={`rounded-xl border bg-slate-50 p-3.5 ${levelOf(risk.level).border}`}>
                <p className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={risk.level} />
                  <span className="text-base font-bold text-navy">{risk.title}</span>
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink">{risk.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {result.keyConditions.length > 0 && (
        <Card icon={ClipboardList} title="Condiciones importantes">
          <Bullets items={result.keyConditions} />
        </Card>
      )}

      {result.missingInfo.length > 0 && (
        <Card icon={FileQuestion} title="Información que falta o no es clara">
          <Bullets items={result.missingInfo} />
        </Card>
      )}

      {result.questions.length > 0 && (
        <Card icon={CircleHelp} title="Preguntas para la institución">
          <Bullets items={result.questions} />
        </Card>
      )}

      {result.glossary.length > 0 && (
        <Card icon={BookOpen} title="Términos financieros">
          <dl className="space-y-3">
            {result.glossary.map((item, index) => (
              <div key={`${index}-${item.term}`} className="rounded-xl bg-slate-50 p-3">
                <dt className="text-sm font-bold text-navy">{item.term}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-ink">{item.definition}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <div role="note" className="rounded-2xl border border-warn/40 bg-warn/10 p-4 text-sm leading-relaxed text-ink sm:p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-warn-ink">
          <ShieldAlert size={20} aria-hidden="true" />
          Importante
        </h3>
        <p className="mt-2">
          Esta explicación es orientativa y no sustituye la asesoría de un abogado o de un especialista financiero. No
          determina si una cláusula es legal o ilegal. Antes de firmar, resuelve tus dudas con la institución y lee el
          documento completo.
        </p>
      </div>
    </div>
  )
}
