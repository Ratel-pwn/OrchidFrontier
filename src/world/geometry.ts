import * as T from 'three'

export type V = [number, number, number]
export type Obstacle = { x: number; z: number; w: number; d: number; h: number }
export type Paint = number | T.Color
export const PI = Math.PI,
  tau = PI * 2
export const { sin, cos, abs, sqrt } = Math
export const dye = (c: Paint, k = 1) => new T.Color(c).multiplyScalar(k)
export const mix = (a: Paint, b: Paint, t: number) => new T.Color(a).lerp(new T.Color(b), t)
export const seed =
  (state: number) =>
  (l = 0, h = 1) => {
    state = (Math.imul(1664525, state) + 1013904223) | 0
    return l + ((h - l) * (state >>> 0)) / 4294967296
  }

type Surface = { verts: number[]; colors: number[]; uv: number[]; index: number[]; m: T.Material }
const cube = new T.BoxGeometry()
const stone = new T.DodecahedronGeometry()
const shard = new T.OctahedronGeometry()
const bud = new T.SphereGeometry(0.5, 10, 7)
const columns = new Map<string, T.CylinderGeometry>()
const transform = new T.Matrix4()
const rotate = new T.Quaternion()
const v3 = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0)
const scale = new T.Vector3()

/** Build indexed mesh sectors directly to avoid thousands of objects and material groups. */
export class Batch {
  private sectors = new Map<string, Surface>()
  private x = 0
  private z = 0
  private c = 1
  private s = 0
  private turns = 0
  obstacles: Obstacle[] = []
  glints: { x: number; y: number; z: number; r: number; color: Paint }[] = []
  sunlit = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  private inlays = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  private details = new T.MeshLambertMaterial({ vertexColors: true })
  luminous = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  constructor(
    public random = seed(830141),
    private cell = 34,
  ) {}
  private surface(x: number, z: number, m: T.Material): Surface {
    const span = m === this.details ? 24 : m === this.sunlit || m.userData.dense ? this.cell : this.cell * 1.75
    const key = span ? Math.round(x / span) + '/' + Math.round(z / span) + '/' + m.uuid : m.uuid
    let f = this.sectors.get(key)
    if (!f) {
      f = { verts: [], colors: [], uv: [], index: [], m }
      this.sectors.set(key, f)
    }
    return f
  }
  point(x: number, y: number, z: number): V {
    return [this.x + this.c * x + this.s * z, y, this.z + this.c * z - this.s * x]
  }
  local(x: number, z: number, yaw: number, fn: () => void) {
    const { x: ox, z: oz, turns: old } = this
    const [a, , b] = this.point(x, 0, z)
    this.x = a
    this.z = b
    this.turns = old + yaw
    this.s = sin(this.turns)
    this.c = cos(this.turns)
    fn()
    this.x = ox
    this.z = oz
    this.turns = old
    this.s = sin(old)
    this.c = cos(old)
  }
  block(x: number, z: number, w: number, d: number, h: number) {
    const [px, , pz] = this.point(x, 0, z)
    this.obstacles.push({
      x: px,
      z: pz,
      w: abs(this.c * w) + abs(this.s * d),
      d: abs(this.s * w) + abs(this.c * d),
      h,
    })
  }
  glow(x: number, y: number, z: number, r: number, color: Paint) {
    const [px, , pz] = this.point(x, y, z)
    this.glints.push({ x: px, y, z: pz, r, color })
  }
  /** Vertices ordered bottom left, bottom right, top right, top left. */
  face(
    a: V,
    b: V,
    c: V,
    d: V,
    tint: Paint,
    mat: T.Material = this.sunlit,
    top: Paint = tint,
    u = 1,
    v = 1,
    u0 = 0,
    v0 = 0,
  ) {
    if (mat === this.sunlit && a[1] === b[1] && a[1] === c[1] && a[1] === d[1] && a[1] < 0.04) mat = this.inlays
    const f = this.surface(...this.xz(a), mat)
    const k = f.verts.length / 3
    f.verts.push(...this.point(...a), ...this.point(...b), ...this.point(...c), ...this.point(...d))
    const cl = dye(tint),
      ch = top === tint ? cl : dye(top)
    f.colors.push(cl.r, cl.g, cl.b, cl.r, cl.g, cl.b, ch.r, ch.g, ch.b, ch.r, ch.g, ch.b)
    f.uv.push(u0, v0, u, v0, u, v, u0, v)
    f.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  private xz(a: V): [number, number] {
    return [this.x + this.c * a[0] + this.s * a[2], this.z + this.c * a[2] - this.s * a[0]]
  }
  floor(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    color: Paint,
    m: T.Material = this.sunlit,
    tilesX = 1,
    tilesY = 1,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      t = z - d / 2,
      b = z + d / 2
    this.face([l, y, b], [r, y, b], [r, y, t], [l, y, t], color, m, color, tilesX, tilesY)
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Paint,
    mat: T.Material = this.sunlit,
    yaw = 0,
    zTilt = 0,
  ) {
    if (yaw || zTilt) rotate.setFromEuler(new T.Euler(0, yaw, zTilt, 'YXZ'))
    else rotate.identity()
    this.put(cube, x, y, z, w, h, d, color, mat)
  }
  stone(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Paint,
    tilt = 0.24,
    m: T.Material = this.sunlit,
  ) {
    rotate.setFromEuler(new T.Euler(this.random(-tilt, tilt), this.random(0, tau), this.random(-tilt, tilt)))
    this.put(stone, x, y, z, w, h, d, color, m)
  }
  gem(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: Paint,
    tilt = 0,
    m: T.Material = this.sunlit,
  ) {
    rotate.setFromEuler(new T.Euler(0, 0, tilt))
    this.put(shard, x, y, z, r, h, r, color, m)
  }
  oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Paint,
    m: T.Material = this.sunlit,
  ) {
    rotate.identity()
    this.put(bud, x, y, z, w, h, d, color, m)
  }
  pipe(a: V, b: V, r: number, color: Paint, top = r, n = 7, mat: T.Material = this.sunlit) {
    const delta = v3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      len = delta.length()
    if (len < 0.00001) return
    rotate.setFromUnitVectors(axis, delta.normalize())
    const ratio = Math.round((top / r) * 64) / 64
    const open = r < 0.085
    if (open) n = Math.min(n, 5)
    const key = n + ':' + ratio + ':' + Number(open)
    let shape = columns.get(key)
    if (!shape) {
      shape = new T.CylinderGeometry(ratio, 1, 1, n, 1, open)
      columns.set(key, shape)
    }
    this.put(shape, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len, r, color, mat)
  }
  post(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: Paint,
    top = r,
    n = 10,
    mat: T.Material = this.sunlit,
  ) {
    this.pipe([x, y, z], [x, y + h, z], r, color, top, n, mat)
  }
  private put(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Paint,
    mat: T.Material,
  ) {
    if (this.cell && mat === this.sunlit && Math.min(w, d, h) < 0.18 && Math.max(w, d, h) < 1.8)
      mat = this.details
    const [px, , pz] = this.point(x, y, z),
      f = this.surface(px, pz, mat)
    const rgb = dye(color),
      k = f.verts.length / 3,
      pos = g.attributes.position,
      uv = g.attributes.uv
    transform.compose(v3.set(x, y, z), rotate, scale.set(w, h, d))
    for (let i = 0; i < pos.count; i++) {
      v3.fromBufferAttribute(pos, i).applyMatrix4(transform)
      f.verts.push(this.x + this.c * v3.x + this.s * v3.z, v3.y, this.z + this.c * v3.z - this.s * v3.x)
      f.colors.push(rgb.r, rgb.g, rgb.b)
      f.uv.push(uv.getX(i), uv.getY(i))
    }
    if (g.index) {
      const idx = g.index.array
      for (let i = 0; i < idx.length; i++) f.index.push(idx[i] + k)
    } else for (let i = 0; i < pos.count; i++) f.index.push(k + i)
  }
  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    width: number,
    c: Paint,
    m: T.Material = this.sunlit,
    n = 64,
    begin = 0,
    range = tau,
  ) {
    const p = (a: number, s: number): V => [x + cos(a) * s, y, z + sin(a) * s]
    for (let i = 0; i < n; i++) {
      const a = begin + (range * i) / n,
        b = a + range / n
      this.face(p(b, r), p(a, r), p(a, r - width), p(b, r - width), c, m)
    }
  }
  finish(parent: T.Object3D, shadows = true) {
    const detailZones: T.Mesh[] = []
    for (const [key, s] of this.sectors) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(s.verts, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
      g.setAttribute('color', new T.Float32BufferAttribute(s.colors, 3))
      g.setIndex(s.index)
      if (!(s.m instanceof T.MeshBasicMaterial)) g.computeVertexNormals()
      const mesh = new T.Mesh(g, s.m)
      mesh.name = '幽兰 · ' + key.split('/').slice(0, -1).join(' / ')
      mesh.receiveShadow = shadows && s.m instanceof T.MeshLambertMaterial
      mesh.castShadow =
        mesh.receiveShadow && !s.m.userData.noShadow && s.m !== this.details && s.m !== this.inlays
      if (s.m.transparent) mesh.renderOrder = s.m.blending === T.AdditiveBlending ? 1 : -1
      if (s.m === this.details) {
        g.computeBoundingSphere()
        detailZones.push(mesh)
      }
      parent.add(mesh)
    }
    this.sectors.clear()
    return (p: T.Vector3) => {
      for (const mesh of detailZones) {
        const center = mesh.geometry.boundingSphere!.center
        mesh.visible = center.distanceToSquared(p) < 76 * 76
      }
    }
  }
}
