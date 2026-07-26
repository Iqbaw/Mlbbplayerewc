/**
 * A tiny, dependency-free confetti renderer.
 *
 * One shared full-screen canvas is created lazily on the first burst and torn
 * down once the last particle dies, so the app pays nothing for it until a
 * sticker is actually stuck. Callers are responsible for checking
 * `prefers-reduced-motion` before firing.
 */

type Shape = 'rect' | 'circle' | 'strip'

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vrot: number
  w: number
  h: number
  color: string
  shape: Shape
  life: number
  maxLife: number
}

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let raf = 0
let lastTime = 0
let dpr = 1

const GRAVITY = 1180 // px/s²
const DRAG = 0.86

function ensureCanvas(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  if (ctx && canvas?.isConnected) return ctx

  canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '9999',
  } satisfies Partial<CSSStyleDeclaration>)
  document.body.appendChild(canvas)

  ctx = canvas.getContext('2d')
  resize()
  window.addEventListener('resize', resize, { passive: true })
  return ctx
}

function resize() {
  if (!canvas) return
  // Cap DPR at 2 — beyond that the fill rate cost outweighs the crispness on
  // the mid-range phones this needs to hit 60fps on.
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.floor(window.innerWidth * dpr)
  canvas.height = Math.floor(window.innerHeight * dpr)
}

function teardown() {
  cancelAnimationFrame(raf)
  raf = 0
  lastTime = 0
  particles = []
  window.removeEventListener('resize', resize)
  canvas?.remove()
  canvas = null
  ctx = null
}

function frame(time: number) {
  if (!ctx || !canvas) return
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 1 / 30) : 1 / 60
  lastTime = time

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.scale(dpr, dpr)

  const height = window.innerHeight
  const alive: Particle[] = []

  for (const p of particles) {
    p.life += dt
    p.vy += GRAVITY * dt
    p.vx *= 1 - (1 - DRAG) * dt * 6
    p.vy *= 1 - (1 - DRAG) * dt * 1.2
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vrot * dt

    if (p.life > p.maxLife || p.y > height + 60) continue
    alive.push(p)

    const fade = Math.max(0, 1 - Math.max(0, p.life - p.maxLife * 0.65) / (p.maxLife * 0.35))
    ctx.globalAlpha = fade
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.fillStyle = p.color

    if (p.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // `strip` squashes on the X axis over time to fake a tumbling ribbon.
      const squash = p.shape === 'strip' ? Math.abs(Math.cos(p.rot * 1.6)) * 0.85 + 0.15 : 1
      ctx.fillRect((-p.w / 2) * squash, -p.h / 2, p.w * squash, p.h)
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  ctx.restore()
  particles = alive

  if (particles.length) {
    raf = requestAnimationFrame(frame)
  } else {
    teardown()
  }
}

function spawn(list: Particle[]) {
  const context = ensureCanvas()
  if (!context) return
  // Hard cap keeps a rapid-fire tapper from melting a mid-range phone.
  particles = [...particles, ...list].slice(-420)
  if (!raf) {
    lastTime = 0
    raf = requestAnimationFrame(frame)
  }
}

function makeParticle(x: number, y: number, colors: string[], power: number): Particle {
  const angle = Math.random() * Math.PI * 2
  const speed = (0.4 + Math.random() * 0.85) * power
  const shape: Shape = Math.random() < 0.22 ? 'circle' : Math.random() < 0.5 ? 'strip' : 'rect'
  const w = shape === 'circle' ? 5 + Math.random() * 5 : 5 + Math.random() * 6
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - power * 0.42,
    rot: Math.random() * Math.PI,
    vrot: (Math.random() - 0.5) * 14,
    w,
    h: shape === 'circle' ? w : w * (1.1 + Math.random()),
    color: colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff',
    shape,
    life: 0,
    maxLife: 1.5 + Math.random() * 0.9,
  }
}

/** Small localised pop — used when a sticker is stuck onto the page. */
export function burst(x: number, y: number, colors: string[], count = 28): void {
  spawn(Array.from({ length: count }, () => makeParticle(x, y, colors, 520)))
}

/** Fires from an element's centre. Convenience for card reveals. */
export function burstFromElement(el: Element | null, colors: string[], count = 28): void {
  if (!el) return
  const r = el.getBoundingClientRect()
  burst(r.left + r.width / 2, r.top + r.height / 2, colors, count)
}

/**
 * Full-screen celebration: several cannons across the top plus two side
 * volleys, repeated a few times. Returns a cancel function.
 */
export function celebrate(colors: string[], waves = 5): () => void {
  const timers: Array<ReturnType<typeof setTimeout>> = []
  const w = typeof window === 'undefined' ? 800 : window.innerWidth
  const h = typeof window === 'undefined' ? 600 : window.innerHeight

  for (let wave = 0; wave < waves; wave += 1) {
    timers.push(
      setTimeout(() => {
        for (let i = 0; i < 4; i += 1) {
          const x = (w / 5) * (i + 1)
          spawn(Array.from({ length: 22 }, () => makeParticle(x, h * 0.12, colors, 620)))
        }
        spawn(Array.from({ length: 16 }, () => makeParticle(0, h * 0.75, colors, 760)))
        spawn(Array.from({ length: 16 }, () => makeParticle(w, h * 0.75, colors, 760)))
      }, wave * 620),
    )
  }

  return () => {
    timers.forEach(clearTimeout)
  }
}

export function stopConfetti(): void {
  if (raf || canvas) teardown()
}
