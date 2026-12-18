'use client'

import { useEffect, useRef } from 'react'
import { HERO_ROLES, DEFAULT_HERO_ROLE, heroRoleRgb } from '@/lib/heroRoles'

// A small canvas jelly that morphs between role shapes as the page scrolls.
// Lighter than the WebGL hero: one 2D canvas, brand colours, eyes that look
// around. Shapes are the four Elyvate roles plus plain jelly.

const SHAPES = [
  [1.35, 0.72, 0, 0.06, 0.34],
  [0.82, 1.22, 0, 0.05, 0.26],
  [1.0, 1.0, 0.18, 0.04, 0.30],
  [1.12, 0.95, -0.12, 0.05, 0.30],
  [1.0, 1.0, 0, 0.08, 0.30],
]

export default function JellyMorphAgent({ active = 4, size = 220, autoCycle = true }: { active?: number; size?: number; autoCycle?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const autoCycleRef = useRef(autoCycle)
  autoCycleRef.current = autoCycle
  const stateRef = useRef({ morph: active, target: active, lookX: 0, lookY: 0, t: 0, ptrX: 0, ptrY: 0, seen: -99, lastSet: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)

    // Colours follow the landing page role theme and ease toward it.
    const initRole = HERO_ROLES[DEFAULT_HERO_ROLE]
    const cur = {
      jelly: heroRoleRgb(initRole, '500'),
      light: heroRoleRgb(initRole, '300'),
      deep: heroRoleRgb(initRole, '600'),
    }
    const rgb = (c: [number, number, number]) =>
      `${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)}`

    const state = stateRef.current
    let raf = 0
    let last = performance.now()

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      state.ptrX = ((e.clientX - r.left) / r.width) * 2 - 1
      state.ptrY = 1 - ((e.clientY - r.top) / r.height) * 2
      state.seen = state.t
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      state.t += dt

      // ease jelly colour toward the page's current role palette
      const page = document.querySelector('[data-hero-page]')
      const roleIdx = Number(page?.getAttribute('data-hero-role') ?? DEFAULT_HERO_ROLE)
      const role = HERO_ROLES[roleIdx] ?? initRole
      const ck = 1 - Math.exp(-dt * 3)
      const targets = [
        heroRoleRgb(role, '500'),
        heroRoleRgb(role, '300'),
        heroRoleRgb(role, '600'),
      ]
      const curs = [cur.jelly, cur.light, cur.deep]
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 3; i++) {
          curs[k][i] += (targets[k][i] - curs[k][i]) * ck
        }
      }

      // morph toward target shape
      const fd = state.target - state.morph
      if (Math.abs(fd) > 0.001) state.morph += fd * Math.min(1, dt * 8)
      else state.morph = state.target

      // Auto-cycle through the role shapes when idle.
      if (autoCycleRef.current && Math.abs(state.target - state.morph) < 0.001) {
        if (!state.lastSet) state.lastSet = now
        if (now - state.lastSet > 3500) {
          state.target = (Math.round(state.morph) + 1) % 5
          state.lastSet = now
        }
      }

      const idx = Math.floor(((state.morph % 5) + 5) % 5)
      const next = (idx + 1) % 5
      const frac = state.morph - Math.floor(state.morph)
      const a = SHAPES[idx]
      const b = SHAPES[next]
      const lerp = (i: number) => a[i] + (b[i] - a[i]) * frac
      const ax = lerp(0), ay = lerp(1), rot = lerp(2), wob = lerp(3), eyeSpread = lerp(4)

      // eyes look at pointer or wander
      let lx = 0, ly = 0
      if (state.t - state.seen < 2.5) {
        lx = state.ptrX * 0.6
        ly = state.ptrY * 0.5
      } else {
        lx = Math.sin(state.t * 0.5) * 0.4
        ly = Math.sin(state.t * 0.7 + 1) * 0.25
      }
      state.lookX += (lx - state.lookX) * Math.min(1, dt * 6)
      state.lookY += (ly - state.lookY) * Math.min(1, dt * 6)

      const cx = size / 2, cy = size / 2
      const r = size * 0.34

      ctx.clearRect(0, 0, size, size)

      // blob outline
      const pts = 64
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rot + Math.sin(state.t * 0.6) * 0.04)
      ctx.beginPath()
      for (let i = 0; i <= pts; i++) {
        const ang = (i / pts) * Math.PI * 2
        const w = 1 + wob * Math.sin(ang * 3 + state.t * 1.7) + (wob * 0.5) * Math.sin(ang * 5 - state.t * 1.2)
        const x = Math.cos(ang) * r * ax * w
        const y = Math.sin(ang) * r * ay * w
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()

      // gradient fill
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 1.4)
      grad.addColorStop(0, `rgb(${rgb(cur.light)})`)
      grad.addColorStop(0.5, `rgb(${rgb(cur.jelly)})`)
      grad.addColorStop(1, `rgb(${rgb(cur.deep)})`)
      ctx.fillStyle = grad
      ctx.fill()

      // glossy highlight
      const hg = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 0, -r * 0.35, -r * 0.4, r * 0.7)
      hg.addColorStop(0, 'rgba(255,255,255,0.55)')
      hg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = hg
      ctx.fill()

      // eyes
      const eyeY = -r * 0.05
      const spread = r * eyeSpread
      for (let s = -1; s <= 1; s += 2) {
        const ex = s * spread + state.lookX * r * 0.06
        const ey = eyeY - state.lookY * r * 0.06
        ctx.fillStyle = '#17060b'
        ctx.beginPath()
        ctx.ellipse(ex, ey, r * 0.11, r * 0.15, 0, 0, Math.PI * 2)
        ctx.fill()
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.beginPath()
        ctx.ellipse(ex - r * 0.04, ey - r * 0.06, r * 0.04, r * 0.05, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [size])

  useEffect(() => {
    stateRef.current.target = active
    stateRef.current.lastSet = performance.now()
  }, [active])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="block"
      aria-hidden="true"
    />
  )
}