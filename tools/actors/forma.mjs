/** Millimetres. Each workpiece is a separate solid so stones, rims and glass
 * can have different shaders after being set on the skinned costume. */
import { evalPipe, exportMesh } from 'forma-3d'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir = fileURLToPath(new URL('../../output/forma/', import.meta.url))
await mkdir(dir, { recursive: true })
const summary = {}
const num = (x) => Number(x.toFixed(5))
const pt = (p) => '(' + p.map(num).join(',') + ')'
const list = (a) => '[' + a.map(pt).join(',') + ']'
async function part(name, expr, genus = 0) {
  const pipe = name + ' = ' + expr + '\n'
  const result = await evalPipe(pipe, { strict: true })
  assert(result.ok, name + ' ' + result.text)
  const s = result.parts[name]
  assert(
    s.watertight &&
      s.consistent_winding &&
      s.non_manifold_edges === 0 &&
      s.non_manifold_verts === 0 &&
      s.boundary_edges === 0 &&
      s.degenerate_faces === 0 &&
      s.components === 1 &&
      s.genus === genus &&
      s.signed_volume > 0,
    result.text,
  )
  await writeFile(join(dir, name + '.forma'), pipe)
  for (const fmt of ['stl', 'glb']) {
    const raw = await exportMesh(pipe, fmt, { strict: true, unit: 'mm' })
    if (fmt === 'stl') assert.equal(raw.length, 84 + s.tris * 50)
    await writeFile(join(dir, name + '.' + fmt), raw)
  }
  summary[name] = s
  console.log(name, s.tris, 'triangles', s.genus, 'holes')
}
const scale = (poly, x, y = x, dx = 0, dy = 0) => poly.map(([a, b]) => [x * a + dx, y * b + dy])
const mirror = (poly) => [...poly, ...scale(poly.slice(1, -1).reverse(), -1, 1)]
const extrude = (loop, bottom, top, ...holes) =>
  'extrude2d(' +
  list(loop) +
  ',' +
  bottom +
  ',' +
  top +
  (holes.length ? ', holes=[' + holes.map(list).join(',') + ']' : '') +
  ')'
const lathe = (profile, n) => 'revolve(' + list(profile) + ',segs=' + n + ')'
const loft = (rings, n) =>
  'loft([' + rings.map(([z, loop]) => '(' + z + ',' + list(loop) + ')').join(',') + '],segs=' + n + ')'
const ellipse = (rx, ry, n = 12, phase = 0) =>
  Array.from({ length: n }, (_, k) => {
    const a = ((k + phase) * Math.PI * 2) / n
    return [rx * Math.cos(a), ry * Math.sin(a)]
  })
const sweep = (a, b, rail, end = 1) =>
  'sweep(' + list(ellipse(a, b, 6)) + ',' + list(rail) + ',scale_end=' + end + ')'
