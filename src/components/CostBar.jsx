import { formatCurrency, formatPercent } from '../utils/currencyFormatter.js'

const INTEREST_COLOR = {
  neutral: 'bg-violet-600',
  low: 'bg-good',
  medium: 'bg-warn',
  high: 'bg-bad',
}

export default function CostBar({ principal, interest, principalShare, interestShare, level }) {
  const interestColor = INTEREST_COLOR[level]

  return (
    <div>
      <div
        role="img"
        aria-label={`Del total que pagarás, ${formatPercent(principalShare)} es capital y ${formatPercent(
          interestShare,
        )} son intereses.`}
        className="flex h-5 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="anim-grow h-full rounded-l-full bg-gradient-to-r from-brand-600 to-brand transition-[width] duration-700 ease-out"
          style={{ width: `${principalShare}%` }}
        />
        <div
          className={`anim-grow h-full rounded-r-full transition-[width,background-color] duration-700 ease-out ${interestColor}`}
          style={{ width: `${interestShare}%`, '--d': '350ms' }}
        />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="flex items-center gap-2 text-sm text-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
            Capital original
          </dt>
          <dd className="mt-0.5 text-base font-bold text-ink">{formatCurrency(principal)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-sm text-muted">
            <span className={`h-2.5 w-2.5 rounded-full transition-colors duration-500 ${interestColor}`} aria-hidden="true" />
            Intereses totales
          </dt>
          <dd className="mt-0.5 text-base font-bold text-ink">{formatCurrency(interest)}</dd>
        </div>
      </dl>
    </div>
  )
}
