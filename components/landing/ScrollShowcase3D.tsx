'use client'

import { useEffect, useRef, useState } from 'react'

type Message = { at: number; title: string; text: string }

const MESSAGES: Message[] = [
  { at: 0.0, title: 'Welcome to Elyvate', text: 'Launch your online store in minutes — no code, no designers, just your products.' },
  { at: 0.22, title: 'Your own storefront', text: 'Get a branded subdomain like rahim-fashion.elyvateco.com the moment you sign up.' },
  { at: 0.46, title: 'Payments that fit Bangladesh', text: 'Accept bKash, Nagad, Rocket, cards and cash on delivery out of the box.' },
  { at: 0.7, title: 'Manage everything in one place', text: 'Products, orders, customers, inventory and delivery — all from one dashboard.' },
  { at: 0.92, title: 'Start selling today', text: 'Sign up free and have your store live before your next cup of tea.' },
]

const MODELS = [
  '/models/MaterialsVariantsShoe.glb',
  '/models/GlamVelvetSofa.glb',
  '/models/SheenChair.glb',
  '/models/ToyCar.glb',
]

export default function ScrollShowcase3D() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [activeMsg, setActiveMsg] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let THREE: any
    let GLTFLoader: any
    let renderer: any
    let scene: any
    let camera: any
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
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement)
        }
      }
      disposables.forEach(d => { try { d.dispose?.() } catch {} })
    }

    let currentProgress = 0
    let targetProgress = 0

    const onScroll = () => {
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight
      const total = section.offsetHeight - vh
      const scrolled = -rect.top
      const p = total > 0 ? Math.min(1, Math.max(0, scrolled / total)) : 0
      targetProgress = p
    }

    const onResize = () => {
      if (!renderer || !camera) return
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    const init = async () => {
      THREE = await import('three')
      const gltfMod = await import('three/examples/jsm/loaders/GLTFLoader.js')
      GLTFLoader = gltfMod.GLTFLoader

      if (disposed) return

      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
      renderer.setSize(w, h, false)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.shadowMap.enabled = true

      scene = new THREE.Scene()
      // soft fog for depth
      scene.fog = new THREE.Fog(0xfafafa, 8, 26)

      camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 100)
      camera.position.set(0, 2.2, 6)

      // lighting
      const ambient = new THREE.AmbientLight(0xffffff, 0.6)
      scene.add(ambient)
      const dir = new THREE.DirectionalLight(0xffffff, 1.1)
      dir.position.set(5, 8, 4)
      dir.castShadow = true
      scene.add(dir)
      const fill = new THREE.DirectionalLight(0x818cf8, 0.4)
      fill.position.set(-4, 3, -2)
      scene.add(fill)

      // ground plane
      const groundGeo = new THREE.PlaneGeometry(60, 60)
      const groundMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 })
      const ground = new THREE.Mesh(groundGeo, groundMat)
      ground.rotation.x = -Math.PI / 2
      ground.position.y = -1.2
      ground.receiveShadow = true
      scene.add(ground)
      disposables.push(groundGeo, groundMat)

      // path curve
      const points = [
        new THREE.Vector3(-6, 0.6, 4),
        new THREE.Vector3(-3, 1.0, 1),
        new THREE.Vector3(0, 0.4, -2),
        new THREE.Vector3(3, 1.2, 0),
        new THREE.Vector3(6, 0.5, 3),
        new THREE.Vector3(4, 0.8, 6),
        new THREE.Vector3(0, 0.5, 5),
      ]
      const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5)
      disposables.push(curve)

      // product models placed along the path
      const loader = new GLTFLoader()
      const modelGroup = new THREE.Group()
      scene.add(modelGroup)
      const modelPositions = [0.05, 0.28, 0.52, 0.78]
      const loadedModels: any[] = []
      await Promise.all(MODELS.map((src, i) => new Promise<void>((resolve) => {
        loader.load(src, (gltf: any) => {
          if (disposed) { resolve(); return }
          const model = gltf.scene
          const t = modelPositions[i % modelPositions.length]
          const pt = curve.getPoint(t)
          model.position.copy(pt)
          model.position.y += 0.4
          model.scale.setScalar(0.9)
          model.traverse((child: any) => {
            if (child.isMesh) {
              child.castShadow = true
              child.receiveShadow = true
            }
          })
          // gentle float offset stored
          ;(model as any).userData.baseY = model.position.y
          ;(model as any).userData.phase = i * 1.3
          modelGroup.add(model)
          loadedModels.push(model)
          resolve()
        }, undefined, () => resolve())
      })))

      // robot (circular bot built from primitives)
      const robot = new THREE.Group()
      const bodyGeo = new THREE.SphereGeometry(0.35, 32, 32)
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.4, metalness: 0.3 })
      const body = new THREE.Mesh(bodyGeo, bodyMat)
      body.castShadow = true
      robot.add(body)
      disposables.push(bodyGeo, bodyMat)

      // eyes
      const eyeGeo = new THREE.SphereGeometry(0.07, 16, 16)
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
      leftEye.position.set(-0.12, 0.06, 0.28)
      robot.add(leftEye)
      const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
      rightEye.position.set(0.12, 0.06, 0.28)
      robot.add(rightEye)
      disposables.push(eyeGeo, eyeMat)

      // pupils
      const pupilGeo = new THREE.SphereGeometry(0.035, 12, 12)
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111827 })
      const lp = new THREE.Mesh(pupilGeo, pupilMat)
      lp.position.set(-0.12, 0.06, 0.33)
      robot.add(lp)
      const rp = new THREE.Mesh(pupilGeo, pupilMat)
      rp.position.set(0.12, 0.06, 0.33)
      robot.add(rp)
      disposables.push(pupilGeo, pupilMat)

      // antenna
      const antGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.25, 8)
      const antMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5 })
      const ant = new THREE.Mesh(antGeo, antMat)
      ant.position.set(0, 0.42, 0)
      robot.add(ant)
      const tipGeo = new THREE.SphereGeometry(0.05, 12, 12)
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
      const tip = new THREE.Mesh(tipGeo, tipMat)
      tip.position.set(0, 0.58, 0)
      robot.add(tip)
      disposables.push(antGeo, antMat, tipGeo, tipMat)

      // robot travels a parallel curve (offset outward)
      const robotPoints = points.map(p => new THREE.Vector3(p.x * 0.6, p.y + 0.2, p.z * 0.6))
      const robotCurve = new THREE.CatmullRomCurve3(robotPoints, true, 'catmullrom', 0.5)
      scene.add(robot)
      disposables.push(robotCurve)

      // initial
      onScroll()

      const tick = () => {
        if (disposed) return
        // smooth progress
        currentProgress += (targetProgress - currentProgress) * 0.08
        const p = reduceMotion ? targetProgress : currentProgress

        // update active message
        let idx = 0
        for (let i = 0; i < MESSAGES.length; i++) {
          if (p >= MESSAGES[i].at) idx = i
        }
        setActiveMsg(prev => (prev !== idx ? idx : prev))
        setProgress(p)

        // camera along curve
        const camT = (p * 0.9) % 1
        const camPos = curve.getPoint(camT)
        const lookT = (camT + 0.05) % 1
        const lookPos = curve.getPoint(lookT)
        camera.position.lerp(new THREE.Vector3(camPos.x, camPos.y + 2.4, camPos.z + 4.5), 0.06)
        camera.lookAt(lookPos.x, lookPos.y, lookPos.z)

        // float products
        modelGroup.children.forEach((m: any) => {
          const base = m.userData.baseY
          const phase = m.userData.phase
          m.position.y = base + Math.sin(Date.now() * 0.0015 + phase) * 0.15
          m.rotation.y += 0.004
        })

        // robot position
        const rT = (p * 0.95 + 0.02) % 1
        const rPos = robotCurve.getPoint(rT)
        robot.position.lerp(new THREE.Vector3(rPos.x, rPos.y + 0.4, rPos.z), 0.12)
        // face direction of travel
        const rLook = robotCurve.getPoint((rT + 0.02) % 1)
        robot.lookAt(rLook.x, robot.position.y, rLook.z)
        // antenna bob
        tip.position.y = 0.58 + Math.sin(Date.now() * 0.004) * 0.05

        renderer.render(scene, camera)
        raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onResize)
    }

    init()
    return cleanup
  }, [])

  const msg = MESSAGES[activeMsg]

  return (
    <section ref={sectionRef} className="relative" style={{ height: '420vh' }}>
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {/* gradient overlay for readability */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/40 via-transparent to-white/60" />

        {/* message card (robot speaks) */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[92%] max-w-xl z-10">
          <div className="bg-white/90 backdrop-blur border border-surface-200 rounded-2xl shadow-card p-5 flex items-start gap-4">
            <div className="shrink-0 w-11 h-11 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-lg shadow-xs">🤖</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 mb-1">Elyvate guide</p>
              <p className="font-display text-lg font-semibold leading-tight">{msg.title}</p>
              <p className="text-sm text-ink-secondary mt-1 leading-relaxed">{msg.text}</p>
            </div>
          </div>
          {/* progress bar */}
          <div className="mt-3 h-1.5 rounded-full bg-surface-200/80 overflow-hidden">
            <div className="h-full bg-brand-600 transition-[width] duration-150" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>

        {/* top label */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none">
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Scroll to explore</p>
          <p className="font-display text-2xl md:text-3xl font-semibold mt-1">A 3D tour of Elyvate</p>
        </div>
      </div>
    </section>
  )
}
