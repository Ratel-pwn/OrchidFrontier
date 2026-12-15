// This module runs in the offline exporter only. The native runtime consumes GLB + collision data.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { buildWorld } from '../../src/world/index.ts'
import { Encounters } from '../../src/encounters.ts'
import { atlas } from '../../src/navigation.ts'
import { CONTRACTS } from '../../src/sim/contracts.ts'

async function send(name, raw) {
  const bytes = new Uint8Array(raw)
  for (let i = 0; i < bytes.length; i += 524288) {
    const part = bytes.subarray(i, i + 524288)
    let bin = ''
    for (let j = 0; j < part.length; j += 8192) bin += String.fromCharCode(...part.subarray(j, j + 8192))
    await window.writeChunk(name, btoa(bin), i === 0)
  }
}

async function exportScene(name, scene, animations = []) {
  scene.updateMatrixWorld(true)
  const data = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: false, animations })
  await send(name + '.glb', data)
}

// Preserve the painted path from the web ground shader with interpolated vertex colours.
function trail(plane) {
  plane.computeBoundingBox()
  const size = plane.boundingBox.getSize(new T.Vector3()),
    center = plane.boundingBox.getCenter(new T.Vector3())
  const geo = new T.PlaneGeometry(size.x, size.z, 164, 160)
    .rotateX(-Math.PI / 2)
    .translate(center.x, center.y, center.z)
  const { position, uv } = geo.attributes
  const colors = []
  const p = plane.attributes.uv
  const u = Math.max(...p.array.filter((v, i) => i % 2 === 0)),
    v = Math.max(...p.array.filter((v, i) => i % 2 === 1))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const path = Math.min(
      Math.hypot(x, z - T.MathUtils.clamp(z, -59, -25)),
      Math.hypot(x - T.MathUtils.clamp(x, 0, 53), z + 61),
      Math.hypot(x, z + 59) - 5.9,
      Math.hypot(x - 53, z + 63) - 12,
    )
    const c = new T.Color(0xbca183).lerp(
      new T.Color(0x96bd83),
      T.MathUtils.smoothstep(path + 0.42 * Math.sin(x + z), 1.35, 4.8),
    )
    colors.push(c.r, c.g, c.b)
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}

function landmarks(scene, world) {
  const groups = scene.children.filter((o) => o.isGroup)
  const sample = new T.Vector3()
  world.update(0, sample, 0)
  scene.updateMatrixWorld(true)
  const before = groups.map((o) => o.matrix.clone())
  world.update(1 / 24, sample, 0)
  scene.updateMatrixWorld(true)
  const moving = groups.filter((o, i) => !before[i].equals(o.matrix))
  const tracks = []
  const actor = new T.Scene()
  for (const [i, o] of moving.entries()) {
    o.name = 'Landmark' + i
    actor.add(o)
  }
  const frames = moving.map(() => ({ translation: [], rotation: [] }))
  const times = []
  for (let j = 0; j <= 720; j++) {
    world.update(1 / 24, sample, 0)
    times.push(j / 24)
    moving.forEach((o, i) => {
      frames[i].translation.push(...o.position.toArray())
      frames[i].rotation.push(...o.quaternion.toArray())
    })
  }
  times.push(31)
  moving.forEach((o, i) => {
    const { translation, rotation } = frames[i]
    tracks.push(
      new T.VectorKeyframeTrack(o.name + '.position', times, translation.concat(translation.slice(0, 3))),
    )
    tracks.push(
      new T.QuaternionKeyframeTrack(o.name + '.quaternion', times, rotation.concat(rotation.slice(0, 4))),
    )
  })
  if (moving.length !== 5) throw Error('Unexpected animated groups: ' + moving.length)
  return { actor, clip: new T.AnimationClip('orbit', 31, tracks) }
}

export async function bake() {
  const scene = new T.Scene()
  const world = buildWorld(scene)
  const { actor, clip } = landmarks(scene, world)
  await exportScene('Landmarks', actor, [clip])
  const extras = new T.Scene()
  new Encounters(extras)
  // Training target and supply stations are static. Encounter rings are animated in Lua.
  for (const child of [...extras.children])
    if (child.position.lengthSq() && child.position.z !== -59) scene.add(child)
  const out = new T.Scene(),
    materials = new Map()
  scene.updateMatrixWorld(true)
  let triangles = 0
  scene.traverse((o) => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      o.material.isShaderMaterial ||
      o.material.blending === T.AdditiveBlending
    )
      return
    if (o.geometry.drawRange.count === 0) return
    const m = o.material
    if (!materials.has(m)) {
      const mat = new T.MeshStandardMaterial({
        color: m.color,
        map: m.map,
        vertexColors: m.vertexColors,
        side: m.side,
        alphaTest: m.alphaTest,
        transparent: m.transparent,
        opacity: m.opacity,
        roughness: 0.9,
        metalness: 0,
      })
      if (m.isMeshBasicMaterial && !m.vertexColors) mat.emissive.copy(m.color).multiplyScalar(0.24)
      materials.set(m, mat)
    }
    const geo = m.customProgramCacheKey() === 'orchid-trail' ? trail(o.geometry) : o.geometry
    if (!geo.attributes.normal) geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, materials.get(m))
    mesh.name = o.name || 'Frontier'
    mesh.applyMatrix4(o.matrixWorld)
    out.add(mesh)
    triangles += (geo.index?.count ?? geo.attributes.position.count) / 3
  })
  await exportScene('Frontier', out)
  // Original painted sky, projected on an inward shell with two mirrored repeats.
  const sky = new T.SphereGeometry(235, 144, 80)
  const attr = sky.attributes.position,
    uv = sky.attributes.uv
  for (let i = 0; i < attr.count; i++) {
    const y = attr.getY(i)
    uv.setXY(
      i,
      2 * uv.getX(i) - 0.072,
      T.MathUtils.clamp(
        0.022 + (0.99 * y) / Math.max(0.01, Math.hypot(attr.getX(i), attr.getZ(i))),
        0.001,
        0.998,
      ),
    )
  }
  const map = await new T.TextureLoader().loadAsync('/art/sky.png')
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.MirroredRepeatWrapping
  const dome = new T.Mesh(sky, new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  await exportScene('Sky', dome)
  for (const [name, geo] of Object.entries({
    Ring: new T.RingGeometry(0.954, 1, 96).rotateX(-Math.PI / 2),
    Disk: new T.CircleGeometry(1, 72).rotateX(-Math.PI / 2),
    Trace: new T.BoxGeometry(0.016, 0.016, 1),
    Light: new T.OctahedronGeometry(0.095),
  })) {
    await exportScene(name, new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })))
  }
  const canvas = atlas(world.obstacles)
  await window.writeChunk('Atlas.png', canvas.toDataURL().split(',')[1], true)
  await send(
    'Data.json',
    new TextEncoder().encode(JSON.stringify({ boxes: world.obstacles, contracts: CONTRACTS })),
  )
  return { triangles, meshes: out.children.length, materials: materials.size, boxes: world.obstacles.length }
}
