import * as T from 'three'

// The glow follows the skinned Vial in world space. Everything is sampled from
// the clip time, including the floating pollen, so scrubbing works both ways.
export class VialLight extends T.Group {
  private source = new T.PointLight(0x67ffff, 0, 0.63, 2)
  private glow: T.Sprite
  private motes: T.Points<T.BufferGeometry, T.ShaderMaterial>
  private static count = 41
  constructor() {
    super()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!
    const wash = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    wash.addColorStop(0, '#faffffeb')
    wash.addColorStop(0.14, '#79fffdb5')
    wash.addColorStop(0.27, '#42ffee66')
    wash.addColorStop(0.5, '#4ccbf328')
    wash.addColorStop(1, '#589bff00')
    c.fillStyle = wash
    c.fillRect(0, 0, 128, 128)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    this.glow = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    this.glow.renderOrder = 5
    this.glow.position.z = 0.032
    const g = new T.BufferGeometry()
    const index = Array.from({ length: VialLight.count }, (_, i) => i)
    g.setAttribute('seed', new T.Float32BufferAttribute(index, 1))
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(index.length * 3), 3))
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 }, intensity: { value: 0 }, height: { value: 900 } },
      vertexShader: `
        uniform float time, intensity, height;
        attribute float seed;
        varying float alpha, tint, star;
        void main() {
          float phase = fract(seed*.618034 + time*(.49 + .12*sin(seed*3.1)));
          float angle = 2.4*seed + 3.7*phase + .84*sin(seed*35.86);
          float rise = phase*phase;
          float span = .026 + (.018 + .049*rise)*(.64+.33*cos(seed*11.));
          vec3 offset = vec3(cos(angle)*span-.049*rise,
            -.024 + .195*phase, sin(angle)*span);
          vec4 pos = modelViewMatrix*vec4(position+offset,1.);
          gl_Position = projectionMatrix*pos;
          star = step(.79,fract(sin(seed*27.293)*261.19));
          tint = fract(seed*.763);
          alpha = intensity * sin(phase*3.14159) * (.74+.26*sin(time*9.+seed*3.));
          gl_PointSize = clamp((.005+.003*tint+.025*star)*height/-pos.z,1.,48.);
        }`,
      fragmentShader: `
        varying float alpha, tint, star;
        void main() {
          vec2 p = abs(gl_PointCoord*2.-1.);
          float disc = 1.-smoothstep(.1,.86,length(p));
          float twinkle = max(0.,1.-length(p))*exp(-45.*p.x*p.y);
          vec3 c = mix(vec3(.36,.98,1.), vec3(1.,.81,.51), step(.67,tint));
          gl_FragColor = vec4(c, alpha * mix(disc, twinkle, star));
        }`,
    })
    this.motes = new T.Points(g, m)
    this.motes.frustumCulled = false
    this.motes.renderOrder = 6
    this.add(this.source, this.glow, this.motes)
  }
  update(vial: T.Object3D | undefined, phase: number, height: number) {
    const pulse = vial
      ? T.MathUtils.smoothstep(phase, 0.18, 0.5) * (1 - T.MathUtils.smoothstep(phase, 0.61, 0.89))
      : 0
    this.source.intensity = pulse * 0.0049
    this.motes.visible = this.glow.visible = pulse > 0.001
    if (!vial || pulse <= 0.001) return
    vial.getWorldPosition(this.position)
    this.glow.material.opacity = 0.68 * pulse
    this.glow.scale.setScalar(0.17 + 0.068 * pulse)
    const uniforms = this.motes.material.uniforms
    uniforms.intensity.value = pulse
    uniforms.time.value = phase * 4.2
    uniforms.height.value = height
  }
}
