import { compare } from '../utils/market.js'
import { formatCurrency } from '../utils/currencyFormatter.js'

export default function MarketComparison({ result }) {
  const ref = compare(result)
  if (!ref) return <p className="rounded-2xl bg-slate-50 p-4 text-sm text-muted">
    Para comparar tu tasa con datos de Banxico, elige un tipo de préstamo y vuelve a calcular.
  </p>
  const max = Math.max(result.annualRate, ref.rate)
  return (
    <section className="rounded-2xl border border-brand/20 bg-white p-5 text-sm text-ink shadow-sm">
      <h3 className="text-lg font-bold text-navy">¿Cómo se compara tu tasa?</h3>
      <p className="mt-1 text-muted">{ref.segment}</p>
      {[
        ['Tu tasa anual', result.annualRate, 'bg-brand'],
        ['Referencia anual', ref.rate, 'bg-teal-ink'],
      ].map(([label, value, color]) => (
        <div key={label} className="mt-4">
          <div className="mb-1 flex flex-wrap justify-between gap-1">
            <span>{label}</span><strong>{value}%</strong>
          </div>
          <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className={'h-full rounded-full ' + color} style={{ width: (value / max * 100) + '%' }} />
          </div>
        </div>
      ))}
      <div className="mt-5 rounded-xl bg-brand/5 p-4 leading-relaxed">
        <p className="font-bold text-brand-700">{ref.points === 0 ? 'Tu tasa coincide con la referencia.' :
          <>Tu tasa está {Math.abs(ref.points)} {Math.abs(ref.points) === 1 ? 'punto porcentual' : 'puntos porcentuales'} por {ref.points > 0 ? 'encima' : 'debajo'} de la referencia.</>}</p>
        <p className="mt-2">Con la tasa de referencia y los mismos monto, plazo y frecuencia, pagarías {formatCurrency(ref.total)} en total.{' '}
          <strong>{ref.pesos === 0 ? 'El total coincide al centavo.' :
            <>Con tu tasa pagarías {formatCurrency(Math.abs(ref.pesos))} {ref.pesos > 0 ? 'más' : 'menos'}.</>}</strong></p>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">Referencia histórica · {ref.method} · {ref.period}.{' '}
        <a href={ref.url} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-700 underline">Ver informe de Banxico (PDF)</a></p>
      <p className="mt-2 text-xs leading-relaxed text-muted">Esta comparación solo cambia la tasa. Excluye comisiones, seguros e impuestos. Revisa el CAT y si los pagos caben en tu presupuesto.</p>
    </section>
  )
}
