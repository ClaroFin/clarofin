import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import tips from './consejos.json'
import './kiro.css'

const sections = { simulator: 'Simulador', translator: 'Letras Chiquitas', checklist: 'Antes de Firmar', learn: 'Aprende' }
const pictures = import.meta.glob('./imagenes/*.webp', { eager: true, import: 'default' })

export default function Kiro({ screen }) {
  const [welcome, setWelcome] = useState(screen === 'simulator')
  const tip = tips.find(item => item[1] === (welcome ? 'Bienvenida' : sections[screen]))
  if (!tip) return null
  const [mood, section, title, body, ink, tint] = tip
  return (
    <details className="kiro-tip" style={{ '--kiro-ink': ink, '--kiro-tint': tint }}>
      <summary>
        <img key={mood} src={pictures['./imagenes/' + mood.toLowerCase() + '.webp']} alt="" width="76" height="76" />
        <span><small>Kiro · {section}</small><strong>{title}</strong></span>
        <ChevronDown aria-hidden="true" size={20} />
      </summary>
      <div className="kiro-body">
        <p aria-live="polite">{body}</p>
        {screen === 'simulator' && (
          <button type="button" onClick={() => setWelcome(value => !value)}>
            {welcome ? 'Ver consejo del simulador' : 'Volver a la bienvenida'}
          </button>
        )}
      </div>
    </details>
  )
}
