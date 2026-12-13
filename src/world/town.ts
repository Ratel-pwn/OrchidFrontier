import { Batch, type V, PI, tau, cos, sin, abs, dye, mix } from './geometry'
import type { Palette } from './textures'
import { cherry } from './wild'

const gold = 0xe7ac55,
  wood = 0x7c3138,
  vermilion = 0xb43b36,
  deep = 0x382133,
  plaster = 0xffe7c9
const tile = 0x49889f,
  ink = 0x23304d,
  brass = 0xad723e
const sides = [-1, 1]
function plaque(b: Batch, m: Palette, x: number, y: number, z: number, i: number, w = 2.4) {
  const h = w / 4
  b.box(x, y, z, w + 0.08, h + 0.08, 0.11, brass)
  b.face(
    [x - w / 2, y - h / 2, z + 0.06],
    [x + w / 2, y - h / 2, z + 0.06],
    [x + w / 2, y + h / 2, z + 0.06],
    [x - w / 2, y + h / 2, z + 0.06],
    0xffffff,
    m.signs,
    0xffffff,
    1,
    1 - i / 16,
    0,
    1 - (i + 1) / 16,
  )
}
function lantern(b: Batch, m: Palette, x: number, y: number, z: number, s = 1) {
  b.oval(x, y, z, s * 0.52, s * 0.72, s * 0.52, 0xffffff, m.lamps)
  for (const j of sides) {
    b.post(x, y + s * j * 0.34 - 0.035, z, s * 0.17, 0.07, deep, s * 0.17, 8)
    b.post(x, y + s * j * 0.31 - 0.012, z, s * 0.19, 0.024, gold, s * 0.19, 8)
  }
  b.post(x, y + s * 0.36, z, s * 0.014, 0.35 * s, deep, s * 0.014, 5)
  b.post(x, y - 0.64 * s, z, s * 0.046, 0.3 * s, vermilion, s * 0.022, 6)
  b.gem(x, y - 0.45 * s, z, 0.059 * s, 0.08 * s, 0xffca65, 0, b.luminous)
  b.glow(x, y, z, s * 2, 0xff7428)
  if (y < 4) b.floor(x, 0.034, z, 4.2 * s, 3.6 * s, 0xff8231, m.pool)
}
/** Hip roof with kicked corners, ridged glazed tiles, gilded eave and articulated brackets. */
function roof(b: Batch, m: Palette, y: number, w: number, d: number, h: number, color = tile, detail = true) {
  const ridge = Math.max(0.14, (w - d) * 0.5)
  const peak = y + h
  b.box(0, y - 0.11, 0, w * 0.78, 0.24, d * 0.78, deep)
  for (let side = 0; side < 4; side++)
    b.local(0, 0, (side * PI) / 2, () => {
      const front = side % 2 === 0
      const width = (front ? w : d) * 0.5,
        depth = (front ? d : w) * 0.5
      const segments = detail ? 14 : 8,
        steps = detail ? 6 : 4
      const at = (u: number, t: number, offset = 0): V => [
        u * ((1 - t) * width + t * (front ? ridge : 0.035)),
        y + h * (0.48 * t + 0.52 * t * t) + abs(u) ** 4 * (1 - t) ** 1.6 * Math.min(0.88, h * 0.4) + offset,
        depth * (1 - t) + (front ? 0 : ridge) * t,
      ]
      for (let j = 0; j < segments; j++) {
        const a = (2 * j) / segments - 1,
          f = (2 * (j + 1)) / segments - 1
        for (let k = 0; k < steps; k++) {
          const t = k / steps,
            l = (k + 1) / steps
          const uv = (p: number, v: number) =>
            width * p * (1 - v * (1 - (front ? ridge : 0.035) / width)) * 0.48 + 8
          const l0 = uv(a, t),
            r0 = uv(f, t)
          // Shrink horizontal UV span toward the ridge to keep courses equally spaced.
          b.face(at(a, t), at(f, t), at(f, l), at(a, l), color, m.roofs, color, r0, l * 1.6, l0, t * 1.6)
          if (j === segments - 1) {
            b.pipe(at(1, t, 0.06), at(1, l, 0.06), 0.105, brass, 0.105, 6)
            if (detail) b.pipe(at(1, t, 0.135), at(1, l, 0.135), 0.044, 0xffd781, 0.044, 5)
          }
        }
        b.face(at(a, 0, -0.2), at(f, 0, -0.2), at(f, 0), at(a, 0), ink)
        b.face(at(a, 0, -0.19), at(f, 0, -0.19), at(f, 0.002, -0.135), at(a, 0.002, -0.135), gold)
        const underside = (u: number): V => [u * width * 0.68, y - 0.2, depth * 0.69]
        b.face(at(a, 0, -0.2), at(f, 0, -0.2), underside(f), underside(a), deep)
        if (detail) {
          const p = at(a, 0, -0.12)
          b.pipe([p[0] * 0.72, y - 0.28, p[2] * 0.72], p, 0.055, wood, 0.055, 4)
          b.box(p[0], p[1], p[2], 0.13, 0.115, 0.08, gold)
        }
      }
      const tip = at(1, 0, 0.08),
        flourish: V = [tip[0] + 0.27, tip[1] + 0.51, tip[2] + 0.27]
      b.pipe(tip, flourish, 0.125, gold, 0.016, 7)
      if (detail) {
        b.pipe([tip[0], tip[1] - 0.29, tip[2]], tip, 0.019, gold, 0.019, 5)
        b.post(tip[0], tip[1] - 0.44, tip[2], 0.08, 0.15, brass, 0.039, 6)
        const count = Math.max(3, Math.ceil(width * 0.9))
        for (let k = 0; k < count; k++) {
          const u = ((2 * k) / (count - 1) - 1) * 0.67,
            x = u * width
          for (let t = 0; t < 3; t++) {
            b.box(
              x,
              y - 0.55 + t * 0.12,
              depth * (0.65 + 0.06 * t),
              0.33 + t * 0.16,
              0.13,
              0.4,
              [wood, 0x358b87, vermilion][t],
            )
          }
          b.box(x, y - 0.34, depth * 0.81, 0.14, 0.15, 0.17, gold)
        }
      }
    })
  b.box(0, peak + 0.06, 0, ridge * 2 + 0.37, 0.19, 0.28, ink)
  b.box(0, peak + 0.165, 0, ridge * 2 + 0.44, 0.065, 0.22, gold)
  for (const s of sides)
    b.pipe([ridge * s, peak + 0.05, 0], [(ridge + 0.36) * s, peak + 0.56, 0], 0.16, brass, 0.014, 6)
}
function hall(
  b: Batch,
  m: Palette,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  floors: number,
  name = -1,
  height = 0.48,
) {
  b.local(x, z, yaw, () => {
    b.block(0, 0.22, w + 0.95, d + 1.4, floors * 3.4 + height + 1.8)
    b.floor(0, 0.022, 0.4, w * 1.9, d * 2, 0x211427, m.soft)
    b.box(0, height / 2, 0, w + 0.88, height, d + 0.88, 0x908995, m.rock)
    b.box(0, height - 0.055, 0, w + 1, 0.11, d + 1, 0xe3c6a6)
    for (let i = 0; i < Math.ceil(height * 6); i++) {
      const t = (height / Math.ceil(height * 6)) * (i + 1)
      b.box(0, t / 2, d / 2 + 0.62 + 0.23 * (Math.ceil(height * 6) - i), w * 0.57, t, 0.26, 0xccb9a4, m.rock)
    }
    if (height > 0.78) b.block(0, d / 2 + 1.16, w * 0.57, 2.2, height)
    for (let level = 0; level < floors; level++) {
      const last = level === floors - 1,
        base = height + level * 3.32,
        h = level ? 3.25 : 3.43
      const width = w - level * 0.74,
        depth = d - level * 0.58
      b.box(0, base + h / 2, 0, width, h, depth, plaster)
      for (const [e, t, c] of [
        [0.12, 0.22, wood],
        [0.59, 0.12, deep],
        [h - 0.76, 0.19, wood],
        [h - 0.38, 0.34, deep],
        [h - 0.26, 0.065, gold],
      ]) {
        b.box(0, base + e, 0, width + 0.14, t, depth + 0.14, c)
      }
      for (let side = 0; side < 4; side++)
        b.local(0, 0, (side * PI) / 2, () => {
          const a = side % 2 ? depth : width,
            front = (side % 2 ? width : depth) / 2,
            show = side !== 2
          const n = a > 11 ? 5 : 3
          for (let j = 0; j <= n; j++) {
            const x = a * (j / n - 0.5)
            b.box(x, base + h / 2, front + 0.075, 0.2, h, 0.21, side === 0 ? vermilion : wood)
            if (j === n || !show) continue
            const center = x + a / n / 2,
              door = j === (n - 1) * 0.5 && side === 0 && !level
            const size = a / n - 0.29,
              pt = base + 1.62
            if (door) {
              b.box(center, base + 0.54, front + 0.1, size, 1.11, 0.13, wood)
              for (const j of sides) b.gem(center + 0.15 * j, base + 0.79, front + 0.21, 0.066, 0.088, gold)
            }
            b.box(center, pt, front + 0.04, size + 0.06, 1.91, 0.11, deep)
            b.face(
              [center - size / 2, pt - 0.86, front + 0.11],
              [center + size / 2, pt - 0.86, front + 0.11],
              [center + size / 2, pt + 0.88, front + 0.11],
              [center - size / 2, pt + 0.88, front + 0.11],
              mix(0xffcc9d, 0xfff6d8, b.random()),
              m.lattice,
            )
            b.box(center, pt, front + 0.13, 0.095, 1.84, 0.1, wood)
            b.box(center, pt + 0.94, front + 0.16, size + 0.22, 0.085, 0.27, wood)
            if (!door) b.box(center, pt - 0.97, front + 0.16, size + 0.22, 0.13, 0.28, wood)
          }
          if (side === 0) {
            for (const s of sides) {
              const edge = s * (a / 2 - 0.25)
              b.post(edge, base, front + 0.38, 0.16, h, vermilion, 0.16, 9)
              b.post(edge, base, front + 0.38, 0.22, 0.24, deep, 0.21, 8)
              b.post(edge, base + 0.22, front + 0.38, 0.19, 0.08, gold, 0.19, 8)
              lantern(b, m, edge - 0.5 * s, base + h - 1.16, front + 0.81, level ? 0.84 : 1.16)
            }
            if (!level && name >= 8)
              plaque(b, m, 0, base + h - 0.63, front + 0.37, name, name === 8 ? 3.5 : 2.6)
            if (level) {
              b.box(0, base + 0.12, front + 0.26, a + 0.52, 0.24, 0.93, deep)
              for (const h of [0.32, 0.81]) b.box(0, base + h, front + 0.69, a + 0.54, 0.081, 0.101, vermilion)
              for (let j = 0; j < a * 2; j++)
                b.box(j / 2 - a / 2, base + 0.52, front + 0.69, 0.069, 0.62, 0.087, wood)
            }
          }
        })
      roof(
        b,
        m,
        base + h,
        width + 2.48,
        depth + 2.41,
        last ? 2.21 : 1.32,
        [tile, 0x406983, 0x507794, 0x497b85][Math.round(abs(z + x)) % 4],
        name >= 0 || level === 0,
      )
    }
  })
}

