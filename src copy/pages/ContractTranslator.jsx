import { FileSearch } from 'lucide-react'
import ComingSoon from '../components/ComingSoon.jsx'

export default function ContractTranslator() {
  return (
    <ComingSoon
      icon={FileSearch}
      accent="violet"
      title="Traductor de Letras Chiquitas"
      description="Convierte el lenguaje complicado de los contratos en explicaciones sencillas para que sepas qué estás aceptando."
      features={[
        'Entender cláusulas difíciles con palabras simples.',
        'Detectar comisiones, penalizaciones y costos ocultos.',
        'Saber qué preguntar antes de firmar.',
      ]}
    />
  )
}
