import type { Obstacle, Point, Vec3 } from './api'

// All positions and velocities are bounded in world space.
export const lengthOf = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)
export const dist = (a: Point, b: Point) => lengthOf(a.x - b.x, a.z - b.z)
export const yawTo = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
export const at = (p: Point, y = 0.1): Vec3 => ({ x: p.x, y, z: p.z })
export const along = (o: Vec3, v: Vec3, t: number): Vec3 => ({
  x: o.x + v.x * t,
  y: o.y + v.y * t,
  z: o.z + v.z * t,
})
export const unit = (v: Vec3): Vec3 => {
  const length = lengthOf(v.x, v.y, v.z)
  return length > 0 ? { x: v.x / length, y: v.y / length, z: v.z / length } : { x: 0, y: 0, z: -1 }
}
export const bearing = (from: Vec3, to: Vec3) => unit({ x: to.x - from.x, y: to.y - from.y, z: to.z - from.z })

/** First ray crossing of a finite vertical cylinder, including its end caps. */
export function cylinder(o: Vec3, v: Vec3, p: Point, radius: number, height: number) {
  const x = o.x - p.x,
    z = o.z - p.z
  const a = v.x * v.x + v.z * v.z,
    b = x * v.x + z * v.z
  const c = x * x + z * z - radius * radius
  const det = b * b - a * c
  if (det < 0 || (a < 1e-9 && c > 0)) return Infinity
  const root = Math.sqrt(det)
  const near = a > 1e-9 ? (-b - root) / a : -Infinity
  const far = a > 1e-9 ? (-b + root) / a : Infinity
  if (Math.abs(v.y) < 1e-9) return o.y >= 0 && o.y <= height && far >= 0 ? Math.max(0, near) : Infinity
  const top = (height - o.y) / v.y,
    foot = -o.y / v.y
  const entry = Math.max(0, near, Math.min(foot, top))
  return entry <= Math.min(far, Math.max(foot, top)) ? entry : Infinity
}

function box(o: Vec3, v: Vec3, b: Obstacle, margin: number): number {
  const w = b.w / 2 + margin,
    d = b.d / 2 + margin
  const dx = b.x - o.x,
    dz = b.z - o.z
  if (Math.abs(v.x) < 1e-9 && Math.abs(dx) > w) return Infinity
  if (Math.abs(v.z) < 1e-9 && Math.abs(dz) > d) return Infinity
  if (Math.abs(v.y) < 1e-9 && (o.y > b.h || o.y < 0)) return Infinity
  const left = Math.abs(v.x) < 1e-9 ? -Infinity : (dx - w) / v.x
  const right = Math.abs(v.x) < 1e-9 ? Infinity : (dx + w) / v.x
  const back = Math.abs(v.z) < 1e-9 ? -Infinity : (dz - d) / v.z
  const front = Math.abs(v.z) < 1e-9 ? Infinity : (dz + d) / v.z
  const low = Math.abs(v.y) < 1e-9 ? -Infinity : -o.y / v.y
  const high = Math.abs(v.y) < 1e-9 ? Infinity : (b.h - o.y) / v.y
  const start = Math.max(0, Math.min(left, right), Math.min(back, front), Math.min(low, high))
  return start <= Math.min(Math.max(left, right), Math.max(back, front), Math.max(low, high)) ? start : Infinity
}

type Route = { goal: Point; path: Point[]; refresh: number }
const MIN_X = -27,
  MAX_X = 78,
  MIN_Z = -95,
  MAX_Z = 34
const WIDTH = MAX_X - MIN_X + 1,
  SIZE = WIDTH * (MAX_Z - MIN_Z + 1)
const cell = (p: Point) => (Math.round(p.z) - MIN_Z) * WIDTH + Math.round(p.x) - MIN_X
const point = (i: number) => ({ x: (i % WIDTH) + MIN_X, z: Math.floor(i / WIDTH) + MIN_Z })

export class Space {
  private routes = new WeakMap<Point, Route>()
  private grids = new Map<number, boolean[]>()
  constructor(readonly obstacles: readonly Obstacle[]) {}

  ray(o: Vec3, v: Vec3, limit: number, margin = 0) {
    let nearest = v.y < 0 ? Math.min(limit, -o.y / v.y) : limit
    for (const b of this.obstacles) nearest = Math.min(nearest, box(o, v, b, margin))
    return nearest
  }

