import { Check, Clock } from 'lucide-react'
import { ACCENTS } from '../config/tools.js'

export default function ComingSoon({ icon: Icon, title, description, features, accent = 'blue' }) {
  const colors = ACCENTS[accent] ?? ACCENTS.blue

  return (
    <section aria-labelledby="coming-soon-title" className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[var(--shadow-card)]">
        <div className={`bg-gradient-to-br ${colors.gradient} px-6 py-7 text-white sm:px-8`}>
          <div className="flex items-center justify-between gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <Icon size={28} aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-navy">
              <Clock size={14} aria-hidden="true" />
              En desarrollo
            </span>
          </div>
          <h1 id="coming-soon-title" className="mt-5 text-2xl font-extrabold sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-base leading-relaxed text-white/95">{description}</p>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Lo que podrás hacer</h2>
          <ul className="mt-3 space-y-3">
            {features.map((feature, index) => (
              <li
                key={feature}
                style={{ '--d': `${120 + index * 90}ms` }}
                className={`anim-fade-up flex items-start gap-3 rounded-2xl border p-4 text-sm text-ink ${colors.border} ${colors.soft}`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${colors.solid}`}>
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="pt-0.5">{feature}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-muted">
            Estamos trabajando en esta herramienta. Mientras tanto, prueba el Simulador de Préstamo
            Real.
          </p>
        </div>
      </div>
    </section>
  )
}
