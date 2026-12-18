import { ClipboardCheck } from 'lucide-react'
import ComingSoon from '../components/ComingSoon.jsx'

export default function SigningChecklist() {
  return (
    <ComingSoon
      icon={ClipboardCheck}
      accent="teal"
      title="Semáforo Antes de Firmar"
      description="Un repaso rápido con señales de alerta para decidir con calma si conviene firmar un documento o contratar un crédito."
      features={[
        'Revisar los puntos clave antes de aceptar.',
        'Ver un semáforo con tu nivel de riesgo.',
        'Identificar qué conviene aclarar con la institución.',
      ]}
    />
  )
}
