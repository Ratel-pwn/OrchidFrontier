import type {
  Actor,
  Enemy,
  Field,
  GameEvent,
  Gear,
  HeroId,
  Input,
  Lesson,
  Location,
  Objective,
  Obstacle,
  Order,
  Partner,
  Player,
  Point,
  Save,
  Simulation,
  Stage,
  Training,
  Vec3,
} from './api'
import {
  CAPTURE_RADIUS,
  HEROES,
  INSTRUCTOR,
  LANDINGS,
  VISTAS,
  LESSONS,
  LOCATIONS,
  STATION,
  TARGET,
  stats,
} from './content'
import { lengthOf, along, at, bearing, cylinder, dist, Space, unit, yawTo } from './space'
import { validChoice, validSave } from './checkpoint'

const HERO_RADIUS = 0.3
const nearby = (a: Point, b: Point, distance: number) => dist(a, b) <= distance
const decay = (v: number, dt: number) => (v - dt < 1e-8 ? 0 : v - dt)
const point = (p: Point) => ({ x: p.x, z: p.z })
const region = (p: Point): Location =>
  p.z > 9 ? 'academy' : p.z > -30 ? 'market' : p.x > 26 ? 'ruins' : 'valley'
const actor = (x: number, z: number, hp: number) => ({ x, z, hp, maxHp: hp, yaw: 0, speed: 0, hit: 0 })
const heal = (a: Actor, amount: number) => {
  if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + amount)
}
type Foe = Enemy & { home: Point; attackCd: number; alert: boolean; strikes: number }
type Pulse = Extract<GameEvent, { type: 'pulse' }>['kind']

export class Game implements Simulation {
  stage: Stage
  gear: Gear = [0, 0, 0]
  stats = stats(0, this.gear)
  player: Player = {
    ...actor(0, 22, this.stats.hp),
    viewYaw: 0,
    hero: 0,
    shield: 0,
    ammo: this.stats.maxAmmo,
    stamina: 100,
    reload: 0,
    dodge: 0,
    dodgeCd: 0,
    eCd: 0,
    qCd: 0,
    invuln: 0,
  }
  partner: Partner = {
    ...actor(1.5, 23, 145),
    hero: 1,
    order: 'follow',
    revive: 0,
    boosted: 0,
  }
  training: Training = { phase: 'idle', learned: null, demo: null, triggers: 0, log: [] }
  enemies: Foe[] = []
  fields: Field[] = []
  events: GameEvent[] = []
  unlocked: Location[] = ['academy']
  capture = 0
  time = 0
  kills = 0
  victories = 0
  private checkpoint: Location = 'academy'
  private readonly space: Space
  private nextId = 1
  private lastHitId = 0
  private shotCd = 0
  private exhausted = false
  private recoverIn = 0
  private dodgeYaw = 0
  private holdAt: Point = { x: 0, z: 0 }
  private allyCd = 0
  private lessonCd = 0
  private volley?: { enemy: Foe; remaining: number; delay: number }
  private requireTriggerRelease = false
  private combatTimer = 0
  private bloomLeft = 0
  private bloomCd = 0
  private waves = 0

  constructor(obstacles: readonly Obstacle[] = [], roam = false) {
    this.space = new Space(obstacles)
    this.stage = roam ? 'roam' : 'intro'
    if (roam) {
      this.unlocked = ['academy', 'market', 'valley', 'ruins']
      this.populate()
    }
  }

