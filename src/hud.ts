import * as T from 'three'
import { el, icon, key, portrait } from './icons'
import { HEROES, type Simulation, type GameEvent, type Obstacle } from './sim'
import { clamp, dist } from './sim/space'
import { atlas, chart } from './navigation'

const set = (id: string, s: string) => {
  const n = el(id)
  if (n.textContent !== s) n.textContent = s
}
const width = (id: string, pct: number) => (el(id).style.width = clamp(pct * 100, 0, 100) + '%')
export class Hud {
  map: HTMLCanvasElement
  private lastHero = -1
  private tick = 0
  private sceneLine = ''
  private speechUntil = 0
  private flash = 0
  private hurt = 0
  private v = new T.Vector3()
  constructor(obstacles: Obstacle[]) {
    this.map = atlas(obstacles)
    el('hud').innerHTML = `
      <div id="red"></div><div id="marks"></div><div id="boss" hidden>遗构守卫<div><i id="bossHp"></i></div></div><div id="radio" hidden></div>
      <div class="topLeft"><div class="minimap">
        <canvas id="mini" width="312" height="312"></canvas><span>N</span>${key('M')}</div>
        <div id="area"></div></div>
      <div class="task"><strong id="goal"></strong><p id="detail"></p><p id="tip"></p><div id="capture"><i></i></div></div>
      <div class="shortcuts">${[
        ['archive', 'J'],
        ['gear', 'B'],
        ['orders', 'V'],
        ['settings', 'Esc'],
      ]
        .map(([i, k]) => `<div>${icon(i)}${key(k)}</div>`)
        .join('')}</div>
      <div id="team"></div>
      <div id="waypoint"><span></span><b></b></div>
      <div id="reticle"><b></b><i></i><i></i><i></i><i></i><em></em></div>
      <div id="prompt"></div>
      <div class="vitals"><div id="name"></div>
      <div class="life"><i id="hp"></i><i id="shield"></i><span id="hpText"></span></div>
      <div class="stamina"><i id="stamina"></i></div>
      <div class="ally"><span id="ally"></span><div><i id="allyHp"></i></div></div>
      </div>
      <div class="combat"><div class="ammo"><b id="ammo"></b><span id="capacity"></span>${key('R')}</div>
      <div id="skills"></div></div>
      <div id="reload"></div>
      <div class="wheelHelp">${key('Tab')} 快捷轮盘</div>`
    this.lastHero = -1
  }
  private hero(g: Simulation) {
    const id = g.player.hero
    this.lastHero = id
    el('team').innerHTML = HEROES.map(
      (h, i) => `<div class="${i === id ? 'chosen' : ''}">${h.name}${portrait(i)}${key(String(i + 1))}</div>`,
    ).join('')
    el('name').innerHTML = `${icon(['flash', 'heal', 'ward'][id])} ${HEROES[id].name}`
    el('skills').innerHTML = ['dash', ['flash', 'heal', 'ward'][id], 'orchid']
      .map(
        (i, j) =>
          `<div class="sigil">${icon(i, 29)}<span id="timer${j}"></span>${key(['空格', 'E', 'Q'][j])}</div>`,
      )
      .join('')
  }
  event(e: GameEvent, cam: T.Camera) {
    if (e.type === 'hurt') this.hurt = 0.5
    if (e.type === 'hit') {
      if (!e.ally) this.flash = 0.16
      const v = this.v.copy(e.at).project(cam)
      if (v.z > 1 || v.z < 0) return
      const n = document.createElement('i')
      n.className = 'damage' + (e.crit ? ' crit' : '')
      n.textContent = Math.round(e.amount).toString()
      n.style.left = v.x * 50 + 50 + Math.random() * 3 + '%'
      n.style.top = 47 - v.y * 50 + '%'
      el('hud').append(n)
      window.setTimeout(() => n.remove(), 720)
    }
  }
  update(
    g: Simulation,
    cam: T.Camera,
    dt: number,
    target: { x: number; z: number; title: string; detail: string },
    prompt: string,
    tracking: boolean,
  ) {
    const p = g.player,
      h = HEROES[p.hero]
    const boss = g.enemies.find((e) => e.kind === 'guardian' && e.hp > 0 && dist(e, p) < 32)
    el('boss').hidden = !boss
    if (boss) width('bossHp', boss.hp / boss.maxHp)
    // Lines arrive at story beats. The speaker is always the currently deployed companion.
    const beat = g.stage === 'valley' && p.z < -27 ? 'pass' : g.stage
    if (this.sceneLine !== beat) {
      this.sceneLine = beat
      const line = (
        {
          pass: '教官说，中继断了三年。那昨晚的求救信号是谁发的？',
          capture: '收到一段旧录音。先别走，等我把它拼起来。',
          ruins: '这是上一支巡查队撤离的口令。最后一段还在东边。',
          return: g.training.triggers
            ? '刚才那招，是你教我的。我想留着这段记忆。'
            : '录音最后说的是「全员归队」。我们也回去吧。',
        } as Record<string, string>
      )[beat]
      this.speechUntil = line ? g.time + 4.6 : 0
      if (line)
        el('radio').innerHTML =
          portrait(g.partner.hero) +
          '<div><strong>' +
          HEROES[g.partner.hero].name +
          '</strong><p>' +
          line +
          '</p></div>'
    }
    el('radio').hidden = g.time > this.speechUntil || !this.speechUntil || !!prompt
    if (this.lastHero !== p.hero) this.hero(g)
    this.flash -= dt
    this.hurt -= dt
    el('red').style.opacity = String(Math.max(this.hurt, p.hp / p.maxHp < 0.25 ? 0.23 : 0))
    el('reticle').classList.toggle('hit', this.flash > 0)
    const v = this.v.set(target.x, 2.45, target.z).project(cam)
    const arrow = el('waypoint'),
      d = dist(p, target)
    arrow.hidden =
      (g.stage === 'roam' && !tracking) || d < 2.8 || !!(g.combat && d < 21 && g.stage !== 'capture')
    if (!arrow.hidden) {
      const a = Math.atan2(target.x - p.x, p.z - target.z) - p.viewYaw
      const x = v.z > 1 ? (Math.sin(a) >= 0 ? 0.88 : -0.88) : clamp(v.x, -0.88, 0.88)
      arrow.style.left = 50 + x * 50 + '%'
      arrow.style.top = 50 - clamp(v.z > 1 ? 0 : v.y, -0.43, 0.68) * 50 + '%'
      arrow.lastElementChild!.textContent = Math.ceil(d) + ' m'
      arrow.classList.toggle('edge', v.z > 1 || Math.abs(v.x) > 0.9)
      ;(arrow.firstElementChild as HTMLElement).style.transform = arrow.classList.contains('edge')
        ? 'rotate(' + a + 'rad)'
        : 'rotate(45deg)'
    }
    let bars = ''
    for (const e of g.enemies) {
      if (e.hp <= 0 || dist(p, e) > 38 || e === boss) continue
      v.set(e.x, e.height + 0.3, e.z).project(cam)
      if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1) continue
      bars += `<div class="foe" style="left:${50 + v.x * 50}%;top:${50 - v.y * 50}%">${e.kind === 'guardian' ? '遗构守卫' : '变异体'}<i style="width:${(e.hp / e.maxHp) * 100}%"></i></div>`
    }
    if (el('marks').innerHTML || bars) el('marks').innerHTML = bars
    if ((this.tick -= dt) > 0) return
    this.tick = 0.05
    set('area', g.location)
    set('goal', target.title)
    set('detail', target.detail)
    set(
      'tip',
      g.stage === 'valley' && !g.training.learned && p.z > 0 && !tracking ? '可选 · 按 V 追踪训练场' : '',
    )
    el('capture').hidden = g.stage !== 'capture'
    ;(el('capture').firstElementChild as HTMLElement).style.width = g.capture + '%'
    el('prompt').hidden = !prompt
    if (prompt && el('prompt').dataset.label !== prompt) {
      el('prompt').dataset.label = prompt
      el('prompt').innerHTML = key('F') + '<span></span>'
      el('prompt').lastElementChild!.textContent = prompt
    }
    width('hp', p.hp / p.maxHp)
    width('stamina', p.stamina / 100)
    width('shield', p.shield / p.maxHp)
    set('hpText', Math.ceil(p.hp) + ' / ' + p.maxHp + (p.shield ? '  +' + Math.ceil(p.shield) : ''))
    set(
      'ally',
      HEROES[g.partner.hero].name +
        ' · ' +
        (g.partner.revive > 0 ? '恢复中' : { follow: '随行', hold: '驻守', focus: '集火' }[g.partner.order]),
    )
    width('allyHp', g.partner.hp / g.partner.maxHp)
    set('ammo', String(p.ammo))
    set('capacity', ' / ' + g.stats.maxAmmo)
    set('reload', p.reload > 0 ? '装填中  ' + p.reload.toFixed(1) + ' s' : '')
    const cooldown = [2, h.eCd * g.stats.cooldown, h.qCd * g.stats.cooldown]
    ;[p.dodgeCd, p.eCd, p.qCd].forEach((n, i) => {
      const id = 'timer' + i
      set(id, n > 0.02 ? n.toFixed(1) : '')
      el(id).parentElement!.style.setProperty('--rest', clamp(n / cooldown[i], 0, 1) * 360 + 'deg')
    })
    chart(el('mini') as HTMLCanvasElement, this.map, g, target, true)
  }
}
