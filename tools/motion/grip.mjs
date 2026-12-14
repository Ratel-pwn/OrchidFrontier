/** Measure the skinned glove in the animated Vial frame. Distances are mm.
 * Approximate the liquid chamber with the 32 mm outer sphere, not the stopper. */
import { Matrix4, Vector3, AnimationMixer } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
const folder = process.argv[2] ?? 'public/actors'
const report = {}
for (const name of ['moling', 'moling-hd']) {
  const file = await readFile(resolve(folder, name + '.glb'))
  const { scene, animations, parser } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    '',
  )
  const radius = parser.json.asset.extras.vialScale * 32
  const vial = scene.getObjectByName('Vial')
  const mixer = new AnimationMixer(scene)
  const inverse = new Matrix4(),
    point = new Vector3()
  const meshes = []
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || mesh.material.name !== 'satin') return
    const ids = []
    const { position, skinIndex } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 0.982) continue
      if (/^(Wrist-1|Digit-1_|Tip-1_)/.test(mesh.skeleton.bones[skinIndex.getX(i)].name)) ids.push(i)
    }
    if (ids.length) meshes.push([mesh, ids])
  })
  const stats = (report[name] = { vertices: meshes.reduce((a, [m, ids]) => a + ids.length, 0) })
  assert(stats.vertices > 400)
  for (const clip of animations) {
    mixer.stopAllAction()
    mixer.clipAction(clip).play()
    const distances = []
    for (let i = 0; i < 64; i++) {
      mixer.setTime((clip.duration * i) / 64)
      scene.updateMatrixWorld(true)
      inverse.copy(vial.matrixWorld).invert()
      let gap = Infinity
      for (const [mesh, ids] of meshes)
        for (const id of ids) {
          mesh
            .getVertexPosition(id, point)
            .applyMatrix4(mesh.matrixWorld)
            .applyMatrix4(inverse)
            .multiplyScalar(1000)
          point.y += radius / 16
          gap = Math.min(gap, point.length() - radius)
        }
      distances.push(gap)
    }
    stats[clip.name] = { minMm: Math.min(...distances), maxMm: Math.max(...distances) }
  }
}
await mkdir('output/motion', { recursive: true })
await writeFile('output/motion/grip.json', JSON.stringify(report, null, 2))
console.log(report)
for (const stats of Object.values(report)) {
  for (const id of ['idle', 'run', 'inspect'])
    assert(stats[id].minMm > -1.75 && stats[id].maxMm < 1.75, id + ' hand contact')
  assert(stats.aim.minMm > 6, 'aim lift missing')
}
