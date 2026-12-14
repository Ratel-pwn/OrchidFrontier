import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { Actor } from './sim/api'
import { shadeMoling, inkShell } from './npr'
const files = ['moling', 'moyu', 'yu', 'tutor', 'moling-hd']
const assets = new Map<number, Promise<GLTF>>()
export const clips = ['idle', 'inspect', 'aim', 'run'] as const
export function getAsset(index: number) {
  if (!assets.has(index)) {
    assets.set(
      index,
      new GLTFLoader()
        .loadAsync(`./actors/${files[index]}.glb`)
        .then((g) => {
          if (g.animations.length < 4) throw Error('模型缺少动作 ' + files[index])
          if (index === 0 || index === 4) {
            shadeMoling(g.scene, index === 4)
            return g
          }
          const lit = new Set<T.Material>()
          g.scene.traverse((o) => {
            if (o instanceof T.Mesh) {
              o.castShadow = true
              o.frustumCulled = false
              const mat = o.material
              if (mat instanceof T.MeshStandardMaterial && !lit.has(mat)) {
                lit.add(mat)
                const fiber = mat.name === 'locks' || mat.name === 'hair'
                const skin = mat.name === 'skin'
                const glass = mat.name === 'glass'
                const jewel = mat.name === 'gem' || mat.name === 'ruby'
                const textile = mat.name === 'brocade' || mat.name === 'satin'
                if (mat.map) mat.map.anisotropy = 4
                if (mat.emissiveMap) mat.emissiveMap.anisotropy = 4
                if (glass) {
                  mat.depthWrite = false
                  o.castShadow = false
                }
                // Keep shader variants distinct in the WebGL program cache.
                mat.customProgramCacheKey = () => 'atelier-' + mat.name
                mat.onBeforeCompile = (shader) => {
                  const finish = fiber
                    ? `
                    float lustre = max(0.,dot(normal,normalize(vec3(-.24,.58,.77))));
                    float streak= .11*pow(lustre,12.) + .06*pow(lustre,40.);
                    outgoingLight = outgoingLight*vec3(.96,.94,1.03)+streak*vec3(1.,.83,.92);
                    outgoingLight *= mix(1.,.36,smoothstep(.56,.99,grazing));
                    outgoingLight += rim*edge*.24;
                  `
                    : skin
                      ? `
                    outgoingLight = mix(outgoingLight, diffuseColor.rgb*vec3(1.03,.96,1.),.31);
                    outgoingLight += edge*rim*.13;
                  `
                      : jewel || glass
                        ? `
                    float fire=pow(max(0.,dot(normal,normalize(vec3(-.39,.52,.78)))),54.);
                    outgoingLight+=edge*rim*.58+fire*vec3(2.,1.8,1.56);
                  `
                        : textile
                          ? `
                    outgoingLight*=1.-.31*smoothstep(.45,.99,grazing);
                    outgoingLight+=edge*rim*.14;
                  `
                          : `outgoingLight+=edge*rim*.25;`
                  shader.fragmentShader = shader.fragmentShader.replace(
                    '#include <opaque_fragment>',
                    `
                    float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
                    float rim=pow(grazing,3.3);
                    vec3 edge=mix(vec3(.22,.28,.65),vec3(1.,.6,.35),clamp(dot(normal,vec3(-.65,.78,.06))+.24,0.,1.));
                    ${finish}
                    #include <opaque_fragment>
                  `,
                  )
                }
              }
            }
          })
          return g
        })
        .catch((e) => {
          assets.delete(index)
          throw e
        }),
    )
  }
  return assets.get(index)!
}
export class Puppet {
  root = new T.Group()
  model: T.Object3D
  mixer: T.AnimationMixer
  actions: T.AnimationAction[]
  vial?: T.Object3D
  private movingAim: T.AnimationAction
  current = 0
  charge = 0
  constructor(gltf: GLTF) {
    this.model = clone(gltf.scene)
    const quality = this.model.userData.molingQuality
    if (quality) inkShell(this.model, quality === 'gallery')
    this.root.add(this.model)
    this.vial = this.model.getObjectByName('Vial')
    this.mixer = new T.AnimationMixer(this.model)
    this.actions = clips.map((name) =>
      this.mixer.clipAction(gltf.animations.find((c) => c.name.toLowerCase() === name) ?? gltf.animations[0]),
    )
    // Keep the legs, cloth and trailing hair moving when the upper body takes aim.
    const running = this.actions[3].getClip()
    const aim = this.actions[2].getClip()
    const upperBody = (track: T.KeyframeTrack) =>
      /^(Head|Gaze|Chest|Arm|Elbow|Bend|Wrist|Digit|Tip|Palm|Vial|Blink|Face)/.test(track.name) ||
      track.name.endsWith('.morphTargetInfluences')
    // Keep the full breathing, blinking and hand cycle on its own clock.
    // Sharing the 0.72 s leg loop cuts the 2.6 s aim clip mid-gesture.
    this.actions.push(
      this.mixer.clipAction(
        new T.AnimationClip(
          'stride',
          running.duration,
          running.tracks.filter((t) => !upperBody(t)),
        ),
      ),
    )
    this.movingAim = this.mixer.clipAction(
      new T.AnimationClip('moving aim', aim.duration, aim.tracks.filter(upperBody)),
    )
    this.actions[0].play()
  }
  play(index: number, fade = 0.18) {
    if (index === this.current) return
    const prev = this.actions[this.current],
      next = this.actions[index]
    const enter = (action: T.AnimationAction, time: number) => {
      action.reset().setEffectiveWeight(1).play()
      action.time = time
      if (fade > 0) action.fadeIn(fade)
    }
    const leave = (action: T.AnimationAction) => {
      if (fade > 0) action.fadeOut(fade)
      else action.stop()
    }
    // Preserve the stance leg across aim toggles. Entering or leaving
    // locomotion while aiming also retains the upper-body phase.
    const time =
      this.current >= 3 && index >= 3 ? prev.time : this.current === 4 && index === 2 ? this.movingAim.time : 0
    if (index === 4) enter(this.movingAim, this.current === 2 ? prev.time : 0)
    if (this.current === 4) leave(this.movingAim)
    leave(prev)
    enter(next, time)
    this.current = index
  }
  advance(a: Actor, dt: number, aim = false, dodge = false) {
    this.charge = Math.max(0, this.charge - dt)
    const moving = a.speed > 0.2
    this.play(dodge ? 3 : aim || this.charge > 0 ? (moving ? 4 : 2) : moving ? 3 : 0, 0.115)
    const cadence = dodge ? 1.6 : T.MathUtils.clamp(a.speed / 5, 0.75, 1.5)
    this.actions[3].timeScale = this.actions[4].timeScale = cadence
    this.mixer.update(dt)
    this.root.position.set(a.x, 0.009, a.z)
    const d = Math.PI - a.yaw - this.root.rotation.y
    this.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 24))
    this.model.rotation.x = T.MathUtils.damp(this.model.rotation.x, dodge ? 0.55 : 0, 17, dt)
  }
}
export function softShadow(r: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!,
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#161029a6')
  g.addColorStop(0.36, '#21143363')
  g.addColorStop(1, '#100d2800')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(r * 2, r * 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.03
  return shadow
}
export function portraitLights(scene: T.Scene) {
  scene.add(new T.HemisphereLight(0xfff6ff, 0xe9cbfa, 1.66))
  const key = new T.DirectionalLight(0xffe6d1, 1.8)
  key.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0xb0f3ff, 2.8)
  rim.position.set(1, 2, -2)
  scene.add(key, rim)
}
export function portraits(renderer: T.WebGLRenderer, models: GLTF[]) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.01, 20)
  portraitLights(scene)
  renderer.setPixelRatio(1)
  renderer.setSize(192, 192, false)
  cam.position.set(0.115, 1.56, 0.84)
  cam.lookAt(0, 1.545, 0)
  models.slice(0, 3).forEach((g, i) => {
    const p = new Puppet(g)
    scene.add(p.root)
    cam.position.set(i === 0 ? 0.086 : 0.115, i === 0 ? 1.602 : 1.56, i === 0 ? 0.734 : 0.84)
    cam.lookAt(0, i === 0 ? 1.574 : 1.545, 0)
    renderer.render(scene, cam)
    document.documentElement.style.setProperty('--p' + i, `url(${renderer.domElement.toDataURL()})`)
    scene.remove(p.root)
    p.model.traverse((m) => {
      if (m instanceof T.SkinnedMesh) m.skeleton.dispose()
    })
  })
}
