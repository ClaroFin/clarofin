import { useEffect, useRef, useState } from 'react'
import {
  Calculator,
  RotateCcw,
  Info,
  Percent,
  Receipt,
  FileCheck2,
  TriangleAlert,
  CircleAlert,
  Wallet,
  TrendingUp,
  Coins,
  Sparkles,
} from 'lucide-react'
import NumberField from '../components/NumberField.jsx'
import CostBar from '../components/CostBar.jsx'
import { products } from '../utils/market.js'
import MarketComparison from '../components/RiskAlert.jsx'
import AnimatedNumber from '../components/AnimatedNumber.jsx'
import { FREQUENCIES, sanitizeNumericInput, simulateLoan } from '../utils/loanCalculations.js'
import { formatCurrency, formatInteger, formatPercent } from '../utils/currencyFormatter.js'

const EMPTY_FORM = { type: 'other', amount: '', rate: '', months: '', frequency: 'monthly' }
const FIELD_ORDER = ['amount', 'rate', 'months']

const EDUCATION = [
  {
    icon: Percent,
    tone: 'bg-brand/10 text-brand',
    title: 'La tasa no es el costo total',
    text: 'La tasa de interés es solo una parte. Dos préstamos con la misma tasa pueden costar distinto.',
  },
  {
    icon: Receipt,
    tone: 'bg-violet/10 text-violet-ink',
    title: 'El CAT incluye más costos',
    text: 'El Costo Anual Total (CAT) puede sumar comisiones, seguros y otros cargos además de los intereses.',
  },
  {
    icon: FileCheck2,
    tone: 'bg-teal/10 text-teal-ink',
    title: 'Compara y revisa el contrato',
    text: 'Compara el CAT de varias ofertas y lee las condiciones del contrato antes de aceptar.',
  },
]

