import { Batch, type V, PI, tau, cos, sin, dye, mix, abs, seed } from './geometry'
import type { Palette } from './textures'

function cluster(b: Batch, m: Palette, x: number, y: number, z: number, r: number, color: number) {
  // Individual flower sprays are distributed through a flattened ellipsoid.
  const count = r > 2.2 ? 14 : 23
  for (let j = 0; j < count; j++) {
    const a = j * 2.4 + b.random(-0.24, 0.24),
      h = b.random(0.44, 1.55) * (j % 2 ? -1 : 1)
    const l = r * b.random(0.34, 0.66),
      d = Math.sqrt(j / count) * r * 1.06
    const dy = b.random(-0.44, 0.51) * r
    const c = dye(color, b.random(0.87, 1.18) * (1 + (dy / r) * 0.85))
    const at = (u: number, v: number): V => [
      x + cos(a) * (d + v * cos(h) * l) + u * l * sin(a),
      y + dy + v * sin(h) * l,
      z + sin(a) * (d + v * cos(h) * l) - u * l * cos(a),
    ]
    b.face(
      at(-1, -1),
      at(1, -1),
      at(1, 1),
      at(-1, 1),
      dye(c, h > 0 ? 0.69 : 1.19),
      m.leaves,
      dye(c, h > 0 ? 1.19 : 0.69),
    )
  }
}
export function cherry(
  b: Batch,
  m: Palette,
  x: number,
  z: number,
  s: number,
  planter = false,
  pink = true,
  collision = true,
  base = 0,
) {
  const size = planter ? 1.28 : 1
  b.local(x, z, b.random(0, PI), () => {
    const wood = 0x472a36,
      k = s
    const pt = (x: number, h: number, z: number): V => [x * k, h * k + base, z * k]
    const tint = pink ? [0xff93be, 0xffccdf, 0xffacd3, 0xee83af] : [0x63946d, 0x46806e, 0x82a75d, 0x4f8565]
    b.pipe(pt(0, 0, 0), pt(0.1, 1.86, 0.16), 0.36 * k, wood, 0.23 * k, 8)
    b.pipe(pt(0.1, 1.86, 0.16), pt(-0.38, 3.24, 0.17), 0.23 * k, wood, 0.18 * k)
    b.pipe(pt(-0.38, 3.24, 0.17), pt(-0.06, 4.57, 0.29), 0.18 * k, wood, 0.108 * k)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + b.random(-0.22, 0.22)
      const h = 3.47 + 0.37 * i,
        r = b.random(1.75, 2.86) * Math.min(1, (8 - i) * 0.35)
      const elbow = pt(cos(a) * r * 0.61 - 0.17, h - 0.86, sin(a) * r * 0.61 + 0.12)
      const tip = pt(cos(a) * r, h, sin(a) * r)
      b.pipe(
        i < 2 ? pt(0.1, 1.86, 0.16) : i < 5 ? pt(-0.38, 3.24, 0.17) : pt(-0.06, 4.57, 0.29),
        elbow,
        0.137 * k,
        wood,
        0.089 * k,
        6,
      )
      b.pipe(elbow, tip, 0.092 * k, wood, 0.03 * k, 5)
      for (let v = 0; v < 4; v++) {
        const t = a + (v % 2 === 0 ? -0.52 : 0.46)
        const end = pt(cos(t) * r * b.random(0.74, 1.11), h + b.random(-0.38, 0.44), sin(t) * r * 0.93)
        b.pipe(elbow, end, 0.041 * k, wood, 0.009 * k, 4)
        if (v === 0) cluster(b, m, ...end, 0.48 * k, tint[(i + 1) % 4])
      }
      cluster(b, m, ...tip, b.random(0.92, 1.28) * k, tint[i % 4])
      if (planter || s > 0.9) {
        const twig = pt(cos(a + 0.6) * r * 0.88, h + 0.36, sin(a + 0.6) * r * 0.88)
        b.pipe(elbow, twig, 0.059 * k, wood, 0.018 * k, 5)
        cluster(b, m, ...twig, 0.94 * k, tint[(i + 2) % 4])
      }
    }
    if (planter) {
      b.post(0, 0.014, 0, s * 0.98, 0.23, 0x81768a, s * 0.97, 8)
      b.post(0, 0.23, 0, s * 1.03, 0.18, 0xc8b1a6, s * 1.03, 8)
      b.post(0, 0.39, 0, s * 0.91, 0.06, 0x724a47, s * 0.91, 8)
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3
        grass(b, m, cos(a) * s * 0.61, 0.42, sin(a) * s * 0.61, s * 0.66, 0x528565)
      }
    }
  })
  if (base === 0) b.floor(x, 0.032, z, 4.6 * s, 4.6 * s, 0x27112a, m.soft)
  if (collision) b.block(x, z, size * s, size * s, planter ? 0.46 : 2.8)
  if (planter) b.block(x, z, 0.48 * s, 0.48 * s, 3.92 * s)
}

