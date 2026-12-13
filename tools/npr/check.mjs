/** Render the game materials and measure the response of the two cheeks.
 * node tools/npr/check.mjs [--port 5216]
 */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const { values } = parseArgs({ options: { port: { type: 'string', default: '5216' } } })
const port = Number(values.port)
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535)
const root = fileURLToPath(new URL('../../', import.meta.url))
const dir = root + 'output/npr/verified'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  root,
  configFile: false,
  server: { host: '127.0.0.1', port, strictPort: true, watch: null, hmr: false },
  cacheDir: root + 'output/npr/.cache-' + port,
  optimizeDeps: { noDiscovery: true },
})
const errors = []
const report = {}
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage()
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.route('**/plate', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><body></body>',
    }),
  )
  await page.goto('http://127.0.0.1:' + port + '/plate')
  await page.evaluate(async () => {
    const { Puppet, getAsset, portraitLights } = await import('/src/cast.ts')
    const { atmosphere } = await import('/src/world/air.ts')
    const T = await import('/node_modules/three/build/three.module.js')
    const studio = new T.Scene(),
      field = new T.Scene(),
      camera = new T.PerspectiveCamera(29, 1, 0.015, 60)
    studio.background = new T.Color('#334a76')
    portraitLights(studio)
    const key = studio.children.find((c) => c.isDirectionalLight)
    atmosphere(field)
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.shadowMap.type = T.PCFShadowMap
    const gl = renderer.getContext()
    const models = new Map()
    window.draw = async ({ width, height, poses, asset = 4, outdoors = false }) => {
      const scene = outdoors ? field : studio
      if (!models.has(asset)) models.set(asset, new Puppet(await getAsset(asset)))
      const puppet = models.get(asset)
      const head = puppet.model.getObjectByName('Head')
      const probes = []
      scene.add(puppet.root)
      renderer.shadowMap.enabled = outdoors
      renderer.setSize(width * poses.length, height)
      renderer.setScissorTest(true)
      for (let i = 0; i < poses.length; i++) {
        const { yaw = 0, y = 1.54, d = 0.92, light = [-3, 4, 4], clip = 0, time = 0.76, turn = 0 } = poses[i]
        puppet.root.rotation.y = yaw
        puppet.play(clip, 0)
        puppet.mixer.setTime(time)
        const rotation = head.quaternion.clone()
        if (turn) head.rotateY(turn)
        key.position.set(...light)
        camera.position.set(0, y, d)
        camera.lookAt(0, y, 0)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setViewport(i * width, 0, width, height)
        renderer.setScissor(i * width, 0, width, height)
        renderer.render(scene, camera)
        if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('WebGL failure')
        if (!outdoors && asset === 4 && d <= 1) {
          // Probe the cheeks in bone space so the samples travel with the model.
          probes.push(
            [-1, 1].map((sign) => {
              const point = head.localToWorld(new T.Vector3(sign * 0.033, 0.06, 0.087)).project(camera)
              const x = i * width + Math.round((1 + point.x) * width * 0.5),
                y = Math.round((1 + point.y) * height * 0.5)
              const data = new Uint8Array(7 * 7 * 4)
              gl.readPixels(x - 3, y - 3, 7, 7, gl.RGBA, gl.UNSIGNED_BYTE, data)
              let sum = 0
              for (let j = 0; j < data.length; j += 4)
                sum += 0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]
              return Math.round(sum / 49)
            }),
          )
        }
        head.quaternion.copy(rotation)
      }
      scene.remove(puppet.root)
      const { calls, triangles } = renderer.info.render
      return {
        png: renderer.domElement.toDataURL().split(',')[1],
        stats: { calls, triangles, cheekLuma: probes },
      }
    }
  })
  const sets = {
    portrait: { width: 565, height: 645, poses: [{}, { yaw: -0.46 }, { yaw: -1.24 }] },
    near: { width: 705, height: 780, poses: [{ yaw: -0.46, y: 1.548, d: 0.79 }] },
    sun: {
      width: 430,
      height: 460,
      poses: [
        [-6, 3, -1],
        [-3, 4, 4],
        [1, 3, 5],
        [6, 3, 1],
      ].map((light) => ({ yaw: -0.16, y: 1.548, d: 0.86, light })),
    },
    head: { width: 460, height: 490, poses: [-0.49, 0, 0.49].map((turn) => ({ light: [-6, 3, 3], turn })) },
    body: { width: 535, height: 920, poses: [0, -0.84, Math.PI].map((yaw) => ({ yaw, y: 0.84, d: 3.87 })) },
    costume: {
      width: 726,
      height: 834,
      poses: [
        { yaw: -0.46, y: 1.4, d: 1.64 },
        { yaw: 2.5, y: 1.37, d: 1.57 },
      ],
    },
    pose: {
      width: 542,
      height: 654,
      poses: [
        { yaw: 0.68, y: 1.41, d: 1.48, clip: 1, time: 1.59 },
        { yaw: -1.25, y: 1.41, d: 1.52, clip: 2, time: 0.57 },
        { yaw: -0.46, y: 1.31, d: 1.81, clip: 3, time: 0.42 },
      ],
    },
    field: {
      width: 510,
      height: 680,
      asset: 0,
      outdoors: true,
      poses: [
        { y: 1.292, d: 1.864, clip: 3, time: 0.34 },
        { yaw: -0.81, y: 1.34, d: 1.864, clip: 2, time: 0.33 },
        { yaw: 3.28, y: 1.1, d: 2.96, clip: 3, time: 0.23 },
      ],
    },
  }
  for (const [name, args] of Object.entries(sets)) {
    const { png, stats } = await page.evaluate((args) => window.draw(args), args)
    writeFileSync(dir + '/' + name + '.png', Buffer.from(png, 'base64'))
    report[name] = stats
    assert.deepEqual(errors, [])
    assert.ok(stats.calls > 0 && stats.triangles > 0)
  }
  const [left, , , right] = report.sun.cheekLuma
  assert.ok(left[0] - left[1] > 15 && right[1] - right[0] > 15, 'Light reversal did not move the cheek shadow')
  const [towards, , away] = report.head.cheekLuma
  assert.ok(towards[1] - away[1] > 12, 'Head rotation did not change the cheek shadow')
  writeFileSync(dir + '/results.json', JSON.stringify(report, null, 2) + '\n')
  console.log('Rendered both models. Cheek luma, left to right light:', report.sun.cheekLuma)
  console.log('Cheek luma, head rotation:', report.head.cheekLuma)
  console.log(dir)
} finally {
  await browser?.close()
  await server.close()
}
