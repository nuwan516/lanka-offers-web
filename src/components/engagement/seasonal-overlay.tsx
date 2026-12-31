'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { draw, particleCount, spawn, step, type VisibleEffect } from '@/lib/seasonal-particles'
import { fetchSiteEffects } from '@/services/api/engagement'
import type { PublicSiteEffect } from '@/types'

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return reduced
}

/**
 * Seasonal effect chosen in the admin. It plays over the top of the page and fades out as
 * the visitor scrolls down, so it never sits on top of the offers they are reading. It
 * stops while faded out or in a hidden tab, and is off under prefers-reduced-motion.
 */
export function SeasonalOverlay() {
  const [effect, setEffect] = useState<PublicSiteEffect | null>(null)
  const reducedMotion = usePrefersReducedMotion()
  const pathname = usePathname()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchSiteEffects(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setEffect(result)
      })
      .catch(() => {
        /* cancelled on unmount: nothing to show */
      })
    return () => controller.abort()
  }, [])

  const active =
    !reducedMotion &&
    effect?.show === true &&
    effect.effectType !== 'none' &&
    (effect.scope === 'sitewide' || pathname === '/')

  useEffect(() => {
    if (!active || !effect) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const type = effect.effectType as VisibleEffect
    let w = 0
    let h = 0
    let raf = 0
    let last = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    let particles = Array.from({ length: particleCount(type, effect.intensity, w) }, () => spawn(type, w, h, true))
    // After the opening burst, confetti thins out to a light fall.
    const keep = type === 'confetti' ? Math.ceil(particles.length * 0.25) : particles.length

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      ctx.clearRect(0, 0, w, h)
      particles = particles.filter((p) => step(p, type, dt, now / 1000, w, h))
      while (particles.length < keep) particles.push(spawn(type, w, h, false))
      for (const p of particles) draw(ctx, p, type, h)
      raf = requestAnimationFrame(tick)
    }

    const update = () => {
      const opacity = Math.max(0, 1 - window.scrollY / (h * 0.8))
      canvas.style.opacity = String(opacity)
      const play = opacity > 0 && document.visibilityState === 'visible'
      if (play && !raf) {
        last = 0
        raf = requestAnimationFrame(tick)
      } else if (!play && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }
    update()

    window.addEventListener('resize', resize)
    window.addEventListener('scroll', update, { passive: true })
    document.addEventListener('visibilitychange', update)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [active, effect])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-effect={effect.effectType}
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  )
}
