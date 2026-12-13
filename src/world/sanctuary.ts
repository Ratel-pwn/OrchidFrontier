import * as T from 'three'
import { Batch, type V, type Paint, PI, tau, cos, sin, mix, dye, abs, seed } from './geometry'
import { pagoda } from './town'
import type { Palette } from './textures'

const brass = 0xc18e55,
  gold = 0xffcc7a,
  teal = 0x76fff2,
  navy = 0x2b3356,
  green = 0x3c7660
const white = 0xb4aec0,
  slate = 0x74718d,
  violet = 0xb179ff
const sides = [-1, 1]

/** A wedge of an annulus in the local XY plane. Front, inner rim, outer rim and end caps. */
function segment(
  b: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  d: number,
  a: number,
  f: number,
  c: Paint,
  mat: T.Material = b.sunlit,
  div = 6,
) {
  const at = (t: number, q: number, h: number): V => [x + cos(t) * (r + q), y + sin(t) * (r + q), z + h]
  const u = w * 0.5,
    v = d * 0.5
  for (let k = 0; k < div; k++) {
    const l = a + (f * k) / div,
      h = l + f / div
    b.face(at(l, -u, v), at(l, u, v), at(h, u, v), at(h, -u, v), c, mat)
    b.face(at(h, -u, -v), at(h, u, -v), at(l, u, -v), at(l, -u, -v), c, mat)
    b.face(at(l, u, v), at(l, u, -v), at(h, u, -v), at(h, u, v), c, mat)
    b.face(at(h, -u, v), at(h, -u, -v), at(l, -u, -v), at(l, -u, v), c, mat)
  }
  for (const t of [a, a + f]) b.face(at(t, -u, v), at(t, u, v), at(t, u, -v), at(t, -u, -v), c, mat)
}
function trail(b: Batch, x: number, y: number, z: number, h: number) {
  const n = Math.max(3, Math.round(h * 3.6)),
    a = b.random(0, tau)
  const pt = (k: number): V => [
    x + sin(a + k * 0.62) * 0.08 * h,
    y - (k * h) / n,
    z + cos(a + k * 0.6) * 0.06 * h,
  ]
  for (let i = 0; i < n; i++) {
    const [u, v, f] = pt(i)
    b.pipe(pt(i), pt(i + 1), 0.023 * h, 0x364755, 0.023 * h, 4)
    if (i === n - 1) continue
    const side = i % 2 === 0 ? 1 : -1
    b.gem(u + side * 0.051 * h, v, f, 0.073 * h, 0.136 * h, b.random() > 0.5 ? 0x92b25d : green, 0.52 * side)
  }
}
/** The skyline landmark uses a longer visibility distance than the surrounding karst. */
export function skyRing(scene: T.Scene, m: Palette) {
  const b = new Batch(seed(52223), 0)
  const rock = m.rock.clone()
  for (const mat of [b.sunlit, b.luminous, rock]) {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #ifdef USE_FOG
          float haze=1.-exp(-.000026*vFogDepth*vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb, fogColor,haze);
        #endif
      `,
      )
    }
    mat.customProgramCacheKey = () => 'celestial-arc'
  }
  const root = new T.Group()
  root.name = '悬天遗环'
  root.position.set(26, 7, -117)
  root.rotation.set(-0.09, -0.43, -0.16, 'YXZ')
  scene.add(root)
  const r = 37.7,
    count = 36
  for (let i = 3; i < 20; i++) {
    if ([6, 15].includes(i)) continue
    const a = (tau * i) / count,
      l = (tau / count) * (i % 5 === 0 ? 0.85 : 0.976),
      t = a + l / 2
    const offset = b.random(-0.25, 0.25),
      rr = r + offset
    const depth = i % 4 === 0 ? 4.81 : 4.29
    const z = i === 5 ? 2.51 : i === 14 ? -1.61 : 0
    segment(b, 0, 0, z, rr, 3.57, depth, a, l, mix(0x817892, 0xb89890, b.random()), rock)
    for (const s of sides) {
      segment(b, 0, 0, z, rr + s * 1.58, 0.31, depth + 0.57, a, l, navy)
      segment(b, 0, 0, z + depth / 2 + 0.35, rr + s * 1.58, 0.13, 0.15, a, l, gold)
      segment(b, 0, 0, z, rr + s * 1.92, 0.19, depth - 0.73, a, l, brass)
      segment(b, 0, 0, z + depth / 2 + 0.07, rr + s * 0.81, 0.09, 0.15, a, l, 0x493559)
    }
    segment(b, 0, 0, z + depth / 2, rr, 0.71, 0.18, a + 0.018, l - 0.036, navy)
    segment(b, 0, 0, z + depth / 2 + 0.12, rr, 0.24, 0.09, a + 0.026, l - 0.052, teal, b.luminous)
    for (const s of sides) {
      const depthPos = z + (depth / 2 + 0.32) * s
      b.box(cos(a) * rr, sin(a) * rr, depthPos, 5.07, 0.37, 0.35, brass, b.sunlit, 0, a)
      b.gem(cos(a) * rr, sin(a) * rr, depthPos + 0.39 * s, 0.41, 0.88, 0x69eadf, a - PI / 2, b.luminous)
      b.box(cos(t) * rr, sin(t) * rr, depthPos, 1.29, 1.29, 0.22, brass, b.sunlit, 0, t + 0.785)
    }
    if (i % 3 !== 0) {
      const x = cos(t) * rr,
        y = sin(t) * rr
      for (let j = 0; j < 5; j++) {
        const q = t + b.random(-0.052, 0.052)
        b.stone(
          cos(q) * (rr + 1.91),
          sin(q) * (rr + 1.91),
          z + b.random(-1, 1),
          1.17,
          b.random(0.34, 1.55),
          1.3,
          b.random() > 0.45 ? 0x436561 : 0x696a78,
          0.36,
          rock,
        )
      }
      for (let j = 0; j < 4; j++) trail(b, x + b.random(-2, 2), y - 0.33, z + 2.79, b.random(1.6, 5.71))
    }
    if (i % 5 === 0) {
      for (const s of sides)
        b.pipe(
          [cos(t) * (rr + 2), sin(t) * (rr + 2), z + s * 1.55],
          [cos(t) * (rr + 4.4), sin(t) * (rr + 4.4), z + s * 1.55],
          0.46,
          brass,
          0.01,
          6,
        )
    }
  }
  for (let k = 0; k < 65; k++) {
    const a = b.random(0.26, 3.12),
      q = r + b.random(-6.8, 6.8),
      s = b.random(0.19, 0.92)
    b.stone(cos(a) * q, sin(a) * q, b.random(-3, 5), s, s * b.random(0.66, 1.65), s, slate, 0.68, rock)
  }
  b.finish(root, false)
}
function disk(b: Batch, m: Palette, r: number, ancient: boolean) {
  const ring = ancient ? 1.55 : 1.19
  b.post(0, -0.037, 0, r - 0.98, 0.013, 0x776d79, r - 0.98, 72, m.rock)
  const color = ancient ? 0xb7a3b8 : 0xc8bcb5
  for (let j = 0; j < Math.ceil(r / ring); j++) {
    const radius = j * ring,
      outer = radius + ring,
      n = Math.max(6, Math.floor(outer * 2.42))
    const p = (a: number, d: number, h: number): V => [cos(a) * d, h, sin(a) * d]
    for (let i = 0; i < n; i++) {
      if (j > r / ring - 1.62 && b.random() > 0.61) continue
      const h = b.random(-0.018, -0.003),
        a = ((i + j * 0.37) * tau) / n,
        l = tau / n - 0.021 / outer
      const u = radius + 0.011,
        f = outer - 0.011
      b.face(p(a, u, h), p(a + l, u, h), p(a + l, f, h), p(a, f, h), dye(color, b.random(0.78, 1.14)), m.rock)
    }
  }
  for (const q of [r * 0.31, r * 0.687, r * 0.74, r * 0.77, r * 0.84]) {
    b.ring(0, 0.006, 0, q, 0.13, navy)
    b.ring(0, 0.009, 0, q - 0.032, 0.052, brass)
  }
  for (let j = 0; j < 32; j++)
    b.local(0, 0, (j * tau) / 32, () => {
      const accent = ancient ? 0x8765ae : 0x367d8b
      if (j % 4 === 0) {
        for (const s of sides)
          b.face(
            [0, 0.011, r * 0.28],
            [s * 0.63, 0.011, r * 0.57],
            [0, 0.011, r * 0.8],
            [s * 0.19, 0.011, r * 0.57],
            s === 1 ? brass : accent,
          )
        b.local(0, r * 0.55, PI / 4, () => b.floor(0, 0.013, 0, 0.45, 0.45, navy))
      }
      b.local(0, r * 0.716, PI / 4, () => b.floor(0, 0.014, 0, 0.244, 0.244, j % 2 ? brass : accent))
      for (const s of sides) b.floor(s * 0.19, 0.014, r * 0.8, 0.08, 0.34, j % 2 ? accent : navy)
    })
}

function armature(scene: T.Scene, r: number, color: number, style: number) {
  const b = new Batch(seed(250), 0),
    arm = new T.Group()
  const n = style === 0 ? 8 : 12
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      l = tau / n
    segment(b, 0, 0, 0, r, 0.115, 0.115, a + 0.026, l - 0.052, brass)
    segment(b, 0, 0, 0, r - 0.078, 0.029, 0.08, a + 0.026, l - 0.052, color, b.luminous)
    b.box(cos(a) * r, sin(a) * r, 0, 0.235, 0.161, 0.211, navy, b.sunlit, 0, a + 0.785)
    for (const s of sides) b.gem(cos(a) * r, sin(a) * r, 0.126 * s, 0.084, 0.133, color, a - PI / 2, b.luminous)
  }
  b.finish(arm)
  scene.add(arm)
  return arm
}

export function relay(scene: T.Scene, b: Batch, m: Palette) {
  const center = new T.Vector3(0, 2.96, -59)
  b.local(0, -59, 0, () => {
    disk(b, m, 8.35, false)
    b.ring(0, 0.014, 0, 6, 0.061, teal, b.luminous, 96)
    b.block(0, 0, 1.3, 1.3, 1.19)
    b.post(0, 0.016, 0, 0.93, 0.15, navy, 0.93, 8)
    b.post(0, 0.16, 0, 0.86, 0.08, gold, 0.86, 8)
    b.post(0, 0.22, 0, 0.78, 0.78, slate, 0.38, 8, m.rock)
    for (let i = 0; i < 3; i++)
      b.post(0, 0.86 + i * 0.088, 0, 0.51 + 0.09 * i, 0.087, [navy, gold, 0x1e6061][i], 0.58 + 0.09 * i, 8)
    b.post(0, 1.12, 0, 0.64, 0.048, teal, 0.64, 8, b.luminous)
    b.glow(0, 2.96, 0, 3.3, 0x2bead9)
    b.floor(0, 0.031, 0, 8, 8, 0x268ca8, m.pool)
    b.pipe([0, 1.16, 0], [0, 2.14, 0], 0.048, teal, 0.021, 6, b.luminous)
    for (let i = 0; i < 8; i++)
      b.local(0, 0, (i * PI) / 4, () => {
        b.pipe([0, 0.24, 0.738], [0, 0.96, 0.32], 0.04, gold, 0.04, 5)
        b.gem(0, 0.57, 0.58, 0.056, 0.13, teal, 0, b.luminous)
      })
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = s * (4.4 + i * 4.34),
          z = -16 + i
        const h = (4 - i) * 1.56
        b.block(x, z, 1.65, 1.68, h)
        b.box(x, 0.36, z, 1.86, 0.72, 1.86, navy, m.rock)
        b.box(x, 0.82, z, 1.76, 0.28, 1.76, brass)
        b.box(x, h * 0.5, z, 1.27, h, 1.27, slate, m.rock)
        for (const v of [1.31, h - 0.39, h]) b.box(x, v, z, 1.54, 0.18, 1.54, brass)
        b.box(x, h * 0.53, z + 0.65, 0.135, h * 0.54, 0.021, teal, b.luminous)
        b.gem(x, h + 0.56, z, 0.36, 0.74, teal, 0, b.luminous)
        b.glow(x, h + 0.61, z, 2.3, 0x56e7df)
      }
    }
  })
  pagoda(b, m, -20, -63, 0, 5)
  const outer = armature(scene, 1.51, teal, 0),
    inner = armature(scene, 1.18, 0xffdc9d, 1)
  const core = new T.Group(),
    g = new Batch(seed(453), 0)
  g.gem(0, 0, 0, 0.47, 0.97, 0x27bbb9)
  for (let i = 0; i < 4; i++)
    g.local(0, 0, (i * PI) / 2, () => {
      g.pipe([0, -0.96, 0], [0, 0, 0.47], 0.021, teal, 0.021, 5, g.luminous)
      g.pipe([0, 0.96, 0], [0, 0, 0.47], 0.021, teal, 0.021, 5, g.luminous)
      g.gem(0, 0, 0.465, 0.093, 0.24, 0xf6fbff, 0, g.luminous)
    })
  g.finish(core)
  scene.add(core)
  core.position.copy(center)
  inner.position.copy(center)
  outer.position.copy(center)
  const charge = new T.RingGeometry(5.81, 5.93, 128, 1, PI / 2, tau)
  const bar = new T.Mesh(charge, new T.MeshBasicMaterial({ color: 0xffe5a3, side: T.DoubleSide }))
  bar.position.set(0, 0.018, -59)
  bar.rotation.x = -PI / 2
  scene.add(bar)
  return (t: number, sync: number) => {
    const a = t * (1 + sync * 0.32)
    core.rotation.y = t * 1.26
    core.position.y = center.y + 0.13 * sin(a * 2)
    inner.rotation.set(0.28 * sin(a), a * 0.87, 0.52 * a)
    outer.rotation.set(0.68 * cos(a * 0.52), 0.31 * sin(a * 0.48), -a * 0.52)
    outer.position.y = inner.position.y = core.position.y
    charge.setDrawRange(0, 6 * Math.round(128 * Math.min(1, Math.max(0, sync))))
  }
}

function pillar(b: Batch, m: Palette, x: number, z: number, h: number, q = 1) {
  b.local(x, z, 0, () => {
    const stone = mix(0x8f8aa1, 0xb09caf, b.random())
    b.block(0, 0, 2.24 * q, 2.23 * q, h + 0.31)
    b.box(0, 0.28, 0, 2.6 * q, 0.56, 2.6 * q, navy, m.rock)
    b.box(0, 0.72, 0, 2.27 * q, 0.36, 2.27 * q, slate, m.rock)
    b.box(0, h * 0.5, 0, 1.62 * q, h, 1.62 * q, stone, m.rock)
    for (const y of [1.03, h - 0.78, h - 0.49, h - 0.15])
      b.box(0, y, 0, 1.97 * q, 0.16, 1.97 * q, y === h - 0.49 ? brass : navy, m.rock)
    b.box(0, h, 0, 2.49 * q, 0.31, 2.49 * q, stone, m.rock)
    for (let i = 0; i < 4; i++)
      b.local(0, 0, (i * PI) / 2, () => {
        b.box(0, h * 0.5 + 0.16, 0.834 * q, 0.91 * q, h - 2, 0.083 * q, navy)
        b.box(0, h * 0.5 + 0.16, 0.879 * q, 0.09 * q, h - 2.16, 0.04 * q, violet, b.luminous)
        b.box(0, h * 0.59, 0.94 * q, 0.6 * q, 0.6 * q, 0.17 * q, brass, b.sunlit, 0, 0.785)
        b.box(0, h * 0.59, 1.03 * q, 0.31 * q, 0.31 * q, 0.04 * q, violet, b.luminous, 0, 0.785)
        if (i % 2 === 0) trail(b, b.random(-q, q), h, 1.017 * q, b.random(0.91, 2.43))
      })
    for (let j = 0; j < 5; j++) {
      b.stone(
        b.random(-q, q),
        h + 0.2,
        b.random(-q, q),
        0.58 * q,
        0.35 * q,
        0.62 * q,
        b.random() > 0.3 ? green : slate,
        0.25,
        m.rock,
      )
    }
  })
}
export function ruins(scene: T.Scene, b: Batch, m: Palette) {
  b.local(53, -63, 0, () => {
    disk(b, m, 15.46, true)
    for (let i = 0; i < 16; i++) {
      if ([7, 8, 9, 11, 12, 13].includes(i)) continue
      const a = (i * tau) / 16,
        h = b.random(3.35, 8.73)
      pillar(b, m, cos(a) * 18.6, sin(a) * 18.6, h, 0.86)
      if (i % 3 === 1)
        b.local(cos(a) * 18.6, sin(a) * 18.6, -a, () => {
          b.box(0, h + 0.49, 0, 3.09, 0.69, 5.47, slate, m.rock)
          trail(b, 1.42, h + 0.63, -1.27, 2.76)
        })
    }
    b.local(0, -17.2, 0, () => {
      for (const s of sides) {
        pillar(b, m, s * 8.3, 0.5, 7.74, 1.51)
        pillar(b, m, s * 12.7, 2.81, 4.73, 1.13)
        b.box(10.3 * s, 5.19, 1.76, 6.73, 0.71, 2.78, slate, m.rock, 0.43 * s)
      }
      const n = 19
      for (let i = 0; i < n; i++) {
        if (i === 5 || i === 14 || i === 15) continue
        const a = (i * PI) / n,
          l = PI / n - 0.011,
          z = b.random(-0.19, 0.26) + (i === 4 ? 0.59 : 0)
        const p = 8.55 + b.random(-0.08, 0.19)
        segment(b, 0, 6.5, z, p, 2.38, 2.25, a, l, mix(slate, white, b.random()), m.rock)
        for (const s of sides) {
          segment(b, 0, 6.5, z, p + s * 0.96, 0.23, 2.51, a, l, navy)
          segment(b, 0, 6.5, z + 1.32, p + s * 0.96, 0.078, 0.11, a, l, brass)
        }
        segment(b, 0, 6.5, z + 1.15, p, 0.14, 0.049, a + 0.011, l - 0.022, violet, b.luminous)
        const x = cos(a) * p,
          y = 6.5 + sin(a) * p
        b.box(x, y, z + 1.35, 0.61, 0.61, 0.33, brass, b.sunlit, 0, a + 0.785)
        b.gem(x, y, z + 1.57, 0.19, 0.31, 0xe3c8ff, a - PI / 2, b.luminous)
        if (i % 3 !== 0) trail(b, x, y, z + 1.48, b.random(1.37, 4.37))
      }
      for (const s of sides) {
        b.pipe([s * 3.7, 13.36, 0.1], [s * 0.87, 9.94, 0.12], 0.081, brass, 0.081, 6)
        b.pipe([s * 0.87, 9.94, 0.12], [0, 9.38, 0], 0.12, brass, 0.12, 6)
      }
      b.post(0, 9.08, 0, 0.59, 0.34, brass, 0.4, 10)
      b.glow(0, 6.92, 0, 7.84, 0x9b43ff)
      b.floor(0, 0.032, 0, 16, 16, 0x8e43fa, m.pool)
      for (let i = 0; i < 15; i++) {
        const x = b.random(-6.41, 6.4),
          z = b.random(-3.47, 0.46)
        b.stone(x, 0.27, z, 0.86, 0.79, 0.89, slate, 0.72, m.rock)
      }
      b.block(0, -1.54, 12.12, 3.51, 0.8)
    })
  })
  const g = new Batch(seed(317), 0),
    core = new T.Group()
  g.gem(0, 0, 0, 1.42, 2.41, 0xa879ff)
  for (let j = 0; j < 4; j++)
    g.local(0, 0, (j * PI) / 2, () => {
      for (const s of sides) g.pipe([0, 0, 1.45], [0, s * 2.44, 0], 0.049, 0xf8d9ff, 0.049, 5, g.luminous)
      g.gem(0, 0, 1.44, 0.23, 0.58, 0xffefff, 0, g.luminous)
      g.gem(0.66, -0.13, 1.63, 0.17, 0.74, violet, -0.12, g.luminous)
    })
  g.finish(core)
  core.position.set(53, 6.75, -80.2)
  const ring = armature(scene, 2.71, 0xf2adff, 1)
  scene.add(core)
  return (t: number) => {
    core.rotation.y = t * 0.43
    core.position.y = 6.7 + 0.16 * cos(1.68 * t)
    ring.position.copy(core.position)
    ring.rotation.set(1.21 + 0.2 * cos(0.61 * t), 0.28, -0.47 * t)
  }
}
