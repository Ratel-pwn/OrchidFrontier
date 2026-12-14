// Same lens and world coordinates for both GLBs. Frame on the reference eye and chin.
import { chromium } from 'playwright'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { randomUUID } from 'node:crypto'
import { dirname } from 'node:path'
const [
  prior = 'art/moling/still/previous.glb',
  model = 'release/Moling-Sculpt.glb',
  out = 'output/still/profile-pair',
] = process.argv.slice(2)
const src = (
  await build({
    entryPoints: ['tools/still/studio.js'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
  })
).outputFiles[0].text
const config = JSON.parse(fs.readFileSync('art/moling/still/study.json'))
const models = [model, prior].map((path) => gzipSync(fs.readFileSync(path), { level: 1 }).toString('base64'))
fs.mkdirSync(dirname(out), { recursive: true })
const proof = out + '-' + randomUUID() + '.html'
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
try {
  const w = 362,
    h = 414
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 })
  fs.writeFileSync(
    proof,
    '<style>body{margin:0}#stage{position:fixed;inset:0}</style><div id="stage"></div><script>const CONFIG=' +
      JSON.stringify(config) +
      ',MODELS=' +
      JSON.stringify(models) +
      '</script><script>' +
      src +
      '</script>',
  )
  await page.goto(pathToFileURL(proof).href, { timeout: 90000 })
  await page.evaluate(() => window.ready)
  const ref = fs.readFileSync(config.ref.face.file).toString('base64')
  const result = await page.evaluate(
    async ({ ref, w, h }) => {
      const art = new Image()
      art.src = 'data:image/png;base64,' + ref
      await art.decode()
      const frame = document.querySelector('#stage canvas')
      function sheet(labels, draw) {
        const canvas = document.createElement('canvas')
        canvas.width = w * labels.length * 2
        canvas.height = (h + 32) * 2
        const ctx = canvas.getContext('2d')
        ctx.scale(2, 2)
        ctx.fillStyle = '#fdf4eb'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.textAlign = 'center'
        ctx.fillStyle = '#49334f'
        ctx.font = 'bold 15px "Microsoft YaHei", sans-serif'
        labels.forEach((label, i) => {
          ctx.save()
          ctx.translate(i * w, 0)
          ctx.beginPath()
          ctx.rect(0, 0, w, h)
          ctx.clip()
          draw(ctx, i)
          ctx.restore()
          ctx.fillText(label, (i + 0.5) * w, h + 19)
        })
        return canvas.toDataURL().split(',')[1]
      }
      const scale = 55 / (CONFIG.head.pupil * CONFIG.head.scale[0])
      // Same offsets as the side preset in viewer.js, with headroom above the part.
      const origin = CONFIG.ref.face.centres[2] + 127,
        eye = CONFIG.ref.face.eyes - 14
      const top = 16,
        left = 1026,
        center = 1595 + (eye + top - h / 2) / scale
      const pair = sheet(['原画', '调整前', '调整后'], (c, i) => {
        if (!i) return c.drawImage(art, left, 0, w, h - top, 0, top, w, h - top)
        window.look([center, h / scale], 90, 2 - i, false, 0, (origin - left - w / 2) / scale)
        c.drawImage(frame, 0, 0, w, h)
      })
      const detail = sheet(['原画', '调整前', '调整后'], (c, i) => {
        const zoom = 2.12
        if (!i) return c.drawImage(art, 1040, 199, w / zoom, h / zoom, 0, 0, w, h)
        window.look(
          [1595 + (eye - 199 - h / (2 * zoom)) / scale, h / (scale * zoom)],
          90,
          2 - i,
          false,
          0,
          (origin - 1040 - w / (2 * zoom)) / scale,
        )
        c.drawImage(frame, 0, 0, w, h)
      })
      const angles = sheet(['侧面', '斜侧', '正面', '另一侧'], (c, i) => {
        window.look([center, h / scale], [90, 50, 0, -90][i], 0, false, 0, [44, 30, 0, 44][i])
        c.drawImage(frame, 0, 0, w, h)
      })
      return { pair, detail, angles }
    },
    { w, h, ref },
  )
  for (const [k, data] of Object.entries(result))
    fs.writeFileSync(out + (k === 'pair' ? '' : '-' + k) + '.png', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
  fs.rmSync(proof, { force: true })
}
