/** Check every joint, in-place step contact and loaded clip with Three.js. */
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { AnimationMixer, Vector3, Box3 } from 'three'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

import { PNG } from 'pngjs'
import validator from 'gltf-validator'

// Let Three decode the same embedded PNGs as Chromium, even in headless Node.
globalThis.self = globalThis
globalThis.createImageBitmap = async (blob) => {
  const png = PNG.sync.read(Buffer.from(await blob.arrayBuffer()), { checkCRC: true })
  return { width: png.width, height: png.height, data: png.data, close() {} }
}
const names = process.argv.slice(2)
for (const name of names.length
  ? names
  : ['moling', 'moyu', 'yu', 'tutor', 'moling-hd', 'warden', 'guardian']) {
  const buf = await readFile(
    process.env.ORCHID_ACTORS_OUT
      ? resolve(process.env.ORCHID_ACTORS_OUT, name + '.glb')
      : new URL('../../public/actors/' + name + '.glb', import.meta.url),
  )
  const report = await validator.validateBytes(buf)
  const { numErrors, numWarnings, messages } = report.issues
  assert.equal(numErrors + numWarnings, 0, JSON.stringify(messages.slice(0, 5)))
  console.log(name, report.info.totalTriangleCount, 'triangles, glTF validated')
  const { scene, animations } = await new GLTFLoader().parseAsync(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    '',
  )
  if (name === 'guardian' || name === 'warden') {
    for (const id of ['Body', 'Left', 'Right', 'Halo']) {
      const group = scene.getObjectByName(id)
      assert(group, name + ' missing ' + id)
      const before = new Box3().setFromObject(group)
      assert(!before.isEmpty())
      const channels = new Set()
      group.traverse((node) => {
        if (node.isMesh) channels.add(node.material.name)
      })
      assert.deepEqual(channels, new Set(['shell', 'trim', 'pulse']))
      if (id === 'Left' || id === 'Right') {
        group.rotation.x = -0.83
        const raised = new Box3().setFromObject(group)
        assert(raised.max.z > before.max.z || raised.min.z < before.min.z)
      }
    }
    continue
  }
  assert.deepEqual(
    animations.map((c) => c.name),
    ['idle', 'run', 'aim', 'inspect'],
  )
  const mixer = new AnimationMixer(scene)
  const vial = scene.getObjectByName('Vial')
  assert(vial?.isBone)
  const meshes = []
  const attrs = new Set()
  {
    const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString())
    assert.equal(json.asset.extras.forma, '0.4.6')
    const counts = json.asset.extras.instances
    assert(
      counts.glass >= 1 && counts.tincture === counts.glass && (name.startsWith('moling') || counts.bezel >= 1),
    )
    if (name.startsWith('moling')) {
      const master = await readFile(new URL('../../release/Moling-Sculpt.glb', import.meta.url))
      assert.equal(json.asset.extras.sculptSha256, createHash('sha256').update(master).digest('hex'))
      assert.equal(json.asset.extras.rig, 'Moling.2')
      assert.equal(json.asset.extras.studyLayers, 107)
      assert.equal(counts.glass, 1)
      assert.equal(json.asset.extras.beltPhials, 2)
      for (const joint of ['Bottle0', 'Bottle1', 'Gaze-1', 'Gaze1', 'Tip-1_0', 'Tip1_4', 'Curl1', 'Curl-1']) {
        assert(scene.getObjectByName(joint)?.isBone, joint)
      }
      assert.equal(json.skins[0].joints.length, 58)
      assert(json.asset.extras.blenderSurfaces >= 29)
      assert(Number.isFinite(json.asset.extras.maxHeadEditMm))
      const face = json.meshes.find((m) => m.name === 'Face')
      assert.deepEqual(face.extras.targetNames, [
        'Smile',
        'Focus',
        'Speak',
        'Surprise',
        'Concern',
        'BlinkLeft',
        'BlinkRight',
      ])
      assert(face.primitives.every((p) => p.targets?.length === 7))
      for (const setting of ['neck', 'circlet', 'foot']) assert.equal(counts[setting], 1)
      assert(json.asset.extras.vialScale > 0)
      assert.equal(json.materials.find((m) => m.name === 'chiffon').alphaMode, 'BLEND')
      assert(json.animations.every((a) => a.channels.some((c) => c.target.path === 'weights')))
    }
    assert.equal(json.images.length, 3)
  }
  scene.traverse((node) => {
    if (!node.isSkinnedMesh) return
    const a = node.geometry.attributes
    const m = node.material
    if (m.name === 'locks' || m.name === 'brocade') {
      assert.equal(a.uv.count, a.position.count)
      assert(m.map?.image?.width >= 256)
      if (m.name === 'brocade') assert(m.emissiveMap?.image.width >= 512)
      attrs.add(m.name)
    }
    assert.equal(a.position.itemSize, 3)
    assert.equal(a.position.count, a.normal.count)
    for (const index of node.geometry.index.array) assert(index < a.position.count)
    const feet = [[], []]
    for (let i = 0; i < a.position.count; i++) {
      const total = a.skinWeight.getX(i) + a.skinWeight.getY(i) + a.skinWeight.getZ(i) + a.skinWeight.getW(i)
      assert(Math.abs(total - 1) < 1e-4)
      if (a.position.getY(i) < 0.1) feet[+(a.position.getX(i) > 0)].push(i)
    }
    if (feet[0].length) meshes.push([node, feet])
  })
  assert.equal(attrs.size, 2)
  console.log(name)
  for (const clip of animations) {
    mixer.stopAllAction()
    assert(clip.validate())
    mixer.clipAction(clip).play()
    const footLevels = []
    const bbox = new Box3()
    const samples = clip.name === 'run' ? 28 : 16
    for (let i = 0; i < samples; i++) {
      mixer.setTime((i / samples) * clip.duration)
      scene.updateMatrixWorld(true)
      const p = new Vector3()
      bbox.expandByPoint(vial.getWorldPosition(p))
      const min = [1e3, 1e3]
      for (const [m, feet] of meshes) {
        for (const s of [0, 1]) {
          for (const v of feet[s]) min[s] = Math.min(min[s], m.getVertexPosition(v, p).y)
        }
      }
      footLevels.push(Math.round(Math.min(...min) * 1000))
    }
    const round = (vec) => vec.toArray().map((x) => Math.round(x * 1000))
    assert(bbox.min.y > 0.4 && bbox.max.y < 1.85)
    if (clip.name === 'run') {
      assert(Math.max(...footLevels) < 55 && Math.min(...footLevels) >= -2)
      assert(footLevels.filter((y) => Math.abs(y) <= 2).length >= 14)
    } else assert(footLevels.every((y) => Math.abs(y) <= 6))
    console.log(clip.name, 'Vial mm', round(bbox.min), round(bbox.max), 'sole mm', footLevels.join(','))
  }
}