  get combat() {
    return this.combatTimer > 0 || this.enemies.some((e) => e.hp > 0 && e.alert)
  }
  get location() {
    if (this.player.z <= -26 && this.player.z > -42) return '北境山道'
    if (nearby(this.player, STATION, 6)) return '训练场'
    return LOCATIONS[region(this.player)].name
  }
  get prompt() {
    if (nearby(this.player, STATION, 5)) {
      if (this.training.phase === 'ready') return '部署伙伴战术'
      if (this.training.phase === 'idle') return this.training.learned ? '重新训练伙伴' : '开始伙伴训练'
    }
    if (nearby(this.player, INSTRUCTOR, 4.5)) {
      if (this.stage === 'intro') return '和教官对话'
      if (this.stage === 'return') return '交付任务'
      if (this.stage === 'complete') return '再次出击'
    }
    if (nearby(this.player, LOCATIONS.market, 4)) return '补满生命与弹药'
    return ''
  }
  get objective(): Objective {
    const t = this.training
    const goal = (p: Point, title: string, detail: string) => ({ ...point(p), title, detail })
    if (t.phase === 'target') return goal(TARGET, '命中亮靶', '瞄准发光的靶心并射击')
    if (t.phase === 'demo') return goal(STATION, '示范一次动作', '射击、施放 E 战技或闪避，任选其一')
    if (t.phase === 'ready' && t.demo)
      return goal(STATION, '部署伙伴战术', '回到训练台按 F 部署「' + LESSONS[t.demo] + '」')
    const remaining = this.enemies.filter((e) => e.hp > 0)
    const closest = remaining.sort((a, b) => dist(this.player, a) - dist(this.player, b))[0]
    switch (this.stage) {
      case 'intro':
        return goal(INSTRUCTOR, '向教官报到', '走近教官，按 F 接取巡查任务')
      case 'valley':
        if (this.player.z > -24) return goal({ x: 0, z: -24 }, '前往幽兰谷', '穿过北门，调查中继台')
        return goal(closest ?? LOCATIONS.valley, '清除变异体', '幽兰谷 · 剩余 ' + remaining.length + ' 只')
      case 'capture':
        if (this.capture >= 100 && closest) return goal(closest, '守卫中继台', '清除剩余变异体')
        return goal(
          LOCATIONS.valley,
          '守卫中继台',
          (this.contested ? '清除圈内变异体' : '留在光圈内') + ' · ' + Math.floor(this.capture) + '%',
        )
      case 'ruins':
        return goal(closest ?? LOCATIONS.ruins, '清扫东部遗迹', '击败变异体 · 剩余 ' + remaining.length + ' 只')
      case 'boss':
        return goal(closest ?? LOCATIONS.ruins, '击破遗构守卫', '离开红色预警圈，或在落击时闪避')
      case 'return':
        return goal(INSTRUCTOR, '返回学院', '可传送回学院，向教官交付任务')
      case 'complete':
        return goal(INSTRUCTOR, '巡查完成', '与教官对话可再次出击')
      case 'roam':
        return goal(STATION, '自由巡览', '按 M 传送至任意信标')
    }
  }

  private notify(text: string) {
    this.events.push({ type: 'notice', text })
  }
  private changed() {
    this.events.push({ type: 'save' })
  }
  private pulse(p: Point, radius: number, kind: Pulse) {
    this.events.push({ type: 'pulse', at: at(p), radius, kind })
  }

  switchHero(id: number) {
    if (!validChoice(id) || id === this.player.hero) return
    const prior = this.player.hero
    if (this.partner.hero === id) this.partner.hero = prior
    this.player.hero = id as HeroId
    this.refreshStats()
    this.notify(HEROES[id].name + ' · ' + HEROES[id].role)
    this.changed()
  }
  equip(slot: number, option: number) {
    if (!validChoice(slot) || !validChoice(option) || this.gear[slot] === option) return
    this.gear[slot] = option
    this.refreshStats()
    this.changed()
  }
  private refreshStats() {
    const p = this.player
    const previous = this.stats
    this.stats = stats(p.hero, this.gear)
    p.hp = (p.hp / p.maxHp) * this.stats.hp
    p.maxHp = this.stats.hp
    if (previous.maxAmmo !== this.stats.maxAmmo) {
      p.ammo = !this.combat && p.reload === 0 ? this.stats.maxAmmo : Math.min(this.stats.maxAmmo, p.ammo)
    }
  }
  order(order: Order) {
    this.partner.order = order
    if (order === 'hold') this.holdAt = point(this.partner)
    this.notify({ follow: '伙伴跟随', hold: '伙伴原地警戒', focus: '伙伴集火你的目标' }[order])
  }

  private interact() {
    if (this.prompt === '') return
    if (nearby(this.player, STATION, 5)) {
      const t = this.training
      if (t.phase === 'ready' && t.demo) {
        t.learned = t.demo
        t.phase = 'idle'
        t.demo = null
        t.triggers = 0
        t.log = []
        this.lessonCd = 0
        this.notify('已部署「' + LESSONS[t.learned] + '」 · 伙伴将对视野内的敌人使用')
        this.changed()
      } else {
        t.phase = 'target'
        t.demo = null
        this.player.eCd = this.player.dodgeCd = 0
        this.notify('先命中前方亮靶，再给伙伴示范动作')
      }
    } else if (nearby(this.player, LOCATIONS.market, 4)) {
      this.resupply()
      this.notify('补给完成 · 小队生命与弹药已补满')
      this.changed()
    } else if (this.stage === 'return') {
      this.stage = 'complete'
      this.victories++
      this.checkpoint = 'academy'
      this.resupply()
      this.notify('教官「中继台重新上线了。欢迎归队，这是你的巡查勋章。」')
      this.events.push({ type: 'reward' })
      this.changed()
    } else if (this.stage === 'intro' || this.stage === 'complete') {
      this.stage = 'valley'
      this.capture = 0
      this.checkpoint = 'academy'
      this.populate()
      this.notify('教官「幽兰谷的信号断了。带上你的伙伴，穿过北门去看看。」')
      this.changed()
    }
  }

