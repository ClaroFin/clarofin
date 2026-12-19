import { ShieldCheck } from 'lucide-react'
import Aprende from '../learn/Aprende.jsx'
import { TopNavigation } from './Navigation.jsx'

export default function Header({ activeTool, onChange }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
      {/* Línea de acento con los colores de la marca */}
      <div aria-hidden="true" className="h-1 w-full bg-gradient-to-r from-brand via-violet to-teal" />
      <div className="lf-app-header mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 md:py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-violet-600 text-white shadow-md shadow-brand/30"
          >
            <ShieldCheck size={24} />
          </span>
          <div className="min-w-0">
            <p className="text-2xl font-extrabold leading-none tracking-tight text-navy">
              Claro<span className="text-brand">Fin</span>
            </p>
            <p className="mt-1 truncate text-sm text-muted">Entiende antes de firmar</p>
          </div>
        </div>
        <TopNavigation activeTool={activeTool} onChange={onChange} />
        <Aprende />
      </div>
    </header>
  )
}
