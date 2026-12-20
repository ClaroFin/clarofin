import Kiro from './kiro/Kiro.jsx'
import { useState } from 'react'
import Header from './components/Header.jsx'
import { BottomNavigation } from './components/Navigation.jsx'
import Footer from './components/Footer.jsx'
import LoanSimulator from './pages/LoanSimulator.jsx'
import ContractTranslator from './pages/ContractTranslator.jsx'
import SigningChecklist from './pages/SigningChecklist.jsx'
import { DEFAULT_TOOL } from './config/tools.js'

const PAGES = {
  simulator: LoanSimulator,
  translator: ContractTranslator,
  checklist: SigningChecklist,
}

export default function App() {
  const [activeTool, setActiveTool] = useState(DEFAULT_TOOL)
  const Page = PAGES[activeTool] ?? LoanSimulator

  const handleChange = (toolId) => {
    setActiveTool(toolId)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Fondo decorativo suave */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="absolute -right-20 top-10 h-72 w-72 rounded-full bg-violet/10 blur-3xl" />
        <div className="absolute left-1/3 top-40 h-56 w-56 rounded-full bg-teal/10 blur-3xl" />
      </div>

      <a
        href="#contenido"
        className="sr-only rounded-lg bg-brand px-4 py-2 font-semibold text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Saltar al contenido
      </a>

      <Header activeTool={activeTool} onChange={handleChange} />
      <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:py-10">
        <div key={activeTool} className="anim-screen">
          <Kiro screen={activeTool} />
          <Page />
        </div>
      </main>
      <Footer />
      <BottomNavigation activeTool={activeTool} onChange={handleChange} />
    </div>
  )
}
