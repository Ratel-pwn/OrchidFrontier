import * as T from 'three'

const strokes: Record<string, [number, number]> = {
  skin: [0x8b4957, 0.00064],
  locks: [0x382757, 0.00032],
  brocade: [0x20112d, 0.00089],
}
const inks = new Map<string, T.MeshBasicMaterial>()

function stroke(name: string) {
  let m = inks.get(name)
  if (!m) {
    const [color, width] = strokes[name]
    m = new T.MeshBasicMaterial({ color, side: T.BackSide })
    m.name = 'outline-' + name
    m.customProgramCacheKey = () => 'moling-ink'
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWidth = { value: width }
      shader.vertexShader =
        'uniform float uWidth;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        // BackSide inverts transformedNormal. Cap the width on closeups.
        vec3 n = -normalize(transformedNormal);
        float pen = uWidth * min(1.,gl_Position.w*1.65);
        gl_Position.xy += vec2(projectionMatrix[0][0],projectionMatrix[1][1]) * (n.xy - n.z*mvPosition.xy/mvPosition.z) * pen;
        `,
        )
    }
    inks.set(name, m)
  }
  return m
}

// Attach after SkeletonUtils.clone so the back faces share geometry, skeleton
// and live facial blend weights. Only one extra skin pass in the field.
export function inkShell(model: T.Object3D, hd: boolean) {
  const targets: T.SkinnedMesh[] = []
  model.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return
    const name = o.material.name
    if (name === 'skin' || (hd && strokes[name])) targets.push(o)
  })
  for (const source of targets) {
    if (Array.isArray(source.material)) continue
    const ink = new T.SkinnedMesh(source.geometry, stroke(source.material.name))
    ink.bind(source.skeleton, source.bindMatrix)
    ink.morphTargetInfluences = source.morphTargetInfluences
    ink.morphTargetDictionary = source.morphTargetDictionary
    ink.frustumCulled = false
    ink.renderOrder = 1
    source.add(ink)
  }
}
