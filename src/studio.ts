import * as T from 'three'
import { VialLight } from './npr/vial'
import { getAsset, portraitLights, Puppet, softShadow } from './cast'
import { ActorMotion, expressions } from './motion/actor'
import { HEROES } from './sim/content'
import { el, icon, primary, tabs, tool } from './icons'

const names = [...HEROES.map((h) => h.name), '值勤教官']
export class Studio {
  private scene = new T.Scene()
  private cam = new T.PerspectiveCamera(29, 1, 0.015, 60)
  private actors = new Map<number, Puppet>()
  private current?: Puppet
  private actor = 0
  private pose = 0
  private motion?: ActorMotion
  private expression = 0
  private view = 0
  private paused = false
  private angle = 0
  private distance = 4.48
  private y = 0.735
  private elixir = new VialLight()
  private dust = new T.Group()
  private focus = new T.Vector3()
  private flask = new T.Vector3()
  private dragging = false
  private request = 0
  constructor(private renderer: T.WebGLRenderer) {
    portraitLights(this.scene)
    const shadow = softShadow(0.72)
    this.scene.add(shadow, this.dust, this.elixir)
    const arr = []
    for (let i = 0; i < 200; i++) arr.push(Math.random() * 6 - 3, Math.random() * 4 - 1, -Math.random() * 3)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
    this.dust.add(
      new T.Points(
        geo,
        new T.PointsMaterial({ color: 0xffeab8, size: 0.009, transparent: true, opacity: 0.64 }),
      ),
    )
    const node = el('studio')
    node.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).id !== 'turntable') return
      this.dragging = true
      node.setPointerCapture(e.pointerId)
    })
    node.addEventListener('pointermove', (e) => {
      if (!this.dragging) return
      this.angle += e.movementX * 0.009
      this.y = T.MathUtils.clamp(this.y + e.movementY * 0.00065 * this.distance, 0.3, 1.7)
    })
    node.addEventListener('lostpointercapture', () => (this.dragging = false))
    node.addEventListener('wheel', (e) => {
      if ((e.target as HTMLElement).id !== 'turntable') return
      this.distance = T.MathUtils.clamp(
        this.distance * Math.exp(e.deltaY * 0.001),
        this.view === 5 ? 0.32 : 0.66,
        5.3,
      )
      if (this.view !== 5) this.y = Math.max(this.y, 1.55 - (this.distance - 0.66) * 0.24)
    })
    node.addEventListener('input', (e) => {
      if ((e.target as HTMLElement).id === 'scrub' && this.current) {
        this.paused = true
        this.updateButton()
        this.motion?.beforeClip(true)
        this.current.mixer.setTime(Number((e.target as HTMLInputElement).value) * this.duration())
        this.motion?.expression(0, this.expression)
      }
    })
  }
  private duration() {
    return this.current!.actions[this.pose].getClip().duration
  }
  private updateButton() {
    el('playClip').innerHTML = icon(this.paused ? 'play' : 'pause', 19)
    el('playClip').setAttribute('aria-label', this.paused ? '播放' : '暂停')
  }
  private compose() {
    const h = HEROES[this.actor]
    const views = ['全身', '近景', '侧颜', '背面', '发饰', '试剂']
    if (this.motion) views.push('特写')
    const rings = Array.from(
      { length: 72 },
      (_, j) => `<path d="M300 7v${j % 6 === 0 ? 18 : 5}" transform="rotate(${j * 5} 300 300)"/>`,
    ).join('')
    el('studio').innerHTML = `
      <svg class="aureole" viewBox="0 0 600 600" stroke="currentColor" stroke-width=".8" fill="none">
        <circle cx="300" cy="300" r="296"/><circle cx="300" cy="300" r="273"/><circle cx="300" cy="300" r="249" stroke-dasharray="1 6"/>
        ${rings}${Array.from({ length: 8 }, (_, i) => `<path d="M300 16Q226 105 300 162Q374 105 300 16Z" transform="rotate(${i * 45} 300 300)"/>`).join('')}
      </svg>
      <div id="turntable" aria-label="拖动旋转，滚轮缩放"></div>
      <div class="stTitle">${icon('gallery', 32)}角色鉴赏</div>
      <div class="stBack">${tool('close', '返回', 'back')}</div>
      <div class="stActors">${names.map((n, i) => `<button class="${this.actor === i ? 'chosen' : ''}" data-action="model:${i}"><span>0${i + 1}</span>${n}</button>`).join('')}</div>
      ${
        this.motion
          ? `<div class="stExpressions" role="group" aria-label="表情"><span>表情</span>
        ${tabs(
          expressions.map((entry) => entry[1]),
          'expression',
          this.expression,
        )}</div>`
          : ''
      }
      <div class="stDetail">
        <h2>${names[this.actor]}</h2>
        <p>幽兰草学院　/　${h?.role ?? '教官'}</p>
        ${
          h
            ? `<h3>${icon(['flash', 'heal', 'ward'][this.actor])} ${h.e}</h3><p>${h.eDesc}</p>
        <h3>${icon('orchid')} ${h.q}</h3><p>${h.qDesc}</p>
        ${primary('以' + h.name + '出战', 'lead:' + this.actor)}`
            : '<p>负责学院北门的巡查委托。</p>'
        }
        ${this.actor === 0 ? '<button class="link" data-action="reference">查看原画</button>' : ''}
      </div>
      <div class="stBottom">
        ${tabs(views, 'view', this.view)}
        ${tabs(['待机', '查看试剂', '瞄准', '跑动'], 'pose', this.pose)}
        <div class="scrubber"><button id="playClip" data-action="playClip"></button><input type="range" id="scrub" aria-label="动作进度" min="0" max="1" step="0.001" value="0"/><span id="seconds"></span></div>
      </div>`
    this.updateButton()
  }
  async choose(index: number) {
    const token = ++this.request
    const gltf = await getAsset(index === 0 ? 4 : index)
    if (this.request !== token) return
    this.motion?.beforeClip(true)
    if (this.current) this.scene.remove(this.current.root)
    if (!this.actors.has(index)) this.actors.set(index, new Puppet(gltf))
    this.actor = index
    this.current = this.actors.get(index)!
    this.motion = index === 0 ? new ActorMotion(this.current) : undefined
    this.expression = 0
    this.current.play(this.pose, 0)
    this.current.mixer.update(0)
    this.motion?.expression(0, this.expression)
    this.scene.add(this.current.root)
    if (!this.motion && this.view === 6) return this.command('view', 1)
    this.compose()
  }
  command(action: string, id: number) {
    if (action === 'view') {
      this.view = id
      this.angle = [0, -0.46, -Math.PI * 0.4, Math.PI, -2.7, 0.17, 0][id]
      this.distance = [4.48, 1.34, 1.12, 4.48, 1.14, 0.57, 0.72][id]
      this.y = [0.735, 1.48, 1.5, 0.735, 1.5, 1.17, 1.55][id]
    } else if (action === 'expression') {
      this.expression = id
      if (this.paused) this.motion?.expression(0, id)
    } else if (action === 'pose') {
      this.motion?.beforeClip(true)
      this.pose = id
      this.paused = false
      this.current?.play(id, 0)
      this.current?.mixer.setTime(0)
    } else if (action === 'playClip') {
      this.paused = !this.paused
      this.updateButton()
      return
    }
    this.compose()
  }
  render(dt: number) {
    const p = this.current
    if (!p) return
    this.cam.aspect = this.renderer.domElement.width / this.renderer.domElement.height
    this.cam.updateProjectionMatrix()
    const d =
      Math.max(this.distance, (this.distance * 0.82) / this.cam.aspect) +
      (innerHeight < 750 && this.distance >= 4 ? 0.28 : 0)
    const examining = !!this.motion && this.pose === 1
    p.root.rotation.y = this.angle
    if (!this.paused && dt > 0) {
      this.dust.rotation.z += dt * 0.025
      this.motion?.beforeClip()
      p.mixer.update(dt)
      this.motion?.afterClip(dt, this.expression)
    }
    const phase = p.actions[this.pose].time / this.duration()
    const drift = examining && this.view === 1 ? Math.sin(Math.PI * phase) ** 2 : 0
    p.root.rotation.y += drift * 0.38
    this.elixir.update(examining ? p.vial : undefined, phase, this.renderer.domElement.height)
    const at = this.focus.set(-0.076 * drift, this.y + 0.007 * drift, 0)
    if (this.motion && [1, 2, 4].includes(this.view)) at.y += 0.046
    if (this.view === 4) at.x = 0.048
    if (this.view === 6) {
      p.model.getObjectByName('Head')?.localToWorld(at.set(0, 0.08, 0.048))
      at.y += this.y - 1.55
    }
    if (this.view === 5 && p.vial) {
      p.vial.getWorldPosition(at)
      at.y += this.y - 1.17 - 0.011
    }
    const distance = d * (1 - 0.18 * drift)
    if (examining && this.view === 1 && p.vial) {
      // Reserve the left third of a close-up for the expression controls.
      // Use the depth of the bottle, not the head, for the perspective bound.
      p.vial.getWorldPosition(this.flask)
      const width = (distance - this.flask.z) * this.cam.aspect * 2 * Math.tan((this.cam.fov * Math.PI) / 360)
      const limit = this.flask.x + width * 0.183
      // Smooth the change from following the hand to following her face.
      const correction = (at.x - limit + Math.hypot(at.x - limit, 0.024)) * 0.5
      at.x = Math.max(-0.161, at.x - correction)
    }
    this.cam.position.copy(at)
    this.cam.position.z += distance
    this.cam.lookAt(at)
    this.renderer.render(this.scene, this.cam)
    const t = p.actions[this.pose].time
    ;(el('scrub') as HTMLInputElement).value = String(t / this.duration())
    el('seconds').textContent = t.toFixed(2) + ' s'
  }
}
