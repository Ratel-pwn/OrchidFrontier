import { resolve, join } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { convert } from './tga.mjs'
import { review } from './review.mjs'
import assert from 'node:assert/strict'

const exe = resolve(process.env.DORA_EXE || 'D:/Software-Game/dora-ssr-v1.7.9-windows-x86/Dora.exe')
const project = resolve(process.argv[2] || 'output/dora-game')
const dir = resolve('output/dora-qa')
const token = randomUUID()
assert.ok(existsSync(join(project, '.orchid-frontier')), 'Run npm run dora:build first')
mkdirSync(dir, { recursive: true })
const template = readFileSync('tools/dora/probe.lua', 'utf8')
writeFileSync(
  join(dir, 'init.lua'),
  template.replace('PROJECT_PATH', project.replaceAll('\\', '/')).replace('RUN_TOKEN', token),
)
const result = spawnSync(exe, [], { cwd: dir, windowsHide: true, timeout: 105000, stdio: 'inherit' })
if (result.error) throw result.error
const report = JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8'))
assert.equal(report.token, token, 'No current report from Dora')
console.log(report)
assert.ok(report.passed, report.status)
assert.equal(result.status, 0)
assert.ok(report.images.includes('boss') && report.images.includes('complete'))
for (const id of report.images) {
  assert.match(id, /^[a-z]+$/)
  const raw = join(dir, id + '.tga')
  convert(raw, join(dir, id + '.png'))
  unlinkSync(raw)
}
assert.notDeepEqual(readFileSync(join(dir, 'portrait.png')), readFileSync(join(dir, 'original.png')))
await review(dir)
