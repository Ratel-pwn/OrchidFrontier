import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export async function bake(dir) {
  mkdirSync(dir, { recursive: true })
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error' })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e.message))
    await page.exposeFunction('writeChunk', (name, chunk, first) => {
      if (!/^[A-Z][a-z]+\.(glb|json|png)$/.test(name)) throw Error('Bad asset path')
      writeFileSync(join(dir, name), Buffer.from(chunk, 'base64'), { flag: first ? 'w' : 'a' })
    })
    await page.route('**/dora-export.html', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Orchid</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'dora-export.html')
    const stats = await page.evaluate(async () => (await import('/tools/dora/world.js')).bake())
    console.log('Frontier', stats)
    if (!stats.boxes || !stats.triangles) throw Error('Empty world')
  } finally {
    await browser?.close()
    await server.close()
  }
}
