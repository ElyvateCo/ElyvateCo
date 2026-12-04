'use client'

import { useEffect, useRef, useState } from 'react'

const SCROLL_MESSAGES = [
  { at: 0.0, text: 'Hi! I’m your Elyvate guide. Scroll to explore.' },
  { at: 0.2, text: 'Launch your store in minutes — no code needed.' },
  { at: 0.45, text: 'Get a branded subdomain the moment you sign up.' },
  { at: 0.7, text: 'Accept bKash, Nagad, Rocket, cards & COD.' },
  { at: 0.9, text: 'Manage products, orders & delivery in one place.' },
]

const TAP_MESSAGES = [
  'Elyvate lets you launch a store in minutes!',
  'Accept bKash, Nagad, Rocket & COD.',
  'Get your own subdomain instantly.',
  'Manage orders and inventory in one dashboard.',
  'No coding required — just your products.',
  'Free to start. Upgrade anytime.',
  'Your store, your brand, your way.',
  'Track deliveries and customers easily.',
]

export default function FloatingBot3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [msg, setMsg] = useState(SCROLL_MESSAGES[0].text)
  const [cursor, setCursor] = useState('grab')
  const overrideUntilRef = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let THREE: any
    let renderer: any
    let scene: any
    let camera: any
    let cat: any
    let raf = 0
    let disposed = false
    const disposables: any[] = []

    // drag / position state
    let pos = { x: 0, y: 0 }
    let scrollTarget = { x: 0, y: 0 }
    let dragging = false
    let moved = false
    let pointerStart = { x: 0, y: 0 }
    let dragStartPos = { x: 0, y: 0 }
    // overrideUntil tracked via overrideUntilRef
    let lastMsg = SCROLL_MESSAGES[0].text
    let currentProgress = 0

    const cleanup = () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      if (renderer) renderer.dispose()
      disposables.forEach(d => { try { d.dispose?.() } catch {} })
    }

    const computeScrollTarget = () => {
      const doc = document.documentElement
      const total = (doc.scrollHeight - window.innerHeight) || 1
      const p = Math.min(1, Math.max(0, window.scrollY / total))
      currentProgress = p
      const w = window.innerWidth
      const h = window.innerHeight
      const x = w - 90 + Math.sin(p * Math.PI * 4) * 24
      const y = 60 + p * (h - 140)
      scrollTarget = { x, y }
    }

    const onScroll = () => computeScrollTarget()

    const onResize = () => {
      if (!renderer || !camera) return
      const size = 72
      renderer.setSize(size, size, false)
      computeScrollTarget()
    }

    const setMessage = (text: string) => {
      if (text !== lastMsg) {
        lastMsg = text
        setMsg(text)
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      dragging = true
      moved = false
      pointerStart = { x: e.clientX, y: e.clientY }
      dragStartPos = { ...pos }
      try { canvas.setPointerCapture(e.pointerId) } catch {}
      setCursor('grabbing')
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - pointerStart.x
      const dy = e.clientY - pointerStart.y
      if (Math.hypot(dx, dy) > 5) moved = true
      pos = { x: dragStartPos.x + dx, y: dragStartPos.y + dy }
      container.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return
      dragging = false
      setCursor('grab')
      try { canvas.releasePointerCapture(e.pointerId) } catch {}
      if (!moved) {
        // tap → random message
        const random = TAP_MESSAGES[Math.floor(Math.random() * TAP_MESSAGES.length)]
        setMessage(random)
        overrideUntilRef.current = Date.now() + 4000
      }
    }

    const init = async () => {
      THREE = await import('three')
      if (disposed) return

      const size = 72
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
      renderer.setSize(size, size, false)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace

      scene = new THREE.Scene()
      camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50)
      camera.position.set(0, 0, 3.0)

      const ambient = new THREE.AmbientLight(0xffffff, 0.75)
      scene.add(ambient)
      const dir = new THREE.DirectionalLight(0xffffff, 1.05)
      dir.position.set(3, 4, 5)
      scene.add(dir)
      const fill = new THREE.DirectionalLight(0xfb923c, 0.3)
      fill.position.set(-3, 2, -2)
      scene.add(fill)

      // cute round cat built from primitives
      cat = new THREE.Group()

      // head
      const headGeo = new THREE.SphereGeometry(0.75, 32, 32)
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.5, metalness: 0.05 })
      const head = new THREE.Mesh(headGeo, headMat)
      cat.add(head)
      disposables.push(headGeo, headMat)

      // ears
      const earGeo = new THREE.ConeGeometry(0.22, 0.42, 4)
      const earMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
      const leftEar = new THREE.Mesh(earGeo, earMat)
      leftEar.position.set(-0.42, 0.78, 0)
      leftEar.rotation.z = 0.35
      cat.add(leftEar)
      const rightEar = new THREE.Mesh(earGeo, earMat)
      rightEar.position.set(0.42, 0.78, 0)
      rightEar.rotation.z = -0.35
      cat.add(rightEar)
      disposables.push(earGeo, earMat)

      // inner ears
      const innerEarGeo = new THREE.ConeGeometry(0.12, 0.24, 4)
      const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.6 })
      const lie = new THREE.Mesh(innerEarGeo, innerEarMat)
      lie.position.set(-0.42, 0.78, 0.05)
      lie.rotation.z = 0.35
      cat.add(lie)
      const rie = new THREE.Mesh(innerEarGeo, innerEarMat)
      rie.position.set(0.42, 0.78, 0.05)
      rie.rotation.z = -0.35
      cat.add(rie)
      disposables.push(innerEarGeo, innerEarMat)

      // eyes
      const eyeGeo = new THREE.SphereGeometry(0.13, 16, 16)
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 })
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
      leftEye.position.set(-0.22, 0.12, 0.66)
      cat.add(leftEye)
      const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
      rightEye.position.set(0.22, 0.12, 0.66)
      cat.add(rightEye)
      disposables.push(eyeGeo, eyeMat)

      // eye shine
      const shineGeo = new THREE.SphereGeometry(0.045, 8, 8)
      const shineMat = new THREE.MeshStandardMaterial({ color: 0xffffff })
      const ls = new THREE.Mesh(shineGeo, shineMat)
      ls.position.set(-0.17, 0.17, 0.76)
      cat.add(ls)
      const rs = new THREE.Mesh(shineGeo, shineMat)
      rs.position.set(0.27, 0.17, 0.76)
      cat.add(rs)
      disposables.push(shineGeo, shineMat)

      // nose
      const noseGeo = new THREE.SphereGeometry(0.07, 12, 12)
      const noseMat = new THREE.MeshStandardMaterial({ color: 0xf472b6 })
      const nose = new THREE.Mesh(noseGeo, noseMat)
      nose.position.set(0, -0.05, 0.72)
      nose.scale.set(1.2, 0.8, 0.9)
      cat.add(nose)
      disposables.push(noseGeo, noseMat)

      // cheeks (blush)
      const cheekGeo = new THREE.SphereGeometry(0.1, 12, 12)
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfca5a5, transparent: true, opacity: 0.55 })
      const lc = new THREE.Mesh(cheekGeo, cheekMat)
      lc.position.set(-0.42, -0.1, 0.62)
      cat.add(lc)
      const rc = new THREE.Mesh(cheekGeo, cheekMat)
      rc.position.set(0.42, -0.1, 0.62)
      cat.add(rc)
      disposables.push(cheekGeo, cheekMat)

      scene.add(cat)

      computeScrollTarget()
      pos = { ...scrollTarget }
      container.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`

      canvas.addEventListener('pointerdown', onPointerDown)
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerUp)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize)

      // ensure visible even before first frame
      container.style.transform = `translate3d(${scrollTarget.x}px, ${scrollTarget.y}px, 0)`

      const tick = () => {
        if (disposed) return

        if (!dragging) {
          pos.x += (scrollTarget.x - pos.x) * 0.12
          pos.y += (scrollTarget.y - pos.y) * 0.12
          container.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
        }

        // message logic
        const now = Date.now()
        if (now > overrideUntilRef.current) {
          let idx = 0
          for (let i = 0; i < SCROLL_MESSAGES.length; i++) if (currentProgress >= SCROLL_MESSAGES[i].at) idx = i
          setMessage(SCROLL_MESSAGES[idx].text)
        }

        // animate cat
        if (cat) {
          if (reduceMotion) {
            cat.rotation.y = 0
          } else {
            cat.rotation.y = Math.sin(Date.now() * 0.0012) * 0.25
            cat.position.y = Math.sin(Date.now() * 0.002) * 0.06
          }
        }

        renderer.render(scene, camera)
        raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
    }

    init().catch((err) => { console.error('FloatingBot3D init failed:', err) })
    return cleanup
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed top-0 left-0 z-50"
      style={{ willChange: 'transform', transform: 'translate3d(0px, 0px, 0px)', pointerEvents: 'auto', touchAction: 'none' }}
      aria-hidden="true"
    >
      <div className="relative w-[72px] h-[72px]">
        {/* CSS fallback so the bot is always visible even if WebGL fails */}
        <div className="absolute inset-0 rounded-full bg-orange-400 flex items-center justify-center pointer-events-none" aria-hidden="true">
          <span className="text-3xl leading-none select-none pointer-events-none">🐱</span>
        </div>
        <div className="absolute inset-0 rounded-full bg-brand-600/20 blur-xl pointer-events-none" aria-hidden="true" />
        <canvas
          ref={canvasRef}
          width={72}
          height={72}
          className="block drop-shadow-xl cursor-grab select-none"
          style={{ cursor, touchAction: 'none' }}
          onClick={() => {
            const random = TAP_MESSAGES[Math.floor(Math.random() * TAP_MESSAGES.length)]
            if (random !== msg) setMsg(random)
            overrideUntilRef.current = Date.now() + 4000
          }}
        />
        <div className="absolute top-1/2 right-full mr-3 -translate-y-1/2 w-44 max-w-[42vw] pointer-events-none">
          <div className="bg-white/95 backdrop-blur border border-surface-200 rounded-xl shadow-card px-3 py-2 text-xs text-ink-secondary leading-snug">
            {msg}
          </div>
        </div>
      </div>
    </div>
  )
}