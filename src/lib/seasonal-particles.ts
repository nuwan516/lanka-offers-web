import type { SiteEffectIntensity, SiteEffectType } from '@/types'

export type VisibleEffect = Exclude<SiteEffectType, 'none'>

/** Pieces on a 1280px-wide screen; narrower screens get proportionally fewer. */
const COUNTS: Record<VisibleEffect, Record<SiteEffectIntensity, number>> = {
  snow: { low: 40, medium: 75, high: 120 },
  sparkle: { low: 14, medium: 26, high: 42 },
  confetti: { low: 45, medium: 80, high: 130 },
  hearts: { low: 10, medium: 18, high: 28 },
  lanterns: { low: 5, medium: 8, high: 12 },
}

const CONFETTI = ['#c8102e', '#f5c518', '#9f0c24', '#e85d04', '#ffd95a']
const LANTERNS = ['#c8102e', '#f5a318', '#e85d04']

export function particleCount(effect: VisibleEffect, intensity: SiteEffectIntensity, width: number): number {
  const base = COUNTS[effect][intensity] ?? COUNTS[effect].medium
  return Math.max(4, Math.round(base * Math.min(1, Math.max(0.4, width / 1280))))
}

export interface Particle {
  x: number
  y: number
  /** 0 is far away (small, slow, faint), 1 is close. */
  depth: number
  size: number
  vx: number
  vy: number
  /** Where this piece is in its own sway, twinkle or tumble. */
  phase: number
  speed: number
  turn: number
  color: string
}

const between = (min: number, max: number) => min + Math.random() * (max - min)
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]

/** A new piece. On the first fill pieces are spread out; later ones enter from the edge. */
export function spawn(effect: VisibleEffect, w: number, h: number, first: boolean): Particle {
  // Squared, so most pieces are far away and only a few pass close by.
  const depth = Math.random() ** 2
  const p: Particle = {
    x: Math.random() * w,
    y: 0,
    depth,
    size: 0,
    vx: 0,
    vy: 0,
    phase: Math.random() * Math.PI * 2,
    speed: between(0.6, 1.4),
    turn: Math.random() * Math.PI * 2,
    color: '',
  }
  switch (effect) {
    case 'snow':
      p.size = 1.6 + depth * 9
      p.vy = 18 + depth * 48
      p.y = first ? Math.random() * h : -20
      break
    case 'sparkle':
      p.size = 4 + depth * 11
      p.y = Math.random() * h
      p.phase = first ? Math.random() * Math.PI * 2 : 0
      p.vy = -4
      break
    case 'confetti': {
      p.size = 5 + depth * 6
      p.color = pick(CONFETTI)
      if (first) {
        // Opening burst, thrown from both sides of the screen.
        const left = Math.random() < 0.5
        p.x = left ? -10 : w + 10
        p.y = h * between(0.35, 0.6)
        p.vx = (left ? 1 : -1) * between(0.1, 0.85) * Math.min(w, 1100)
        p.vy = -between(280, 720)
      } else {
        p.y = -20
        p.vy = 40
      }
      break
    }
    case 'hearts':
      p.size = 7 + depth * 15
      p.vy = -(22 + depth * 34)
      p.y = first ? Math.random() * h : h + 30
      p.color = depth > 0.35 ? '#c8102e' : '#f0879a'
      break
    case 'lanterns':
      p.size = 13 + depth * 20
      p.vy = -(9 + depth * 14)
      p.y = first ? Math.random() * h : h + 90
      p.color = pick(LANTERNS)
      break
  }
  return p
}

/** Moves a piece by dt seconds. Returns false once it has finished and should be replaced. */
export function step(p: Particle, effect: VisibleEffect, dt: number, time: number, w: number, h: number): boolean {
  p.phase += dt * p.speed * (effect === 'confetti' ? 6 : effect === 'sparkle' ? 1.6 : 1.2)
  if (effect === 'confetti') {
    // Air drag slows the throw, then the paper flutters down.
    p.vx *= Math.exp(-1.9 * dt)
    p.vy += (70 + p.depth * 50 - p.vy) * Math.min(1, 1.7 * dt)
    p.x += (p.vx + Math.sin(p.phase * 0.4) * 26) * dt
    p.turn += dt * p.speed * 1.5
  } else if (effect === 'snow') {
    // One slow breeze moves everything; close flakes catch more of it.
    const breeze = Math.sin(time * 0.17) * 16
    p.x += (breeze * (0.3 + p.depth) + Math.sin(p.phase) * (6 + p.depth * 12)) * dt
    p.turn += dt * 0.3 * p.speed
  } else if (effect !== 'sparkle') {
    p.x += Math.sin(p.phase * 0.8) * 12 * dt
  }
  p.y += p.vy * dt
  if (effect === 'snow') {
    if (p.x < -20) p.x = w + 20
    else if (p.x > w + 20) p.x = -20
  }
  if (effect === 'sparkle') return p.phase < Math.PI * 2
  return p.vy < 0 && effect !== 'confetti' ? p.y > -90 : p.y < h + 30
}

