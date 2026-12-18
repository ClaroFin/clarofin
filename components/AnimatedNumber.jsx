import useAnimatedNumber from '../hooks/useAnimatedNumber.js'

/**
 * Muestra un número que se anima hasta `value`.
 * El texto animado se oculta a lectores de pantalla (aria-hidden) y se expone solo
 * el valor final, para que no anuncien cifras intermedias. `tabular-nums` mantiene
 * el ancho de los dígitos constante y evita saltos de diseño.
 */
export default function AnimatedNumber({ value, format, delay = 0, duration = 900 }) {
  const current = useAnimatedNumber(value, { delay, duration })
  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {format(current)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