  private demonstrate(action: Lesson) {
    if (this.training.phase !== 'demo') return
    this.training.phase = 'ready'
    this.training.demo = action
    this.notify('已记录「' + LESSONS[action] + '」 · 在训练台按 F 部署')
  }

  save(): Save {
    return {
      version: 1,
      stage: this.stage,
      gear: [...this.gear],
      hero: this.player.hero,
      partner: this.partner.hero,
      checkpoint: this.checkpoint,
      unlocked: [...this.unlocked],
      learned: this.training.learned,
      triggers: this.training.triggers,
      victories: this.victories,
      kills: this.kills,
    }
  }
  load(data: unknown) {
    if (!validSave(data)) return false
    this.stage = data.stage
    this.gear = [...data.gear]
    this.player.hero = data.hero
    this.partner.hero = data.partner ?? (data.hero === 1 ? 0 : 1)
    this.training = { phase: 'idle', demo: null, learned: data.learned, triggers: data.triggers, log: [] }
    this.unlocked = [...data.unlocked]
    this.kills = data.kills
    this.victories = data.victories
    this.capture = ['ruins', 'boss', 'return', 'complete'].includes(data.stage) ? 100 : 0
    this.checkpoint = data.checkpoint
    this.events.length = 0
    this.time = 0
    this.nextId = 1
    this.refreshStats()
    this.populate()
    this.resetTeam()
    return true
  }
  teleport(location: Location) {
    if (!this.unlocked.includes(location) || this.combat) {
      this.notify(this.combat ? '战斗中无法传送' : '先到达此处以解锁传送')
      return false
    }
    this.checkpoint = location
    this.warp()
    this.notify('已抵达' + LOCATIONS[location].name)
    this.changed()
    return true
  }

  private resupply() {
    const p = this.player,
      a = this.partner
    p.hp = p.maxHp
    p.ammo = this.stats.maxAmmo
    p.reload = 0
    p.stamina = 100
    a.hp = a.maxHp
    a.revive = 0
    this.pulse(p, 2, 'heal')
  }
  private warp() {
    this.volley = undefined
    this.requireTriggerRelease = false
    const p = this.player,
      a = this.partner
    const landing = this.stage === 'roam' ? VISTAS[this.checkpoint] : LANDINGS[this.checkpoint]
    const yaw =
      this.stage === 'roam'
        ? VISTAS[this.checkpoint].yaw
        : this.stage === 'boss' && this.checkpoint === 'ruins'
          ? 1.09
          : 0
    Object.assign(p, this.space.landing(landing, HERO_RADIUS), { yaw, viewYaw: yaw, dodge: 0, speed: 0 })
    Object.assign(a, this.space.landing({ x: p.x + 1.5, z: p.z + 1 }, HERO_RADIUS), {
      yaw: 0,
      speed: 0,
      order: 'follow',
    })
    this.training.phase = 'idle'
    this.training.demo = null
    this.pulse(p, 2, 'warp')
  }
  private resetTeam() {
    this.warp()
    this.resupply()
    this.fields = []
    this.partner.boosted = this.partner.hit = 0
    Object.assign(this.player, { invuln: 2, dodgeCd: 0, eCd: 0, qCd: 0, hit: 0, shield: 0 })
    this.exhausted = false
    this.combatTimer = this.lessonCd = this.allyCd = this.shotCd = this.recoverIn = this.bloomLeft = 0
  }

