'use client'

import { useEffect, useRef, useState } from 'react'

import { fetchSiteEffects } from '@/services/api/engagement'
import { cn } from '@/lib/utils'
import type { PublicSiteEffect, SiteEffectIntensity, SiteEffectType } from '@/types'

const PARTICLE_COUNTS: Record<SiteEffectIntensity, number> = {
  low: 28,
  medium: 52,
  high: 84,
}

interface Particle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  a: number
  hue: number
}

function seedParticles(
  count: number,
  width: number,
  height: number,
  effectType: SiteEffectType
): Particle[] {
  const out: Particle[] = []
  for (let i = 0; i < count; i++) {
    const rising = effectType === 'lanterns' || effectType === 'hearts'
    out.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r:
        effectType === 'snow'
          ? 1.2 + Math.random() * 2.4
          : effectType === 'lanterns'
            ? 3 + Math.random() * 5
            : 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * (effectType === 'confetti' ? 1.4 : 0.45),
      vy: rising
        ? -(0.25 + Math.random() * 0.55)
        : 0.35 + Math.random() * (effectType === 'snow' ? 1.1 : 0.9),
      a: 0.35 + Math.random() * 0.45,
      hue:
        effectType === 'hearts'
          ? 340 + Math.random() * 25
          : effectType === 'lanterns'
            ? 35 + Math.random() * 40
            : effectType === 'confetti'
              ? Math.random() * 360
              : effectType === 'sparkle'
                ? 45 + Math.random() * 20
                : 200,
    })
  }
  return out
}

function drawParticle(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  effectType: SiteEffectType
): void {
  ctx.globalAlpha = p.a
  if (effectType === 'hearts') {
    ctx.fillStyle = `hsla(${p.hue}, 75%, 62%, 1)`
    const s = p.r * 1.6
    ctx.beginPath()
    ctx.moveTo(p.x, p.y + s * 0.3)
    ctx.bezierCurveTo(p.x, p.y, p.x - s, p.y, p.x - s, p.y + s * 0.35)
    ctx.bezierCurveTo(p.x - s, p.y + s * 0.8, p.x, p.y + s * 1.05, p.x, p.y + s * 1.35)
    ctx.bezierCurveTo(p.x, p.y + s * 1.05, p.x + s, p.y + s * 0.8, p.x + s, p.y + s * 0.35)
    ctx.bezierCurveTo(p.x + s, p.y, p.x, p.y, p.x, p.y + s * 0.3)
    ctx.fill()
    return
  }

  if (effectType === 'confetti') {
    ctx.fillStyle = `hsla(${p.hue}, 85%, 58%, 1)`
    ctx.fillRect(p.x, p.y, p.r * 1.8, p.r * 0.9)
    return
  }

  if (effectType === 'lanterns') {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2)
    g.addColorStop(0, `hsla(${p.hue}, 90%, 70%, 0.85)`)
    g.addColorStop(1, `hsla(${p.hue}, 90%, 50%, 0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (effectType === 'sparkle') {
    ctx.fillStyle = `hsla(${p.hue}, 90%, 75%, 1)`
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `hsla(${p.hue}, 90%, 85%, 0.7)`
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(p.x - p.r * 2, p.y)
    ctx.lineTo(p.x + p.r * 2, p.y)
    ctx.moveTo(p.x, p.y - p.r * 2)
    ctx.lineTo(p.x, p.y + p.r * 2)
    ctx.stroke()
    return
  }

  // snow (default)
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.beginPath()
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
  ctx.fill()
}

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

interface SeasonalOverlayProps {
  className?: string
  /** Optional override for admin preview; otherwise loads from public API. */
  effect?: PublicSiteEffect | null
}

/**
 * Ambient seasonal overlay. pointer-events none; paused when tab hidden;
 * forced off under prefers-reduced-motion.
 */
export function SeasonalOverlay({ className, effect: effectProp }: SeasonalOverlayProps) {
  const [effect, setEffect] = useState<PublicSiteEffect | null>(effectProp ?? null)
  const reducedMotion = usePrefersReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (effectProp !== undefined) {
      setEffect(effectProp)
      return
    }
    const controller = new AbortController()
    fetchSiteEffects(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setEffect(result)
      })
      .catch(() => {
        /* cancelled on unmount: nothing to show */
      })
    return () => controller.abort()
  }, [effectProp])

  const active =
    !reducedMotion &&
    effect?.show === true &&
    effect.effectType !== 'none' &&
    (effect.scope === 'homepage' || effect.scope === 'sitewide')

  useEffect(() => {
    if (!active || !effect) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let particles: Particle[] = []
    let raf = 0
    let running = true

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      particles = seedParticles(
        PARTICLE_COUNTS[effect.intensity] ?? PARTICLE_COUNTS.medium,
        w,
        h,
        effect.effectType
      )
    }

    const tick = () => {
      if (!running) return
      if (document.visibilityState === 'hidden') {
        raf = requestAnimationFrame(tick)
        return
      }
      const w = window.innerWidth
      const h = window.innerHeight
      ctx.clearRect(0, 0, w, h)
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (effect.effectType === 'snow') p.x += Math.sin(p.y * 0.02) * 0.35
        if (p.y > h + 10) {
          p.y = -10
          p.x = Math.random() * w
        } else if (p.y < -20) {
          p.y = h + 10
          p.x = Math.random() * w
        }
        if (p.x < -20) p.x = w + 10
        if (p.x > w + 20) p.x = -10
        drawParticle(ctx, p, effect.effectType)
      }
      raf = requestAnimationFrame(tick)
    }

    resize()
    window.addEventListener('resize', resize)
    raf = requestAnimationFrame(tick)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }
  }, [active, effect])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-0 z-[5] h-full w-full',
        className
      )}
    />
  )
}