function grass(b: Batch, m: Palette, x: number, y: number, z: number, s: number, c: number) {
  const a = b.random(0, PI)
  y -= s * 0.12
  for (let k = 0; k < 2; k++) {
    const t = a + (k * PI) / 2,
      u = cos(t) * s * 0.56,
      v = sin(t) * s * 0.56
    b.face(
      [x - u, y, z - v],
      [x + u, y, z + v],
      [x + u, y + s * 0.71, z + v],
      [x - u, y + s * 0.71, z - v],
      dye(c, 0.63),
      m.herbs,
      dye(c, 1.43),
    )
  }
}
/** Stepped limestone crags. Nearby rock stays inside the collision footprint. */
function crag(b: Batch, m: Palette, x: number, z: number, r: number, h: number, distant = false) {
  const n = distant ? 10 : 13,
    a = b.random(0, PI),
    lean = b.random(-0.13, 0.13)
  const tint = distant ? mix(0x5e587c, 0x685f88, b.random()) : mix(0x484d69, 0x79748a, b.random())
  const rim: V[][] = []
  for (let i = 0; i < n; i++) {
    const u = a + (tau * i) / n,
      dr = b.random(0.83, 1.15) * r,
      top = b.random(0.81, 1.05)
    const at = (t: number, k: number): V => [
      x + cos(u) * k * dr + lean * t * r,
      h * t * top,
      z + sin(u) * k * dr * 0.96 + lean * t * r,
    ]
    rim.push([at(-0.21, 1.19), at(0.35, 0.95), at(0.74, b.random(0.63, 0.94)), at(0.938, 0.66), at(1.01, 0.44)])
  }
  for (let i = 0; i < n; i++) {
    const left = rim[i],
      right = rim[(i + 1) % n]
    const c = dye(tint, b.random(0.78, 1.36))
    for (let j = 0; j < 4; j++) {
      const base = dye(c, [0.68, 0.72, 0.94, 1.01][j])
      const cap = j === 3 ? mix(c, 0x5e7762, 0.62) : dye(c, [0.7, 1, 1.12][j])
      b.face(left[j], right[j], right[j + 1], left[j + 1], base, m.rock, cap, 1, 1)
    }
    b.face(left[4], right[4], [x, h, z], [x, h, z], 0x66836a, m.rock)
  }
}
function cliff(b: Batch, m: Palette, x: number, z: number, r: number, h: number, solid = true) {
  crag(b, m, x, z, r, h)
  if (solid) b.block(x, z, 1.51 * r, 1.41 * r, h)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4,
      u = x + cos(a) * r * 0.56,
      v = z + sin(a) * r * 0.56,
      k = b.random(0.31, 0.79)
    crag(b, m, u, v, r * 0.49, h * k, true)
    if (i % 2 === 0) cluster(b, m, u, h * 0.89 * k, v, r * 0.32, 0x48745a)
  }
  if (b.random() > 0.1) cluster(b, m, x, h * 0.97, z, 0.37 * r, 0x628952)
}
function track(b: Batch, m: Palette, x: number, z: number, w: number, length: number, yaw: number) {
  b.local(x, z, yaw, () => {
    for (let i = 0; i < length; i++) {
      for (let j = 0; j < 5; j++) {
        const dx = (j - 2) * w * 0.215 + (i % 2 === 0 ? 0.25 : -0.25),
          dz = i - length / 2
        const size = b.random(0.81, 1.03),
          bright = b.random(0.81, 1.24)
        if (abs(j - 2) > 1 && b.random() > 0.7) continue
        b.local(dx, dz, b.random(-0.064, 0.064), () => {
          b.floor(
            0,
            -0.031 + b.random(0, 0.018),
            0,
            size * w * 0.224,
            b.random(0.88, 1),
            dye(0xe3caca, bright),
            m.rock,
          )
        })
      }
    }
  })
}
export function valley(b: Batch, m: Palette) {
  b.floor(21, -0.04, -50, 226, 219, 0x96bd83, m.earth, 38, 39)
  track(b, m, 0, -36, 5.62, 23, 0)
  track(b, m, 27, -61, 5.1, 30, PI / 2)
  b.random = seed(15891)
  for (let i = 0; i < 54; i++) {
    const a = (i * tau) / 54,
      r = b.random(119, 164),
      x = 18 + r * cos(a),
      z = -37 + r * sin(a)
    const h = b.random(14, 41) * (Math.sin(a) < -0.91 ? 0.6 : 1)
    crag(b, m, x, z, b.random(21, 34), h, true)
  }
  for (let i = 0; i < 35; i++) {
    const x = -56 + i * 5.7,
      z = -101 - b.random(0, 15)
    cliff(b, m, x, z, b.random(6, 11), b.random(8, 22), false)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      cliff(b, m, s * (14 + b.random(0, 4)), -29 - i * 1.41, b.random(4.3, 7.2), b.random(3, 8), true)
    for (let j = 0; j < 17; j++) {
      const x = s < 0 ? -31 : 83
      cliff(b, m, x, -91 + j * 7.73, b.random(5, 11), b.random(8, 23), true)
    }
    for (let i = 0; i < 4; i++) {
      cliff(b, m, 19 + i * 4.63, -61 + s * b.random(14, 17), b.random(3.4, 6.8), b.random(3.6, 8.8))
    }
  }
  for (let i = 0; i < 8; i++) cliff(b, m, 34 + i * 5, -35, b.random(6, 11), b.random(6, 19))
  for (let i = 0; i < 10; i++) cliff(b, m, 32, 32 - i * 5.7, b.random(4, 6), b.random(5, 10), false)
  for (let i = 0; i < 10; i++) cliff(b, m, -32 + i * 7.2, 43, b.random(5, 11), b.random(6, 20), false)
  for (const [x, z, s] of [
    [-6, -31, 0.86],
    [7, -37, 1.05],
    [-11, -42, 1.06],
    [12, -45, 0.9],
    [-19, -54, 1.2],
    [-15, -73, 1.6],
    [18, -72, 1],
    [18, -52, 0.73],
    [24, -68, 1.48],
    [31, -55, 0.89],
    [36, -69, 1.25],
    [41, -80, 1],
    [63, -80, 1.2],
    [71, -56, 1.16],
    [54, -43, 0.87],
    [36, -51, 0.93],
    [-19, -8, 0.96],
    [18, 25, 0.9],
  ]) {
    if (z < -25) cherry(b, m, x, z, s, false, b.random() > 0.4)
  }
  for (let i = 0; i < 4100; i++) {
    const x = b.random(-26, 77),
      z = b.random(-95, -24)
    const arena = Math.min(Math.hypot(x, z + 59) - 13, Math.hypot(x - 53, z + 63) - 15)
    if (arena < 0 || (abs(x) < 3.2 && z > -50) || (abs(z + 61) < 3 && x > 0 && x < 46)) continue
    const s = b.random(0.19, 0.87)
    grass(b, m, x, -0.05, z, s, [0x81b672, 0x659967, 0x9ea659, 0x689768, 0x709467][i % 5])
    if (i % 23 === 0) {
      b.stone(x, -0.08, z, s * 0.43, s * 0.39, s * 0.46, 0x8d8b83, 0.32, m.rock)
    }
    if (i % 13 === 0) {
      for (let j = 0; j < 4; j++) {
        const a = x + b.random(-0.24, 0.24),
          v = z + b.random(-0.24, 0.24),
          h = s * b.random(0.46, 0.86)
        b.post(a, 0, v, 0.016, h, 0x598763, 0, 4)
        b.gem(a, h, v, 0.059, 0.114, i % 2 ? 0xca74fa : 0xffdb8a, 0.31, b.luminous)
      }
    }
  }
  // Close the ends of the southeastern ridge with actual geometry and matching collision.
  cliff(b, m, 75, -35, 6.3, 12.6)
  cliff(b, m, 29.8, -25.6, 4.9, 8.7)
  for (let i = 0; i < 640; i++) {
    const west = i < 360,
      s = i % 2 === 0 ? 1 : -1
    const x = west ? s * b.random(2.9, 6.33) : b.random(10, 39)
    const z = west ? b.random(-47.2, -26) : -61 + s * b.random(2.92, 5.98)
    const h = b.random(0.26, 0.87)
    grass(b, m, x, -0.042, z, h, i % 3 ? 0x93b363 : 0x86b19c)
    if (i % 5 === 0) {
      for (let j = 0; j < 3; j++) {
        const px = x + b.random(-0.22, 0.22),
          pz = z + b.random(-0.22, 0.22)
        b.gem(px, h * 0.32, pz, 0.052, h * 0.27, 0x7b9f46, b.random(-0.21, 0.28))
        for (let q = 0; q < 4; q++) {
          const t = (q * PI) / 2
          b.gem(
            px + 0.044 * cos(t),
            h * 0.63,
            pz + 0.044 * sin(t),
            0.049,
            0.078,
            i % 4 ? 0xffd6e0 : 0xe2befc,
            cos(t) * 0.95,
          )
        }
      }
    }
  }
  for (const [x, z] of [
    [-5.8, -39],
    [7.1, -44],
    [-16, -50],
    [1, -79],
    [15, -76],
    [23, -56],
    [31, -66],
    [40, -49],
    [68, -74],
  ]) {
    b.block(x, z, 1.48, 1.32, 1.24)
    b.stone(x, 0.43, z, 1.23, 0.79, 1.17, 0x6a5f86, 0.15, m.rock)
    for (let i = -2; i <= 2; i++) {
      b.gem(
        x + i * 0.32,
        b.random(0.84, 1.38),
        z,
        0.19,
        b.random(0.4, 1.1),
        i % 2 ? 0x92cfed : 0x9054ef,
        -i * 0.26,
      )
    }
    b.glow(x, 1.29, z, 2.63, 0x6043dc)
  }
}