  private spawn(x: number, z: number, boss = false, alert = false) {
    const radius = boss ? 1.52 : 0.72
    const home = this.space.landing({ x, z }, radius)
    this.enemies.push({
      ...actor(home.x, home.z, boss ? 1900 : 142),
      id: this.nextId++,
      kind: boss ? 'guardian' : 'mutant',
      radius,
      height: boss ? 4.1 : 2.1,
      windup: 0,
      duration: boss ? 1.45 : 0.65,
      target: point(home),
      range: boss ? 4.8 : 1.95,
      attackCd: 0.5,
      slow: 0,
      home,
      alert,
      strikes: 0,
    })
  }
  private populate() {
    this.enemies = []
    this.lastHitId = this.waves = 0
    if (this.stage === 'valley') {
      this.spawn(-5, -53)
      this.spawn(6, -57)
      this.spawn(-2, -66)
    }
    if (this.stage === 'ruins') {
      this.spawn(44, -59)
      this.spawn(51, -68)
      this.spawn(59, -58)
    }
    if (this.stage === 'boss') this.spawn(58, -65, true)
    if (this.stage === 'capture') this.capture = 0
  }

  private get contested() {
    return this.enemies.some((e) => e.hp > 0 && nearby(e, LOCATIONS.valley, CAPTURE_RADIUS))
  }

  private progress(dt: number) {
    const p = this.player
    for (const id of ['academy', 'market', 'valley', 'ruins'] as const) {
      if (this.checkpoint === id || !nearby(p, LOCATIONS[id], id === 'market' || id === 'academy' ? 9 : 15))
        continue
      if (!this.unlocked.includes(id)) {
        this.unlocked.push(id)
        this.notify('已解锁传送 · ' + LOCATIONS[id].name)
      }
      this.checkpoint = id
      this.changed()
    }
    if (this.training.phase !== 'idle' && !nearby(p, STATION, 12)) {
      this.training.phase = 'idle'
      this.training.demo = null
      this.notify('已离开训练场，保留上次部署的战术')
    }
    if (this.stage === 'capture') {
      if (nearby(p, LOCATIONS.valley, CAPTURE_RADIUS) && !this.contested)
        this.capture = Math.min(100, this.capture + dt * 7)
      if (this.waves === 0 && this.capture >= 8) {
        this.waves++
        this.spawn(-10, -67, false, true)
        this.spawn(10, -63, false, true)
        this.notify('变异体正在靠近中继台')
      }
      if (this.waves === 1 && this.capture >= 58) {
        this.waves++
        this.spawn(11, -55, false, true)
        this.spawn(2, -71, false, true)
        this.notify('最后一波 · 守住光圈')
      }
      if (this.capture === 100 && this.enemies.length === 0) {
        this.stage = 'ruins'
        this.populate()
        this.notify('中继台已上线 · 追踪东部遗迹的异常信号')
        this.changed()
      }
    } else if (this.enemies.length === 0) {
      switch (this.stage) {
        case 'valley':
          this.stage = 'capture'
          this.notify('进入中继台光圈，守卫至信号恢复')
          this.changed()
          break
        case 'ruins':
          this.stage = 'boss'
          this.populate()
          this.notify('遗构守卫已苏醒 · 留意脚下的红圈')
          this.changed()
          break
        case 'boss':
          this.stage = 'return'
          this.combatTimer = 0
          this.notify('遗迹已肃清 · 返回学院向教官复命')
          this.changed()
          break
      }
    }
  }

  /** Substeps bound collision travel and keep single-press actions edge-triggered. */
  update(dt: number, input: Input = {}) {
    if (!Number.isFinite(dt) || dt <= 0) return
    const count = Math.ceil(dt * 60)
    const step = dt / count
    for (let i = 0; i < count; i++) {
      this.time += step
      this.advancePlayer(step, input, i === 0)
      this.advanceFields(step)
      this.advancePartner(step)
      this.advanceEnemies(step)
      this.enemies = this.enemies.filter((e) => e.hp > 0)
      if (this.player.hp <= 0) {
        this.populate()
        this.resetTeam()
        this.events.push({ type: 'respawn' })
        this.notify('小队已在' + LOCATIONS[this.checkpoint].name + '重整')
        break
      }
      this.progress(step)
    }
  }

