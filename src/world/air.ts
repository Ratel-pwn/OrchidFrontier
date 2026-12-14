import * as T from 'three'
import { Batch, PI, tau, seed, dye, sin } from './geometry'
import type { Palette } from './textures'

export function atmosphere(scene: T.Scene) {
  scene.background = new T.Color(0xffd4bc)
  scene.fog = new T.FogExp2(0xe1bfd0, 0.0102)
  const skyMap = new T.TextureLoader().load(import.meta.env.BASE_URL + 'art/sky.png')
  skyMap.colorSpace = T.SRGBColorSpace
  skyMap.wrapS = T.MirroredRepeatWrapping
  const sky = new T.Mesh(
    new T.CylinderGeometry(320, 320, 1860, 96, 1, true),
    new T.ShaderMaterial({
      uniforms: { skyMap: { value: skyMap } },
      vertexShader: `
    varying vec3 v;
    void main(){
      v=position+vec3(0.,764.,0.);
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*v,1.);
      gl_Position=p.xyww;
    }`,
      fragmentShader: `
    uniform sampler2D skyMap;
    varying vec3 v;
    void main(){
      vec3 ray=normalize(v);
      float u=.428+atan(ray.x,-ray.z)*.318309886;
      float t=clamp(.022+v.y/length(v.xz)*.99,.001,.998);
      vec3 a=texture2D(skyMap,vec2(u,t)).rgb;
      a=mix(a*vec3(1.,.81,.87),vec3(1.,.48,.34),.095*(1.-t));
      a=mix(a,vec3(.016,.08,.31),smoothstep(.66,.94,ray.y));
      gl_FragColor=vec4(a,1.);
      #include <colorspace_fragment>
    }`,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  sky.name = '霞光'
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffdcad, 2.59)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.1, far: 142 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00026
  sun.shadow.normalBias = 0.022
  sun.shadow.radius = 2
  const bounce = new T.HemisphereLight(0xb9ccff, 0xffbdd5, 2.17)
  const fill = new T.DirectionalLight(0xe4d7ff, 0.69)
  fill.position.set(4, 6, 7)
  scene.add(sun, sun.target, bounce, fill)
  // Snap in light space. World-axis rounding moves static shadows by fractional texels.
  const offset = new T.Vector3(-26, 43, -39)
  const right = new T.Vector3().crossVectors(sun.up, offset).normalize()
  const up = new T.Vector3().crossVectors(offset, right).normalize()
  const texel = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x
  const snap = (n: number) => Math.round(n / texel) * texel - n
  const track = (pos: T.Vector3) => {
    const target = sun.target.position.set(pos.x, 0, pos.z)
    const dx = snap(target.dot(right)),
      dy = snap(target.dot(up))
    target.addScaledVector(right, dx).addScaledVector(up, dy)
    sun.position.copy(target).add(offset)
  }
  track(new T.Vector3(0, 0, 22))
  return track
}

export function highlights(b: Batch, m: Palette, scene: T.Scene) {
  const v: number[] = [],
    uv: number[] = [],
    tints: number[] = [],
    idx: number[] = []
  for (const { x, y, z, color, r } of b.glints) {
    const k = v.length / 3,
      t = dye(color)
    for (let i = 0; i < 4; i++) {
      v.push(x, y, z)
      tints.push(t.r, t.g, t.b, r)
    }
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('tint', new T.Float32BufferAttribute(tints, 4))
  g.setIndex(idx)
  const mat = new T.ShaderMaterial({
    uniforms: { falloff: { value: m.white } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 tint;
      varying vec3 hue; varying vec2 tex;
      void main(){
        tex=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        hue=tint.rgb*smoothstep(-91.,-15.,p.z);
        p.xy+=(uv-.5)*tint.w;
        p.z+=min(tint.w*.16,.35);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 hue; varying vec2 tex; uniform sampler2D falloff;
      void main(){
        gl_FragColor=vec4(hue,.5*texture2D(falloff,tex).a);
        #include <colorspace_fragment>
      }`,
  })
  const light = new T.Mesh(g, mat)
  light.renderOrder = 2
  light.frustumCulled = false
  scene.add(light)
}
export function petals(scene: T.Scene) {
  const r = seed(733),
    count = 550
  const g = new T.CircleGeometry(1, 6)
  const mesh = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: false }),
    count,
  )
  const tmp = new T.Object3D()
  const vals = Array.from({ length: count }, (_, i) => {
    const c = new T.Color(i % 11 === 0 ? 0xffdf86 : i % 3 ? 0xffbfd3 : 0xff8eae)
    mesh.setColorAt(i, c)
    return { x: r(-26, 26), z: r(-26, 26), y: r(0, 11), a: r(0, tau), s: r(0.015, 0.062), v: r(0.31, 0.84) }
  })
  mesh.frustumCulled = false
  scene.add(mesh)
  const wrap = (x: number) => ((((x + 26) % 52) + 52) % 52) - 26
  return (time: number, p: T.Vector3) => {
    for (let i = 0; i < count; i++) {
      const { x, y, z, a, s, v } = vals[i]
      const h = (((y - time * v) % 11) + 11) % 11
      tmp.position.set(
        p.x + wrap(x + time * 0.48 + sin(a + time) - p.x),
        h,
        p.z + wrap(z + sin(a + time * 0.68) * 0.75 - p.z),
      )
      tmp.rotation.set(time * 1.76 + a, a + sin(time), a + time * PI * 0.56)
      tmp.scale.setScalar(s * Math.min(1, h * 3, 11 - h))
      tmp.scale.y *= 0.52
      tmp.updateMatrix()
      mesh.setMatrixAt(i, tmp.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
