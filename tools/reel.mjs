/** Capture the built game at 25 fps in a separate browser profile. Requires FFmpeg. */
import { chromium } from 'playwright'
import { preview, transformWithEsbuild } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const root = 'output/reel'
mkdirSync(root, { recursive: true })
mkdirSync('release', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4192, strictPort: true } })
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
let count = 0
try {
  page.on('pageerror', (err) => console.error(err))
  // Halt the frame clock between screenshots, leaving real input and the renderer intact.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    let stopped = false,
      queue = [],
      time = 0
    window.requestAnimationFrame = (fn) =>
      stopped
        ? queue.push(fn)
        : raf((t) => {
            if (stopped) queue.push(fn)
            else fn(t)
          })
    window.freeze = async (value) => {
      stopped = value
      time = performance.now()
      if (value) await new Promise((r) => raf(() => raf(r)))
      else {
        const tasks = queue.splice(0)
        tasks.forEach((fn) => raf(fn))
      }
    }
    window.advance = () => {
      time += 40
      const tasks = queue.splice(0)
      tasks.forEach((fn) => fn(time))
    }
  })
  const click = (id) =>
    page
      .locator('button[data-action="' + id + '"]:visible')
      .first()
      .click({ timeout: 7000 })
  const wait = (ms) => page.waitForTimeout(ms)
  const press = (key) => page.keyboard.press(key)
  const load = async () => {
    await page.locator('#loader').waitFor({ state: 'hidden' })
    await wait(300)
  }
  async function take(name, frames, each) {
    console.log(name, count)
    await page.evaluate(() => window.freeze(true))
    for (let i = 0; i < frames; i++) {
      if (each) await each(i)
      await page.evaluate(() => window.advance())
      await page.screenshot({
        path: root + '/' + String(count++).padStart(4, '0') + '.jpg',
        quality: 94,
        type: 'jpeg',
      })
    }
    await page.evaluate(() => window.freeze(false))
  }
  await page.goto('http://127.0.0.1:4192')
  await wait(450)
  await take('title', 38)
  await click('gallery')
  await load()
  await click('view:1')
  await click('pose:1')
  await take('inspect', 106)
  await click('view:6')
  await click('pose:0')
  for (const i of [1, 2, 4, 5, 3]) {
    await click('expression:' + i)
    await take('expression' + i, 32)
  }
  await click('expression:0')
  await click('pose:1')
  await click('view:5')
  await take('vial', 43)
  await click('view:4')
  await click('pose:0')
  await page.mouse.move(760, 322)
  await page.mouse.down()
  await take('hairpin', 64, (i) => page.mouse.move(760 - i * 2.25, 322))
  await page.mouse.up()
  await click('view:2')
  await click('pose:0')
  await page.mouse.move(688, 322)
  await page.mouse.down()
  await take('profile', 57, (i) => page.mouse.move(688 + i * 5.8, 322))
  await page.mouse.up()
  await click('view:0')
  await take('atelier', 36)
  await click('pose:3')
  await take('stride', 54)
  await click('pose:0')
  for (const n of [1, 2]) {
    await click('model:' + n)
    await wait(490)
    await take('agent' + n, 28)
  }
  await click('model:0')
  await wait(300)
  await click('lead:0')
  await load()
  await take('academy', 50, async (i) => {
    if (i === 8) await page.keyboard.down('w')
    if (i === 21) await page.keyboard.up('w')
    if (i === 23) await press('f')
  })
  await page.keyboard.down('w')
  await take('boulevard', 86, async (i) => {
    if (i === 8) await page.mouse.down({ button: 'right' })
    if (i === 76) await page.mouse.up({ button: 'right' })
  })
  await page.keyboard.up('w')
  await press('p')
  await click('home')
  await click('roam')
  await load()
  for (const site of ['valley', 'ruins']) {
    await press('m')
    await click('pin:' + site)
    await click('tp:' + site)
    await wait(2900)
    await page.keyboard.down('w')
    await take(site, 50, (i) => (i === 27 ? page.keyboard.up('w') : null))
  }
  await press('p')
  await click('home')
  await page.evaluate(() => {
    const k = 'orchid.frontier.run.v1',
      s = JSON.parse(localStorage.getItem(k))
    Object.assign(s.main, {
      stage: 'boss',
      checkpoint: 'ruins',
      unlocked: ['academy', 'market', 'valley', 'ruins'],
    })
    localStorage.setItem(k, JSON.stringify(s))
  })
  await click('start')
  await load()
  await take('guardian', 88, async (i) => {
    if (i === 3) await page.mouse.down()
    if (i === 11) await press('e')
    if (i === 23) await press('q')
    if (i === 26) await press('Space')
    if (i === 49) await page.mouse.up()
    if (i === 60) await press('3')
    if (i === 75) await press('e')
  })
  const seconds = count / 25
  // Use the in-game plucked string score, rendered offline for consistent pacing.
  const { code } = await transformWithEsbuild(readFileSync('src/audio.ts', 'utf8'), 'audio.ts', {
    loader: 'ts',
    format: 'iife',
    globalName: 'OrchidAudio',
  })
  await page.addScriptTag({ content: code })
  const samples = await page.evaluate(async (duration) => {
    const sr = 44100,
      ac = new OfflineAudioContext(1, Math.ceil(duration * sr), sr)
    const audio = new window.OrchidAudio.Soundscape(0.65, 0.8)
    audio.ctx = ac
    audio.master = ac.createGain()
    audio.score = ac.createGain()
    audio.master.connect(ac.destination)
    audio.score.connect(audio.master)
    for (let i = 0; i <= duration * 10; i++) {
      audio.combat = i / 10 > duration - 4
      if (audio.next <= i / 10 + 0.2) {
        audio.ctx = {
          currentTime: i / 10,
          createGain: () => ac.createGain(),
          createOscillator: () => ac.createOscillator(),
        }
        audio.tick()
      }
    }
    const b = (await ac.startRendering()).getChannelData(0)
    const data = new Uint8Array(Int16Array.from(b, (v) => Math.max(-1, Math.min(1, v * 1.4)) * 32767).buffer)
    let s = ''
    for (let i = 0; i < data.length; i += 20480) s += String.fromCharCode(...data.subarray(i, i + 20480))
    return btoa(s)
  }, seconds)
  writeFileSync(root + '/music.pcm', Buffer.from(samples, 'base64'))
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-framerate',
    '25',
    '-i',
    root + '/%04d.jpg',
    '-f',
    's16le',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-i',
    root + '/music.pcm',
    '-t',
    String(seconds),
    '-vf',
    'fade=in:d=0.27,fade=out:st=' + (seconds - 0.52) + ':d=0.5,format=yuv420p',
    '-af',
    'afade=t=out:st=' + (seconds - 1) + ':d=1',
    '-c:v',
    'libx264',
    '-threads',
    '6',
    '-preset',
    'fast',
    '-crf',
    '17',
    '-c:a',
    'aac',
    '-movflags',
    '+faststart',
    'release/OrchidFrontier-Atelier.mp4',
  ])
  console.log('Saved', seconds, 'seconds')
} finally {
  await browser.close()
  server.httpServer.close()
}