  private advancePlayer(dt: number, input: Input, press: boolean) {
    const p = this.player
    // Carry the fraction of a frame beyond the interval through sustained fire.
    this.shotCd = this.shotCd > 1e-8 ? this.shotCd - dt : 0
    this.combatTimer = decay(this.combatTimer, dt)
    p.hit = decay(p.hit, dt)
    p.dodgeCd = decay(p.dodgeCd, dt)
    p.invuln = decay(p.invuln, dt)
    p.eCd = decay(p.eCd, dt)
    p.qCd = decay(p.qCd, dt)
    if (p.reload > 0) {
      p.reload = decay(p.reload, dt)
      if (p.reload === 0) p.ammo = this.stats.maxAmmo
    }
    if (!this.combat) {
      heal(p, dt * 9)
      heal(this.partner, dt * 13)
    }
    if (press && input.interact) this.interact()

    p.viewYaw = input.yaw ?? p.viewYaw
    const forward = input.forward ?? 0,
      right = input.right ?? 0
    const move = Math.min(1, lengthOf(forward, right))
    const yaw = p.viewYaw + Math.atan2(right, forward)
    if (press && input.dodge && p.dodgeCd === 0) {
      p.dodgeCd = 2
      p.dodge = 0.28
      p.invuln = Math.max(p.invuln, 0.42)
      this.dodgeYaw = move > 0 ? yaw : p.viewYaw + Math.PI / 2
      this.pulse(p, 1.7, 'dodge')
      this.demonstrate('dodge')
    }
    const sprint = input.sprint && move > 0 && p.dodge === 0 && !this.exhausted && !input.fire
    if (sprint) {
      p.stamina = Math.max(0, p.stamina - dt * 15)
      this.recoverIn = 0.65
      if (p.stamina === 0) this.exhausted = true
    } else {
      this.recoverIn = decay(this.recoverIn, dt)
      if (this.recoverIn === 0) p.stamina = Math.min(100, p.stamina + dt * 24)
      if (p.stamina >= 25) this.exhausted = false
    }
    const heading = p.dodge > 0 ? this.dodgeYaw : yaw
    // Looking around at rest leaves both the actor and the party formation in place.
    if (input.aim || input.fire || (press && ((input.e && p.eCd === 0) || (input.q && p.qCd === 0))))
      p.yaw = p.viewYaw
    else if (p.dodge > 0 || move > 0) p.yaw = heading
    const speed = p.dodge > 0 ? 17 : this.stats.speed * move * (sprint ? 1.72 : input.fire ? 0.82 : 1)
    const before = point(p)
    const length = speed * (p.dodge > 0 ? Math.min(dt, p.dodge) : dt)
    if (length > 0) this.space.move(p, Math.sin(heading) * length, -Math.cos(heading) * length, HERO_RADIUS)
    p.speed = dist(p, before) / dt
    p.dodge = decay(p.dodge, dt)
    if (p.dodge > 0) return
    if (press && input.e && p.eCd === 0) this.skill(false)
    if (press && input.q && p.qCd === 0) this.skill(true)
    if ((press && input.reload) || p.ammo === 0) this.reload()
    if (!input.fire) this.requireTriggerRelease = false
    if (input.fire && this.shotCd <= 1e-8 && p.reload === 0 && !this.requireTriggerRelease) this.fire(input)
  }

  private reload() {
    const p = this.player
    if (p.reload > 0 || p.ammo === this.stats.maxAmmo) return
    p.reload = this.stats.reload
    this.events.push({ type: 'reload' })
  }

  private fire(input: Input) {
    const p = this.player
    this.shotCd += this.stats.interval
    p.ammo--
    const from = at(p, 1.32)
    const origin = typeof input.origin === 'function' ? input.origin(p) : (input.origin ?? from)
    const dir = unit(input.direction ?? { x: Math.sin(p.yaw), y: 0, z: -Math.cos(p.yaw) })
    let t = this.space.ray(origin, dir, 75)
    let victim: Foe | undefined
    let bullseye = false
    for (const e of this.enemies) {
      if (e.hp <= 0) continue
      const hit = cylinder(origin, dir, e, e.radius, e.height)
      if (hit < t) {
        t = hit
        victim = e
      }
    }
    if (Math.abs(dir.z) > 1e-6) {
      const plane = (TARGET.z - origin.z) / dir.z
      const sample = along(origin, dir, plane)
      if (plane > 0 && plane < t && lengthOf(sample.x - TARGET.x, sample.y - TARGET.y) <= 0.78) {
        t = plane
        victim = undefined
        bullseye = true
      }
    }
    // Camera sees around cover more easily than the muzzle. Both segments must clear the wall.
    let to = along(origin, dir, t)
    const muzzleRay = bearing(from, to)
    const length = lengthOf(dist(from, to), to.y - from.y)
    const stop = this.space.ray(from, muzzleRay, length)
    if (stop < length - 0.001) {
      to = along(from, muzzleRay, stop)
      victim = undefined
      bullseye = false
    }
    this.events.push({ type: 'shot', from, to, ally: false, hero: p.hero })
    if (victim) {
      this.lastHitId = victim.id
      const crit = to.y > victim.height * 0.76
      this.damage(victim, Math.round(this.stats.damage * (crit ? 1.65 : 1)), false, crit, to)
    }
    if (bullseye) this.pulse(to, 0.7, 'damage')
    if (bullseye && this.training.phase === 'target') {
      this.training.phase = 'demo'
      this.requireTriggerRelease = true
      this.notify('亮靶命中 · 再做一次射击、战技或闪避')
    } else this.demonstrate('shot')
    if (p.ammo === 0) this.reload()
  }

