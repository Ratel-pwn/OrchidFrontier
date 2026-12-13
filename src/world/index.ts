import * as T from 'three'
import { skyRing, relay, ruins } from './sanctuary'
import { Batch } from './geometry'
import { pigments } from './textures'
import { town } from './town'
import { valley } from './wild'
import { atmosphere, highlights, petals } from './air'

export function buildWorld(scene: T.Scene) {
  const follow = atmosphere(scene)
  const b = new Batch(),
    m = pigments()
  town(b, m)
  valley(b, m)
  skyRing(scene, m)
  const altar = relay(scene, b, m),
    crystal = ruins(scene, b, m)
  highlights(b, m, scene)
  const showDetails = b.finish(scene)
  const flutter = petals(scene)
  let time = 0
  return {
    obstacles: b.obstacles,
    update(dt: number, position: T.Vector3, sync: number) {
      time += dt
      follow(position)
      showDetails(position)
      flutter(time, position)
      altar(time, sync)
      crystal(time)
    },
  }
}
