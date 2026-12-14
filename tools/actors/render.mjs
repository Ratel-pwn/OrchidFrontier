/** Render verification sheets with the same Three.js GLTFLoader as the game. */
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('./proof/', import.meta.url))
mkdirSync(dir, { recursive: true })
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 5186, strictPort: true, watch: null },
  optimizeDeps: { noDiscovery: true },
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('console', (e) => console.log(e.text()))
  page.on('pageerror', (e) => console.error(e.message))
  await page.route('**/plate', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script></body>',
    }),
  )
  await page.goto('http://127.0.0.1:5186/plate')
  const [actor = 'moling', set = 'main'] = process.argv.slice(2)
  await page.evaluate(async (actor) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
    const gltf = await new GLTFLoader().loadAsync('/actors/' + actor + '.glb')
    const model = gltf.scene
    const scene = new T.Scene()
    scene.background = new T.Color('#536078')
    scene.add(model, new T.HemisphereLight(0xfffaff, 0xe3caff, 1.88))
    for (const [x, y, z, c, i] of [
      [-3, 4, 4, 0xffebdf, 2.35],
      [1, 2, -2, 0xadbfff, 3.25],
      [-2, 0, -1, 0xffbb8f, 1.6],
    ]) {
      const l = new T.DirectionalLight(c, i)
      l.position.set(x, y, z)
      scene.add(l)
    }
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    document.body.appendChild(renderer.domElement)
    const mixer = new T.AnimationMixer(model)
    const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]))
    window.draw = async ({ size, poses }) => {
      const [w, h] = size
      renderer.setSize(w * poses.length, h)
      renderer.setScissorTest(true)
      for (const [i, [angle, y, height, clip = 'idle', phase = 0.4, x = 0, pitch = 0]] of poses.entries()) {
        await new Promise((r) => requestAnimationFrame(r))
        mixer.stopAllAction()
        clips[clip]?.reset().play()
        if (clips[clip]) mixer.setTime(clips[clip].getClip().duration * phase)
        scene.updateMatrixWorld(true)
        const a = (angle * Math.PI) / 180
        const d = height * 2.4
        const camera = new T.PerspectiveCamera(
          (2 * Math.atan(height / (2 * d)) * 180) / Math.PI,
          w / h,
          0.01,
          20,
        )
        camera.position.set(d * Math.sin(a) + x, y + d * pitch, d * Math.cos(a))
        camera.lookAt(x, y, 0)
        renderer.setViewport(i * w, 0, w, h)
        renderer.setScissor(i * w, 0, w, h)
        renderer.render(scene, camera)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
    }
  }, actor)
  const sets = {
    guardian: [
      [810, 780],
      [
        [0, 0.02, 2.95],
        [48, 0.08, 2.84],
      ],
    ],
    aim: [[710, 950], [[32, 1.26, 1.24, 'aim']]],
    runone: [[740, 915], [[176, 1.21, 1.23, 'run', 0.6]]],
    side: [
      [520, 615],
      [
        [-106, 1.534, 0.445],
        [-92, 1.534, 0.445],
        [-73, 1.534, 0.445],
      ],
    ],
    main: [
      [480, 900],
      [
        [0, 0.86, 1.8],
        [-77, 0.86, 1.8],
        [180, 0.86, 1.8],
      ],
    ],
    face: [
      [535, 624],
      [
        [0, 1.575, 0.358],
        [47, 1.575, 0.358],
        [90, 1.575, 0.358],
      ],
    ],
    pose: [
      [525, 724],
      [
        [-36, 1.26, 1.06, 'inspect'],
        [32, 1.26, 1.06, 'aim'],
        [-56, 1.26, 1.06, 'idle'],
      ],
    ],
    run: [
      [510, 692],
      [
        [90, 0.86, 1.94, 'run', 0],
        [90, 0.86, 1.94, 'run', 0.21],
        [90, 0.86, 1.94, 'run', 0.34],
      ],
    ],
    rear: [
      [510, 692],
      [
        [126, 1.28, 1.06, 'idle'],
        [176, 1.21, 1.23, 'run', 0.6],
        [170, 1.2, 1.82, 'idle', 0.4, 0, 0.66],
      ],
    ],
    blink: [
      [480, 510],
      [
        [0, 1.572, 0.32, 'idle', 0.314],
        [55, 1.572, 0.32, 'idle', 0.314],
        [0, 1.572, 0.32, 'idle', 0.06],
      ],
    ],
  }
  for (const key of set.split(',')) {
    const [size, poses] = sets[key]
    await page.setViewportSize({ width: size[0] * poses.length, height: size[1] })
    await page.evaluate((args) => window.draw(args), { size, poses })
    await page.screenshot({ path: dir + actor + '-' + key + '.png' })
  }
} finally {
  await browser.close()
  await server.close()
}
