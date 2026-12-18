import { ShieldCheck, TriangleAlert, OctagonAlert } from 'lucide-react'
import { COST_THRESHOLDS } from '../utils/loanCalculations.js'
import { formatPercent } from '../utils/currencyFormatter.js'

const LEVELS = {
  low: {
    icon: ShieldCheck,
    badge: 'Riesgo bajo',
    title: 'Costo relativamente bajo',
    text: 'Los intereses son una parte pequeña de lo que pedirías prestado. Aun así, confirma el CAT y las comisiones antes de aceptar.',
    border: 'border-good/30',
    glow: 'from-good/10 to-white',
    iconBox: 'bg-good text-white',
    badgeClass: 'bg-good-ink text-white',
    title_class: 'text-good-ink',
  },
  medium: {
    icon: TriangleAlert,
    badge: 'Riesgo medio',
    title: 'Revisa cuánto terminarás pagando',
    text: 'Los intereses ya representan una parte importante del préstamo. Compara con otras opciones y valora si un plazo menor te conviene.',
    border: 'border-warn/40',
    glow: 'from-warn/15 to-white',
    iconBox: 'bg-warn text-navy',
    badgeClass: 'bg-warn-ink text-white',
    title_class: 'text-warn-ink',
  },
  high: {
    icon: OctagonAlert,
    badge: 'Riesgo alto',
    title: 'El costo del préstamo es elevado',
    text: 'Pagarías mucho más de lo que recibes. Compara el CAT con otras ofertas y piensa si realmente necesitas este crédito.',
    border: 'border-bad/30',
    glow: 'from-bad/10 to-white',
    iconBox: 'bg-bad-ink text-white',
    badgeClass: 'bg-bad-ink text-white',
    title_class: 'text-bad-ink',
  },
}

/** El medidor llega hasta 1.5× el umbral rojo; más allá, el marcador se queda al final. */
const GAUGE_MAX = COST_THRESHOLDS.medium * 1.5

export default function RiskAlert({ level, interestPercent }) {
  const config = LEVELS[level]
  const Icon = config.icon
  const markerPosition = Math.min(Math.max(interestPercent / GAUGE_MAX, 0), 1) * 100

  return (
    <div
      className={`relative isolate overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors duration-500 sm:p-5 ${config.border}`}
      role="status"
    >
      {/* Fondos degradados superpuestos: un degradado no se puede interpolar,
          así que se hace fundido cruzado con opacity (barato y sin saltos). */}
      {Object.entries(LEVELS).map(([key, item]) => (
        <div
          key={key}
          aria-hidden="true"
          className={`absolute inset-0 -z-10 bg-gradient-to-br transition-opacity duration-500 ${item.glow} ${
            key === level ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      <div className="flex items-start gap-3">
        {/* key: el icono "aparece" con un pequeño pop cuando cambia el nivel */}
        <span
          key={level}
          className={`anim-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${config.iconBox}`}
        >
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide transition-colors duration-500 ${config.badgeClass}`}
          >
            {config.badge}
          </span>
          <p className={`mt-1 text-base font-bold transition-colors duration-500 ${config.title_class}`}>
            {config.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink">
            Los intereses equivalen a <strong>{formatPercent(interestPercent)}</strong> del capital.{' '}
            {config.text}
          </p>
        </div>
      </div>

      {/* Medidor visual de riesgo (decorativo: el texto de arriba ya dice lo mismo) */}
      <div className="mt-5 px-1" aria-hidden="true">
        <div className="relative">
          <div className="flex h-3 overflow-hidden rounded-full">
            <div className="anim-grow h-full flex-1 bg-good" style={{ '--d': '300ms' }} />
            <div className="anim-grow h-full flex-1 bg-warn" style={{ '--d': '420ms' }} />
            <div className="anim-grow h-full flex-1 bg-bad" style={{ '--d': '540ms' }} />
          </div>
          <span
            className="anim-marker absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-navy shadow-md transition-[left] duration-700 ease-out"
            style={{ left: `${markerPosition}%`, '--d': '650ms' }}
          />
        </div>
        <div className="relative mt-2 h-4 text-[11px] font-semibold text-muted">
          <span className="absolute left-0">0%</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${(COST_THRESHOLDS.low / GAUGE_MAX) * 100}%` }}>
            {COST_THRESHOLDS.low}%
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: `${(COST_THRESHOLDS.medium / GAUGE_MAX) * 100}%` }}>
            {COST_THRESHOLDS.medium}%
          </span>
          <span className="absolute right-0">+</span>
        </div>
      </div>

      <p className="mt-3 border-t border-black/5 pt-3 text-xs leading-relaxed text-muted">
        Umbrales educativos internos de ClaroFin: verde hasta {COST_THRESHOLDS.low}%, amarillo hasta{' '}
        {COST_THRESHOLDS.medium}% y rojo por encima. No son límites legales ni indican que una
        institución cometa abusos.
      </p>
    </div>
  )
}
