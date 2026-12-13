/** Exercise the patrol on the same collision geometry as the game. */
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5194, strictPort: true, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5194/')
  const obstacles = await page.evaluate(async () => {
    const { buildWorld } = await import('/src/world/index.ts')
    const { Scene } = await import('/node_modules/three/build/three.module.js')
    const { Game, VISTAS } = await import('/src/sim/index.ts')
    const { Space } = await import('/src/sim/space.ts')
    const world = buildWorld(new Scene())
    const space = new Space(world.obstacles),
      game = new Game(world.obstacles, true)
    for (const [id, v] of Object.entries(VISTAS)) {
      if (
        !game.teleport(id) ||
        !space.vacant(v, 0.3) ||
        Math.hypot(game.player.x - v.x, game.player.z - v.z) > 0.01
      )
        throw Error('Blocked vista: ' + id)
    }
    return world.obstacles
  })
  console.log('Scene colliders:', obstacles.length)
  assert.ok(obstacles.length > 100)
  assert.ok(
    obstacles.every((o) => [o.x, o.z, o.w, o.d, o.h].every(Number.isFinite) && o.w > 0 && o.h > 0 && o.d > 0),
  )
  mkdirSync('output', { recursive: true })
  const path = 'output/scene-colliders.json'
  writeFileSync(path, JSON.stringify(obstacles))
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', '--test', 'tests/sim.test.ts', 'tests/sim-contracts.test.ts'],
    {
      env: { ...process.env, ORCHID_COLLIDERS: path },
      stdio: 'inherit',
    },
  )
  assert.equal(result.status, 0)
} finally {
  await browser.close()
  await server.close()
}