  private damage(e: Foe, amount: number, ally = false, crit = false, position?: Vec3) {
    if (e.hp <= 0) return
    e.hp = Math.max(0, e.hp - amount)
    e.hit = 0.15
    e.alert = true
    this.combatTimer = 2.5
    this.events.push({
      type: 'hit',
      at: position ?? at(e, e.height * 0.68),
      amount,
      ally,
      crit,
      kill: e.hp === 0,
    })
    if (e.hp === 0) {
      this.kills++
      this.pulse(e, e.radius * 2.3, 'damage')
    }
  }

  private skill(ultimate: boolean) {
    const p = this.player,
      a = this.partner
    const kit = HEROES[p.hero]
    const name = ultimate ? kit.q : kit.e
    if (ultimate) p.qCd = kit.qCd * this.stats.cooldown
    else p.eCd = kit.eCd * this.stats.cooldown
    this.notify(name)
    if (!ultimate) this.demonstrate('skill')
    if (p.hero === 0) {
      if (ultimate) {
        this.bloomLeft = 3
        this.bloomCd = 0
      } else {
        const dx = Math.sin(p.yaw),
          dz = -Math.cos(p.yaw)
        const from = at(p, 1.2)
        const v = { x: dx, y: 0, z: dz }
        const to = along(from, v, this.space.ray(from, v, 26))
        this.events.push({ type: 'shot', from, to, hero: p.hero, ally: false })
        this.pulse(p, 3, 'damage')
        for (const e of this.enemies) {
          const x = e.x - p.x,
            z = e.z - p.z
          if (x * dx + z * dz <= 0 || Math.abs(x * dz - z * dx) > 2.7 + e.radius) continue
          if (nearby(p, e, 26) && this.space.clear(p, e)) {
            this.damage(e, 95)
            this.pulse(e, 2, 'damage')
          }
        }
      }
    } else if (p.hero === 1) {
      if (ultimate) this.fields.push({ ...point(p), radius: 8, time: 8, kind: 'heal' })
      else {
        heal(p, 48)
        heal(a, 48)
        a.boosted = 6
        this.pulse(a, 1.5, 'heal')
      }
      this.pulse(p, ultimate ? 8 : 3, 'heal')
    } else if (ultimate) {
      this.pulse(p, 11, 'damage')
      for (const e of this.enemies) {
        if (!nearby(p, e, 11) || !this.space.clear(p, e)) continue
        const angle = yawTo(p, e),
          force = e.kind === 'guardian' ? 2.5 : 5.5
        this.damage(e, 145)
        this.space.move(e, Math.sin(angle) * force, -Math.cos(angle) * force, e.radius)
        e.windup = 0
        e.attackCd = 1.6
      }
    } else {
      p.shield = 75
      this.fields.push({ ...point(p), radius: 7, time: 5, kind: 'shield' })
      this.pulse(p, 7, 'shield')
    }
  }

  private advanceFields(dt: number) {
    this.bloomCd = decay(this.bloomCd, dt)
    if (this.bloomLeft > 0 && this.bloomCd === 0) {
      this.bloomLeft--
      this.bloomCd = 0.34
      this.pulse(this.player, 15, 'damage')
      for (const e of this.enemies) {
        if (nearby(this.player, e, 15) && this.space.clear(this.player, e)) this.damage(e, 82)
      }
    }
    for (const f of this.fields) {
      if (f.kind === 'heal') {
        for (const a of [this.player, this.partner])
          if (nearby(f, a, f.radius)) heal(a, 20 * Math.min(dt, f.time))
      } else {
        for (const e of this.enemies) if (nearby(f, e, f.radius)) e.slow = 0.25
      }
      f.time = decay(f.time, dt)
    }
    this.fields = this.fields.filter((f) => f.time > 0)
    if (this.player.shield > 0 && !this.fields.some((f) => f.kind === 'shield')) this.player.shield = 0
  }

