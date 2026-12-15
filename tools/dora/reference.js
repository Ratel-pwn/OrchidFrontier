import * as T from 'three'
import { getAsset, portraitLights, Puppet } from '../../src/cast.ts'
import { ActorMotion } from '../../src/motion/actor.ts'

// The gallery renderer, original HD asset and portrait lights with the Dora probe's lens and pose.
export async function reference(width, height) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(33, width / height, 0.055, 480)
  scene.background = new T.Color(0x413d55)
  portraitLights(scene)
  const actor = new Puppet(await getAsset(4))
  scene.add(actor.root)
  const motion = new ActorMotion(actor)
  actor.root.position.y = 0.048
  actor.play(0, 0)
  actor.mixer.setTime(0.125 * actor.actions[0].getClip().duration)
  motion.expression(0, 1)
  cam.position.set(0, 1.585, 0.75)
  cam.lookAt(0, 1.585, 0)
  renderer.render(scene, cam)
  return renderer.domElement.toDataURL().split(',')[1]
}