export function pagoda(b: Batch, m: Palette, x: number, z: number, y: number, floors: number) {
  b.local(x, z, 0, () => {
    const w = floors > 3 ? 6.6 : 4.8
    if (y <= 0.1) b.block(0, 0, w, w, floors * 2.63 + 2)
    b.box(0, y + 0.47, 0, w + 1, 0.94, w + 1, 0x64647c, m.rock)
    for (let i = 0; i < floors; i++) {
      const h = y + 0.88 + i * 2.68,
        l = w * (1 - i * 0.107)
      b.box(0, h + 1.4, 0, l, 2.8, l, wood)
      b.box(0, h + 0.32, 0, l + 0.5, 0.19, l + 0.5, ink)
      b.box(0, h + 0.51, 0, l + 0.44, 0.085, l + 0.44, gold)
      for (let j = 0; j < 4; j++)
        b.local(0, 0, (j * PI) / 2, () => {
          const e = l * 0.41,
            f = l / 2 + 0.03
          b.face(
            [-e, h + 0.72, f],
            [e, h + 0.72, f],
            [e, h + 2, f],
            [-e, h + 2, f],
            0xffcc8a,
            m.lattice,
            0xffffff,
            2,
          )
          for (let j = -1; j < 2; j++) b.box(j * e, h + 1.2, f, 0.15, 1.9, 0.25, vermilion)
        })
      roof(b, m, h + 2.55, l + 2.62, l + 2.62, i === floors - 1 ? 2.55 : 1.4, tile, false)
    }
    const top = y + floors * 2.68 + 3.2
    b.post(0, top, 0, 0.33, 2.92, gold, 0, 8)
    for (let i = 0; i < 6; i++) b.post(0, top + i * 0.28, 0, 0.47 - i * 0.047, 0.13, brass, 0.4 - i * 0.043, 8)
    b.gem(0, top + 2.67, 0, 0.14, 0.36, 0xffe495, 0, b.luminous)
  })
}
function flag(b: Batch, x: number, y: number, z: number, w: number, h: number, color: number) {
  const wave = (u: number, t: number): V => [
    x + u * w + 0.13 * t * sin(t * 5),
    y - t * (h - 0.41 * abs(u) * 2),
    z + 0.19 * t * t + 0.11 * sin(t * 7 + u * 2.4),
  ]
  for (let i = 0; i < 9; i++) {
    const t = i / 9,
      e = (i + 1) / 9
    for (const [l, r, c] of [
      [-0.5, -0.47, gold],
      [-0.47, 0, color],
      [0, 0.47, color],
      [0.47, 0.5, gold],
    ]) {
      b.face(wave(l, e), wave(r, e), wave(r, t), wave(l, t), i === 8 ? gold : c)
    }
  }
  for (const s of [1, 0.58]) {
    const u = w * 0.345 * s,
      v = h * 0.27 * s
    for (const j of sides)
      for (const k of sides)
        for (const f of [-0.12, 0.23])
          b.pipe(
            [x, y - h * 0.46 + v * j, z + f],
            [x + u * k, y - h * 0.46, z + f],
            0.025,
            gold,
            0.025,
            5,
            b.luminous,
          )
  }
  for (const d of [-0.12, 0.23]) b.gem(x, y - h * 0.46, z + d, w * 0.09, h * 0.105, 0xffdd93, 0, b.luminous)
}
function standard(b: Batch, m: Palette, x: number, z: number, yaw: number, color: number) {
  b.local(x, z, yaw, () => {
    b.block(0, 0, 0.52, 0.52, 4.65)
    b.floor(0, 0.029, 0, 1.7, 1.7, 0x261329, m.soft)
    b.box(0, 0.19, 0, 0.59, 0.36, 0.59, 0x726375, m.rock)
    b.box(0, 0.42, 0, 0.48, 0.14, 0.48, deep)
    b.post(0, 0.47, 0, 0.098, 4.48, wood, 0.089, 8)
    for (const e of [0.48, 0.73, 3.42, 4.26, 4.62]) b.post(0, e, 0, 0.136, 0.085, gold, 0.136, 8)
    b.gem(0, 5, 0, 0.16, 0.29, gold)
    b.box(0.14, 4.53, 0, 2.58, 0.14, 0.15, wood)
    b.box(0.13, 4.61, 0, 2.64, 0.033, 0.16, gold)
    for (const j of sides) b.pipe([0, 3.86, 0], [j * 0.69, 4.53, 0], 0.055, wood, 0.055, 6)
    flag(b, 0.86, 4.48, 0.04, 0.91, 2.68, color)
    lantern(b, m, -0.87, 3.79, 0, 1.04)
  })
}
function jar(b: Batch, x: number, y: number, z: number, h: number, c: number, stopper = true) {
  b.post(x, y, z, h * 0.23, h * 0.48, c, h * 0.32, 8)
  b.post(x, y + h * 0.48, z, h * 0.32, h * 0.24, c, h * 0.157, 8)
  b.post(x, y + h * 0.72, z, h * 0.157, h * 0.12, c, h * 0.157, 8)
  b.post(x, y + h * 0.84, z, h * 0.19, h * 0.06, gold, h * 0.19, 8)
  if (stopper) b.post(x, y + h * 0.9, z, h * 0.14, h * 0.102, wood, h * 0.16, 7)
  b.box(x, y + h * 0.41, z + h * 0.295, h * 0.24, h * 0.24, h * 0.038, 0xffd895, b.sunlit, 0, PI / 4)
  b.box(x, y + h * 0.41, z + h * 0.317, h * 0.11, h * 0.11, h * 0.041, vermilion, b.sunlit, 0, PI / 4)
}
function goods(b: Batch, m: Palette, i: number) {
  const pottery = [0x5d8b8e, 0x8c4938, 0xffefce, 0xe8a35e, 0x925d82, 0x406784]
  const metal = 0xe0a96d
  for (const s of sides) {
    const x = s * 1.74
    b.box(x, 1.13, -0.79, 0.11, 2.23, 0.13, wood)
    b.box(x, 1.57, -0.79, 0.15, 0.08, 0.18, metal)
    b.box(s * 1.3, 0.8, -0.79, 0.63, 1.61, 0.48, 0x804239)
  }
  for (let k = 0; k < 3; k++) {
    const y = 0.75 + k * 0.52
    b.box(0, y, -0.79, 3.48, 0.083, 0.52, 0x874135)
    b.box(0, y - 0.034, -0.513, 3.48, 0.035, 0.024, metal)
    for (let j = -3; j <= 3; j++) {
      const h = 0.28 + 0.14 * (0.5 + 0.5 * sin(i * j + k * j + 5))
      const x = j * 0.45
      if ((i + k) % 3 === 0) {
        b.box(x, y + 0.22, -0.81, 0.414, 0.36, 0.48, 0xbf774b)
        b.box(x, y + 0.22, -0.558, 0.36, 0.304, 0.022, 0x8c4c34)
        b.box(x, y + 0.25, -0.526, 0.142, 0.056, 0.044, gold)
      } else jar(b, x, y + 0.054, -0.74, h, pottery[(j + 3 + i + k) % 6])
    }
  }
  b.box(0, 1.46, -1.048, 3.55, 1.88, 0.061, 0x502137)
  for (const s of sides) {
    const x = s * 1.77
    b.box(x, 0.637, 0.73, 0.147, 0.16, 0.28, 0xb77040)
    jar(b, x, 0.952, 0.74, 0.48, pottery[(i + 2) % 6], false)
    for (let n = 0; n < 9; n++) {
      const a = (tau * n) / 9,
        t = x + 0.216 * cos(a),
        v = 0.74 + 0.181 * sin(a),
        h = 1.57 + (n % 4) * 0.062
      b.pipe([x, 1.31, 0.74], [t, h, v], 0.026, 0x4f8652, 0.021, 4)
      b.gem(t, h - 0.034, v, 0.057, 0.17, n % 2 ? 0x669155 : 0x83ad68, -cos(a) * 0.71)
      if (n % 2) b.gem(t, h + 0.123, v, 0.044, 0.066, i % 2 ? 0xffc987 : 0xe59cb4)
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.52
    const a = 0.093 + sin(i + j) * 0.061
    b.pipe([x, 2.59, 0.12], [x + a, 2.222, 0.1], 0.015, brass, 0.014, 5)
    for (let k = -1; k <= 1; k++) b.gem(x + a + k * 0.066, 2.13, 0.1, 0.076, 0.17, 0x81903d, k * 0.31)
  }
  b.floor(0, 0.026, 1.26, 5.6, 1.31, 0x140c21, m.soft)
}
function stall(b: Batch, m: Palette, x: number, z: number, yaw: number, i: number) {
  b.local(x, z, yaw, () => {
    const width = 4.4,
      base = [0x39827d, 0xc74949, 0x675294, 0x956191, 0x296478, 0xab4c45, 0x328c91, 0xb76644][i]
    b.block(0, 0, width, 2.3, 2.6)
    b.floor(0, 0.018, 0, 7.5, 4.2, 0x271524, m.soft)
    for (const j of sides) {
      b.post(j * 2, 0, -1, 0.081, 3.1, wood, 0.081)
      b.post(j * 2, 0, 0.96, 0.074, 2.4, wood, 0.074)
      b.pipe([j * 2, 3.04, -1.08], [j * 2, 2.4, 1.25], 0.055, wood)
      lantern(b, m, j * 2, 1.91, 1.2, 0.67)
    }
    for (let j = 0; j < 9; j++) {
      const u = width * (j / 9 - 0.5),
        v = u + width / 9,
        c = j % 2 ? dye(base, 1.38) : dye(base, 0.92)
      for (let k = 0; k < 5; k++) {
        const p = (x: number, t: number): V => [x, 3.12 - t * 0.62 - 0.135 * sin(t * PI), -1.19 + t * 2.52]
        b.face(p(u, k / 5), p(v, k / 5), p(v, (k + 1) / 5), p(u, (k + 1) / 5), c)
      }
      b.face([u, 2.21, 1.34], [v, 2.21, 1.34], [v, 2.51, 1.34], [u, 2.51, 1.34], c)
      b.box((u + v) / 2, 2.236, 1.35, v - u, 0.038, 0.018, gold)
      if (j % 2 === 0) b.gem((u + v) / 2, 2.355, 1.354, 0.064, 0.084, gold)
    }
    b.box(0, 0.41, 0.48, 4, 0.82, 1.02, 0x7d4834)
    b.box(0, 0.86, 0.48, 4.17, 0.095, 1.1, 0xb67749)
    for (const j of [-1, 0, 1]) {
      const dx = j * 1.24
      b.box(dx, 0.42, 1.005, 1.13, 0.64, 0.055, base)
      for (const d of sides) {
        b.box(dx + 0.496 * d, 0.42, 1.038, 0.021, 0.56, 0.015, gold)
        b.box(dx, 0.42 + 0.277 * d, 1.038, 1.011, 0.019, 0.015, gold)
      }
      b.box(dx, 0.42, 1.05, 0.29, 0.29, 0.025, gold, b.sunlit, 0, PI / 4)
      b.box(dx, 0.42, 1.064, 0.215, 0.215, 0.021, deep, b.sunlit, 0, PI / 4)
      b.gem(dx, 0.42, 1.094, 0.077, 0.131, gold)
      b.box(dx, 0.92, 0.48, 1.18, 0.09, 0.88, 0x573837)
      for (const s of sides) b.box(dx, 0.995, 0.48 + 0.42 * s, 1.18, 0.13, 0.08, 0xc3874f)
      if ((i + j + 1) % 3 === 0) {
        for (let k = 0; k < 3; k++) {
          const px = dx + (k - 1) * 0.29
          b.post(px, 0.97, 0.46, 0.105, 0.26, 0x507286, 0.15, 8)
          for (let t = 0; t < 6; t++) {
            const a = (t * tau) / 6
            b.pipe(
              [px, 1.17, 0.46],
              [px + 0.19 * cos(a), b.random(1.34, 1.62), 0.46 + 0.19 * sin(a)],
              0.075,
              [0x6ca65a, 0x368765, 0x91b246][t % 3],
              0,
              4,
            )
          }
        }
      } else {
        const c = [0xf6c957, 0xea7838, 0xc44546, 0x94b34c, 0xbb6085][(i + j + 1) % 5]
        for (let l = 0; l < 12; l++) {
          const u = dx + ((l % 4) - 1.5) * 0.265,
            v = 0.48 + (Math.floor(l / 4) - 1) * 0.24
          b.stone(u, 1.069, v, 0.136, 0.14, 0.135, dye(c, b.random(0.8, 1.2)))
          b.gem(u + 0.031, 1.213, v, 0.023, 0.065, 0x579546, 0.72)
        }
      }
    }
    goods(b, m, i)
    plaque(b, m, 0, 2.54, 1.376, i, 1.71)
  })
}

/** Thin stone-and-brass compass set flush in the paving. */
export function inlay(b: Batch, x: number, z: number, r: number, y: number, metal = 0xdeab65, dark = 0x594966) {
  b.local(x, z, 0, () => {
    for (const [rad, w, c] of [
      [1, 0.026, dark],
      [0.991, 0.009, metal],
      [0.949, 0.008, dark],
      [0.832, 0.015, metal],
      [0.633, 0.012, dark],
      [0.38, 0.023, metal],
      [0.32, 0.011, dark],
    ]) {
      b.ring(0, y + (rad === 0.991 ? 0.002 : 0), 0, r * rad, r * w, c, b.sunlit, 96)
    }
    for (let i = 0; i < 48; i++)
      b.local(0, 0, (tau * i) / 48, () => {
        const t = i % 3 === 0
        b.floor(0, y + 0.001, 0.889 * r, r * (t ? 0.021 : 0.009), r * (t ? 0.098 : 0.051), t ? metal : dark)
        if (!t) return
        const tip = i % 6 === 0 ? 0.79 : 0.6,
          w = i % 6 === 0 ? 0.096 : 0.077
        for (const s of sides) {
          b.face(
            [0, y + 0.003, 0.244 * r],
            [w * r * s, y + 0.003, 0.451 * r],
            [0, y + 0.003, tip * r],
            [0, y + 0.003, 0.4 * r],
            s === 1 ? metal : dark,
          )
        }
        if (i % 6 !== 0)
          b.local(0, 0.69 * r, PI / 4, () => b.floor(0, y + 0.002, 0, 0.067 * r, 0.067 * r, metal))
      })
    b.ring(0, y + 0.001, 0, r * 0.24, r * 0.014, metal)
  })
}
function gate(b: Batch, m: Palette) {
  b.local(0, -24, 0, () => {
    for (const s of sides) {
      b.box(s * 16.7, 1.82, 0, 22.7, 3.64, 2.62, 0x9c92a1, m.rock)
      b.block(s * 16.7, 0, 22.7, 2.63, 4.6)
      for (let k = 0; k < 8; k++) b.box(s * 16.7, 0.44 * k + 0.26, 0, 22.75, 0.037, 2.66, 0x70657a)
      b.box(s * 16.7, 3.68, 0, 22.9, 0.24, 2.86, deep)
      b.box(s * 16.7, 4, 0, 22.9, 0.64, 2.48, plaster)
      b.box(s * 16.7, 4.38, 0, 22.95, 0.24, 3.2, ink)
      for (let t = 0; t < 9; t++) b.box(s * (6.57 + t * 2.67), 4.98, 0, 1.34, 1.03, 2.38, 0xc3b4b6, m.rock)
      pagoda(b, m, 10.9 * s, 0, 0, 3)
      for (const f of sides) {
        b.post(5.17 * s, 0, f * 1.73, 0.37, 6.92, vermilion, 0.3, 12)
        b.post(5.17 * s, 0, f * 1.73, 0.56, 0.73, 0x675670, 0.45, 8)
        for (const y of [0.69, 0.96, 4.42, 5.24, 6.21])
          b.post(5.17 * s, y, f * 1.73, 0.395, 0.13, gold, 0.395, 12)
        b.pipe([5.17 * s, 4.19, f * 1.73], [3.33 * s, 5.87, f * 1.73], 0.17, wood, 0.17, 6)
        lantern(b, m, 4.28 * s, 4.63, 2.56 * f, 1.47)
        flag(b, 6.33 * s, 5.7, 2.64 * f, 1.47, 4.78, s > 0 ? 0x258390 : 0xb33746)
      }
      b.block(s * 5.17, 0, 1.11, 4.76, 6.8)
    }
    b.box(0, 5.84, 0, 14.47, 0.59, 4.16, wood)
    for (const h of [5.52, 6.24, 6.75]) b.box(0, h, 0, 15.07, 0.13, 4.38, gold)
    b.box(0, 6.53, 0, 14.2, 0.48, 4.15, 0x20616c)
    for (let j = -6; j <= 6; j++) {
      b.box(j, 6.55, 2.18, 0.22, 0.22, 0.13, gold, b.sunlit, 0, 0.785)
    }
    b.box(0, 5.487, 0, 13.87, 0.051, 3.65, wood)
    for (let i = -6; i <= 6; i++) {
      b.box(i, 5.45, 0, 0.17, 0.095, 4.32, deep)
      for (const s of sides) b.box(i, 5.38, 1.62 * s, 0.24, 0.111, 0.29, brass)
    }
    plaque(b, m, 0, 6.02, 2.38, 9, 3.84)
    b.local(0, 0, PI, () => plaque(b, m, 0, 6.02, 2.38, 9, 3.84))
    roof(b, m, 7, 16.6, 6.74, 2.57)
  })
}
function wall(b: Batch, x: number, z: number, length: number, yaw: number) {
  b.local(x, z, yaw, () => {
    b.box(0, 1.3, 0, length, 2.6, 0.53, 0xe2c7b0)
    b.box(0, 0.28, 0, length, 0.56, 0.68, 0x75677e)
    b.box(0, 2.66, 0, length, 0.29, 0.92, ink)
    b.box(0, 2.48, 0, length, 0.082, 0.76, gold)
    for (let j = 0; j <= length / 4; j++) b.box(j * 4 - length / 2, 1.4, 0, 0.18, 2.81, 0.74, wood)
    b.block(0, 0, length, 0.67, 2.8)
  })
}
function courtyard(b: Batch, m: Palette) {
  b.floor(0, 0, 4, 58, 62, 0xfff6ec, m.paving, 11.6, 12.4)
  for (const s of sides) {
    b.floor(s * 4.37, 0.006, -12.7, 0.52, 26.6, 0x665675)
    for (const j of sides) b.floor(s * 4.37 + 0.17 * j, 0.009, -12.7, 0.044, 26.6, gold)
    for (let i = 0; i < 17; i++) {
      b.local(s * 4.37, -25.12 + i * 1.56, PI / 4, () => b.floor(0, 0.011, 0, 0.22, 0.22, gold))
    }
    for (const z of [1.4, 24.2]) b.floor(s * 12.1, 0.006, z, 15.2, 0.16, 0x795965)
  }
  for (const x of [7.7, 22.7]) b.floor(x, 0.004, 11.1, 0.19, 18.6, 0x7a5260)
  inlay(b, 0, 15.25, 6.82, 0.011)
  inlay(b, 0, -9.9, 3.84, 0.012)
  inlay(b, 15, 10.57, 5.56, 0.012, 0xa36d42, 0x5a4e64)
  for (let i = 0; i < 850; i++) {
    const x = b.random(-10.6, 10.6),
      z = b.random(-20, 25)
    const near = abs(x) > 4.4 || b.random() > 0.84
    if (!near) continue
    const r = b.random(0.03, 0.089)
    b.local(x, z, b.random(0, PI), () => b.floor(0, 0.027, 0, r * 0.67, r, mix(0xe68698, 0xffebe0, b.random())))
  }
}
export function town(b: Batch, m: Palette) {
  courtyard(b, m)
  gate(b, m)
  wall(b, -26.8, 4.9, 60, PI / 2)
  wall(b, 26.8, 4.9, 60, PI / 2)
  wall(b, 0, 33.7, 54, 0)
  hall(b, m, 0, 31.45, PI, 15.72, 6.85, 2, 8, 1.04)
  for (const s of sides) {
    const x = s * 4.17
    for (let i = 0; i < 3; i++) {
      const z = 26.08 + i * 0.73,
        y = 0.17 + 0.36 * i
      b.box(x, y + 0.36, z, 0.26, 0.83, 0.26, 0xbda7a1, m.rock)
      b.box(x, y + 0.79, z, 0.36, 0.1, 0.36, 0xffd891)
      b.gem(x, y + 0.88, z, 0.147, 0.18, brass)
    }
    b.pipe([x, 0.88, 26.08], [x, 1.6, 27.54], 0.074, vermilion)
    b.pipe([x, 0.51, 26.08], [x, 1.23, 27.54], 0.04, wood)
    const u = s * 5.75
    b.box(u, 0.75, 27.23, 0.63, 1.5, 0.48, 0x625772, m.rock)
    b.box(u, 1.48, 27.23, 0.84, 0.17, 0.66, gold)
    b.box(u, 1.96, 27.23, 0.57, 0.86, 0.43, 0xffbd60, b.luminous)
    for (const j of sides) b.box(u + 0.27 * j, 1.95, 27, 0.085, 0.83, 0.14, deep)
    for (let i = 0; i < 4; i++) b.box(u, 2.43 + i * 0.081, 27.23, 0.91 - i * 0.17, 0.09, 0.87 - i * 0.17, ink)
    b.gem(u, 2.86, 27.23, 0.124, 0.17, gold)
    b.glow(u, 1.95, 26.99, 1.89, 0xff8829)
  }
  for (const s of sides) {
    hall(b, m, s * 17.1, 29.5, PI, 12.13, 7.2, 2, -1, 0.86)
    hall(b, m, s * 21.26, -12.8, (-s * PI) / 2, 10.7, 6.6, 2)
    hall(b, m, s * 21.57, -0.72, (-s * PI) / 2, 9.3, 6.9, 1)
    for (let i = 0; i < 3; i++) {
      const z = -15.15 + i * 7.17
      hall(
        b,
        m,
        13.46 * s,
        z,
        (-s * PI) / 2,
        5.84,
        5.8,
        i === 1 ? 2 : 1 + (s < 0 && i === 2 ? 1 : 0),
        i + (s > 0 ? 4 : 0),
      )
      stall(b, m, 8.27 * s, z - 0.64, (-s * PI) / 2, i + (s > 0 ? 4 : 0))
    }
    for (const z of [-19.44, -11.85, -5.59, 3.45, 22.38]) {
      const offset = z === 22.38 ? 8.4 : z === 3.45 ? 6.7 : 5.67
      standard(b, m, s * offset, z, s > 0 ? 0 : PI, s > 0 ? 0x1e747e : 0xbd3541)
    }
    for (const [x, z, r] of [
      [10.56, 21.88, 1.17],
      [6.53, 7.76, 0.96],
      [6.36, -8.02, 0.73],
      [6.67, -18.91, 0.57],
      [21.94, -18.47, 1.33],
    ]) {
      cherry(b, m, s * x, z, r, true)
    }
    pagoda(b, m, s * 23, 21.9, 0, s > 0 ? 3 : 4)
  }
  hall(b, m, -14.17, 9.73, PI / 2, 10, 7.57, 2, 3)
  hall(b, m, -15.4, 19.16, PI / 2, 6.78, 7.35, 1, 7)
  hall(b, m, 24.89, 11.89, -PI / 2, 12.53, 4.25, 2, 10)
  stall(b, m, -8.14, 11.71, PI / 2, 3)
  stall(b, m, -8.14, 17.35, PI / 2, 7)
  // Rope behind the practice yard, with a clear approach from the west.
  for (let i = 0; i < 6; i++) {
    const x = 9.53 + i * 2.39
    b.post(x, 0, 2.48, 0.087, 1.29, wood, 0.087, 7)
    b.gem(x, 1.3, 2.48, 0.14, 0.156, gold)
    if (i < 5) b.pipe([x, 0.97, 2.48], [x + 2.39, 0.97, 2.48], 0.041, brass)
  }
  b.block(15.5, 2.48, 12.12, 0.18, 1.21)
  for (const z of [-11.86, 3.47]) {
    const height = z > 0 ? 5.52 : 5.12
    const at = (t: number): V => [t * (z > 0 ? 6.68 : 5.66), height - 0.81 * (1 - t * t), z]
    for (let i = 0; i < 16; i++) {
      const t = i / 8 - 1
      b.pipe(at(t), at(t + 0.125), 0.021, deep, 0.021, 4)
      if (i % 2 === 1) {
        const [x, y] = at(t)
        lantern(b, m, x, y - 0.42, z, i === 7 || i === 9 ? 0.73 : 0.61)
      }
    }
    for (const s of sides) {
      const [x] = at(s)
      b.post(x, 4.62, z, 0.036, height - 4.62, brass, 0.036, 5)
    }
  }
}