export default function LoanSimulator() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [result, setResult] = useState(null)
  const resultRef = useRef(null)

  // Al calcular, lleva la vista a los resultados (útil en celulares).
  useEffect(() => {
    if (result && resultRef.current && window.innerWidth < 1024) {
      resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [result])

  const updateField = (field) => (value) => {
    const next = ['frequency', 'type'].includes(field) ? value : sanitizeNumericInput(value)
    setResult(null)
    setForm((prev) => ({ ...prev, [field]: next }))
    setErrors((prev) => ({ ...prev, [field]: undefined, form: undefined }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const outcome = simulateLoan(form)

    if (!outcome.ok) {
      setErrors(outcome.errors)
      setResult(null)
      const firstInvalid = FIELD_ORDER.find((field) => outcome.errors[field])
      if (firstInvalid) document.getElementById(`field-${firstInvalid}`)?.focus()
      return
    }

    setErrors({})
    setResult({ ...outcome.result, type: form.type })
  }

  const handleReset = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setResult(null)
    document.getElementById('field-amount')?.focus()
  }

  const hasErrors = Object.values(errors).some(Boolean)
  const frequency = result ? FREQUENCIES[result.frequency] : null

  return (
    <div>
      <div className="anim-fade-up mb-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
          <Sparkles size={14} aria-hidden="true" />
          Herramienta gratuita
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
          Simulador de <span className="bg-gradient-to-r from-brand to-violet-600 bg-clip-text text-transparent">Préstamo Real</span>
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
          Descubre cuánto pagarás realmente por un préstamo: el pago de cada periodo, el total y
          cuánto se va en intereses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* FORMULARIO */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="anim-fade-up min-w-0 rounded-3xl border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-7"
          style={{ '--d': '80ms' }}
        >
          <div className="space-y-5">
            <label className="block text-sm font-semibold text-ink">
              Tipo de préstamo
              <select value={form.type} onChange={e => updateField('type')(e.target.value)}
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3 text-base font-normal text-navy focus:border-brand">
                {Object.entries(products).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <span className="mt-1 block text-xs font-normal text-muted">Elige una categoría para comparar tu tasa con Banxico.</span>
            </label>
            <NumberField
              id="field-amount"
              label="Monto del préstamo"
              prefix="$"
              suffix="MXN"
              placeholder="10,000"
              value={form.amount}
              onChange={updateField('amount')}
              error={errors.amount}
            />
            <NumberField
              id="field-rate"
              label="Tasa de interés anual"
              suffix="%"
              placeholder="36"
              value={form.rate}
              onChange={updateField('rate')}
              error={errors.rate}
              hint="Usa la tasa anual ordinaria, no el CAT. Sin intereses, escribe 0."
            />
            <NumberField
              id="field-months"
              label="Plazo"
              suffix="meses"
              inputMode="numeric"
              placeholder="12"
              value={form.months}
              onChange={updateField('months')}
              error={errors.months}
            />

            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-sm font-semibold text-ink">Frecuencia de pago</legend>
              <div role="radiogroup" aria-label="Frecuencia de pago" className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
                {Object.values(FREQUENCIES).map((option) => {
                  const selected = form.frequency === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateField('frequency')(option.id)}
                      className={`min-h-12 rounded-xl px-3 text-base font-semibold transition duration-200 ${
                        selected
                          ? 'bg-brand text-white shadow-md shadow-brand/30'
                          : 'text-muted hover:bg-white hover:text-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          </div>

          {(errors.form || hasErrors) && (
            <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-sm text-bad-ink">
              <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{errors.form ?? 'Corrige los campos marcados para calcular tu préstamo.'}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="submit"
              className="btn btn-primary flex-1"
            >
              <Calculator size={20} aria-hidden="true" />
              Calcular mi préstamo
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-secondary"
            >
              <RotateCcw size={18} aria-hidden="true" />
              Limpiar
            </button>
          </div>
        </form>

        {/* RESULTADOS */}
        <div ref={resultRef} className="min-w-0 scroll-mt-24" aria-live="polite">
          {result ? (
            <section aria-label="Resultados del préstamo" className="space-y-4">
              <div className="anim-pop relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand to-violet-600 p-6 text-white shadow-[var(--shadow-lift)]">
                <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                <p className="relative text-sm font-semibold text-white/90">{frequency.paymentTitle}</p>
                <p className="relative mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
                  <AnimatedNumber value={result.payment} format={formatCurrency} delay={120} />
                </p>
                <p className="relative mt-2 text-sm text-white/90">
                  {frequency.cadence.charAt(0).toUpperCase() + frequency.cadence.slice(1)}, durante{' '}
                  {formatInteger(result.periods)} {frequency.periodNoun}.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <Stat
                  className="col-span-2"
                  style={{ '--d': '100ms' }}
                  icon={Coins}
                  tone="violet"
                  label="Total que pagarás"
                  value={<AnimatedNumber value={result.totalPaid} format={formatCurrency} delay={200} />}
                  strong
                />
                <Stat
                  className="col-span-2 sm:col-span-1"
                  style={{ '--d': '180ms' }}
                  icon={Wallet}
                  tone="teal"
                  label="Capital original"
                  value={<AnimatedNumber value={result.principal} format={formatCurrency} delay={280} />}
                />
                <Stat
                  className="col-span-2 sm:col-span-1"
                  style={{ '--d': '260ms' }}
                  icon={TrendingUp}
                  tone="violet"
                  label="Total de intereses"
                  value={<AnimatedNumber value={result.totalInterest} format={formatCurrency} delay={360} />}
                />
                <Stat
                  className="col-span-2"
                  style={{ '--d': '340ms' }}
                  icon={Percent}
                  tone="violet"
                  label="Intereses sobre el capital"
                  value={<AnimatedNumber value={result.interestPercent} format={formatPercent} delay={440} />}
                />
              </dl>

              <div className="anim-fade-up card-hover rounded-2xl border border-line bg-white p-5 shadow-[var(--shadow-card)]" style={{ '--d': '420ms' }}>
                <h2 className="mb-3 text-sm font-bold text-ink">¿A dónde se va tu dinero?</h2>
                <CostBar
                  principal={result.principal}
                  interest={result.totalInterest}
                  principalShare={result.principalShare}
                  interestShare={result.interestShare}
                  level="neutral"
                />
              </div>

              <div className="anim-fade-up" style={{ '--d': '500ms' }}>
                <MarketComparison result={result} />
              </div>

              <p className="text-xs leading-relaxed text-muted">
                Cálculo para {formatCurrency(result.principal)} a {result.annualRate}% anual,{' '}
                {formatInteger(result.months)} {result.months === 1 ? 'mes' : 'meses'}, pagos{' '}
                {frequency.label.toLowerCase()}s.
              </p>

              <div className="anim-fade-up flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/10 p-3 text-sm text-ink" style={{ '--d': '580ms' }}>
                <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn-ink" aria-hidden="true" />
                <p>
                  <strong>Son estimaciones.</strong> Los resultados no sustituyen una cotización
                  oficial. El costo real puede incluir comisiones, seguros y otros cargos.
                </p>
              </div>
            </section>
          ) : (
            <div className="hidden min-h-64 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand/25 bg-gradient-to-br from-brand/5 via-white to-violet/5 p-8 text-center lg:flex">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-md shadow-brand/30">
                <Calculator size={24} aria-hidden="true" />
              </span>
              <p className="mt-4 text-base font-bold text-ink">Tus resultados aparecerán aquí</p>
              <p className="mt-1 max-w-xs text-sm text-muted">
                Completa los datos del préstamo y presiona “Calcular mi préstamo”.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* EDUCACIÓN */}
      <section aria-labelledby="learn-title" className="anim-fade-up mt-10" style={{ '--d': '200ms' }}>
        <div className="mb-4 flex items-center gap-2">
          <Info size={20} className="text-brand" aria-hidden="true" />
          <h2 id="learn-title" className="text-xl font-extrabold text-navy">
            ¿Qué debes saber?
          </h2>
        </div>
        <ul className="grid gap-3 md:grid-cols-3">
          {EDUCATION.map(({ icon: Icon, title, text, tone }, index) => (
            <li
              key={title}
              style={{ '--d': `${280 + index * 90}ms` }}
              className="anim-fade-up card-hover rounded-2xl border border-line bg-white p-5 shadow-[var(--shadow-card)]"
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-bold text-ink">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Los resultados de este simulador son estimaciones y no sustituyen una cotización oficial.
        </p>
      </section>
    </div>
  )
}

const STAT_TONES = {
  violet: { chip: 'bg-violet/10 text-violet-ink', edge: 'border-violet/20' },
  teal: { chip: 'bg-teal/10 text-teal-ink', edge: 'border-teal/20' },
  low: { chip: 'bg-good/10 text-good-ink', edge: 'border-good/25' },
  medium: { chip: 'bg-warn/15 text-warn-ink', edge: 'border-warn/30' },
  high: { chip: 'bg-bad/10 text-bad-ink', edge: 'border-bad/25' },
}

function Stat({ label, value, icon: Icon, tone = 'violet', strong = false, className = '', style }) {
  const colors = STAT_TONES[tone] ?? STAT_TONES.violet
  return (
    <div
      style={style}
      className={`anim-fade-up card-hover flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-[var(--shadow-card)] ${colors.edge} ${className}`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${colors.chip}`}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className={`mt-0.5 break-words font-bold text-ink ${strong ? 'text-2xl' : 'text-lg'}`}>{value}</dd>
      </div>
    </div>
  )
}
