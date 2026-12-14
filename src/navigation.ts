import { LOCATIONS, STATION, type Point, type Obstacle, type Simulation } from './sim'
import type { Contracts } from './sim/contracts'
import { dist } from './sim/space'
export const sites = { ...LOCATIONS, training: { ...STATION, name: '训练场' } }
export type Site = keyof typeof sites
export function goal(g: Simulation, book: Contracts, track: Site | null) {
  if (g.training.phase !== 'idle') return g.objective
  if (track) {
    const p = sites[track]
    return { ...p, title: p.name, detail: track === 'training' ? '在玉色训练台旁按 F' : '抵达后恢复任务追踪' }
  }
  if (book.current && book.active)
    return { ...book.current, title: book.active.title, detail: '勘察 · ' + book.current.name }
  return g.objective
}
type C = CanvasRenderingContext2D
function path(c: C, pts: number[], color: string, width: number, fill = false) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  if (fill) {
    c.fillStyle = color
    c.fill()
  } else {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
}
function dot(c: C, x: number, z: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, z, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
export function atlas(obstacles: Obstacle[]) {
  const map = document.createElement('canvas')
  map.width = 660
  map.height = 780
  const c = map.getContext('2d')!
  c.scale(5, 5)
  c.translate(41, 108)
  c.fillStyle = '#263748'
  c.fillRect(-41, -108, 132, 156)
  let seed = 35
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 280; i++) {
    const x = rand() * 142 - 48,
      z = rand() * 166 - 113,
      r = rand() * 10 + 2
    dot(c, x, z, r, ['#324e58', '#2d4651', '#344e57', '#2a3e4e'][i % 4])
    dot(c, x + 1, z + 1, r * 0.8, '#1834493d')
  }
  c.lineJoin = c.lineCap = 'round'
  for (let i = 0; i < 60; i++) {
    const x = rand() * 132 - 41,
      z = rand() * 156 - 108
    path(c, [x - 4, z + 3, x, z - 2, x + 1, z, x + 3, z - 1, x + 5, z + 2], '#b8d3bb42', 0.35)
  }
  const route = [0, 29, 0, -24, 1, -46, 0, -60, 25, -59, 53, -63]
  path(c, route, '#496560', 20)
  for (const [x, z, r] of [
    [0, -59, 19],
    [53, -63, 22],
    [0, 10, 21],
  ]) {
    dot(c, x, z, r, '#59706a')
    dot(c, x, z, r - 1, '#49605d')
    c.beginPath()
    c.arc(x, z, r * 0.76, 0, 2 * Math.PI)
    c.strokeStyle = '#dfddbc45'
    c.lineWidth = 0.6
    c.stroke()
  }
  path(c, [0, 18, 0, -20], '#6b6864', 32)
  for (const b of obstacles)
    if (b.w > 0.5 && b.d > 0.5) {
      c.fillStyle = b.z < -25 ? '#354951' : '#424452'
      c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
      c.strokeStyle = '#ccb59387'
      c.lineWidth = 0.22
      c.strokeRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
    }
  path(c, route, '#b9b39980', 2.8)
  path(c, [0, 16, 14, 14, 14, 5], '#b9b39980', 1.8)
  path(c, [0, -4, -6, -4], '#b9b39980', 2)
  for (const p of Object.values(sites)) {
    dot(c, p.x, p.z, 1.9, '#12303b')
    dot(c, p.x, p.z, 1.25, '#a4efe0')
  }
  return map
}
export function chart(
  canvas: HTMLCanvasElement,
  art: HTMLCanvasElement,
  g: Simulation,
  target: Point,
  mini: boolean,
) {
  const c = canvas.getContext('2d')!,
    w = canvas.width,
    h = canvas.height
  const p = g.player,
    x = mini ? p.x : 25,
    z = mini ? p.z : -30,
    k = mini ? w / 63 : w / 132
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#283949'
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  c.scale(k, k)
  c.translate(-x, -z)
  c.drawImage(art, -41, -108, 132, 156)
  if (!mini) {
    c.strokeStyle = '#fff7d628'
    c.lineWidth = 0.15
    for (let i = -100; i < 100; i += 14) {
      c.strokeRect(i, -108, 14, 156)
      c.strokeRect(-41, i, 132, 14)
    }
  }
  for (const en of g.enemies) if (en.hp > 0) dot(c, en.x, en.z, en.kind === 'guardian' ? 2.2 : 1.15, '#ff7669')
  const range = mini ? Math.min(1, 28 / Math.max(0.01, dist(p, target))) : 1
  c.save()
  c.translate(p.x + (target.x - p.x) * range, p.z + (target.z - p.z) * range)
  c.rotate(Math.PI / 4)
  c.fillStyle = '#ffd679'
  c.strokeStyle = '#49352c'
  c.lineWidth = 0.35
  c.fillRect(-1.5, -1.5, 3, 3)
  c.strokeRect(-1.5, -1.5, 3, 3)
  c.restore()
  dot(c, g.partner.x, g.partner.z, 1.2, '#70deea')
  c.translate(p.x, p.z)
  c.rotate(p.viewYaw)
  const beam = c.createRadialGradient(0, 0, 0, 0, 0, 16)
  beam.addColorStop(0, '#fffde278')
  beam.addColorStop(1, '#fffde200')
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, 16, -2.24, -0.9)
  c.fillStyle = beam
  c.fill()
  c.rotate(p.yaw - p.viewYaw)
  path(c, [0, -3, -1.9, 2.2, 0, 1.4, 1.9, 2.2, 0, -3], '#102a39', 0.9)
  path(c, [0, -3, -1.9, 2.2, 0, 1.4, 1.9, 2.2], '#fff8dd', 0, true)
}
