import { Material, MathUtils, Mesh, type Object3D } from 'three'
import type { Point, Vec3 } from '../sim/api'

// Keep the sightline clear without moving the companion or pushing the camera forward.
export function visibility(eye: Vec3, player: Point, actor: Point) {
  const distance = Math.hypot(eye.x - actor.x, eye.z - actor.z, eye.y - MathUtils.clamp(eye.y, 0.15, 1.72))
  const proximity = MathUtils.smoothstep(distance, 0.36, 0.85)
  if (player === actor || !proximity) return proximity
  const x = eye.x - player.x,
    z = eye.z - player.z,
    length = Math.hypot(x, z)
  if (length < 0.01) return proximity
  const dx = actor.x - player.x,
    dz = actor.z - player.z
  const along = (dx * x + dz * z) / length
  const side = Math.abs(dx * z - dz * x) / length
  const height = 1.05 + ((eye.y - 1.05) * along) / length
  const between =
    MathUtils.smoothstep(along, -0.15, 0.25) *
    MathUtils.smoothstep(length - along, 0, 0.35) *
    (1 - MathUtils.smoothstep(height, 1.72, 2.1))
  return proximity * (1 - between * (1 - MathUtils.smoothstep(side, 0.26, 0.76)))
}

// All layers of a character discard the same screen pixels. This preserves depth
// and shadows, including the face outline, without sorting translucent meshes.
export function bindVisibility(model: Object3D) {
  const coverage = { value: 1 }
  const copies = new Map<Material, Material>()
  function bind(source: Material) {
    const existing = copies.get(source)
    if (existing) return existing
    const material = source.clone()
    copies.set(source, material)
    material.customProgramCacheKey = () => source.customProgramCacheKey() + '-sightline'
    material.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader, renderer)
      shader.uniforms.uCoverage = coverage
      shader.fragmentShader =
        'uniform float uCoverage;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        if (uCoverage < 1.) {
          const float bayer[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
          ivec2 cell = ivec2(gl_FragCoord.xy) % 4;
          if (uCoverage * 16. <= bayer[cell.x + cell.y * 4] + .5) discard;
        }
        `,
        )
    }
    return material
  }
  model.traverse((o) => {
    if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map(bind) : bind(o.material)
  })
  return coverage
}