  clear(a: Point, b: Point, margin = 0, y = 1.15) {
    const o = at(a, y)
    return this.ray(o, bearing(o, at(b, y)), dist(a, b), margin) >= dist(a, b) - 0.001
  }

  /** Small fixed steps plus axis separation preserve wall sliding even when dashing. */
  move(p: Point, dx: number, dz: number, r: number) {
    const steps = Math.max(1, Math.ceil(lengthOf(dx, dz) / 0.2))
    for (let i = 0; i < steps; i++) {
      for (const axis of ['x', 'z'] as const) {
        const delta = (axis === 'x' ? dx : dz) / steps
        if (delta === 0) continue
        p[axis] += delta
        for (const b of this.obstacles) {
          if (b.h < 0.1 || Math.abs(p.x - b.x) >= b.w / 2 + r || Math.abs(p.z - b.z) >= b.d / 2 + r) continue
          const half = (axis === 'x' ? b.w : b.d) / 2 + r
          p[axis] = b[axis] - Math.sign(delta) * (half + 0.0001)
        }
      }
      p.x = clamp(p.x, MIN_X + r, MAX_X - r)
      p.z = clamp(p.z, MIN_Z + r, MAX_Z - r)
    }
  }

  vacant(p: Point, r: number) {
    return (
      p.x >= MIN_X + r &&
      p.x <= MAX_X - r &&
      p.z >= MIN_Z + r &&
      p.z <= MAX_Z - r &&
      this.obstacles.every(
        (b) => b.h < 0.1 || Math.abs(p.x - b.x) > b.w / 2 + r || Math.abs(p.z - b.z) > b.d / 2 + r,
      )
    )
  }

  landing(p: Point, r: number) {
    if (this.vacant(p, r)) return { x: p.x, z: p.z }
    for (let d = 0.5; d <= 12; d += 0.5) {
      for (let i = 0; i < 16; i++) {
        const next = { x: p.x + Math.sin((i * Math.PI) / 8) * d, z: p.z + Math.cos((i * Math.PI) / 8) * d }
        if (this.vacant(next, r)) return next
      }
    }
    return { x: 0, z: 22 }
  }

  toward(p: Point, goal: Point, step: number, r: number, now: number) {
    let next = goal
    if (!this.clear(p, goal, r - 0.002, 0.1)) {
      let route = this.routes.get(p)
      if (!route || now >= route.refresh || dist(route.goal, goal) > 2) {
        route = { goal: { x: goal.x, z: goal.z }, path: this.route(p, goal, r), refresh: now + 0.9 }
        this.routes.set(p, route)
      }
      while (route.path.length > 0 && dist(route.path[0], p) < 0.18) route.path.shift()
      if (route.path.length > 0) next = route.path[0]
    } else this.routes.delete(p)
    const angle = yawTo(p, next)
    const length = Math.min(step, dist(p, next))
    this.move(p, Math.sin(angle) * length, -Math.cos(angle) * length, r)
    return angle
  }

  /** Build walkability once per body size. Search only when the direct route is blocked.
   * Closest reachable cell also handles a target standing tight against cover. */
  private route(a: Point, b: Point, r: number) {
    let grid = this.grids.get(r)
    if (!grid) {
      grid = []
      for (let i = 0; i < SIZE; i++) grid[i] = this.vacant(point(i), r)
      this.grids.set(r, grid)
    }
    const start = cell(a),
      end = cell(b)
    const queue: number[] = [],
      prev: Record<number, number> = {}
    let best = start,
      distance = dist(point(start), b)
    prev[start] = start
    queue[0] = start
    for (let i = 0, tail = 1; i < tail && best !== end; i++) {
      const cur = queue[i]
      for (const to of [cur - WIDTH, cur + WIDTH, cur - 1, cur + 1]) {
        if (!grid[to] || prev[to] !== undefined) continue
        prev[to] = cur
        queue[tail++] = to
        const d = dist(point(to), b)
        if (d < distance) {
          best = to
          distance = d
        }
      }
    }
    const path: Point[] = []
    for (let i = best; i !== start; i = prev[i]) path.unshift(point(i))
    while (path.length > 1 && this.clear(a, path[1], r - 0.002, 0.1)) path.shift()
    return path
  }
}
