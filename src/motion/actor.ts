import * as T from 'three'
import type { Puppet } from '../cast'

export const expressions = [
  ['', '随动作'],
  ['Smile', '微笑'],
  ['Focus', '专注'],
  ['Speak', '低语'],
  ['Surprise', '惊讶'],
  ['Concern', '忧心'],
] as const

// Sample each animated end point before adding its own offset. Parents are
// solved first, so the tips inherit the delayed motion of the attachments.
class Swing {
  private base = new T.Quaternion()
  private applied = false
  private sampled = false
  private last = new T.Vector3()
  private velocity = new T.Vector3()
  private angle = new T.Vector3()
  private speed = new T.Vector3()
  private target = new T.Vector3()
  private tip = new T.Vector3()
  private inverse = new T.Quaternion()
  private gravity = new T.Vector3()
  private turn = new T.Quaternion()
  private axis = new T.Vector3()
  constructor(
    private bone: T.Object3D,
    private length: number,
    private frequency: number,
    private damping: number,
    private limit: number,
    private drag: number,
    private weight: number,
  ) {}
  restore(reset: boolean) {
    // Three can skip writing unchanged tracks. Restore even at constant poses.
    if (this.applied) this.bone.quaternion.copy(this.base)
    this.applied = false
    if (reset) {
      this.sampled = false
      this.angle.setScalar(0)
      this.speed.setScalar(0)
    }
  }
  solve(dt: number) {
    const { bone, last, angle, speed, target, frequency, damping, limit } = this
    const tip = bone.localToWorld(this.tip.set(0, -this.length, 0))
    // A discontinuous jump (spawn, switch, teleport) carries no impulse.
    if (!this.sampled || last.distanceToSquared(tip) > 1) {
      last.copy(tip)
      this.sampled = true
    }
    const inv = bone.getWorldQuaternion(this.inverse).invert()
    const down = this.gravity.set(0, -1, 0).applyQuaternion(inv)
    const velocity = this.velocity
      .subVectors(tip, last)
      .multiplyScalar(1 / dt)
      .applyQuaternion(inv)
    target
      .set(
        velocity.z * this.drag - down.z * this.weight,
        -velocity.x * this.drag * 0.14,
        -velocity.x * this.drag + down.x * this.weight,
      )
      .clampLength(0, limit)
    last.copy(tip)
    const steps = Math.ceil(dt * 120)
    const h = dt / steps
    for (let i = 0; i < steps; i++) {
      speed.multiplyScalar(1 - 2 * damping * frequency * h)
      speed.addScaledVector(target, h * frequency * frequency)
      speed.addScaledVector(angle, -h * frequency * frequency)
      angle.addScaledVector(speed, h).clampLength(0, limit)
    }
    this.base.copy(bone.quaternion)
    this.turn.setFromAxisAngle(this.axis.copy(angle).normalize(), angle.length())
    bone.quaternion.multiply(this.turn)
    this.applied = true
  }
}

export class ActorMotion {
  private springs: Swing[] = []
  private face = new Map<number[], Record<string, number>>()
  constructor(private actor: Puppet) {
    actor.model.traverse((node) => {
      if (
        node instanceof T.Mesh &&
        node.morphTargetDictionary?.Smile !== undefined &&
        node.morphTargetInfluences
      )
        this.face.set(node.morphTargetInfluences, node.morphTargetDictionary)
    })
    const add = (name: string, ...params: [number, number, number, number, number, number]) => {
      const bone = actor.model.getObjectByName(name)
      if (bone) this.springs.push(new Swing(bone, ...params))
    }
    // Length (m), angular frequency, damping ratio, angular limit (rad),
    // velocity drag and fraction of world gravity in the local rest frame.
    add('Tresses', 0.22, 12, 0.68, 0.095, 0.038, 0.045)
    add('Ends', 0.2, 9, 0.56, 0.16, 0.06, 0.018)
    for (const side of [-1, 1]) {
      add('Drop' + side, 0.061, 24, 0.43, 0.29, 0.067, 0.78)
      add('Sash' + side, 0.21, 14, 0.62, 0.12, 0.044, 0.028)
      add('Silk' + side, 0.25, 10, 0.52, 0.19, 0.07, 0.018)
    }
  }
  beforeClip(reset = false) {
    for (const spring of this.springs) spring.restore(reset)
  }
  afterClip(dt: number, selection = 0, hit = false) {
    if (dt > 0 && dt <= 0.1) for (const spring of this.springs) spring.solve(dt)
    this.expression(dt, selection, hit)
  }
  expression(dt: number, selection: number, hit = false) {
    const { actions, current } = this.actor
    const time = actions[current].time
    const manual = expressions[selection][0]
    const name = manual || (hit ? 'Concern' : current === 1 ? 'Surprise' : current >= 2 ? 'Focus' : 'Smile')
    let amount = 1
    if (name === 'Speak') amount = 0.66 + 0.22 * Math.cos(14 * time) + 0.12 * Math.sin(22 * time)
    else if (!manual && !hit) {
      // Idle, inspect, aim, run and the combined aim / run track.
      amount = [0.18 + 0.09 * Math.sin(1.31 * time), 0.38, 0.96, 0.56, 0.96][current]
    }
    for (const [influences, dictionary] of this.face) {
      const index = dictionary[name]
      for (let i = 0; i < influences.length; i++) {
        const goal = i === index ? amount : 0
        influences[i] = dt > 0 ? T.MathUtils.damp(influences[i], goal, 17, dt) : goal
      }
    }
  }
}
