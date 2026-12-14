import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Point } from '../sim/api'
import type { Space } from '../sim/space'

type View = { yaw: number; pitch: number; aim: boolean; shoulder: number }

export class ThirdPersonCamera {
  readonly camera = new PerspectiveCamera(48, 1, 0.045, 560)
  readonly direction = new Vector3()
  private readonly target = new Vector3()
  private readonly offset = new Vector3()
  private readonly sample = new Vector3()
  private zoom = 0
  private shoulder = 1
  private kick = 0
  private length = 1
  private extension = 1

  constructor(private space: Space) {}

  reset() {
    this.zoom = this.kick = 0
    this.shoulder = this.extension = 1
  }

  impulse() {
    this.kick = 0.012
  }

  // Advance the lens and orbit once per displayed frame, independent of simulation substeps.
  prepare(dt: number, view: View, aspect: number) {
    const cam = this.camera
    this.zoom = MathUtils.damp(this.zoom, view.aim ? 1 : 0, 17, dt)
    this.kick = MathUtils.damp(this.kick, 0, 18, dt)
    this.shoulder = MathUtils.damp(this.shoulder, view.shoulder, 16, dt)
    this.extension = MathUtils.damp(this.extension, 1, 12, dt)
    cam.fov = 48 - 12 * this.zoom
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    cam.rotation.set(view.pitch + this.kick, -view.yaw, 0, 'YXZ')
    this.direction.set(0, 0, -1).applyQuaternion(cam.quaternion)
    this.target.y = MathUtils.lerp(1.09, 1.6, this.zoom)
    this.offset
      .set(0.43 * this.shoulder, 0.09 * this.zoom, MathUtils.lerp(3.28, 1.35, this.zoom))
      .applyQuaternion(cam.quaternion)
    this.length = this.offset.length()
    this.offset.normalize()
  }

  // A simulation query may sample the orbit without advancing the wall recovery a second time.
  private resolve(p: Point, out: Vector3) {
    this.target.x = p.x
    this.target.z = p.z
    const hit = this.space.ray(this.target, this.offset, this.length + 0.14, 0.12)
    const distance = Math.min(this.extension * this.length, Math.max(0.08, hit - 0.14))
    out.copy(this.target).addScaledVector(this.offset, distance)
    // A shortened orbit frames the face. Lift vertically after the sweep so
    // low steps cannot alternate between blocking and clearing the same ray.
    out.y += 0.49 * (1 - this.zoom) * (1 - MathUtils.smoothstep(distance, 0.7, 3.15))
    return distance / this.length
  }

  originAt = (p: Point) => {
    this.resolve(p, this.sample)
    return this.sample
  }

  // Always commit the final simulated root, never a bone or the previous frame's position.
  place(p: Point) {
    this.extension = this.resolve(p, this.camera.position)
    this.camera.updateMatrixWorld()
  }
}
