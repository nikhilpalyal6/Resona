import { useCallback, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { LenisContext } from '../../hooks/useLenisScroll.js'

gsap.registerPlugin(ScrollTrigger)

/**
 * Synchronizes Lenis smooth inertia scrolling with GSAP ScrollTrigger.
 * Respects prefers-reduced-motion accessibility settings.
 */
export function LenisProvider({ children }) {
  const lenisRef = useRef(null)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      return undefined
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    })

    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  const scrollToProgress = useCallback((progress) => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    )
    const targetY = Math.round(Math.max(0, Math.min(1, progress)) * maxScroll)
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.35 })
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' })
    }
  }, [])

  const refreshTriggers = useCallback(() => {
    ScrollTrigger.refresh()
  }, [])

  return (
    <LenisContext.Provider value={{ scrollToTop, scrollToProgress, refreshTriggers }}>
      {children}
    </LenisContext.Provider>
  )
}