// Crest of the night orchid. The two pierced lobes allow the cloth to show through.
const jewel = mirror([
  [0, -18],
  [6, -9],
  [9, -1],
  [8, 6],
  [4, 12],
  [0, 17],
])
const crest = mirror([
  [0, -31],
  [3, -23],
  [9, -17],
  [15, -15],
  [13, -10],
  [17, -6],
  [22, -1],
  [23, 7],
  [20, 13],
  [14, 14],
  [13, 19],
  [7, 18],
  [3, 24],
  [0, 31],
])
const windowR = [
  [11, -9],
  [15, -4],
  [20, 0],
  [20, 6],
  [18, 10],
  [14, 11],
  [11, 8],
  [13, 6],
  [16, 7],
  [17, 4],
  [16, 2],
  [12, 0],
]
await part('corolla', extrude(crest, -2, 1, scale(jewel, 0.96), windowR, scale(windowR, -1, 1)), 3)
await part('bezel', extrude(scale(jewel, 1.34, 1.24), 0.7, 3.1, scale(jewel, 0.94)), 1)
await part(
  'cabochon',
  loft(
    [
      [-3, scale(jewel, 0.18)],
      [1, scale(jewel, 1.06)],
      [3, jewel],
      [6.5, scale(jewel, 0.71, 0.7, -0.4, 0.4)],
      [8, scale(jewel, 0.45, 0.4, -0.7, 1)],
    ],
    12,
  ),
)
const bud = mirror([
  [0, -6],
  [3, 0],
  [0, 6],
])
await part(
  'bud',
  loft(
    [
      [-1, bud],
      [0.9, bud],
      [2.8, scale(bud, 0.26)],
    ],
    8,
  ),
)
const vein = [
  [0, 0, 0],
  [3.4, 4, 1],
  [4.1, 9, 2],
  [3.4, 12, 3],
  [0, 16, 3.5],
  [-3, 17, 4],
  [-5.5, 16, 4],
  [-6.1, 13, 4],
  [-4, 11, 4],
]
await part('scroll', sweep(1.04, 1.34, vein, 0.3))
// Lacquered, hollow marquise hairpins with a ridged crystal leaf and fine stem.
const leaf = [
  [0, -1],
  [6, 5],
  [11, 12],
  [13, 21],
  [11, 32],
  [5, 43],
  [0, 51],
  [-3, 42],
  [-10, 32],
  [-12, 21],
  [-11, 14],
  [-6, 6],
]
const inset = scale(leaf, 0.81, 0.83, 0, 3.6)
await part('leafMount', extrude(leaf, -1.45, 1, inset), 1)
await part(
  'leaf',
  loft(
    [
      [-2, scale(inset, 0.8, 0.86, 0, 3)],
      [-0.4, scale(inset, 1.08, 1.05, 0, -1)],
      [1, inset],
      [4.2, scale(inset, 0.43, 0.76, 0, 5.1)],
      [5, scale(inset, 0.11, 0.55, -0.5, 9.2)],
    ],
    12,
  ),
)
await part(
  'midrib',
  sweep(
    0.76,
    0.85,
    [
      [0, -1, 2],
      [0, 5, 3],
      [0, 12, 5],
      [-0.4, 21, 5.5],
      [-0.3, 31, 5.4],
      [0, 41, 3.3],
      [0, 50, 1],
    ],
    0.27,
  ),
)
const wing = [
  [0, 1],
  [7, 9],
  [14, 22],
  [14, 30],
  [10, 35],
  [3, 37],
  [-3, 35],
  [-8, 29],
  [-9, 21],
  [-6, 10],
]
await part('petal', extrude(wing, -1, 1.4, scale(wing, 0.79, 0.81, 0.1, 4)), 1)
await part(
  'enamel',
  loft(
    [
      [-0.7, scale(wing, 0.91, 0.87, 0, 2.5)],
      [1, scale(wing, 0.8, 0.82, 0, 3.6)],
      [3.5, scale(wing, 0.32, 0.64, 0.5, 7.1)],
    ],
    12,
  ),
)
// Perfume glass. Clear outer wall and luminous fluid are separate surfaces.
await part(
  'glass',
  lathe(
    [
      [6, -34],
      [13, -31],
      [21, -25],
      [27, -18],
      [31, -10],
      [32, -2],
      [31, 7],
      [28, 15],
      [23, 21],
      [16, 26],
      [11, 31],
      [10, 37],
      [12, 38],
      [12, 41],
    ],
    28,
  ),
)
await part(
  'tincture',
  lathe(
    [
      [5, -32],
      [12, -29],
      [20, -23],
      [25, -17],
      [29, -9],
      [30, -2],
      [29, 6],
      [28, 8],
      [27, 7],
      [23, 6.5],
    ],
    24,
  ),
)
await part(
  'neck',
  lathe(
    [
      [16, 25],
      [18, 26],
      [18, 28],
      [13, 30],
      [12, 33],
      [13.5, 35],
      [12.5, 37],
      [16, 39],
      [16, 41],
      [14, 43],
      [10, 44],
    ],
    16,
  ),
)
await part(
  'foot',
  lathe(
    [
      [4, -39],
      [7, -38],
      [7, -36],
      [12, -34],
      [17, -31],
      [21, -25],
      [17, -26],
      [10, -30],
      [6, -31],
    ],
    16,
  ),
)
await part(
  'seal',
  lathe(
    [
      [8, 42],
      [12, 45],
      [10, 49],
      [6, 53],
      [2, 56],
    ],
    8,
  ),
)
await part(
  'strap',
  sweep(
    1.5,
    1.1,
    [
      [14, 0, -32],
      [23, 0, -23],
      [29, 0, -15],
      [32.6, 0, -6],
      [32.5, 0, 4],
      [30, 0, 13],
      [26, 0, 19],
      [18, 0, 27],
    ],
    0.95,
  ),
)
await part('circlet', 'torus(31.2,0.95,segs=28) | move(0,0,7)', 1)
// Ruins warden: full-scale mask and articulated plumage in local space.
// The eye openings remain real holes after the mask is curved onto the brow.
const visage = mirror([
  [0, -279],
  [62, -231],
  [111, -163],
  [142, -131],
  [201, -94],
  [228, -35],
  [222, 12],
  [258, 72],
  [274, 171],
  [219, 120],
  [171, 104],
  [116, 142],
  [65, 154],
  [0, 188],
])
const eye = [
  [34, -34],
  [48, 1],
  [96, 32],
  [177, 39],
  [212, 63],
  [196, 10],
  [147, -34],
  [91, -51],
]
await part('mask', extrude(visage, -19, 12, eye, scale(eye, -1, 1)), 2)
await part(
  'eye',
  loft(
    [
      [-23, scale(eye, 0.93, 0.84, 7, 0)],
      [-9, scale(eye, 0.88, 0.71, 12, 0)],
      [4, scale(eye, 0.62, 0.37, 42, -3)],
    ],
    12,
  ),
)
const brow = [
  [0, 60],
  [54, 89],
  [119, 91],
  [176, 77],
  [258, 150],
  [227, 87],
  [175, 57],
  [102, 52],
  [39, 22],
  [24, -11],
]
await part('brow', extrude(brow, 10, 22))
const cheek = [
  [26, -95],
  [96, -71],
  [173, -54],
  [227, -9],
  [209, -66],
  [150, -104],
  [119, -159],
  [53, -206],
  [77, -152],
  [116, -112],
  [69, -115],
]
await part('cheek', extrude(cheek, 10, 18))
const plume = [
  [0, 0],
  [66, 32],
  [107, 107],
  [106, 171],
  [80, 268],
  [74, 404],
  [29, 356],
  [-32, 272],
  [-56, 199],
  [-59, 122],
  [-38, 41],
]
const pupil = scale(plume, 0.57, 0.67, 10, 62)
await part('quill', extrude(plume, -4, 8, pupil), 1)
await part(
  'feather',
  loft(
    [
      [-43, scale(plume, 0.74, 0.91, 2, 12)],
      [-19, scale(plume, 0.945, 0.97, 1, 4)],
      [0, plume],
      [16, scale(plume, 0.72, 0.86, 0, 18)],
      [29, scale(plume, 0.28, 0.52, 1, 71)],
    ],
    18,
  ),
)
await part(
  'flame',
  loft(
    [
      [5, scale(pupil, 0.94, 0.95, 1, 8)],
      [24, scale(pupil, 0.71, 0.93, 4, 13)],
      [39, scale(pupil, 0.22, 0.71, 9, 46)],
    ],
    14,
  ),
)
await part(
  'rake',
  sweep(
    5,
    7,
    [
      [1, 4, 15],
      [3, 81, 34],
      [9, 162, 44],
      [15, 224, 40],
      [30, 280, 35],
      [45, 322, 24],
      [74, 399, 11],
    ],
    0.45,
  ),
)
const bell = [
  [0, 0],
  [63, 31],
  [91, 112],
  [88, 170],
  [53, 221],
  [0, 242],
  [-53, 221],
  [-88, 170],
  [-91, 112],
  [-63, 31],
]
await part(
  'pauldron',
  loft(
    [
      [-54, scale(bell, 0.88, 0.86, 0, 12)],
      [-12, bell],
      [8, scale(bell, 0.94, 0.96, 0, 4)],
      [36, scale(bell, 0.66, 0.7, 0, 28)],
      [50, scale(bell, 0.23, 0.42, 0, 48)],
    ],
    16,
  ),
)
await part(
  'hull',
  loft(
    [
      [-580, ellipse(64, 57)],
      [-460, ellipse(169, 148)],
      [-114, ellipse(304, 237)],
      [43, ellipse(341, 251)],
      [205, ellipse(252, 176)],
      [315, ellipse(214, 175)],
      [466, ellipse(158, 129)],
      [517, ellipse(49, 43)],
    ],
    16,
  ),
)
const crown = mirror([
  [0, -141],
  [34, -37],
  [89, 29],
  [67, 88],
  [69, 143],
  [0, 266],
])
await part('tiara', extrude(crown, -7, 12, scale(crown, 0.52, 0.61, 0, 31)), 1)
await part('orbit', extrude(ellipse(622, 622, 72), -12, 12, ellipse(574, 574, 72)), 1)
const arc = []
for (const dir of [1, -1]) {
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.022 * dir
    arc.push([Math.sin(a) * (dir === 1 ? 562 : 483), Math.cos(a) * (dir === 1 ? 562 : 483)])
  }
}
const windowArc = arc.map(([x, y]) => [0.77 * x, 522 + (y - 522) * 0.61])
await part('arc', extrude(arc, -9, 9, windowArc), 1)
await writeFile(join(dir, 'report.json'), JSON.stringify(summary, null, 2))
