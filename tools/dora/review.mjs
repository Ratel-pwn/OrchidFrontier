import { chromium } from 'playwright'
import { createServer } from 'vite'
import { copyFileSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'

export async function review(dir) {
  const native = PNG.sync.read(readFileSync(join(dir, 'portrait.png')))
  const raw = PNG.sync.read(readFileSync(join(dir, 'original.png')))
  let changed = 0
  for (let i = 0; i < raw.data.length; i += 4) {
    if (
      Math.abs(native.data[i] - raw.data[i]) +
        Math.abs(native.data[i + 1] - raw.data[i + 1]) +
        Math.abs(native.data[i + 2] - raw.data[i + 2]) >
      9
    )
      changed++
  }
  assert.ok(changed > 500, 'Check PBR material overrides and screenshot timing')
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error' })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
    const page = await browser.newPage()
    await page.route('**/dora-reference.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Orchid</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'dora-reference.html')
    const data = await page.evaluate(
      async ([w, h]) => (await import('/tools/dora/reference.js')).reference(w, h),
      [native.width, native.height],
    )
    writeFileSync(join(dir, 'web.png'), Buffer.from(data, 'base64'))
    copyFileSync('tools/dora/compare.html', join(dir, 'compare.html'))
    await page.goto(pathToFileURL(join(dir, 'compare.html')).href)
    await page.locator('button').nth(1).click()
    await page.locator('input').press('Home')
    assert.equal(await page.locator('#base').getAttribute('src'), 'original.png')
    await page.locator('input').press('End')
    assert.ok(await page.evaluate(() => [...document.images].every((im) => im.complete && im.naturalWidth > 0)))
    await page.locator('button').first().click()
    await page.screenshot({ path: join(dir, 'review.png') })
    console.log('Comparison:', join(dir, 'compare.html'))
  } finally {
    await browser?.close()
    await server.close()
  }
}
