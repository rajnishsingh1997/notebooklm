import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Steps from phase 0 to lastPhase and loops. With reduced motion it stays on
 * the last phase, so that phase must be the finished picture.
 * Pass getDuration (ms per phase) as a stable, module-level function.
 */
export function useAnimationPhase(
  lastPhase: number,
  getDuration: (phase: number) => number,
) {
  const [reducedMotion] = useState(prefersReducedMotion)
  const [phase, setPhase] = useState(reducedMotion ? lastPhase : 0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setTimeout(
      () => setPhase((current) => (current === lastPhase ? 0 : current + 1)),
      getDuration(phase),
    )
    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion, lastPhase, getDuration])

  return { phase, reducedMotion }
}
