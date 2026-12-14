/** Read-only exercise of the vendored guidance, using the actual project loader and materials. */
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { evalPipe } from 'forma-3d'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../../', import.meta.url))
const output = root + 'output/market/'
await mkdir(output, { recursive: true })
const lock = JSON.parse(await readFile(new URL('./sources.json', import.meta.url)))
let checked = 0
async function verify(path, hash) {
  const text = (await readFile(path, 'utf8')).replaceAll('\r\n', '\n')
  assert.equal(createHash('sha256').update(text).digest('hex'), hash, path)
  checked++
}
for (const repo of lock.vendors) {
  for (const [name, hash] of Object.entries(repo.sha256)) {
    await verify(root + 'tools/skills-market/' + repo.localRoot + '/' + name, hash)
  }
}
for (const pkg of lock.packages) await verify(root + pkg.path, pkg.sha256)

// Check a real pierced metal ornament from npm run forma without changing it.
const stock = await readFile(root + 'output/forma/corolla.forma', 'utf8')
const result = await evalPipe(stock, { strict: true })
assert.ok(result.ok, result.text)
const piece = result.parts.corolla
assert.ok(piece.watertight && piece.components === 1 && piece.signed_volume > 0)
assert.equal(piece.genus, 3)
assert.equal(piece.non_manifold_edges + piece.non_manifold_verts, 0)

const server = await createServer({
  root,
  configFile: false,
  cacheDir: output + 'vite',
  server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
let browser
try {
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body style="margin:0"></body>',
      })
    return route.continue()
  })
  const rows = []
  for (const [index, name] of [
    [0, 'moling'],
    [4, 'moling-hd'],
  ]) {
    await page.goto(origin + '/fixture')
    const row = await page.evaluate(async (index) => {
      const T = await import('/node_modules/three/build/three.module.js')
      const { getAsset, Puppet, portraitLights } = await import('/src/cast.ts')
      const gltf = await getAsset(index)
      const puppet = new Puppet(gltf)
      const scene = new T.Scene()
      scene.background = new T.Color('#49566d')
      portraitLights(scene)
      scene.add(puppet.root)
      const camera = new T.OrthographicCamera(-0.54, 0.54, 1.8, -0.12, 0.01, 10)
      camera.position.z = 4
      const renderer = new T.WebGLRenderer({ antialias: true })
      renderer.setSize(360, 640)
      document.body.append(renderer.domElement)
      const gl = renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const stats = {
        revision: T.REVISION,
        backend: gl.getParameter(gl.VERSION),
        device: gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
        clips: {},
        morphs: [],
        materials: {},
      }
      puppet.model.traverse((node) => {
        if (!node.isSkinnedMesh) return
        const mat = node.material
        stats.materials[mat.name] = mat.customProgramCacheKey()
        stats.morphs.push(...Object.keys(node.morphTargetDictionary ?? {}))
      })
      stats.morphs = [...new Set(stats.morphs)]
      // Seek each clip independently; a moving hand anchor confirms a live skeleton.
      for (const clip of gltf.animations) {
        puppet.mixer.stopAllAction()
        puppet.mixer.clipAction(clip).reset().play()
        const points = [0.2, 0.6].map((phase) => {
          puppet.mixer.setTime(clip.duration * phase)
          return puppet.vial.getWorldPosition(new T.Vector3())
        })
        stats.clips[clip.name] = points[0].distanceTo(points[1])
      }
      puppet.mixer.stopAllAction()
      puppet.mixer.clipAction(T.AnimationClip.findByName(gltf.animations, 'idle')).reset().play()
      puppet.mixer.setTime(0.4)
      await renderer.compileAsync(scene, camera)
      renderer.render(scene, camera)
      const { calls, triangles } = renderer.info.render
      return {
        ...stats,
        calls,
        triangles,
        textures: renderer.info.memory.textures,
        programs: renderer.info.programs.length,
        glError: gl.getError(),
      }
    }, index)
    await page.screenshot({ path: output + name + '.png' })
    assert.deepEqual(errors, [])
    assert.equal(row.glError, 0)
    assert.deepEqual(row.morphs, ['Smile', 'Focus', 'Speak', 'Surprise', 'Concern', 'BlinkLeft', 'BlinkRight'])
    assert.ok(row.calls > 0 && row.triangles > 0 && row.programs > 0)
    for (const clip of ['idle', 'run', 'aim', 'inspect']) assert.ok(Number.isFinite(row.clips[clip]))
    assert.ok(row.clips.inspect > 0.001, 'Vial anchor did not move during inspect')
    assert.ok(row.materials.skin && row.materials.locks && row.materials.skin !== row.materials.locks)
    const model = await readFile(root + 'public/actors/' + name + '.glb')
    rows.push({ name, sha256: createHash('sha256').update(model).digest('hex'), ...row })
  }
  const report = { checked, corolla: { triangles: piece.tris, holes: piece.genus }, models: rows }
  await writeFile(output + 'probe.json', JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally {
  await browser?.close()
  await server.close()
}