  private advancePartner(dt: number) {
    const a = this.partner,
      p = this.player
    a.hit = decay(a.hit, dt)
    a.boosted = decay(a.boosted, dt)
    this.allyCd = decay(this.allyCd, dt)
    this.lessonCd = decay(this.lessonCd, dt)
    if (a.revive > 0) {
      this.volley = undefined
      a.revive = decay(a.revive, dt)
      if (a.revive === 0) {
        a.hp = a.maxHp * 0.65
        this.notify('伙伴重新归队')
      } else return
    }
    const before = point(a)
    const candidates = this.enemies.filter((e) => e.hp > 0 && nearby(a, e, 16) && this.space.clear(a, e))
    const focus = a.order === 'focus' ? candidates.find((e) => e.id === this.lastHitId) : undefined
    const target = focus ?? candidates.sort((e, f) => dist(a, e) - dist(a, f))[0]
    const danger = this.enemies.find((e) => e.windup > 0 && nearby(e.target, a, e.range + 0.5))
    const follow = {
      x: p.x + 1.8 * Math.cos(p.yaw) - Math.sin(p.yaw),
      z: p.z + 1.8 * Math.sin(p.yaw) + Math.cos(p.yaw),
    }
    let goal = a.order === 'hold' ? this.holdAt : follow
    if (a.order !== 'hold' && danger && danger.kind === 'guardian') {
      const angle = yawTo(danger.target, a)
      goal = { x: a.x + Math.sin(angle) * 3, z: a.z - Math.cos(angle) * 3 }
    } else if (a.order !== 'hold' && target && nearby(a, target, 3.2)) {
      const angle = yawTo(target, a)
      goal = { x: a.x + Math.sin(angle) * 2, z: a.z - Math.cos(angle) * 2 }
    }
    if (a.order !== 'hold' && dist(a, p) > 23) {
      Object.assign(a, this.space.landing(follow, HERO_RADIUS))
      this.pulse(a, 1, 'warp')
    } else if (dist(a, goal) > (a.order === 'hold' ? 0.2 : 0.65)) {
      const speed = dist(a, p) > 5 ? 11 : 6
      a.yaw = this.space.toward(a, goal, speed * dt, HERO_RADIUS, this.time)
    }
    if (this.volley) {
      const burst = this.volley
      burst.delay = decay(burst.delay, dt)
      if (!candidates.includes(burst.enemy) || !this.space.clear(a, burst.enemy)) this.volley = undefined
      else if (burst.delay === 0) {
        this.allyShot(burst.enemy, 16)
        burst.delay = 0.1
        if (--burst.remaining === 0) this.volley = undefined
      }
    }
    if (target && target.hp > 0 && nearby(a, target, 16) && this.space.clear(a, target)) {
      a.yaw = yawTo(a, target)
      if (this.training.learned && this.lessonCd === 0) this.imitate(this.training.learned, target)
      if (this.allyCd === 0 && target.hp > 0) {
        this.allyCd = (a.order === 'focus' ? 0.58 : 0.78) * (a.boosted > 0 ? 0.53 : 1)
        this.allyShot(target, 12)
      }
    }
    a.speed = Math.min(16, dist(before, a) / dt)
  }
  private allyShot(e: Foe, amount: number) {
    const a = this.partner
    this.events.push({ type: 'shot', from: at(a, 1.3), to: at(e, e.height * 0.5), ally: true, hero: a.hero })
    this.damage(e, amount, true)
  }
  private imitate(lesson: Lesson, e: Foe) {
    const a = this.partner
    let label = LESSONS[lesson]
    this.lessonCd = lesson === 'skill' ? 7 : 4.5
    switch (lesson) {
      case 'shot':
        this.allyCd = Math.max(this.allyCd, 0.45)
        this.allyShot(e, 16)
        this.volley = { enemy: e, remaining: 2, delay: 0.1 }
        break
      case 'skill':
        label = HEROES[a.hero].e
        if (a.hero === 1) {
          heal(this.player, 30)
          heal(a, 30)
          a.boosted = 3
          this.pulse(a, 4, 'heal')
        } else if (a.hero === 2) {
          this.player.shield = Math.max(45, this.player.shield)
          this.fields.push({ ...point(a), radius: 7, time: 5, kind: 'shield' })
          this.pulse(a, 7, 'shield')
        } else {
          this.allyShot(e, 70)
          this.pulse(e, 2, 'damage')
        }
        break
      case 'dodge': {
        const side = this.training.triggers % 2 === 1 ? -1 : 1
        const angle = yawTo(a, e) + (side * Math.PI) / 2
        this.pulse(a, 1.6, 'dodge')
        this.space.move(a, Math.sin(angle) * 3, -Math.cos(angle) * 3, HERO_RADIUS)
        if (this.space.clear(a, e)) this.allyShot(e, 28)
        break
      }
    }
    const t = this.training
    t.triggers++
    const message = HEROES[a.hero].name + ' · ' + label + ' ×' + t.triggers
    t.log.push(message)
    if (t.log.length > 6) t.log.shift()
    this.notify(message)
    this.changed()
  }

