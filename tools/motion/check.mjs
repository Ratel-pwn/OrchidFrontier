/** Verify both GLBs and the live gallery. Optional argument: isolated actors directory. */
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import { PNG } from 'pngjs'

const folder = 'output/motion'
const actors = resolve(process.argv[2] ?? 'public/actors')
const report = {}
const names = ['Smile', 'Focus', 'Speak', 'Surprise', 'Concern']
await mkdir(folder, { recursive: true })
for (const stem of ['moling', 'moling-hd']) {
  const bytes = await readFile(resolve(actors, stem + '.glb'))
  const { issues } = await validator.validateBytes(bytes)
  assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues.messages.slice(0, 4)))
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
  const face = doc.meshes.find((m) => m.extras?.targetNames)
  assert.deepEqual(face.extras.targetNames, [...names, 'BlinkLeft', 'BlinkRight'])
  assert.equal(face.primitives.length, 3)
  const affected = {}
  for (const p of face.primitives) {
    const key = doc.materials[p.material].name
    affected[key] = p.targets.map((t) => doc.accessors[t.POSITION].sparse.count)
    assert(affected[key].every((count) => count > 0))
  }
  report[stem] = affected
}
const server = await createServer({
  cacheDir: folder + '/.vite',
  server: { host: '127.0.0.1', port: 5217, strictPort: true, watch: null, hmr: false },
  optimizeDeps: { entries: ['index.html'] },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  if (process.argv[2])
    await page.route(/\/actors\/moling(-hd)?\.glb$/, (route) =>
      route.fulfill({
        path: resolve(actors, route.request().url().split('/').at(-1)),
        contentType: 'model/gltf-binary',
      }),
    )
  const click = (action) =>
    page
      .locator('button[data-action="' + action + '"]')
      .first()
      .click()
  const scrub = async (value) => {
    await page.locator('#scrub').evaluate((e, v) => {
      e.value = String(v)
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
    await page.locator('#playClip[aria-label="播放"]').waitFor()
  }
  const frame = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const shot = async (name, crop = false) => {
    await frame()
    return page.screenshot({
      path: folder + '/' + name + '.png',
      clip: crop ? { x: 448, y: 74, width: 544, height: 644 } : undefined,
    })
  }
  await page.goto('http://127.0.0.1:5217/?gallery')
  await page.locator('#loader').waitFor({ state: 'hidden' })
  await click('view:6')
  await scrub(0.22)
  await shot('gallery')
  const images = []
  for (const [i, name] of ['auto', ...names].entries()) {
    await click('expression:' + i)
    await page.locator('[data-action="expression:' + i + '"].on').waitFor()
    images.push(PNG.sync.read(await shot(name, true)))
  }
  const grid = new PNG({ width: 544 * 3, height: 644 * 2 })
  for (const [i, img] of images.entries())
    PNG.bitblt(img, grid, 0, 0, 544, 644, (i % 3) * 544, Math.floor(i / 3) * 644)
  await writeFile(folder + '/expressions.png', PNG.sync.write(grid))
  // Count pixels in the middle of the face, excluding all user interface.
  report.changedPixels = images.slice(1).map((img) => {
    let changed = 0
    for (let y = 200; y < 555; y++)
      for (let x = 80; x < 460; x++) {
        const offset = (y * 544 + x) * 4
        if (Math.abs(img.data[offset] - images[0].data[offset]) > 15) changed++
      }
    assert(changed > 1000, 'Expression did not change the rendered face')
    return changed
  })
  await click('expression:0')
  await click('view:1')
  await click('pose:1')
  await scrub(0.55)
  const accent = PNG.sync.read(await shot('elixir'))
  await scrub(0.12)
  await shot('examine')
  await scrub(0.765)
  await shot('relax')
  await scrub(0.55)
  const replay = PNG.sync.read(await shot('replay'))
  assert.equal(accent.width, replay.width)
  assert.equal(accent.height, replay.height)
  // Seek to the same point twice. Dust, light, camera, hands and expressions
  // must all settle in the same place when playback is paused.
  let drift = 0
  for (let y = 130; y < 680; y++)
    for (let x = 378; x < 1024; x++) {
      const i = (y * accent.width + x) * 4
      if (Math.abs(accent.data[i + 1] - replay.data[i + 1]) > 10) drift++
    }
  report.seekDriftPixels = drift
  assert(drift < 100, 'vial seek mismatch ' + drift)
  await click('pose:0')
  await click('view:6')
  await click('expression:1')
  await scrub(0.314)
  await shot('blink', true)
  await scrub(0.22)
  await click('view:2')
  await click('expression:4')
  await shot('side')
  await click('view:0')
  await click('pose:3')
  await click('expression:0')
  await page.locator('#playClip[aria-label="暂停"]').waitFor()
  await shot('run')
  await click('playClip')
  const paused = await page.locator('#seconds').textContent()
  await frame()
  assert.equal(await page.locator('#seconds').textContent(), paused)
  await click('model:1')
  await page.locator('[data-action="model:1"].chosen').waitFor()
  assert.equal(await page.locator('[data-action^="expression:"]').count(), 0)
  report.runtime = await page.evaluate(async () => {
    const { getAsset, Puppet } = await import('/src/cast.ts')
    const { ActorMotion } = await import('/src/motion/actor.ts')
    const limits = {
      Tresses: 0.095,
      Ends: 0.16,
      'Curl-1': 0.12,
      Curl1: 0.12,
      Bottle0: 0.075,
      Bottle1: 0.075,
      'Drop-1': 0.29,
      Drop1: 0.29,
      'Sash-1': 0.12,
      Sash1: 0.12,
      'Silk-1': 0.19,
      Silk1: 0.19,
    }
    const results = []
    for (const index of [0, 4]) {
      const gltf = await getAsset(index)
      const actor = new Puppet(gltf)
      const motion = new ActorMotion(actor)
      const verify = (ok, msg) => {
        if (!ok) throw Error(msg)
      }
      const joints = Object.keys(limits).map((name) => actor.model.getObjectByName(name))
      const read = () => joints.map((node) => node.quaternion.clone().normalize())
      const peaks = Object.fromEntries(Object.keys(limits).map((k) => [k, 0]))
      const ink = actor.model
        .getObjectByProperty('name', 'Face')
        .children.find((m) => m.material.name === 'ink')
      const w = ink.morphTargetInfluences
      const value = (name) => w[ink.morphTargetDictionary[name]]
      // Same path used in the field, with direction and speed changes.
      const player = { x: 0, z: 0, yaw: Math.PI, hp: 1, maxHp: 1, speed: 0, hit: 0 }
      for (let i = 0; i < 180; i++) {
        const dt = i % 3 === 0 ? 1 / 30 : 1 / 60
        player.speed = i >= 30 && i < 130 ? 4 : 0
        player.yaw = Math.PI + (i >= 90 ? 1.2 : 0)
        player.z += Math.cos(Math.PI - player.yaw) * player.speed * dt
        player.x += Math.sin(Math.PI - player.yaw) * player.speed * dt
        motion.beforeClip()
        actor.advance(player, dt, i >= 75 && i < 120, i >= 40 && i < 50)
        const base = read()
        motion.afterClip(dt, 0, i >= 140 && i < 150)
        if (i === 100) verify(value('Focus') > 0.9, 'missing aim expression')
        if (i === 148) verify(value('Concern') > 0.85, 'missing impact expression')
        verify(
          w.every((x) => x >= 0 && x <= 1) && w.slice(0, 5).reduce((a, b) => a + b, 0) <= 1.0001,
          'invalid facial blend',
        )
        const applied = read()
        for (const [j, node] of joints.entries()) {
          const angle = base[j].angleTo(applied[j])
          peaks[node.name] = Math.max(peaks[node.name], angle)
          verify(angle < limits[node.name] + 1e-6, node.name + ' exceeded swing limit')
        }
        motion.beforeClip()
        read().forEach((q, j) => verify(q.angleTo(base[j]) < 1e-6, 'drift on ' + joints[j].name))
      }
      verify(
        Object.values(peaks).every((v) => v > 0.01),
        'inactive spring',
      )
      // Seeking resets secondary state while preserving the blink tracks.
      actor.mixer.stopAllAction()
      actor.actions[0].reset().play()
      motion.beforeClip(true)
      actor.mixer.setTime(0.314 * actor.actions[0].getClip().duration)
      motion.expression(0, 1)
      verify(value('Smile') === 1, 'missing paused expression')
      for (const side of ['Left', 'Right']) verify(value('Blink' + side) > 0.99, 'missing blink')
      const controls = {}
      for (const name of ['Gaze1', 'Digit-1_1', 'Tip1_4', 'Bend-1', 'Apron', 'Vial']) {
        const node = actor.model.getObjectByName(name)
        verify(node?.isBone, name + ' not bound')
        controls[name] = { node, q: node.quaternion.clone(), p: node.position.clone(), angle: 0, distance: 0 }
      }
      const study = []
      for (const t of [0.0, 0.32, 0.55, 0.765, 0.94]) {
        actor.play(1, 0)
        motion.beforeClip(true)
        actor.mixer.setTime(t * actor.actions[1].getClip().duration)
        motion.expression(0, 0)
        study.push([value('Focus'), value('Surprise'), value('Smile')])
        for (const state of Object.values(controls)) {
          state.angle = Math.max(state.angle, state.q.angleTo(state.node.quaternion))
          state.distance = Math.max(state.distance, state.p.distanceTo(state.node.position))
        }
      }
      verify(study[1][0] > 0.4 && study[2][1] > 0.45 && study[3][2] > 0.55, 'inspect beats')
      const ranges = {}
      for (const [key, { angle, distance }] of Object.entries(controls)) {
        ranges[key] = { rotation: angle, travelMm: distance * 1000 }
        verify(angle > 0.005 || distance > 0.00025, 'frozen ' + key)
      }
      // Compare a sustained moving aim with two independent reference actors.
      // Check the frames on both sides of a leg wrap and the 2.6s breathing loop.
      const runner = new Puppet(gltf)
      const aiming = new Puppet(gltf)
      const moving = new Puppet(gltf)
      runner.play(3, 0)
      aiming.play(2, 0)
      moving.play(3, 0)
      for (const p of [runner, moving]) p.mixer.update(0.327)
      moving.play(4, 0)
      const compare = (ref, bone) => {
        const x = ref.model.getObjectByName(bone)
        const y = moving.model.getObjectByName(bone)
        const angle = x.quaternion.clone().normalize().angleTo(y.quaternion.clone().normalize())
        verify(angle < 1e-5 && x.position.distanceTo(y.position) < 1e-6, 'phase drift ' + bone)
      }
      const steps = 192
      for (let i = 0; i < steps; i++) {
        for (const p of [runner, aiming, moving]) p.mixer.update(1 / 60)
        for (const bone of ['Thigh1', 'Knee-1', 'Foot1', 'Train']) compare(runner, bone)
        for (const bone of ['Chest', 'Head', 'Wrist-1', 'Bend-1', 'Gaze1', 'Vial']) compare(aiming, bone)
      }
      moving.play(2, 0)
      moving.mixer.update(0)
      compare(aiming, 'Wrist-1')
      moving.play(3, 0)
      moving.mixer.update(0.273)
      moving.play(4, 0)
      moving.mixer.update(0.086)
      moving.play(3, 0)
      verify(Math.abs(moving.actions[3].time - 0.359) < 1e-6, 'lost stride on aim release')
      results.push({ index, frames: 180, movingAimFrames: steps, peaks, ranges, study })
    }
    return results
  })
  assert.deepEqual(errors, [])
  await writeFile(folder + '/motion.json', JSON.stringify(report, null, 2))
  console.log(report)
} finally {
  await browser?.close()
  await server.close()
}
