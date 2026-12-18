import { useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)

/**
 * Anima un número desde su valor actual hacia `target`.
 * - Solo es presentación: el valor final es SIEMPRE exactamente `target`.
 * - Con prefers-reduced-motion devuelve `target` de inmediato, sin animar.
 * - Si `target` cambia (nuevo cálculo), anima desde el valor que se mostraba.
 */
export default function useAnimatedNumber(target, { duration = 900, delay = 0 } = {}) {
  const reduced = prefersReducedMotion()
  const [value, setValue] = useState(reduced ? target : 0)
  const shown = useRef(reduced ? target : 0)

  useEffect(() => {
    if (!Number.isFinite(target) || prefersReducedMotion()) {
      shown.current = target
      setValue(target)
      return undefined
    }

    const start = shown.current
    if (start === target) return undefined

    let frame = 0
    let startTime = null
    const tick = (now) => {
      if (startTime === null) startTime = now
      const progress = Math.min((now - startTime) / duration, 1)
      const next = progress === 1 ? target : start + (target - start) * easeOutCubic(progress)
      shown.current = next
      setValue(next)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(tick)
    }, delay)

    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [target, duration, delay])

  return value
}
