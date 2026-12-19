import { Laptop, Sparkles } from 'lucide-react'

const MODES = [
  {
    id: 'local',
    icon: Laptop,
    title: 'Análisis local',
    description: 'Se hace en tu navegador. Tu texto no sale de tu dispositivo y funciona sin conexión a servicios externos.',
  },
  {
    id: 'ai',
    icon: Sparkles,
    title: 'Análisis con IA',
    description: 'Explicación más profunda con Gemini (Google). Envía el texto a Google solo si tú lo autorizas.',
  },
]

/** Selector de modalidad: grupo de opciones nativo (radio), accesible con teclado y lector de pantalla. */
export default function ModeSelector({ mode, onChange, disabled = false }) {
  return (
    <fieldset disabled={disabled} className="anim-fade-up mb-6 min-w-0" style={{ '--d': '40ms' }}>
      <legend className="mb-2 text-sm font-semibold text-ink">¿Cómo quieres analizar el texto?</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MODES.map(({ id, icon: Icon, title, description }) => {
          const selected = mode === id
          return (
            <label
              key={id}
              htmlFor={`mode-${id}`}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                selected
                  ? 'border-violet-600 bg-violet/5 ring-2 ring-violet-600/20'
                  : 'border-line bg-white hover:bg-slate-50'
              }`}
            >
              <input
                id={`mode-${id}`}
                type="radio"
                name="analysis-mode"
                value={id}
                checked={selected}
                onChange={() => onChange(id)}
                className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-violet-600"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-base font-bold text-navy">
                  <Icon size={18} className="text-violet-ink" aria-hidden="true" />
                  {title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{description}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
