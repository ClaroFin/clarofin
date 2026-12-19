import { Calculator, FileSearch, ClipboardCheck } from 'lucide-react'

/**
 * Colores de acento por herramienta. Las clases están escritas completas
 * para que Tailwind las detecte (no se pueden construir dinámicamente).
 */
export const ACCENTS = {
  blue: {
    soft: 'bg-brand/10',
    text: 'text-brand',
    solid: 'bg-brand',
    gradient: 'from-brand-600 to-brand',
    border: 'border-brand/20',
    navActive: 'bg-brand text-white shadow-md shadow-brand/30',
    navHover: 'hover:bg-brand/10 hover:text-brand-700',
    tabText: 'text-brand',
  },
  violet: {
    soft: 'bg-violet/10',
    text: 'text-violet-ink',
    solid: 'bg-violet-600',
    gradient: 'from-violet-600 to-violet',
    border: 'border-violet/25',
    navActive: 'bg-violet-600 text-white shadow-md shadow-violet/30',
    navHover: 'hover:bg-violet/10 hover:text-violet-ink',
    tabText: 'text-violet-ink',
  },
  teal: {
    soft: 'bg-teal/10',
    text: 'text-teal-ink',
    solid: 'bg-teal-ink',
    gradient: 'from-teal-ink to-teal',
    border: 'border-teal/25',
    navActive: 'bg-teal-ink text-white shadow-md shadow-teal/30',
    navHover: 'hover:bg-teal/10 hover:text-teal-ink',
    tabText: 'text-teal-ink',
  },
}

/**
 * Catálogo de herramientas. Para agregar una nueva herramienta:
 * 1) súmala aquí, 2) crea su página en src/pages, 3) regístrala en App.jsx.
 */
export const TOOLS = [
  {
    id: 'simulator',
    label: 'Simulador de Préstamo Real',
    shortLabel: 'Simulador',
    icon: Calculator,
    status: 'ready',
    accent: 'blue',
  },
  {
    id: 'translator',
    label: 'Letras Chiquitas',
    shortLabel: 'Letras chiquitas',
    icon: FileSearch,
    status: 'ready',
    accent: 'violet',
  },
  {
    id: 'checklist',
    label: 'Antes de Firmar',
    shortLabel: 'Antes de firmar',
    icon: ClipboardCheck,
    status: 'ready',
    accent: 'teal',
  },
]

export const DEFAULT_TOOL = 'simulator'
