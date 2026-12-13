/** Run against a freshly built dist/ in an isolated Chromium profile. */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from 'playwright'

const folder = 'output/playwright'
mkdirSync(folder, { recursive: true })
const port = Number(process.env.SMOKE_PORT ?? 4191)
const server = await preview({ preview: { port, host: '127.0.0.1', strictPort: true } })
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
const status = {}
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
const wait = (ms) => page.waitForTimeout(ms)
const shot = async (name) => {
  await wait(320)
  await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
}
const click = async (action) =>
  page
    .locator('button[data-action="' + action + '"]:visible')
    .first()
    .click({ timeout: 6500 })
const press = (k) => page.keyboard.press(k)
const see = (selector) => page.waitForSelector(selector, { state: 'visible', timeout: 15000 })
const hidden = (selector) => page.waitForSelector(selector, { state: 'hidden', timeout: 6000 })
const run = () => page.evaluate(() => localStorage.getItem('orchid.frontier.run.v1'))
const saved = async () => JSON.parse(await run()).main
const stage = async (name) =>
  page.waitForFunction(
    (n) => JSON.parse(localStorage.getItem('orchid.frontier.run.v1')).main.stage === n,
    name,
    { timeout: 8000 },
  )
const hud = async () => {
  await see('#hud #goal')
  await hidden('#loader')
  await wait(330)
}
const ready = async () => {
  await hidden('#panel')
  await wait(160)
}
const title = async () => {
  await press('p')
  await see('#panel.pause')
  await click('home')
  await see('#home')
}
async function sample(label) {
  status[label] = await page.evaluate(async () => {
    const canvas = document.querySelector('#view')
    const gl = canvas.getContext('webgl2')
    const data = [],
      start = performance.now()
    let t = start
    while (t - start < 2500) {
      const n = await new Promise(requestAnimationFrame)
      if (n > t) data.push(n - t)
      t = n
    }
    data.sort((a, b) => a - b)
    return {
      gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      size: [canvas.width, canvas.height],
      fps: +((1000 * data.length) / (t - start)).toFixed(1),
      p95ms: +data[Math.floor(data.length * 0.95)].toFixed(2),
    }
  })
  console.log(label, status[label])
}
try {
  await page.goto('http://127.0.0.1:' + port)
  await see('#journey button')
  await shot('title')
  await click('settings')
  await click('quality:2')
  await click('quality:1')
  await click('back')
  await click('gallery')
  await see('#turntable')
  await hidden('#loader')
  await shot('moling')
  await click('view:1')
  await shot('face')
  await click('view:2')
  await shot('profile')
  await click('view:3')
  await shot('back')
  await click('view:4')
  await shot('hairpin')
  await click('view:5')
  await shot('vial')
  await click('view:0')
  for (const i of [1, 2, 3]) {
    await click('pose:' + i)
    await click('playClip')
    await page.locator('#scrub').evaluate(
      (node, v) => {
        node.value = v
        node.dispatchEvent(new Event('input', { bubbles: true }))
      },
      i === 1 ? 0.32 : 0.23,
    )
    await shot('pose-' + i)
  }
  await click('pose:0')
  for (const [i, title] of ['默翎', '默羽', '玉', '值勤教官'].entries()) {
    await click('model:' + i)
    await page.waitForFunction((n) => document.querySelector('.stDetail h2')?.textContent === n, title)
    if (i) await shot('actor-' + i)
  }
  await click('model:0')
  await click('lead:0')
  await hud()
  await shot('academy')
  status.locked = await page.evaluate(() => !!document.pointerLockElement)
  await sample('academy')
  await press('b')
  await see('.loadout')
  await click('equip:1:1')
  await shot('loadout')
  await press('b')
  await ready()
  await page.waitForFunction(() => document.getElementById('capacity').innerText.includes('36'))
  await press('2')
  await wait(180)
  assert.equal((await saved()).hero, 1)
  await press('1')
  await wait(180)
  assert.equal((await saved()).hero, 0)
  await press('c')
  await see('.roster')
  await shot('squad')
  await click('back')
  await ready()
  await press('v')
  await click('order:2')
  await shot('orders')
  await click('order:0')
  await click('back')
  await ready()
  await press('j')
  await see('.contract')
  await shot('archive')
  await page.locator('.contract button').first().click()
  await ready()
  assert.ok(JSON.parse(await run()).contracts.active)
  await press('j')
  await page.locator('.contract button').first().click()
  await ready()
  await page.keyboard.down('Tab')
  await see('.disc')
  await page.mouse.move(700, 400)
  await page.mouse.move(700, 160)
  await shot('wheel')
  await page.keyboard.up('Tab')
  await wait(150)
  if (await page.locator('#panel').isVisible()) {
    await click('back')
    await ready()
  }
  await press('m')
  await see('#chart')
  await shot('map')
  await press('m')
  await ready()
  await page.keyboard.down('w')
  await see('#prompt')
  await page.keyboard.up('w')
  await press('f')
  await stage('valley')
  await shot('commission')
  await page.reload()
  await click('start')
  await hud()
  await stage('valley')
  assert.equal((await saved()).gear[1], 1)
  await title()
  const prior = await run()
  await click('roam')
  await hud()
  for (const id of ['market', 'valley', 'ruins', 'academy']) {
    await press('m')
    await click('pin:' + id)
    await click('tp:' + id)
    await ready()
    await wait(2450)
    await shot('free-' + id)
    if (id === 'valley') await sample('valley')
  }
  await title()
  assert.equal(await run(), prior)
  // Checkpoint fixtures isolate the two encounters for rendering and input regressions.
  for (const [id, checkpoint] of [
    ['valley', 'valley'],
    ['boss', 'ruins'],
  ]) {
    await page.evaluate(
      ({ id, checkpoint }) => {
        const key = 'orchid.frontier.run.v1',
          s = JSON.parse(localStorage.getItem(key))
        Object.assign(s.main, { stage: id, checkpoint, unlocked: ['academy', 'market', 'valley', 'ruins'] })
        localStorage.setItem(key, JSON.stringify(s))
      },
      { id, checkpoint },
    )
    await click('start')
    await hud()
    await page.waitForTimeout(900)
    await shot('idle-' + id)
    await shot('combat-' + id)
    await page.mouse.down()
    await wait(430)
    await page.mouse.up()
    await press('q')
    await wait(190)
    await shot('pulse-' + id)
    await title()
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS gallery, poses, equipment, party, orders, contracts, wheel, map, accept, resume, tour isolation, encounters',
  )
  writeFileSync(folder + '/results.json', JSON.stringify(status, null, 2))
} catch (e) {
  await shot('failure')
  console.log(await page.locator('body').innerText())
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
