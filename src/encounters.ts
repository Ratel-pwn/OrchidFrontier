import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { TARGET, STATION, LOCATIONS, CAPTURE_RADIUS } from './sim/content'
import type { Enemy, Simulation } from './sim/api'
import { softShadow } from './cast'

type Parent = T.Object3D
const tau = 2 * Math.PI
const lacquer = new T.MeshStandardMaterial({ color: 0x282043, metalness: 0.38, roughness: 0.4 })
const rim = new T.MeshStandardMaterial({ color: 0xe3b478, metalness: 0.24, roughness: 0.31 })
const teal = new T.MeshBasicMaterial({ color: 0x73ffef })
function add<P extends T.Object3D>(group: Parent, child: P, x = 0, y = 0, z = 0) {
  group.add(child)
  child.position.set(x, y, z)
  return child
}
function part(parent: Parent, geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const m = add(parent, new T.Mesh(geo, material), x, y, z)
  m.castShadow = material instanceof T.MeshStandardMaterial
  return m
}
function hoop(p: Parent, r: number, w: number, m: T.Material, y = 0, z = 0, flat = false) {
  const o = part(p, new T.TorusGeometry(r, w, 6, 64), m, 0, y, z)
  if (flat) o.rotation.x = Math.PI / 2
  return o
}
function gem(p: Parent, m: T.Material, x: number, y: number, z: number, w: number, h: number) {
  const o = part(p, new T.OctahedronGeometry(1), m, x, y, z)
  o.scale.set(w, h, w)
  return o
}
function circle(p: Parent, r: number, color: number) {
  const m = new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const obj = add(p, new T.Group())
  const mesh = part(obj, new T.RingGeometry(r * 0.977, r, 96), m)
  mesh.rotation.x = -Math.PI / 2
  const glow = m.clone()
  glow.opacity = 0.14
  const disk = part(obj, new T.CircleGeometry(r, 80), glow)
  disk.rotation.x = -Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    gem(obj, m, r * 0.95 * Math.cos(a), 0.012, r * 0.95 * Math.sin(a), r * 0.045, 0.03).rotation.y = -a
  }
  return { obj, disk }
}
/** Floating armored spirits. The warning reticle lives in world space, independent of the monster. */
class Warden {
  root = new T.Group()
  body = add(this.root, new T.Group())
  light = new T.MeshBasicMaterial({ color: 0xff547b })
  private mask = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.07, roughness: 0.47 })
  private halo: T.Object3D
  private wings: T.Object3D[]
  private wasWinding = false
  private strike = 0
  warning = circle(this.root, 1, 0xff3b52)
  constructor(
    public boss: boolean,
    asset: T.Group,
  ) {
    this.root.add(softShadow(1.05))
    const parts = asset.clone(true)
    this.body.add(parts)
    this.halo = parts.getObjectByName('Halo')!
    this.wings = [parts.getObjectByName('Left')!, parts.getObjectByName('Right')!]
    parts.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      const channel = node.material.name
      if (channel === 'pulse') node.material = this.light
      if (channel === 'shell') node.material = this.mask
      node.castShadow = channel !== 'pulse'
    })
  }
  update(e: Enemy, t: number) {
    const scale = e.height / 2.2
    this.root.position.set(e.x, 0.048, e.z)
    this.body.scale.setScalar(scale)
    this.body.position.y = scale * (1.12 + 0.074 * Math.sin(t * 3.5 + e.id) - e.hit * 0.4)
    this.body.rotation.y = Math.PI - e.yaw
    if (this.wasWinding && !e.windup) this.strike = t
    this.wasWinding = e.windup > 0
    const release = Math.max(0, 1 - (t - this.strike) / 0.34)
    this.body.rotation.x = e.windup > 0 ? -0.23 : 0.09 + release * 0.56
    this.body.position.y += scale * (e.windup > 0 ? 0.2 * (1 - e.windup / e.duration) : -0.23 * release)
    this.mask.emissive.setRGB(e.hit * 1.35, e.hit * 0.5, e.hit * 0.62)
    this.light.color.set(e.slow > 0 ? 0x51e8ff : e.windup > 0 ? 0xffb352 : 0xff3775)
    this.halo.rotation.z = t * 0.75
    this.wings.forEach((w, k) => {
      w.rotation.z = (k * 2 - 1) * (0.17 * Math.sin(5 * t + e.id) + (e.windup > 0 ? 0.45 : 0))
      w.rotation.x = e.windup > 0 ? -0.83 * (1 - e.windup / e.duration) : 0.33 * release
    })
    this.warning.obj.visible = e.windup > 0
    this.warning.obj.position.set(e.target.x - e.x, 0.03, e.target.z - e.z)
    this.warning.obj.scale.setScalar(e.range)
    this.warning.disk.scale.setScalar(Math.max(0.001, 1 - e.windup / e.duration))
  }
}
export class Encounters {
  private models: T.Group[] = []
  async load() {
    const loader = new GLTFLoader()
    this.models = await Promise.all(
      ['warden', 'guardian'].map(async (name) => {
        const { scene } = await loader.loadAsync('./actors/' + name + '.glb')
        for (const part of ['Body', 'Left', 'Right', 'Halo']) {
          if (!scene.getObjectByName(part)) throw Error(name + ' 缺少部件 ' + part)
        }
        return scene
      }),
    )
  }
  private enemies = new Map<number, Warden>()
  private free: Warden[] = []
  private target = new T.Group()
  private targetColor = teal.clone()
  private capture: T.Group
  private zones = [circle(new T.Group(), 1, 0x70ffb6), circle(new T.Group(), 1, 0xffdf78)]
  constructor(private scene: T.Scene) {
    for (const zone of this.zones) scene.add(zone.obj)
    add(scene, this.target, TARGET.x, TARGET.y, TARGET.z)
    part(this.target, new T.CylinderGeometry(0.04, 0.068, 1.5, 12), rim, 0, -0.73, -0.08)
    part(this.target, new T.CylinderGeometry(0.85, 0.85, 0.085, 48), lacquer).rotation.x = Math.PI / 2
    for (let i = 1; i < 5; i++) hoop(this.target, i * 0.205, 0.02, i % 2 ? this.targetColor : rim, 0, 0.06)
    gem(this.target, this.targetColor, 0, 0, 0.105, 0.175, 0.23)
    for (const [x, z] of [
      [STATION.x - 0.98, STATION.z],
      [-7.21, -4],
    ]) {
      const stand = add(scene, new T.Group(), x, 0, z)
      for (let j = 0; j < 6; j++)
        part(
          stand,
          new T.CylinderGeometry(j === 2 ? 0.1 : 0.3, 0.3, j === 2 ? 0.62 : 0.06, 8),
          j % 2 ? rim : lacquer,
          0,
          [0.05, 0.11, 0.45, 0.78, 0.85, 0.92][j],
          0,
        )
      hoop(stand, 0.33, 0.025, rim, 1.32)
      gem(stand, teal, 0, 1.32, 0, 0.14, 0.265)
    }
    this.capture = circle(scene, CAPTURE_RADIUS, 0x58f3e8).obj
    this.capture.position.set(LOCATIONS.valley.x, 0.07, LOCATIONS.valley.z)
  }
  update(g: Simulation) {
    this.targetColor.color.set(g.training.phase === 'target' ? 0xff904e : 0x80ffef)
    this.capture.visible = g.stage === 'capture' || g.stage === 'valley'
    this.capture.rotation.y = g.time * 0.12
    for (const [i, zone] of this.zones.entries()) {
      const f = g.fields[i]
      zone.obj.visible = !!f
      if (f) {
        zone.obj.position.set(f.x, 0.076, f.z)
        zone.obj.scale.setScalar(f.radius)
        zone.obj.rotation.y = -g.time * 0.3
        const tint = f.kind === 'shield' ? 0xffdf78 : 0x70ffb6
        zone.obj.children.forEach((m) => {
          if (m instanceof T.Mesh) m.material.color.setHex(tint)
        })
      }
    }
    for (const [id, w] of this.enemies)
      if (!g.enemies.some((e) => e.id === id && e.hp > 0 && w.boss === (e.kind === 'guardian'))) {
        this.scene.remove(w.root)
        this.enemies.delete(id)
        this.free.push(w)
      }
    for (const e of g.enemies) {
      if (e.hp <= 0) continue
      let model = this.enemies.get(e.id)
      if (!model) {
        const boss = e.kind === 'guardian',
          i = this.free.findIndex((m) => m.boss === boss)
        model = i < 0 ? new Warden(boss, this.models[Number(boss)]) : this.free.splice(i, 1)[0]
        this.scene.add(model.root)
        this.enemies.set(e.id, model)
      }
      model.update(e, g.time)
    }
  }
}