export function draw(ctx: CanvasRenderingContext2D, p: Particle, effect: VisibleEffect, h: number): void {
  ctx.save()
  ctx.translate(p.x, p.y)
  switch (effect) {
    case 'snow':
      drawSnow(ctx, p)
      break
    case 'sparkle':
      drawSparkle(ctx, p)
      break
    case 'confetti':
      // Turning the paper over shows as its height shrinking and growing.
      ctx.rotate(p.turn)
      ctx.scale(1, Math.cos(p.phase))
      ctx.globalAlpha = 0.95
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size / 2, -p.size * 0.8, p.size, p.size * 1.6)
      break
    case 'hearts':
      // Fades in at the bottom and out towards the top.
      ctx.globalAlpha = (0.35 + p.depth * 0.45) * Math.min(1, Math.max(0, p.y / (h * 0.35)))
      ctx.rotate(Math.sin(p.phase) * 0.22)
      drawHeart(ctx, p)
      break
    case 'lanterns':
      ctx.globalAlpha = 0.6 + p.depth * 0.35
      ctx.rotate(Math.sin(p.phase) * 0.07)
      drawLantern(ctx, p)
      break
  }
  ctx.restore()
}

function drawSnow(ctx: CanvasRenderingContext2D, p: Particle): void {
  // The cool edge keeps white snow visible on the light page as well as on dark colours.
  if (p.size < 5.5) {
    ctx.globalAlpha = 0.55 + p.depth * 0.4
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = 'rgba(120, 150, 178, 0.55)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(0, 0, p.size * 0.62, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    return
  }
  ctx.rotate(p.turn)
  ctx.lineCap = 'round'
  const flake = new Path2D()
  for (let arm = 0; arm < 6; arm++) {
    const a = (arm * Math.PI) / 3
    const at = (r: number, side: number) => {
      const x = Math.cos(a) * r - Math.sin(a) * side
      return [x * p.size, (Math.sin(a) * r + Math.cos(a) * side) * p.size] as const
    }
    flake.moveTo(0, 0)
    flake.lineTo(...at(1, 0))
    flake.moveTo(...at(0.85, 0.25))
    flake.lineTo(...at(0.58, 0))
    flake.lineTo(...at(0.85, -0.25))
  }
  ctx.globalAlpha = 0.9
  ctx.strokeStyle = 'rgba(120, 150, 178, 0.55)'
  ctx.lineWidth = 2.6
  ctx.stroke(flake)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.4
  ctx.stroke(flake)
}

function drawSparkle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const glow = Math.max(0, Math.sin(p.phase / 2)) ** 2
  const r = p.size * (0.4 + glow * 0.6)
  ctx.globalAlpha = glow
  ctx.fillStyle = 'rgba(245, 197, 24, 0.16)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2)
  ctx.fill()
  // Four-pointed star with curved sides.
  ctx.fillStyle = '#f0b400'
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(0, 0, r * 0.7, 0)
  ctx.quadraticCurveTo(0, 0, 0, r)
  ctx.quadraticCurveTo(0, 0, -r * 0.7, 0)
  ctx.quadraticCurveTo(0, 0, 0, -r)
  ctx.fill()
  ctx.fillStyle = '#fff6cf'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2)
  ctx.fill()
}

function drawHeart(ctx: CanvasRenderingContext2D, p: Particle): void {
  const s = p.size
  ctx.fillStyle = p.color
  ctx.beginPath()
  ctx.moveTo(0, s * 0.85)
  ctx.bezierCurveTo(-s * 1.3, 0, -s * 0.75, -s * 0.95, 0, -s * 0.35)
  ctx.bezierCurveTo(s * 0.75, -s * 0.95, s * 1.3, 0, 0, s * 0.85)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.lineWidth = Math.max(1, s * 0.1)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(-s * 0.38, -s * 0.22, s * 0.24, Math.PI, Math.PI * 1.6)
  ctx.stroke()
}

/** A Vesak kuduwa: a lit, faceted paper lantern with paper tails. */
function drawLantern(ctx: CanvasRenderingContext2D, p: Particle): void {
  const s = p.size
  const flicker = 0.85 + Math.sin(p.phase * 5) * 0.08 + Math.sin(p.phase * 8.3) * 0.07
  const halo = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 2.1)
  halo.addColorStop(0, `rgba(255, 190, 60, ${0.38 * flicker})`)
  halo.addColorStop(1, 'rgba(255, 190, 60, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(-s * 2.1, -s * 2.1, s * 4.2, s * 4.2)

  // Paper tails trail behind the sway.
  ctx.strokeStyle = p.color
  ctx.lineWidth = Math.max(1.5, s * 0.11)
  ctx.lineCap = 'round'
  for (const x of [-0.42, 0, 0.42]) {
    ctx.beginPath()
    ctx.moveTo(x * s, s * 0.8)
    ctx.quadraticCurveTo(x * s + Math.sin(p.phase - 1) * s * 0.22, s * 1.3, x * s + Math.sin(p.phase - 2) * s * 0.3, s * 1.85)
    ctx.stroke()
  }

  const facet = (points: number[][], fill: string | CanvasGradient) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)))
    ctx.closePath()
    ctx.fill()
  }
  facet([[-0.42, -0.95], [0.42, -0.95], [0.95, -0.4], [0.95, 0.4], [0.42, 0.95], [-0.42, 0.95], [-0.95, 0.4], [-0.95, -0.4]], p.color)
  const light = ctx.createRadialGradient(0, s * 0.15, 0, 0, s * 0.15, s * 0.85)
  light.addColorStop(0, `rgba(255, 246, 205, ${flicker})`)
  light.addColorStop(1, 'rgba(255, 196, 70, 0.55)')
  facet([[0, -0.78], [0.72, 0], [0, 0.78], [-0.72, 0]], light)
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.6)'
  ctx.lineWidth = Math.max(0.8, s * 0.05)
  ctx.strokeRect(-s * 0.42, -s * 0.95, s * 0.84, s * 1.9)
}
