import { OctagonAlert, TriangleAlert, Info, MessageCircleQuestion, Quote, ListChecks } from 'lucide-react'

const LEVEL_STYLES = {
  high: {
    icon: OctagonAlert,
    border: 'border-bad/30',
    glow: 'from-bad/10 to-white',
    iconBox: 'bg-bad-ink text-white',
    badge: 'bg-bad-ink text-white',
    title: 'text-bad-ink',
  },
  medium: {
    icon: TriangleAlert,
    border: 'border-warn/40',
    glow: 'from-warn/15 to-white',
    iconBox: 'bg-warn text-navy',
    badge: 'bg-warn-ink text-white',
    title: 'text-warn-ink',
  },
  info: {
    icon: Info,
    border: 'border-brand/20',
    glow: 'from-brand/10 to-white',
    iconBox: 'bg-brand text-white',
    badge: 'bg-brand-700 text-white',
    title: 'text-brand-700',
  },
}

function AlertCard({ alert, index }) {
  const style = LEVEL_STYLES[alert.level]
  const Icon = style.icon

  return (
    <li
      style={{ '--d': `${Math.min(index, 6) * 70}ms` }}
      className={`anim-fade-up relative isolate overflow-hidden rounded-2xl border bg-gradient-to-br p-4 shadow-sm sm:p-5 ${style.border} ${style.glow}`}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.iconBox}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {/* Nivel y categoría en una fila con separación explícita (también en texto copiado y lectores de pantalla) */}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${style.badge}`}>
              {alert.levelLabel}
            </span>{' '}
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-slate-400" />{' '}
            <span className="text-sm font-semibold text-muted">
              <span className="sr-only">Categoría: </span>
              {alert.category}
            </span>
          </p>
          <h3 className={`mt-2 text-lg font-bold leading-snug ${style.title}`}>{alert.title}</h3>
        </div>
      </div>

      <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink">
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
            <Quote size={14} aria-hidden="true" />
            {alert.fragments.length === 1 ? 'Fragmento detectado' : 'Fragmentos detectados'}
          </h4>
          <ul className="mt-1.5 space-y-2">
            {alert.fragments.map((fragment) => (
              <li key={fragment.text}>
                <blockquote className="break-words rounded-xl border-l-4 border-slate-300 bg-white/80 px-3 py-2 text-ink">
                  {fragment.text}
                </blockquote>
                <p className="mt-1 text-xs text-muted">
                  Coincidencia: <span className="font-semibold">«{fragment.matched}»</span>
                  {fragment.figures.length > 0 && (
                    <> · Cifras que aparecen en el fragmento: {fragment.figures.join(', ')}</>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted">Por qué se detectó</h4>
          <p className="mt-1">{alert.why}</p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted">Qué podría significar</h4>
          <p className="mt-1">{alert.meaning}</p>
        </div>

        {alert.levelReasons.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-muted">Por qué este nivel de atención</h4>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {alert.levelReasons.map((reason) => (
                <li key={reason}>
                  {reason.charAt(0).toUpperCase() + reason.slice(1)}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted">
              El nivel indica cuánto conviene aclararlo; no significa que la cláusula sea ilegal o abusiva.
            </p>
          </div>
        )}

        {alert.conditions !== null && (
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <ListChecks size={14} aria-hidden="true" />
              Condiciones que la activan según el texto
            </h4>
            {alert.conditions.length > 0 ? (
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {alert.conditions.map((condition) => (
                  <li key={condition}>{condition}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">{alert.conditionsEmpty}</p>
            )}
          </div>
        )}

        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
            <MessageCircleQuestion size={14} aria-hidden="true" />
            Qué conviene preguntar antes de firmar
          </h4>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {alert.ask.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}

/** Lista de señales detectadas, ordenadas por nivel de atención. */
export default function ClauseAlerts({ alerts }) {
  return (
    <ul className="space-y-4" aria-label="Señales detectadas">
      {alerts.map((alert, index) => (
        <AlertCard key={alert.id} alert={alert} index={index} />
      ))}
    </ul>
  )
}