  private advanceEnemies(dt: number) {
    const p = this.player,
      a = this.partner
    for (const e of this.enemies) {
      if (e.hp === 0) continue
      const boss = e.kind === 'guardian'
      e.hit = decay(e.hit, dt)
      e.slow = decay(e.slow, dt)
      e.attackCd = decay(e.attackCd, dt)
      e.speed = 0
      const victim = !boss && a.hp > 0 && dist(e, a) + 1.5 < dist(e, p) ? a : p
      const distance = dist(e, victim)
      const visible = this.space.clear(e, victim)
      // A noisy squad draws nearby mutants around the relay, even when it blocks sight.
      if (!e.alert && (distance <= 13 || (visible && distance <= (boss ? 25 : 18)))) e.alert = true
      if (!e.alert) continue
      if (dist(e, e.home) > 38 || distance > 55) {
        Object.assign(e, e.home)
        e.hp = e.maxHp
        e.alert = false
        e.windup = 0
        continue
      }
      if (e.windup > 0) {
        e.windup = decay(e.windup, dt)
        if (e.windup === 0) {
          this.pulse(e.target, e.range, 'enemy')
          for (const actor of [p, a]) {
            if (actor.hp === 0 || !nearby(actor, e.target, e.range) || !this.space.clear(e.target, actor))
              continue
            if (actor === p) {
              if (p.invuln > 0) continue
              const amount = boss ? 65 : 23
              p.hp = Math.max(0, p.hp - Math.max(0, amount - p.shield))
              p.shield = Math.max(0, p.shield - amount)
              this.events.push({ type: 'hurt' })
            } else {
              a.hp = Math.max(0, a.hp - (boss ? 49 : 17))
              if (a.hp === 0) {
                a.revive = 9
                this.notify('伙伴负伤 · 9 秒后归队')
              }
            }
            actor.hit = 0.15
            this.combatTimer = 3
          }
          e.attackCd = boss ? 1.65 : 1.25
        }
      } else {
        e.yaw = yawTo(e, victim)
        if (visible && e.attackCd === 0 && distance <= (boss ? 25 : 2.35)) {
          e.strikes++
          const slam = boss && e.strikes % 3 === 0 && distance <= 5
          e.target = point(slam ? e : victim)
          e.duration = boss ? (slam ? 1.65 : 1.45) : 0.65
          e.range = boss ? (slam ? 6.5 : 4.8) : 1.95
          e.windup = e.duration
        } else if (!visible || distance > (boss ? 3.8 : 1.5)) {
          const before = point(e)
          const pace = (boss ? 2.8 : 3.55) * (e.slow > 0 ? 0.32 : 1)
          e.yaw = this.space.toward(e, victim, pace * dt, e.radius, this.time)
          e.speed = dist(e, before) / dt
        }
      }
      this.separate(e, p, HERO_RADIUS)
      if (a.hp > 0) this.separate(e, a, HERO_RADIUS)
      for (const other of this.enemies) {
        if (other !== e && other.hp > 0) this.separate(e, other, other.radius)
      }
    }
    if (a.hp > 0 && nearby(a, p, HERO_RADIUS * 2)) {
      const angle = yawTo(p, a)
      const delta = HERO_RADIUS * 2 - dist(a, p)
      this.space.move(a, Math.sin(angle) * delta, -Math.cos(angle) * delta, HERO_RADIUS)
    }
  }
  private separate(e: Foe, other: Point, radius: number) {
    const penetration = e.radius + radius + 0.08 - dist(e, other)
    if (penetration <= 0) return
    const angle = yawTo(other, e)
    this.space.move(e, Math.sin(angle) * penetration, -Math.cos(angle) * penetration, e.radius)
  }
}
