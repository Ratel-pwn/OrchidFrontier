/** Exercise the actual game, WebGL scene and controls in an isolated profile. */
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

const out = 'output/locomotion'
mkdirSync(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5291, strictPort: true, watch: null, hmr: false },
  cacheDir: 'output/locomotion/.vite',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto('http://127.0.0.1:5291/')
  await page.evaluate(async () => {
    const { FieldView } = await import('/src/field.ts')
    const original = FieldView.prototype.frame
    window.framesSeen = []
    FieldView.prototype.frame = function (dt, g, c, ...args) {
      if (window.uneven) dt = [1 / 30, 1 / 120, 1 / 60, 1 / 48][window.framesSeen.length % 4]
      original.call(this, dt, g, c, ...args)
      const p = g.player,
        root = this.actors[p.hero].root,
        cam = this.cam
      const project = (y) => root.position.clone().setY(y).project(cam).y
      const foot = project(0),
        head = project(1.8)
      const sun = this.scene.children.find((o) => o.isDirectionalLight && o.castShadow)
      const shadow = sun.shadow.matrix.elements.slice(12, 14).map((x) => x * sun.shadow.mapSize.x)
      const rel = cam.position.clone().sub(root.position).applyQuaternion(cam.quaternion.clone().invert())
      window.framesSeen.push({
        dt,
        yaw: c.yaw,
        body: Math.PI - root.rotation.y,
        x: p.x,
        z: p.z,
        foot,
        head,
        depth: rel.z,
        side: rel.x,
        speed: p.speed,
        fov: cam.fov,
        aim: c.aim,
        visible: root.visible,
        shadow,
        partner: this.coverage.get(this.actors[g.partner.hero]).value,
      })
      window.controls = c
    }
  })
  await page.locator('[data-action="roam"]').click()
  await page.waitForFunction(() => window.framesSeen.length > 24 && window.controls?.active)
  await page.waitForSelector('#toast.show', { state: 'hidden' })
  const sample = async (n, uneven = false) => {
    await page.evaluate((v) => {
      window.framesSeen = []
      window.uneven = v
    }, uneven)
    await page.waitForFunction((count) => window.framesSeen.length >= count, n)
    return page.evaluate(() => window.framesSeen)
  }
  const shot = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  const turn = async (angle, steps = 20) => {
    // Exercise the mousemove handler even on systems where pointer lock is unavailable.
    await page.evaluate(
      async ([a, steps]) => {
        const c = window.controls,
          delta = a / (0.0023 * c.sensitivity)
        const send = (dx) =>
          window.dispatchEvent(
            new MouseEvent('mousemove', { movementX: dx, clientX: c.lastX + dx, clientY: c.lastY }),
          )
        if (!document.pointerLockElement) send(0)
        for (let i = 0; i < steps; i++) {
          send(Math.round(((i + 1) * delta) / steps) - Math.round((i * delta) / steps))
          await new Promise(requestAnimationFrame)
        }
      },
      [angle, steps],
    )
  }
  const atRest = (await sample(3)).at(-1)
  await shot('back')
  await turn(Math.PI / 2)
  await page.waitForFunction(() => window.framesSeen.length >= 30)
  await shot('side')
  await turn(Math.PI / 2)
  const front = await page.evaluate(() => window.framesSeen.at(-1))
  await shot('front')
  await turn(Math.PI - 0.85, 36)
  const partner = await page.evaluate(() => window.framesSeen.at(-1).partner)
  await shot('partner')
  await turn(0.85)
  const circle = await page.evaluate(() => window.framesSeen)
  await sample(15)
  await page.keyboard.down('w')
  const natural = await sample(46)
  const uneven = await sample(38, true)
  await page.keyboard.down('Shift')
  await page.waitForFunction(() => window.framesSeen.at(-1).speed > 7)
  const sprint = await sample(42, true)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  const stop = await sample(32)
  await turn(Math.PI / 2)
  await page.mouse.down({ button: 'right' })
  const aim = (await sample(30)).at(-1)
  await shot('aim')
  await page.keyboard.press('x')
  const otherShoulder = (await sample(28)).at(-1)
  await page.mouse.up({ button: 'right' })
  const release = (await sample(39)).at(-1)
  await page.keyboard.press('x')
  await page.keyboard.down('w')
  const east = await sample(16)
  await turn(-Math.PI / 2)
  const north = await sample(16)
  await page.keyboard.up('w')
  const resting = (await sample(15)).at(-1)
  await turn(-Math.PI / 2)
  const lookBack = (await sample(15)).at(-1)
  await shot('after-run')
  await page.keyboard.press('m')
  await page.locator('[data-action="pin:academy"]').first().click()
  await page.locator('[data-action="tp:academy"]').first().click()
  await sample(12)
  await page.keyboard.down('s')
  await page.waitForFunction(() => window.framesSeen.at(-1).z > 25.3)
  await page.keyboard.up('s')
  const wall = (await sample(16)).at(-1)
  await shot('wall')
  await page.keyboard.down('w')
  await page.waitForFunction(() => window.framesSeen.at(-1).z < 20)
  await page.keyboard.up('w')
  const recovered = (await sample(35)).at(-1)
  await page.keyboard.press('F1')
  await page.waitForSelector('.guideGrid')
  await page.waitForTimeout(330)
  await shot('guide')
  const range = (rows, key) => Math.max(...rows.map((r) => r[key])) - Math.min(...rows.map((r) => r[key]))
  const diff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
  const timing = natural.map((r) => r.dt * 1000).sort((a, b) => a - b)
  const report = {
    atRest,
    front,
    aim,
    release,
    partner,
    wall,
    recovered,
    bodyDrift: diff(front.body, atRest.body),
    orbit: diff(front.yaw, atRest.yaw),
    jumpPx: range([atRest, ...natural, ...uneven, ...sprint, ...stop], 'foot') * 360,
    naturalFrameMs: {
      median: timing[Math.floor(timing.length * 0.5)],
      p95: timing[Math.floor(timing.length * 0.95)],
    },
    shadowSlip: Math.max(...natural.flatMap((r) => r.shadow.map((x) => Math.abs(x - Math.round(x))))),
    naturalSpreadMm: 1000 * range(natural.slice(8), 'depth'),
    unevenSpreadMm: 1000 * range(uneven, 'depth'),
    sprintSpreadMm: 1000 * range(sprint.slice(15), 'depth'),
    stopSpreadMm: 1000 * range(stop, 'depth'),
    errors,
  }
  console.log(report)
  writeFileSync(
    out + '/frames.json',
    JSON.stringify(
      { report, circle, natural, uneven, sprint, stop, east, north, resting, lookBack, otherShoulder },
      null,
      2,
    ),
  )
  assert.deepEqual(errors, [])
  assert.ok(report.shadowSlip < 0.001, 'stationary scenery keeps its shadow texels during movement')
  assert.ok(report.jumpPx < 0.1, 'steady ground anchor on screen')
  assert.ok(
    wall.depth < 2 && wall.head < 0.95 && recovered.foot > -0.9 && recovered.depth > 3,
    'wall framing and recovery',
  )
  assert.ok(
    partner < 0.05 && atRest.partner === 1 && front.partner === 1,
    'companion fades only across sightline',
  )
  assert.ok(
    report.orbit > 3.1 && report.bodyDrift < 0.01 && circle.at(-1).yaw - atRest.yaw > 6.27,
    'standing orbit',
  )
  assert.ok(
    circle.every((r) => diff(r.body, atRest.body) < 0.01 && r.visible && r.foot > -0.9 && r.head < 0.9),
    'full orbit',
  )
  assert.ok(
    east.at(-1).x > east[0].x && north.at(-1).z < north[0].z && diff(resting.body, resting.yaw) < 0.02,
    'camera-relative movement',
  )
  assert.ok(
    diff(resting.body, lookBack.body) < 0.01 && diff(lookBack.yaw, resting.yaw) > 1.55,
    'stationary after turn',
  )
  assert.ok(otherShoulder.side < -0.38 && aim.side > 0.38, 'shoulder switch')
  assert.ok(front.visible && front.foot > -0.9 && front.head < 0.9, 'full figure at rest')
  assert.ok(diff(aim.body, aim.yaw) < 0.02 && aim.aim && aim.fov < 37, 'aim alignment')
  assert.ok(!release.aim && release.fov > 47.9 && release.visible, 'return to exploration')
  assert.ok(
    Math.max(report.naturalSpreadMm, report.unevenSpreadMm, report.sprintSpreadMm, report.stopSpreadMm) < 1,
    'root-to-camera stability',
  )
} finally {
  await browser?.close()
  await server.close()
}
