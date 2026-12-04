'use client'

import { useEffect, useRef, useState } from 'react'

const MESSAGES = [
  { at: 0.0, text: 'Hi! I’m your Elyvate guide. Scroll to explore.' },
  { at: 0.2, text: 'Launch your store in minutes — no code needed.' },
  { at: 0.45, text: 'Get a branded subdomain the moment you sign up.' },
  { at: 0.7, text: 'Accept bKash, Nagad, Rocket, cards & COD.' },
  { at: 0.9, text: 'Manage products, orders & delivery in one place.' },
]

export default function FloatingBot3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [msg, setMsg] = useState(MESSAGES[0].text)
  const [visible, setVisible] = useState(true)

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
    let robot: any
    let raf = 0
    let disposed = false
    const disposables: any[] = []

    const cleanup = () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (renderer) {
        renderer.dispose()
      }
      disposables.forEach(d => { try { d.dispose?.() } catch {} })
    }

    let progress = 0
    let targetProgress = 0

    const computeProgress = () => {
      const doc = document.documentElement
      const total = (doc.scrollHeight - window.innerHeight) || 1
      const p = window.scrollY / total
      targetProgress = Math.min(1, Math.max(0, p))
    }

    const onScroll = () => computeProgress()
    const onResize = () => {
      if (!renderer || !camera) return
      const size = 96
      renderer.setSize(size, size, false)
    }

    const positionBot = (p: number) => {
      const w = window.innerWidth
      const h = window.innerHeight
      // travel down the right side with a gentle sway
      const x = w - 110 + Math.sin(p * Math.PI * 4) * 30
      const y = 90 + p * (h - 200)
      container.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }

    const init = async () => {
      THREE = await import('three')
      if (disposed) return

      const size = 96
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
      renderer.setSize(size, size, false)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace

      scene = new THREE.Scene()
      camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50)
      camera.position.set(0, 0, 3.2)

      const ambient = new THREE.AmbientLight(0xffffff, 0.7)
      scene.add(ambient)
      const dir = new THREE.DirectionalLight(0xffffff, 1.0)
      dir.position.set(3, 4, 5)
      scene.add(dir)
      const fill = new THREE.DirectionalLight(0x818cf8, 0.35)
      fill.position.set(-3, 2, -2)
      scene.add(fill)

      // robot
      robot = new THREE.Group()
      const bodyGeo = new THREE.SphereGeometry(0.7, 32, 32)
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.4, metalness: 0.3 })
      const body = new THREE.Mesh(bodyGeo, bodyMat)
      body.castShadow = true
      robot.add(body)
      disposables.push(bodyGeo, bodyMat)

      const eyeGeo = new THREE.SphereGeometry(0.14, 16, 16)
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
      leftEye.position.set(-0.22, 0.12, 0.58)
      robot.add(leftEye)
      const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
      rightEye.position.set(0.22, 0.12, 0.58)
      robot.add(rightEye)
      disposables.push(eyeGeo, eyeMat)

      const pupilGeo = new THREE.SphereGeometry(0.07, 12, 12)
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111827 })
      const lp = new THREE.Mesh(pupilGeo, pupilMat)
      lp.position.set(-0.22, 0.12, 0.66)
      robot.add(lp)
      const rp = new THREE.Mesh(pupilGeo, pupilMat)
      rp.position.set(0.22, 0.12, 0.66)
      robot.add(rp)
      disposables.push(pupilGeo, pupilMat)

      const antGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8)
      const antMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5 })
      const ant = new THREE.Mesh(antGeo, antMat)
      ant.position.set(0, 0.95, 0)
      robot.add(ant)
      const tipGeo = new THREE.SphereGeometry(0.09, 12, 12)
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
      const tip = new THREE.Mesh(tipGeo, tipMat)
      tip.position.set(0, 1.2, 0)
      robot.add(tip)
      disposables.push(antGeo, antMat, tipGeo, tipMat)

      scene.add(robot)

      computeProgress()
      positionBot(targetProgress)

      const tick = () => {
        if (disposed) return
        progress += (targetProgress - progress) * (reduceMotion ? 1 : 0.12)
        const p = reduceMotion ? targetProgress : progress

        // message
        let idx = 0
        for (let i = 0; i < MESSAGES.length; i++) if (p >= MESSAGES[i].at) idx = i
        setMsg(MESSAGES[idx].text)

        // position
        positionBot(p)

        // animate robot
        if (robot) {
          robot.rotation.y += reduceMotion ? 0 : 0.02
          tip.position.y = 1.2 + Math.sin(Date.now() * 0.004) * 0.08
        }

        renderer.render(scene, camera)
        raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize)
    }

    init()

    // hide on very small screens? keep visible
    return cleanup
  }, [])

  if (!visible) return null

  return (
    <div
      ref={containerRef}
      className="fixed top-0 left-0 z-50 pointer-events-none"
      style={{ willChange: 'transform' }}
      aria-hidden="true"
    >
      <div className="relative">
        <canvas ref={canvasRef} width={96} height={96} className="block drop-shadow-lg" />
        <div className="absolute top-1/2 left-full ml-3 -translate-y-1/2 w-48 max-w-[40vw]">
          <div className="bg-white/95 backdrop-blur border border-surface-200 rounded-xl shadow-card px-3 py-2 text-xs text-ink-secondary leading-snug">
            {msg}
          </div>
        </div>
      </div>
    </div>
  )
}