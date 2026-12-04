import { useRef } from 'react'

/**
 * Subtle magnetic hover wrapper for hero and primary studio CTAs.
 * Automatically inert on coarse-pointer (touch) devices and reduced-motion preferences.
 */
export function Magnetic({ children, strength = 0.22, className = '' }) {
  const ref = useRef(null)

  const handleMove = (e) => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia?.('(pointer: coarse)').matches) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const rect = el.getBoundingClientRect()
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength
    const clampedX = Math.max(-7, Math.min(7, dx))
    const clampedY = Math.max(-5, Math.min(5, dy))
    el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`
  }

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)'
    }
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-block transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  )
}
