import { resolve, dirname, basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  copyFileSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  statSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { bake } from './bake.mjs'
import { sound } from './sound.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
process.chdir(root)
const exe = resolve(process.env.DORA_EXE || 'D:/Software-Game/dora-ssr-v1.7.9-windows-x86/Dora.exe')
const install = process.argv.includes('--install')
const dest = install
  ? join(process.env.DORA_WORKSPACE || 'E:/Projects/DoraSSR', 'OrchidFrontier')
  : resolve('output/dora-game')
const marker = join(dest, '.orchid-frontier')
if (existsSync(dest) && !existsSync(marker) && readdirSync(dest).length)
  throw Error('Not a managed output directory: ' + dest)
if (!existsSync(exe)) throw Error('Set DORA_EXE to Dora.exe')
mkdirSync(dest, { recursive: true })
writeFileSync(marker, 'Generated from OrchidFrontier/dora. Edit the repository sources.\n')
const cache = resolve('output/dora/Assets'),
  assets = join(dest, 'Assets')
mkdirSync(assets, { recursive: true })
if (!process.argv.includes('--cached') || !existsSync(join(cache, 'Data.json'))) await bake(cache)
for (const name of [
  'Data.json',
  'Frontier.glb',
  'Landmarks.glb',
  'Atlas.png',
  'Sky.glb',
  'Ring.glb',
  'Disk.glb',
  'Light.glb',
  'Trace.glb',
])
  copyFileSync(join(cache, name), join(assets, name))
copyFileSync('public/art/sky.png', join(assets, 'Dusk.png'))
const manifest = {}
for (const key of ['moling', 'moling-hd', 'moyu', 'yu', 'tutor', 'warden', 'guardian']) {
  const file = join('public/actors', key + '.glb'),
    data = readFileSync(file)
  const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
  // Model3D exposes material instances in primitive traversal order.
  const slots = [...new Set(gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.material)))]
  manifest[key] = slots.map((i) => gltf.materials[i].name)
  copyFileSync(file, join(assets, basename(file)))
}
writeFileSync(join(assets, 'Slots.json'), JSON.stringify(manifest))
sound(assets)
if (!process.argv.includes('--scripts') || !existsSync('output/dora-rules/Rules.lua')) {
  execFileSync(
    process.execPath,
    ['node_modules/typescript-to-lua/dist/tstl.js', '--project', 'dora/tsconfig.json'],
    { stdio: 'inherit' },
  )
}
// Lua 5.4 merges atan2 into two-argument atan. Keep the alias local to this bundle.
const rules = readFileSync('output/dora-rules/Rules.lua', 'utf8')
writeFileSync(
  join(dest, 'OrchidRules.lua'),
  'local math = setmetatable({atan2=math.atan}, {__index=math})\n' + rules,
)
for (const file of readdirSync('dora').filter((x) => x.endsWith('.lua')))
  copyFileSync(join('dora', file), join(dest, file))
const fonts = join(dest, 'Font')
mkdirSync(fonts, { recursive: true })
copyFileSync(
  join(dirname(exe), 'Font', 'sarasa-mono-sc-regular.ttf'),
  join(fonts, 'sarasa-mono-sc-regular.ttf'),
)
writeFileSync(
  join(dest, 'Play.cmd'),
  [
    '@echo off',
    'cd /d "%~dp0"',
    'if not defined DORA_EXE set "DORA_EXE=' + exe + '"',
    'start "" "%DORA_EXE%"',
    '',
  ].join('\r\n'),
)
console.log(
  'Native Dora project:',
  dest,
  Math.round(readdirSync(assets).reduce((n, f) => n + statSync(join(assets, f)).size, 0) / 1048576) +
    ' MiB + font',
)
