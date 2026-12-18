import { ACCENTS, TOOLS } from '../config/tools.js'

/** Navegación horizontal para tablets y escritorio. */
export function TopNavigation({ activeTool, onChange }) {
  return (
    <nav aria-label="Herramientas" className="hidden md:block">
      <ul className="flex items-center gap-1.5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const active = tool.id === activeTool
          const accent = ACCENTS[tool.accent]
          return (
            <li key={tool.id}>
              <button
                type="button"
                onClick={() => onChange(tool.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.97] ${
                  active ? accent.navActive : `text-muted ${accent.navHover}`
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {tool.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Navegación inferior fija para celulares. */
export function BottomNavigation({ activeTool, onChange }) {
  return (
    <nav
      aria-label="Herramientas"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-8px_24px_-12px_rgb(15_23_42/0.18)] backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="grid grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const active = tool.id === activeTool
          const accent = ACCENTS[tool.accent]
          return (
            <li key={tool.id}>
              <button
                type="button"
                onClick={() => onChange(tool.id)}
                aria-current={active ? 'page' : undefined}
                className={`group flex min-h-16 w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors duration-200 ${
                  active ? accent.tabText : 'text-muted'
                }`}
              >
                <span
                  className={`relative flex h-8 w-14 items-center justify-center transition-colors duration-200 ${
                    active ? 'text-white' : ''
                  }`}
                >
                  {/* Píldora indicadora: se expande y desvanece sin cambiar el tamaño del contenedor */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full transition duration-300 ease-out group-active:scale-90 ${accent.solid} ${
                      active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                    }`}
                  />
                  <Icon size={20} aria-hidden="true" className="relative" />
                </span>
                {tool.shortLabel}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
