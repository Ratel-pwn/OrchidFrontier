import * as T from 'three'
import { buildWorld } from './world'
import { getAsset, portraits, Puppet, softShadow } from './cast'
import { ActorMotion } from './motion/actor'
import { Encounters } from './encounters'
import { INSTRUCTOR, Game, type GameEvent, type Vec3 } from './sim'
import { clamp, Space } from './sim/space'
import type { Controls } from './controls'

const v3 = (p: Vec3) => new T.Vector3(p.x, p.y, p.z)
const FX = {
  damage: 0xe1a2ff,
  heal: 0x66ffae,
  shield: 0xffe38e,
  dodge: 0x81efef,
  enemy: 0xff5259,
  warp: 0xf9ecff,
}
const projectile = new T.CylinderGeometry(0.016, 0.032, 1, 7)
const flare = new T.OctahedronGeometry(0.12)
const shock = new T.RingGeometry(0.95, 1, 80)
const up = new T.Vector3(0, 1, 0)
type Effect = { root: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; age: number; life: number; r: number }
export class FieldView {
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(48, 1, 0.045, 560)
  world = buildWorld(this.scene)
  private space = new Space(this.world.obstacles)
  private survey = new T.Group()
  private area = new Encounters(this.scene)
  private actors: Puppet[] = []
  private motion?: ActorMotion
  private scouts: Puppet[] = []
  private effects: Effect[] = []
  private distance = 3
  private zoom = 0
  private shoulder = 1
  private kick = 0
  private ease = 0
  private lastHero = -1
  private vec = new T.Vector3()
  constructor(private renderer: T.WebGLRenderer) {}
  async init(progress: (n: number) => void) {
    const jade = new T.MeshBasicMaterial({ color: 0xffe5a5, transparent: true, opacity: 0.92 })
    const crystal = new T.Mesh(new T.OctahedronGeometry(0.14), jade)
    crystal.scale.y = 1.65
    this.survey.add(crystal)
    for (let i = 0; i < 2; i++) {
      const seal = new T.Mesh(new T.TorusGeometry(0.28 + i * 0.085, 0.009, 5, 36), jade)
      seal.rotation.set(0.45 + i * 1.4, 0, 0)
      this.survey.add(seal)
    }
    this.scene.add(this.survey)
    let loaded = 0
    const [models] = await Promise.all([
      Promise.all(
        [0, 1, 2, 3].map((i) =>
          getAsset(i).then((g) => {
            progress(32 + ++loaded * 12)
            return g
          }),
        ),
      ),
      this.area.load(),
    ])
    portraits(this.renderer, models)
    this.actors = models.map((g) => {
      const p = new Puppet(g)
      p.root.add(softShadow(0.5))
      this.scene.add(p.root)
      return p
    })
    this.motion = new ActorMotion(this.actors[0])
    this.actors[3].root.position.set(INSTRUCTOR.x, 0.01, INSTRUCTOR.z)
    for (let i = 0; i < 2; i++) {
      const npc = new Puppet(models[3])
      npc.root.scale.setScalar(i === 0 ? 0.96 : 1.04)
      npc.root.add(softShadow(0.47))
      npc.model.traverse((m) => {
        if (m instanceof T.SkinnedMesh) {
          m.castShadow = false
          m.material = m.material.clone()
          m.material.color.setHex(i === 0 ? 0xc6f7ff : 0xffdac5)
        }
      })
      this.scouts.push(npc)
      this.scene.add(npc.root)
    }
  }
  showSurvey(p: { x: number; z: number } | null, time: number) {
    this.survey.visible = !!p
    if (p) {
      this.survey.position.set(p.x, 1.11 + 0.09 * Math.sin(time * 3), p.z)
      this.survey.rotation.y = time
    }
  }
  create(roam = false) {
    this.survey.visible = false
    for (const fx of this.effects) {
      this.scene.remove(fx.root)
      fx.root.material.dispose()
    }
    this.effects = []
    this.distance = 3.2
    this.zoom = this.kick = 0
    this.lastHero = -1
    return new Game(this.world.obstacles, roam)
  }
  event(e: GameEvent) {
    if (e.type === 'shot') {
      const a = this.actors[e.hero]
      a.charge = 0.35
      if (!e.ally) this.kick = 0.012
      const m = a.vial?.getWorldPosition(new T.Vector3()) ?? v3(e.from),
        to = v3(e.to)
      const color = [0xb6f6ff, 0x92ffac, 0xffd381][e.hero]
      const o = this.emit(projectile, color, 0.115, 0)
      o.position.lerpVectors(m, to, 0.5)
      o.scale.y = m.distanceTo(to)
      o.quaternion.setFromUnitVectors(up, to.clone().sub(m).normalize())
      this.emit(flare, color, 0.14, 0).position.copy(to)
    }
    if (e.type === 'pulse') {
      const ring = this.emit(shock, FX[e.kind], e.radius > 4 ? 0.58 : 0.36, e.radius)
      ring.position.copy(v3(e.at))
      ring.rotation.x = -Math.PI / 2
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9,
          o = this.emit(flare, FX[e.kind], 0.25 + 0.18 * Math.random(), -1)
        o.position.copy(ring.position)
        o.position.x += Math.sin(a) * e.radius * 0.52
        o.position.z += Math.cos(a) * e.radius * 0.52
        o.scale.set(0.3, 1 + Math.random() * 2, 0.3)
      }
    }
  }
  private emit(geo: T.BufferGeometry, color: number, life: number, r: number) {
    const root = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    )
    this.scene.add(root)
    this.effects.push({ root, age: 0, life, r })
    return root
  }
  private follow(dt: number, g: Game, c: Controls) {
    const { cam } = this,
      p = g.player
    this.zoom = T.MathUtils.damp(this.zoom, c.aim ? 1 : 0, 17, dt)
    this.kick = T.MathUtils.damp(this.kick, 0, 18, dt)
    this.ease = T.MathUtils.damp(this.ease, p.speed > 7 ? 1 : 0, 7, dt)
    const pitch = c.pitch + this.kick,
      yaw = c.yaw
    cam.fov = 48 - 12 * this.zoom + this.ease * 6
    cam.aspect = this.renderer.domElement.width / this.renderer.domElement.height
    cam.updateProjectionMatrix()
    cam.rotation.set(pitch, -yaw, 0, 'YXZ')
    const target = new T.Vector3(p.x, 1.6, p.z)
    this.shoulder = T.MathUtils.damp(this.shoulder, c.shoulder, 16, dt)
    const offset = this.vec
      .set((0.54 - 0.11 * this.zoom) * this.shoulder, 0.18 - 0.09 * this.zoom, 3.2 - 1.85 * this.zoom)
      .applyQuaternion(cam.quaternion)
    const length = offset.length()
    offset.normalize()
    const nearest = Math.max(0.18, this.space.ray(target, offset, length + 0.14, 0.12) - 0.14)
    this.distance = Math.min(nearest, T.MathUtils.damp(this.distance, nearest, 14, dt))
    cam.position.copy(target).addScaledVector(offset, this.distance)
    cam.updateMatrixWorld()
  }
  frame(dt: number, g: Game, c: Controls, advance = true, onInteract?: () => boolean) {
    this.follow(dt, g, c)
    if (advance) {
      const input = c.read()
      if (input.interact && onInteract?.()) input.interact = false
      input.origin = this.cam.position
      input.direction = this.cam.getWorldDirection(this.vec)
      g.update(dt, input)
    }
    const p = g.player,
      a = g.partner
    const swapped = this.lastHero !== p.hero
    this.lastHero = p.hero
    this.actors.forEach((actor, i) => {
      actor.root.visible = i === p.hero || (i === a.hero && a.hp > 0) || i === 3
      if (i === 3) actor.mixer.update(dt)
      else if (actor.root.visible) {
        const self = i === p.hero
        if (swapped) actor.root.rotation.y = Math.PI - (self ? p.yaw : a.yaw)
        const motion = i === 0 ? this.motion : undefined
        motion?.beforeClip(swapped || !advance)
        actor.advance(self ? p : a, dt, self && c.aim, self && p.dodge > 0)
        motion?.afterClip(advance ? dt : 0, 0, (self ? p : a).hit > 0)
        if (actor.root.position.distanceTo(this.cam.position) < 0.88) actor.root.visible = false
      }
    })
    // Academy patrols follow the two verges, leaving the demonstration lane free.
    this.scouts.forEach((npc, i) => {
      const t = (g.time * 0.96 + i * 21 + 8) % 49
      const north = t < 24.5,
        leg = t % 24.5
      const z = (north ? 10 : -21) + (north ? -1 : 1) * Math.min(31, leg * 1.72),
        x = i ? -3.8 : 3.8
      const d = Math.hypot(x - p.x, z - p.z)
      npc.root.visible =
        d < 34 && d > 1.25 && Math.hypot(x - this.cam.position.x, z - this.cam.position.z) > 1.25
      if (npc.root.visible) {
        npc.advance({ x, z, yaw: north ? 0 : Math.PI, maxHp: 1, hp: 1, speed: leg < 18 ? 1.72 : 0, hit: 0 }, dt)
        npc.actions[3].timeScale = 0.46
      }
    })
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i],
        u = (e.age += dt) / e.life
      if (u >= 1) {
        this.scene.remove(e.root)
        e.root.material.dispose()
        this.effects.splice(i, 1)
        continue
      }
      e.root.material.opacity = (1 - u) ** 0.68
      if (e.r > 0) e.root.scale.setScalar(e.r * (1 - (1 - u) ** 2))
      if (e.r < 0) e.root.position.y += dt * 3
    }
    this.area.update(g)
    this.world.update(dt, this.actors[p.hero].root.position, clamp(g.capture / 100, 0, 1))
    this.renderer.render(this.scene, this.cam)
  }
}
